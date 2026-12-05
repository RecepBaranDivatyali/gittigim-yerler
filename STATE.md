# Proje Durumu (STATE)

## Özet
- Uygulama: **Gezgin: Travel Scratch Map / Seyahat Haritası** (`com.gittigimyerler.app`)
- Canlı Sürüm (3 Mağaza): **3.2** — Apple App Store (`READY_FOR_SALE`, Derleme 68) 🍏, Google Play (`completed`, vc 19) 🟢, Huawei AppGallery (`State: 0`, vc 19) 🌸
- Hazır Yeni Sürüm: **3.3** (Android vc **20** imzalı AAB + APK hazır, HQ yayın talebi `gezgin-20261205132350`; iOS **3.3** GitHub Actions CI `main` push ile tetikleniyor)
- Dil & Global: Varsayılan **İngilizce (EN)** + tam **Türkçe (TR)** (cihaz dili otomatik algılama + Ayarlar/Giriş dil seçici; native `InfoPlist.strings` EN/TR; `store-metadata.json` + EN/TR vitrin görselleri & `stores:sync-listings` hazır)
- Otomasyon: 3 Mağaza (`Apple + Google Play + Huawei`) canlı durum (`npm run stores:status`), vitrin senkronizasyonu (`npm run stores:sync-listings`), görsel üretici (`npm run stores:screenshots`) ve tek komutla imzalama aktif
- Web: gittigim-yerler.vercel.app (main'den otomatik yayında, global EN varsayılan)

## Aktif Görev
AKTIF_GOREV: yok

## Bilinen Sorunlar
- Bilinen açık sorun yok. (Sürüm 3.3 Apple girişi, hesap silme yeniden doğrulama akışı, global EN/TR dil desteği ve çift dilli mağaza vitrin paketi güvenlik denetimi + 32/32 test + EN/TR Puppeteer E2E ile doğrulandı; gerçek iPhone'da Apple ile Giriş son testi 3.3 TestFlight/App Store sonrası önerilir).

## Son Değişiklikler
- 2026-12-05: Gezgin Sürüm **3.3** (Android vc 20 / iOS 3.3) hazırlandı: Apple ile Giriş denetimi & onarımı (`security.js` RFC 6234 pure-JS `sha256HexSync` iOS `capacitor://` yedeği, `LoginPage.js` Private Relay kullanıcı adı koruması, `syncService.js` + `ProfileView.js` Apple Guideline 5.1.1(v) tam yeniden doğrulamalı hesap silme + çevrimdışı/CSPRNG koruması, `SceneDelegate.swift` swipe-dismiss + cihaz dili yerelleştirme); global **İngilizce (EN) varsayılan + tam Türkçe (TR)** desteği (tüm bileşenler, veri katmanı, küresel harita kadrajı, global sanal pasaport, USD/TRY bütçe, `InfoPlist.strings` EN/TR, `index.html`/`manifest.json`/`privacy.html`); profesyonel EN-US + TR-TR mağaza vitrini (`store-metadata.json`, 6 formatta iPhone/iPad/Android/Tablet/Feature Graphic görsel üretici, `deploy-stores.mjs sync-listings` komutu, 32/32 test + güvenlik TEMİZ + HQ `gonder` & `gezgin-20261205132350`).
- 2026-11-25: Gezgin Sürüm 3.2 (vc 19 / iOS 3.2) tüm mağazalara gönderildi ve Apple App Store (Build 68), Google Play (vc 19) ve Huawei AppGallery (vc 19) dahil 3 mağazada YAYINA girdi.
- 2026-11-24: Sürüm 3.0'daki kayıt olma ve mobil buton tepkisizliği sorunları kökten onarıldı (`firebase.js` Capacitor native `initializeAuth` + `persistentSingleTabManager` donma onarımı; `LoginPage.js` inline hata kutusu, kompakt avatar seçici, `withTimeout`; `AndroidManifest.xml` `adjustResize`; 23/23 test + 6/6 mobil E2E + güvenlik TEMİZ).
- 2026-11-24: 7 ileri seviye güvenlik kalkanı uygulandı (`api/feedback.js`, `LoginPage.js`, `storage.js`, `WorldMapView.js`, `syncService.js`, `notificationSystem.js`, `vercel.json`, `AndroidManifest.xml`, `firestore.rules`; 19/19 test PASS).
- 2026-11-23: Gezgin Sürüm 3.1 (vc 18) Android paketleri derlendi ve Google Play + Huawei AppGallery'ye yüklendi; Genel Müdürlük portföyü güncellendi; iOS 3.1 GitHub Actions derlemesi tetiklendi.
- 2026-11-23: Tablet ve katlanabilir ekranlar için %100 dikey/yatay responsive uyum sağlandı (9/9 tablet E2E PASS).
- 2026-11-23: 360° Denetimdeki tüm bulgular onarıldı (19/19 test + 6/6 E2E PASS).
- 2026-11-21: Canlı web ve mobil uygulama 4 uzman ajan + 35+ Puppeteer E2E senaryosu ile denetlendi.
- 2026-11-19: Mobil önizleme telefon çerçevesi yalnızca yerel geliştirme ortamıyla sınırlandırıldı.
- 2026-11-17: Gezgin Sürüm 3.0 (iOS Derleme 66 + Android vc 17) 3 mağazanın tamamında resmi olarak YAYINDA!
