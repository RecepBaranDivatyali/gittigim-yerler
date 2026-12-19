# Proje Durumu (STATE)

## Özet
- Uygulama: **Roamo: Travel Scratch Map / Seyahat Haritası** *(eski ad: Gezgin, paket: `com.gittigimyerler.app`)*
- Google Play: Sürüm **3.7 (`Roamo`, vc 24)** 🟢 **Yayında (`completed`)** — **ana dil `en-US`**, Harita-Öncelikli açılış, temiz Analytics ekran adları, mağaza kaynağı (`install_source`) takibi ve EN+TR v3.7 notları canlıda!
- Apple App Store: Sürüm **3.7 (`Roamo`, Derleme 77)** 🟡 **İnceleme Bekliyor (`WAITING_FOR_REVIEW`)** — **ana dil `en-US`**, Harita-Öncelikli açılış, IDFA/ATT-siz Analytics (`AnalyticsWithoutAdIdSupport`), Export Compliance (`false`), EN+TR v3.7 metinler ve 30 görselle gönderildi (önceki **3.6 (Derleme 75)** yayında) 🍏
- Huawei AppGallery: Sürüm **3.7 (`Roamo`, Kod 24)** 🟡 **İncelemede (`State: 5`)** — **ana dil `en-US`**, HMS-only Analytics yedeği + `install_source`, Harita-Öncelikli açılış, EN+TR v3.7 notları ve imzalı 23.24 MB APK incelemeye gönderildi (yayındaki önceki sürüm `3.2`) 🌸
- Otomasyon: 3 Mağaza (`Apple + Google Play + Huawei`) canlı durum (`npm run stores:status`), vitrin senkronizasyonu (`npm run stores:sync-listings`), görsel üretici (`npm run stores:screenshots`), tek komutla imzalama ve canlı Firestore kural yayını (`npm run firebase:deploy-rules`) aktif
- Web: gittigim-yerler.vercel.app (main'den otomatik yayında, global EN varsayılan, Roamo v3.7)

## Aktif Görev
AKTIF_GOREV: yok
SOHBET_ROLU: yok

## Sohbetler Arası Devir (Kaldığımız Yerler)
- **Geliştirici:** **Web ilk 5 saniye deneyimi** iyileştirildi (Web'de haritayı kilitleyen tam ekran gizlilik/tanıtım duvarları yerine altta hafif `.web-privacy-bar` ve üstte otomatik kapanan `.web-welcome-hint` + `⚡ Quick Pick` ipucu; Native Android/Huawei/iOS tam ekran gizlilik onayı %100 korundu; 55/55 test + Puppeteer masaüstü/mobil göz kontrolü + `cap sync android` PASS). Web (`main`) otomatik yayına gitti; mobil mağaza paketinde acil yeni derleme gerekmez (yalnız Web davranışını etkiler).
- **Pazarlama:** **Roamo Episode 1 (EN & TR)** ve **Canlı Analitik Üçlüsü (Akhisar · Ankara · Dublin — TR & EN)** 6 Imoley Studio hesabında yayında 🟢. Sıradaki: ilk izlenme/dönüşüm takibi ve rakip yorum & ASO boşluk analizi (`BACKLOG.md`).
- **Yayınlayıcı:** **Roamo v3.7 (Android vc 24 / iOS Derleme 77)** 3 platformun tamamına çıkarıldı! Google Play **v3.7 (vc 24)** yayında 🟢, Apple App Store **v3.7 (Derleme 77)** inceleme bekliyor 🟡, Huawei AppGallery **v3.7 (Kod 24)** incelemede 🟡, Web yayında 🟢 ve Genel Müdürlük portföyü (`hq.mjs gonder`, 23.2 MB APK) güncel!

## Bilinen Sorunlar
- Bilinen açık sorun yok. (Apple 3.7 ve Huawei 3.7 inceleme sırasında).

## Son Değişiklikler
- 2026-12-20 (Geliştirici): **Web ilk 5 saniye deneyimi engellemesiz hâle getirildi:** Web'de haritayı karartan tam ekran gizlilik ve 3 adımlı tanıtım pencereleri yerine altta kompakt `.web-privacy-bar` (`PrivacyConsentModal.js`, `data-variant="web-bar"`) ve üstte ilk ülke tıklamasında kendiliğinden kapanan `.web-welcome-hint` + `⚡ Quick Pick` hapı (`OnboardingTour.js`, `main.css`) eklendi; Native Android/Huawei/iOS tam ekran gizlilik onayı ve turu mağaza kuralları (Huawei Rule 7.5) için %100 korundu (55/55 test + Puppeteer 1280×800 & 390×844 sıfır çakışma + `cap sync android` PASS).
- 2026-12-16 (Yayınlayıcı): **Roamo v3.7 (Android vc 24 / iOS 3.7 Derleme 77) 3 platformun tamamına çıkarıldı:** `build.gradle` (`vc 24`, `3.7`), `deploy-ios.yml` (`3.7`) ve `store-metadata.json` (v3.7 EN+TR platforma özel sürüm notları) güncellendi; 54/54 test PASS; imzalı Android **v3.7** AAB (22.97 MB) + APK (23.24 MB) derlenip **Google Play Production**'a doğrudan yayınlandı (`completed`) ve **Huawei AppGallery** incelemesine gönderildi (`State: 5`); macOS CI `#49662376422` (5m29s) **Build 77**'yi yükledi, `VALID` olunca Export Compliance (`false`) + EN/TR v3.7 taslağıyla **Apple App Store incelemesine gönderildi (`WAITING_FOR_REVIEW`)**; Genel Müdürlük portföyü (`hq.mjs gonder`) 3.7 APK ile güncellendi.
- 2026-12-16 (Geliştirici): **Huawei AppGallery & mağaza kaynağı (`install_source`) Analytics takibi + HMS fallback eklendi:** `MainActivity.java` içine sıfır yeni izinle `getInstallEnvironmentJson()` (`com.huawei.appmarket` → `huawei_appgallery`, `com.android.vending` → `google_play`, `direct_apk` vb. + `GoogleApiAvailability` GMS tespiti) eklendi; `analyticsService.js` içine tek-kanal `activeChannel` ile GMS-siz Huawei (HMS-only) cihazlar için otomatik Web HTTPS Analytics fallback'i, `install_source` / `android_services` kullanıcı özellikleri ve oturum başı `store_session_*` olayları eklendi (54/54 test + `assembleDebug` + `guvenlikci` TEMİZ + `cap sync android` PASS).
- 2026-12-16 (Geliştirici): **Harita-Öncelikli (Map-First) açılış & anlaşılır Analytics ekran adları tamamlandı:** İlk açılıştaki zorunlu giriş duvarı kaldırılıp canlı haritaya doğrudan misafir açılışı, 2+ yer işaretleyenlere `.guest-backup-nudge` kartı, tam hesap izolasyonu ve insan-okunur ekran adları eklendi (51/51 test + `guvenlikci` TEMİZ + Puppeteer + `cap sync android` PASS).
- 2026-12-15 (Pazarlama): **Roamo Canlı Analitik (Akhisar · Ankara · Dublin) kısa tanıtım videoları üretildi:** 1080p dikey TR ve EN final videoları (`pazarlama-ciktilari/`) hazırlandı.
- 2026-12-15 (Yayınlayıcı): **Roamo v3.6 (Android vc 23 / iOS 3.6 Derleme 75) 3 platformun tamamına çıkarıldı:** Google Play Production (`completed`), Apple App Store (`READY_FOR_SALE`), Huawei AppGallery (`State: 5`) ve Genel Müdürlük portföyü güncellendi.
- 2026-12-15 (Geliştirici): iPhone Dynamic Island / çentik (`safe-area-inset-top`) koruması tüm harita üst şeritlerine ve modallara eklendi (47/47 test + CDP simülasyonu PASS).
- 2026-12-15 (Geliştirici): Sanal Pasaport modalı masaüstü/tablet/mobil için tam ortalandı ve Filistin (`PS`) harita etiketinin `zoom >= 3.8` bölgesel görünümde Ürdün ile çakışmadan görünmesi onarıldı (47/47 test PASS).
- 2026-12-13 (Yayınlayıcı): **Roamo v3.5 (Android vc 22 / iOS 3.5 Derleme 74) yayını tamamlandı:** Google Play Production (`completed`) + Apple App Store (`READY_FOR_SALE`) + Genel Müdürlük portföyü güncellendi.
- 2026-12-13 (Geliştirici): **Web + Android + iOS (IDFA/ATT/AD_ID-siz) Firebase Analytics kuruldu:** `AnalyticsWithoutAdIdSupport` + `AD_ID`-siz manifest + `analyticsService.js` + dürüst gizlilik metinleri (47/47 test + `guvenlikci` TEMİZ).
