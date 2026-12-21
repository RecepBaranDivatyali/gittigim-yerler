import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  normalizeEventName,
  sanitizeAnalyticsParams,
  detectInstallEnvironment,
  initAnalytics,
  trackEvent,
  trackScreenView,
  setAnalyticsUser,
  setAnalyticsUserProperties,
  resetAnalyticsSession
} from '../src/services/analyticsService.js';

test('normalizeEventName - küçük harf, alt tire dönüşümü, harf öneki ve 40 karakter sınırını uygular', () => {
  assert.strictEqual(normalizeEventName('Mark Place!'), 'mark_place_');
  assert.strictEqual(normalizeEventName('World-Map.View'), 'world_map_view');
  assert.strictEqual(normalizeEventName('123click'), 'ev_123click');
  assert.strictEqual(normalizeEventName('_internal'), 'ev__internal');
  assert.strictEqual(normalizeEventName(''), 'ev_unknown');
  assert.strictEqual(normalizeEventName(null), 'ev_unknown');

  const longName = 'a'.repeat(60);
  const normalized = normalizeEventName(longName);
  assert.strictEqual(normalized.length, 40);
  assert.match(normalized, /^[a-z][a-z0-9_]{0,39}$/);
});

test('sanitizeAnalyticsParams - tüm PII anahtarlarını (case-insensitive) siler', () => {
  const dirty = {
    email: 'user@example.com',
    Email: 'USER@EXAMPLE.COM',
    USERNAME: 'gezgin_mert',
    displayName: 'Mert',
    name: 'Mert',
    note: 'Secret diary note',
    notes: 'More notes',
    contact: '+905551112233',
    phone: '5551234',
    photoUrl: 'https://example.com/a.jpg',
    avatar: '🧭',
    bio: 'Traveler bio',
    password: 'secret',
    token: 'jwt-123',
    secret: 'top-secret',
    uid_email: 'u@e.com',
    place_id: 'TR',
    status: 'visited'
  };

  const clean = sanitizeAnalyticsParams(dirty);
  assert.deepStrictEqual(clean, {
    place_id: 'TR',
    status: 'visited'
  });
});

test('sanitizeAnalyticsParams - tip filtreleme, 100 karakter kesme, anahtar kesme ve 25 parametre sınırını uygular', () => {
  const input = {
    valid_str: 'x'.repeat(150),
    valid_num: 42,
    valid_bool: true,
    empty_str: '   ',
    undef_val: undefined,
    null_val: null,
    nan_val: Number.NaN,
    inf_val: Number.POSITIVE_INFINITY,
    obj_val: { nested: 1 },
    arr_val: [1, 2, 3],
    ['k'.repeat(55)]: 'ok'
  };

  const clean = sanitizeAnalyticsParams(input);
  assert.strictEqual(clean.valid_str.length, 100);
  assert.strictEqual(clean.valid_num, 42);
  assert.strictEqual(clean.valid_bool, true);
  assert.strictEqual('empty_str' in clean, false);
  assert.strictEqual('undef_val' in clean, false);
  assert.strictEqual('null_val' in clean, false);
  assert.strictEqual('nan_val' in clean, false);
  assert.strictEqual('inf_val' in clean, false);
  assert.strictEqual('obj_val' in clean, false);
  assert.strictEqual('arr_val' in clean, false);
  assert.strictEqual(clean['k'.repeat(40)], 'ok');

  const many = {};
  for (let i = 0; i < 40; i += 1) {
    many[`param_${i}`] = i;
  }
  const capped = sanitizeAnalyticsParams(many);
  assert.strictEqual(Object.keys(capped).length, 25);
});

test('Node ortamında analytics API çağrıları hata fırlatmadan sessizce çalışır', async () => {
  assert.strictEqual(await initAnalytics({ language: 'en', theme: 'ocean' }), false);
  await assert.doesNotReject(() => trackScreenView('world_map', 'WorldMapView'));
  await assert.doesNotReject(() => trackEvent('mark_place', { scope: 'country', place_id: 'TR', status: 'visited' }));
  await assert.doesNotReject(() => setAnalyticsUser('firebase_uid_123'));
  await assert.doesNotReject(() => setAnalyticsUserProperties({ app_language: 'en', app_theme: 'ocean', account_type: 'auth' }));
  await assert.doesNotReject(() => resetAnalyticsSession());
});

test('analyticsService.js - Native vs Web ayrımı ve reklamsız/IDFA-siz consent varsayılanlarını uygular', () => {
  const src = fs.readFileSync(new URL('../src/services/analyticsService.js', import.meta.url), 'utf8');

  // Platform ayrımı (çift sayım önlemi)
  assert.match(src, /isNativePlatform/);
  assert.match(src, /if\s*\(\s*isNative\(\)\s*\)/);
  assert.match(src, /@capacitor-firebase\/analytics/);
  assert.match(src, /firebase\/analytics/);

  // Web & Native consent varsayılanları (reklamsız, izlemesiz)
  assert.match(src, /ad_storage:\s*'denied'/);
  assert.match(src, /ad_user_data:\s*'denied'/);
  assert.match(src, /ad_personalization:\s*'denied'/);
  assert.match(src, /analytics_storage:\s*'granted'/);
  assert.match(src, /ConsentType\.AdStorage[\s\S]*ConsentStatus\.Denied/);
  assert.match(src, /ConsentType\.AdUserData[\s\S]*ConsentStatus\.Denied/);
  assert.match(src, /ConsentType\.AdPersonalization[\s\S]*ConsentStatus\.Denied/);
  assert.match(src, /ConsentType\.AnalyticsStorage[\s\S]*ConsentStatus\.Granted/);

  // E-posta UID reddi & oturum sıfırlama
  assert.match(src, /includes\('@'\)/);
  assert.match(src, /resetAnalyticsData/);
});

test('Gizlilik metinleri anonim, reklamsız ve IDFA-siz Firebase Analytics kullanımını şeffafça açıklar', () => {
  const modalSrc = fs.readFileSync(new URL('../src/components/PrivacyConsentModal.js', import.meta.url), 'utf8');
  const htmlSrc = fs.readFileSync(new URL('../public/privacy.html', import.meta.url), 'utf8');

  assert.match(modalSrc, /Firebase Analytics/);
  assert.match(modalSrc, /IDFA/);
  assert.match(htmlSrc, /Firebase Analytics/);
  assert.match(htmlSrc, /IDFA/);
  assert.doesNotMatch(htmlSrc, /do not integrate any third-party ad networks or tracking SDKs/i);
});

test('Native iOS/Android/CI ayarları IDFA, ATT ve AD_ID olmadan gizli dosya korumasıyla yapılandırılmıştır', () => {
  const cap = JSON.parse(fs.readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
  const plist = fs.readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8');
  const pbx = fs.readFileSync(new URL('../ios/App/App.xcodeproj/project.pbxproj', import.meta.url), 'utf8');
  const manifest = fs.readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  const gitignore = fs.readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
  const ci = fs.readFileSync(new URL('../.github/workflows/deploy-ios.yml', import.meta.url), 'utf8');

  assert.strictEqual(cap.experimental?.ios?.spm?.swiftToolsVersion, '6.1');
  assert.deepStrictEqual(cap.experimental?.ios?.spm?.packageTraits?.['@capacitor-firebase/analytics'], ['AnalyticsWithoutAdIdSupport']);
  assert.strictEqual(cap.experimental?.ios?.spm?.packageOptions?.['@capacitor-firebase/analytics']?.symlink, true);

  assert.doesNotMatch(plist, /NSUserTrackingUsageDescription/);
  assert.match(plist, /GOOGLE_ANALYTICS_DEFAULT_ALLOW_AD_STORAGE[\s\S]*?<false\/>/);
  assert.match(plist, /GOOGLE_ANALYTICS_DEFAULT_ALLOW_AD_USER_DATA[\s\S]*?<false\/>/);
  assert.match(plist, /GOOGLE_ANALYTICS_DEFAULT_ALLOW_AD_PERSONALIZATION_SIGNALS[\s\S]*?<false\/>/);
  assert.match(plist, /GOOGLE_ANALYTICS_IDFV_COLLECTION_ENABLED[\s\S]*?<false\/>/);

  assert.match(pbx, /GoogleService-Info\.plist in Resources/);
  assert.match(pbx, /OTHER_LDFLAGS[\s\S]*?"-ObjC"/);

  assert.match(manifest, /com\.google\.android\.gms\.permission\.AD_ID" tools:node="remove"/);
  assert.match(manifest, /android\.permission\.ACCESS_ADSERVICES_AD_ID" tools:node="remove"/);
  assert.match(manifest, /android\.permission\.ACCESS_ADSERVICES_ATTRIBUTION" tools:node="remove"/);
  assert.match(manifest, /google_analytics_adid_collection_enabled"[\s\S]*?android:value="false"/);

  assert.match(gitignore, /android\/app\/google-services\.json/);
  assert.match(gitignore, /ios\/App\/App\/GoogleService-Info\.plist/);
  assert.match(ci, /IOS_GOOGLE_SERVICE_INFO_PLIST_BASE64/);
  assert.match(ci, /AnalyticsWithoutAdIdSupport/);
});

test('Otomatik native ekran raporlaması kapalıdır ve temiz ekran adları + 400ms dedup kullanılır', () => {
  const manifest = fs.readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  const plist = fs.readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8');
  const analyticsSrc = fs.readFileSync(new URL('../src/services/analyticsService.js', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const mapSrc = fs.readFileSync(new URL('../src/components/WorldMapView.js', import.meta.url), 'utf8');
  const profileSrc = fs.readFileSync(new URL('../src/components/ProfileView.js', import.meta.url), 'utf8');

  assert.match(manifest, /google_analytics_automatic_screen_reporting_enabled"[\s\S]*?android:value="false"/);
  assert.match(plist, /FirebaseAutomaticScreenReportingEnabled[\s\S]*?<false\/>/);

  assert.match(analyticsSrc, /page_title:\s*cleanClass/);
  assert.match(analyticsSrc, /screen_name:\s*cleanScreen/);
  assert.match(analyticsSrc, /screen_class:\s*cleanClass/);
  assert.match(analyticsSrc, /lastScreenViewName/);
  assert.match(analyticsSrc, /lastScreenViewAt/);
  assert.match(analyticsSrc, /<\s*400/);

  assert.match(mainSrc, /trackScreenView\('World Map',\s*'World Map'\)/);
  assert.match(mainSrc, /trackScreenView\('Profile',\s*'Profile'\)/);
  assert.match(mainSrc, /trackScreenView\('Sign In',\s*'Sign In'\)/);

  assert.match(mapSrc, /trackScreenView\([\s\S]*?'Visa Mode'/);
  assert.match(mapSrc, /trackScreenView\([\s\S]*?'Travel Routes'/);
  assert.match(mapSrc, /trackScreenView\('Place Details',\s*'Place Details'\)/);

  assert.match(profileSrc, /trackScreenView\('Virtual Passport',\s*'Virtual Passport'\)/);
  assert.match(profileSrc, /trackScreenView\('Map Poster',\s*'Map Poster'\)/);
  assert.match(profileSrc, /trackScreenView\('Visa Manager',\s*'Visa Manager'\)/);
});

test('detectInstallEnvironment - Node, Web, iOS, Android GMS/HMS, Direct APK ve geçersiz değer sanitize', () => {
  const prevWindow = globalThis.window;
  try {
    delete globalThis.window;
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'web',
      hasGms: true,
      androidServices: 'web'
    });

    globalThis.window = {};
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'web',
      hasGms: true,
      androidServices: 'web'
    });

    globalThis.window = {
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'ios'
      }
    };
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'apple_app_store',
      hasGms: true,
      androidServices: 'ios'
    });

    globalThis.window = {
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android'
      },
      NativeAuthBridge: {
        getInstallEnvironmentJson: () => JSON.stringify({ install_source: 'google_play', has_gms: true })
      }
    };
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'google_play',
      hasGms: true,
      androidServices: 'gms'
    });

    globalThis.window.NativeAuthBridge.getInstallEnvironmentJson = () =>
      JSON.stringify({ install_source: 'huawei_appgallery', has_gms: false });
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'huawei_appgallery',
      hasGms: false,
      androidServices: 'hms'
    });

    globalThis.window.NativeAuthBridge.getInstallEnvironmentJson = () =>
      JSON.stringify({ install_source: 'direct_apk', has_gms: true });
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'direct_apk',
      hasGms: true,
      androidServices: 'gms'
    });

    globalThis.window.NativeAuthBridge.getInstallEnvironmentJson = () =>
      JSON.stringify({ install_source: '<script>evil</script>', has_gms: 'invalid' });
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'android_unknown',
      hasGms: true,
      androidServices: 'gms'
    });

    globalThis.window.NativeAuthBridge.getInstallEnvironmentJson = () => '{broken_json';
    assert.deepStrictEqual(detectInstallEnvironment(), {
      installSource: 'android_unknown',
      hasGms: true,
      androidServices: 'gms'
    });
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
  }
});

test('MainActivity.java - install_source ve GMS kontrol köprüsü metodlarını içerir', () => {
  const mainActivitySrc = fs.readFileSync(
    new URL('../android/app/src/main/java/com/gittigimyerler/app/MainActivity.java', import.meta.url),
    'utf8'
  );

  assert.match(mainActivitySrc, /getInstallEnvironmentJson/);
  assert.match(mainActivitySrc, /com\.huawei\.appmarket/);
  assert.match(mainActivitySrc, /huawei_appgallery/);
  assert.match(mainActivitySrc, /com\.android\.vending/);
  assert.match(mainActivitySrc, /google_play/);
  assert.match(mainActivitySrc, /GoogleApiAvailability/);
});

test('analyticsService.js - install_source, android_services, store_session_huawei ve HMS fallback mantığını içerir', () => {
  const src = fs.readFileSync(new URL('../src/services/analyticsService.js', import.meta.url), 'utf8');

  assert.match(src, /install_source/);
  assert.match(src, /android_services/);
  assert.match(src, /store_session_huawei/);
  assert.match(src, /activeChannel/);
  assert.match(src, /gv_store_session_logged/);
  assert.match(src, /detectInstallEnvironment/);
});

test('Web ilk açılışta engellemesiz gizlilik şeridi ve harita ipucu sunarken native tam ekran onayı korur', () => {
  const modalSrc = fs.readFileSync(new URL('../src/components/PrivacyConsentModal.js', import.meta.url), 'utf8');
  const tourSrc = fs.readFileSync(new URL('../src/components/OnboardingTour.js', import.meta.url), 'utf8');

  // Web için engellemesiz gizlilik şeridi
  assert.match(modalSrc, /isNativePlatform/);
  assert.match(modalSrc, /web-privacy-bar/);
  assert.match(modalSrc, /data-variant.*web-bar/);
  assert.match(modalSrc, /btn-accept-privacy-consent/);

  // Native için tam ekran gizlilik onayının korunduğu kontrolü
  assert.match(modalSrc, /Accept and Continue/);
  assert.match(modalSrc, /Kabul Ediyorum ve Başla/);

  // Web için engellemesiz harita ipucu & hızlı seçim
  assert.match(tourSrc, /isNativePlatform/);
  assert.match(tourSrc, /web-welcome-hint/);
  assert.match(tourSrc, /btn-web-hint-quickpick/);
  assert.match(tourSrc, /web_hint_quick_pick_clicked/);
  assert.match(tourSrc, /onboarding-overlay/);
});

test('Android release R8 kod küçültme/karartma açık ve WebView/Capacitor/Analytics köprüleri ProGuard ile korunur', () => {
  const gradle = fs.readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
  const proguard = fs.readFileSync(new URL('../android/app/proguard-rules.pro', import.meta.url), 'utf8');

  assert.match(gradle, /minifyEnabled\s+true/);
  assert.match(gradle, /shrinkResources\s+true/);
  assert.match(proguard, /@android\.webkit\.JavascriptInterface/);
  assert.match(proguard, /MainActivity\$NativeAuthBridge/);
  assert.match(proguard, /@com\.getcapacitor\.annotation\.CapacitorPlugin/);
  assert.match(proguard, /FirebaseAnalyticsPlugin/);
});
