# Proje Durumu (STATE)

## Özet
- Uygulama: **Gezgin: Travel Scratch Map / Seyahat Haritası** (`com.gittigimyerler.app`)
- Google Play: Sürüm **3.3** (vc **20**) 🟢 **Yayında (`completed`)** — ana dil **`en-US`**, EN+TR vitrin metinleri + 20 yeni görsel (ikon, telefon, tablet, 1024×500 banner) canlıda!
- Apple App Store: Sürüm **3.3 (Derleme 69)** 🟡 **İnceleme Bekliyor (`WAITING_FOR_REVIEW`)** — EN-US + TR başlık/alt başlık/açıklama/anahtar kelimeler, Export Compliance ve **30 yeni iPhone/iPad ekran görüntüsü** ile incelemeye gönderildi (onaylanınca `stores:sync-listings -- --store=apple --skip-images` ile ana dil `en-US` yapılacak; önceki **3.2** yayında) 🍏
- Huawei AppGallery: Sürüm **3.3** (Kod **20**) 🟡 **İncelemede (`State: 5`)** (inceleme biter bitmez `stores:sync-listings -- --store=huawei` ile `defaultLang=en-US` + EN/TR vitrin uygulanacak) 🌸
- Otomasyon: 3 Mağaza (`Apple + Google Play + Huawei`) canlı durum (`npm run stores:status`), vitrin senkronizasyonu (`npm run stores:sync-listings`), görsel üretici (`npm run stores:screenshots`) ve tek komutla imzalama aktif
- Web: gittigim-yerler.vercel.app (main'den otomatik yayında, global EN varsayılan)

## Aktif Görev
AKTIF_GOREV: yok
SOHBET_ROLU: yok

## Sohbetler Arası Devir (Kaldığımız Yerler)
- **Geliştirici:** Firestore güvenlik kuralları (`firestore.rules`) ve istemci yazımları sıkılaştırıldı (`communityService.js`, `notificationSystem.js`, `storage.js`, `WorldMapView.js`, `ProfileView.js`, `api/feedback.js`, 41/41 test + güvenlik `TEMİZ`). Canlı Firebase Console kural yayını + `TELEGRAM_BOT_TOKEN` Vercel env taşıması bekliyor.
- **Pazarlama:** EN-US + TR-TR vitrin metinleri (`store-metadata.json`) ve 50+ mağaza görseli hazırlandı; Google Play canlıda, büyüme/ASO takibi sırada.
- **Yayınlayıcı:** Google Play v3.3 canlıda; Apple v3.3 (Derleme 69) ve Huawei v3.3 incelemede — onaylanınca her iki mağazada ana dil `en-US` senkronu yapılacak; bir sonraki sürümde (v3.4) yeni istemci güvenlik sertleştirmeleri de mobil paketlere dahil edilecek.

## Bilinen Sorunlar
- Bilinen açık sorun yok. (Huawei v3.3 incelemesi bitince `npm run stores:sync-listings -- --store=huawei` ile EN+TR vitrin metinleri uygulanacak; Apple v3.3 derlemesi gelince incelemeye gönderilip `Primary Language -> English (U.S.)` seçilebilir).

## Son Değişiklikler
- 2026-12-06: Firestore güvenlik kuralları (`firestore.rules`) ve istemci/API akışları kırmızı takım denetimiyle baştan sona sıkılaştırıldı (`isAdmin` `email_verified`+claim koruması, `community_places`/`community_reviews` `userId` spoofing kapatma, `trip_invitations` `usernames` doğrulamalı `get`/`list` ayrımı + `targetUid` çözümü, `feedbacks` `resource == null` `get` + istemci-öncelikli yazım sırası + `api/feedback.js` `Origin`/`Referer` zorunluluğu ve anonim REST `PATCH` kaldırılması, `ProfileView.js` 350KB avatar sıkıştırma, `firebase.json`/`.firebaserc`, 41/41 test + `guvenlikci` TEMİZ).
- 2026-12-05: 3 mağaza EN-US + TR-TR vitrini canlıya uygulandı (`deploy-stores.mjs` Google Play `icon` + `?uploadType=media` + 5MB eşiği ve Apple emoji filtresi + 30 ekran görüntüsü yüklemesiyle güçlendirildi): Google Play **v3.3 (vc 20)** `defaultLanguage=en-US` + EN/TR metinler & 20 görsel canlıya alındı; Apple App Store **v3.3 taslak** EN/TR başlık, Alt Başlık (`Visited Countries & Passport` / `Gittiğin Yerler & Pasaport`) ve 30 iPhone/iPad görseliyle tamamlandı; Huawei **v3.3** incelemede olduğu için inceleme sonrasına bırakıldı.
- 2026-12-05: Gezgin Sürüm **3.3** (Android vc 20 / iOS 3.3) hazırlandı: Apple ile Giriş denetimi & onarımı (`security.js` RFC 6234 pure-JS `sha256HexSync` iOS `capacitor://` yedeği, `LoginPage.js` Private Relay kullanıcı adı koruması, `syncService.js` + `ProfileView.js` Apple Guideline 5.1.1(v) tam yeniden doğrulamalı hesap silme + çevrimdışı/CSPRNG koruması, `SceneDelegate.swift` swipe-dismiss + cihaz dili yerelleştirme); global **İngilizce (EN) varsayılan + tam Türkçe (TR)** desteği (tüm bileşenler, veri katmanı, küresel harita kadrajı, global sanal pasaport, USD/TRY bütçe, `InfoPlist.strings` EN/TR, `index.html`/`manifest.json`/`privacy.html`); profesyonel EN-US + TR-TR mağaza vitrini (`store-metadata.json`, 6 formatta iPhone/iPad/Android/Tablet/Feature Graphic görsel üretici, `deploy-stores.mjs sync-listings` komutu, 32/32 test + güvenlik TEMİZ + HQ `gonder` & `gezgin-20261205132350`).
- 2026-11-25: Gezgin Sürüm 3.2 (vc 19 / iOS 3.2) tüm mağazalara gönderildi ve Apple App Store (Build 68), Google Play (vc 19) ve Huawei AppGallery (vc 19) dahil 3 mağazada YAYINA girdi.
- 2026-11-24: Sürüm 3.0'daki kayıt olma ve mobil buton tepkisizliği sorunları kökten onarıldı (`firebase.js` Capacitor native `initializeAuth` + `persistentSingleTabManager` donma onarımı; `LoginPage.js` inline hata kutusu, kompakt avatar seçici, `withTimeout`; `AndroidManifest.xml` `adjustResize`; 23/23 test + 6/6 mobil E2E + güvenlik TEMİZ).
- 2026-11-24: 7 ileri seviye güvenlik kalkanı uygulandı (`api/feedback.js`, `LoginPage.js`, `storage.js`, `WorldMapView.js`, `syncService.js`, `notificationSystem.js`, `vercel.json`, `AndroidManifest.xml`, `firestore.rules`; 19/19 test PASS).
- 2026-11-23: Gezgin Sürüm 3.1 (vc 18) Android paketleri derlendi ve Google Play + Huawei AppGallery'ye yüklendi; Genel Müdürlük portföyü güncellendi; iOS 3.1 GitHub Actions derlemesi tetiklendi.
- 2026-11-23: Tablet ve katlanabilir ekranlar için %100 dikey/yatay responsive uyum sağlandı (9/9 tablet E2E PASS).
- 2026-11-23: 360° Denetimdeki tüm bulgular onarıldı (19/19 test + 6/6 E2E PASS).
- 2026-11-21: Canlı web ve mobil uygulama 4 uzman ajan + 35+ Puppeteer E2E senaryosu ile denetlendi.
