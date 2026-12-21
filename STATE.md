# Proje Durumu (STATE)

## Özet
- Uygulama: **Roamo: Travel Scratch Map / Seyahat Haritası** *(eski ad: Gezgin, paket: `com.gittigimyerler.app`)*
- Google Play: Sürüm **3.8 (`Roamo`, vc 25)** 🟢 **Yayında (`completed`)** — **ana dil `en-US`**, R8 optimizasyonlu (20.87 MB AAB), 199 ülke 2026 vize matrisi & gerçek pasaport kapakları, 190+ ülke Memleket başarımları, gizlilik/veri güvenliği onarımları ve yerli Android dışa aktarım (`NativeFileBridge`) canlıda!
- Apple App Store: Sürüm **3.8 (`Roamo`, Derleme 78)** 🟡 **İnceleme Bekliyor (`WAITING_FOR_REVIEW`)** — **ana dil `en-US`**, Export Compliance (`false`), EN+TR v3.8 notları ve 30 görselle gönderildi (önceki **3.7 (Derleme 77)** yayında) 🍏
- Huawei AppGallery: Sürüm **3.8 (`Roamo`, Kod 25)** 🟡 **İncelemede (`State: 5`)** — **ana dil `en-US`**, onarılan 3 buton (`Download Poster`, `Add Remaining to Wishlist`, `Export Backup` — `NativeFileBridge`), EN+TR v3.8 notları ve 19.99 MB R8 imzalı APK incelemeye gönderildi (yayındaki önceki sürüm `3.2`) 🌸
- Otomasyon: 3 Mağaza (`Apple + Google Play + Huawei`) canlı durum (`npm run stores:status`), vitrin senkronizasyonu (`npm run stores:sync-listings`), görsel üretici (`npm run stores:screenshots`), tek komutla imzalama ve canlı Firestore kural yayını (`npm run firebase:deploy-rules`) aktif
- Web: gittigim-yerler.vercel.app (main'den otomatik yayında, global EN varsayılan, Roamo v3.8)

## Aktif Görev
AKTIF_GOREV: yok
SOHBET_ROLU: yok

## Sohbetler Arası Devir (Kaldığımız Yerler)
- **Geliştirici:** **Öncelik 1 güvenlik & vize paketi** (`@capacitor/android`/`core`/`cli` `8.5.2` → `GHSA-rvm3-566m-v7fv` kapatıldı, `getActiveVisas()` `validFrom` kontrolü, `AT`/`AU` vize çakışma düzeltmesi ve posterlerde `roamo.app` → `gittigim-yerler.vercel.app`) tamamlandı (103/103 test + `cap sync android` + `assembleDebug` PASS). Web (`main`) güncellendi; mağazalara v3.9 ile çıkılabilir. Kalan teknik maddeler `BACKLOG.md` P0'da (iki cihazlı canlı hesap doğrulaması, eski `community_reviews` temizliği, 500 kayıt sınırı).
- **Pazarlama:** **Roamo Episode 1 (EN & TR)**, **Canlı Analitik Üçlüsü (TR & EN)** ve **Roamo 1. Hafta Gerçek Rakamlar** 6 Imoley Studio hesabında yayında 🟢. Sıradaki: rakip yorum & ASO boşluk analizi (`BACKLOG.md`).
- **Yayınlayıcı:** **Roamo v3.8 (Android vc 25 R8 / iOS Derleme 78)** 3 platformun tamamına çıkarıldı! Google Play **v3.8 (vc 25)** yayında 🟢, Huawei AppGallery **v3.8 (Kod 25)** incelemede 🟡, Apple App Store **v3.8 (Derleme 78)** inceleme bekliyor 🟡, Web yayında 🟢 ve Genel Müdürlük portföyü (`hq.mjs gonder`, 20.0 MB APK) güncel!

## Bilinen Sorunlar
- Bilinen açık sorun yok. (Apple 3.8 ve Huawei 3.8 inceleme sırasında).

## Son Değişiklikler
- 2026-12-21 (Geliştirici): **Öncelik 1 güvenlik & vize mantık onarımları:** `@capacitor/android`, `@capacitor/core` ve `@capacitor/cli` `8.5.2`'ye yükseltilerek kritik `GHSA-rvm3-566m-v7fv` açığı kapatıldı (`npm audit` temiz; Firebase 12 içi kırıcı olmayan `@grpc/grpc-js` bırakıldı); `storage.js` içinde `getActiveVisas()` artık gelecek tarihli (`validFrom`) vizeleri dışlıyor ve `getVisaCoverageForCountry()` `AT`/`AU` çakışmasını sınır güvenli eşleşmeyle (`matchesAlias`) engelliyor; `ProfileView.js` ve `StatsView.js` posterlerindeki `roamo.app` adresi `gittigim-yerler.vercel.app` yapıldı (`tests/visa-global.test.js` yeni test, 103/103 test + `cap sync android` + `assembleDebug` PASS).
- 2026-12-21 (Yayınlayıcı): **Roamo v3.8 (Android vc 25 R8 / iOS 3.8 Derleme 78) 3 platformun tamamına çıkarıldı:** `build.gradle` (`vc 25`, `3.8`), `deploy-ios.yml` (`3.8`) ve `store-metadata.json` (v3.8 EN+TR platforma özel sürüm notları) güncellendi; 102/102 test PASS; R8 karartmalı imzalı Android **v3.8** AAB (20.87 MB) + APK (19.99 MB) derlenip **Google Play Production**'a yayınlandı (`completed`) ve **Huawei AppGallery** incelemesine gönderildi (`State: 5`, 3 buton onarımı notlarıyla); macOS CI `#50873913119` (4m47s) **Build 78**'i yükledi, `VALID` olunca Export Compliance (`false`) + EN/TR v3.8 taslağıyla **Apple App Store incelemesine gönderildi (`WAITING_FOR_REVIEW`)**; Genel Müdürlük portföyü (`hq.mjs gonder`) 3.8 APK ile güncellendi.
- 2026-12-21 (Geliştirici): **Huawei AppGallery v3.7 reddi (Kural 3.1) 3 buton onarımı:** `Add Remaining to Wishlist` + hızlı ülke seçici `renderProfileTab`'a taşındı; `Download Poster`, Sanal Pasaport PNG, İstatistik kartı ve `Export Backup (.json)` için sıfır izinli Android `NativeFileBridge` + `nativeFileExport.js` + ProGuard `-keep` eklendi (102/102 test + `assembleDebug` + Puppeteer + `cap sync android` PASS).
- 2026-12-21 (Geliştirici): **Ülkeye göre akıllı Memleket/Homeland başarımları eklendi (Çin dahil 11 VIP + 187+ otomatik ülke):** `homelandAchievementsData.js`, `achievements.js`, `storage.js`, `medalDesigns.js` ve `ProfileView.js` güncellendi (97/97 test + 7 ülke Puppeteer + `cap sync android` PASS).
- 2026-12-21 (Geliştirici): **2025–2026 küresel vize doğrulaması & ülkeye özel gerçek pasaport simgesi/kapağı tamamlandı:** `globalVisaMatrix.json`, `worldVisaData.js`, `getPassportVisualMeta()` ve Vize Modu SVG bayrak/çakışma onarımları tamamlandı (87/87 test + 6 ülke Puppeteer PASS).
- 2026-12-21 (Pazarlama): **Roamo 1. Hafta Durum Raporu ve 1. Hafta Gerçek Rakamlar videoları (TR & EN)** üretildi (`pazarlama-ciktilari/`).
- 2026-12-21 (Geliştirici): **Android R8 kod küçültme & karartma etkinleştirildi (`%92,07`):** `build.gradle` `minifyEnabled true` + `shrinkResources true` ve `proguard-rules.pro` koruma kuralları eklendi (85/85 test PASS).
- 2026-12-20 (Geliştirici): **Gizlilik ve veri kaybı onarımları:** özel not/günlük artık kendiliğinden yayınlanmıyor, silme/çıkış/bulut eşitlemesi/yedekleme korumaları eklendi (84/84 test PASS).
- 2026-12-20 (Geliştirici): **199 ülke küresel pasaport vize matrisi & `PassportPickerModal.js` eklendi** (58/58 test PASS).
- 2026-12-20 (Geliştirici): **Web ilk 5 saniye deneyimi engellemesiz hâle getirildi** (`.web-privacy-bar`, `.web-welcome-hint`; native tam ekran onay korundu, 55/55 test PASS).
