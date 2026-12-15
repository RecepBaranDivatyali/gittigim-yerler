# Proje Durumu (STATE)

## Özet
- Uygulama: **Roamo: Travel Scratch Map / Seyahat Haritası** *(eski ad: Gezgin, paket: `com.gittigimyerler.app`)*
- Google Play: Sürüm **3.6 (`Roamo`, vc 23)** 🟢 **Yayında (`completed`)** — **ana dil `en-US`**, EN+TR sürüm notları, Firebase Analytics (AD_ID-siz), iPhone/mobil safe-area & pasaport/Filistin harita düzeltmeleri canlıda!
- Apple App Store: Sürüm **3.6 (`Roamo`, Derleme 75)** 🟡 **İnceleme Bekliyor (`WAITING_FOR_REVIEW`)** — **ana dil `en-US`**, Dynamic Island/çentik safe-area koruması, IDFA/ATT-siz Firebase Analytics (`AnalyticsWithoutAdIdSupport`), Export Compliance (`false`), EN+TR metinler ve 30 görselle gönderildi (önceki **3.5 (Derleme 74)** yayında) 🍏
- Huawei AppGallery: Sürüm **3.6 (`Roamo`, Kod 23)** 🟡 **İncelemede (`State: 5`)** — **ana dil `en-US`**, EN+TR v3.6 sürüm notları ve imzalı 23.24 MB APK yüklendi ve incelemeye gönderildi (yayındaki önceki sürüm `3.2`) 🌸
- Otomasyon: 3 Mağaza (`Apple + Google Play + Huawei`) canlı durum (`npm run stores:status`), vitrin senkronizasyonu (`npm run stores:sync-listings`), görsel üretici (`npm run stores:screenshots`), tek komutla imzalama ve canlı Firestore kural yayını (`npm run firebase:deploy-rules`) aktif
- Web: gittigim-yerler.vercel.app (main'den otomatik yayında, global EN varsayılan, Roamo v3.6)

## Aktif Görev
AKTIF_GOREV: yok
SOHBET_ROLU: yok

## Sohbetler Arası Devir (Kaldığımız Yerler)
- **Geliştirici:** Dynamic Island/çentik safe-area koruması, Sanal Pasaport tam ortalama ve Filistin (`PS`) düşük zoom etiketi düzeltmeleri v3.6 ile 3 mağazaya çıktı (47/47 test PASS). Açık geliştirme görevi yok.
- **Pazarlama:** **Roamo Episode 1 (EN)** 3 global platformda (`@imoleystudio`) yayında 🟢; **Bölüm 1 (TR)** (`@imoleystudiotr`) prime time paylaşımı ve rakip yorum & ASO boşluk analizi bekliyor (`BACKLOG.md`).
- **Yayınlayıcı:** **Roamo v3.6 (Android vc 23 / iOS Derleme 75)** 3 platformun tamamına çıkarıldı! Google Play **v3.6 (vc 23)** yayında 🟢, Huawei AppGallery **v3.6 (Kod 23)** incelemede 🟡, Apple App Store **v3.6 (Derleme 75)** inceleme bekliyor 🟡, Web yayında 🟢 ve Genel Müdürlük portföyü (`hq.mjs gonder`, 23.2 MB APK) güncel!

## Bilinen Sorunlar
- Bilinen açık sorun yok. (Apple 3.6 ve Huawei 3.6 inceleme sırasında).

## Son Değişiklikler
- 2026-12-15 (Yayınlayıcı): **Roamo v3.6 (Android vc 23 / iOS 3.6 Derleme 75) 3 platformun tamamına çıkarıldı:** `build.gradle` (`vc 23`, `3.6`), `deploy-ios.yml` (`3.6`) ve `store-metadata.json` (v3.6 EN+TR sürüm notları) güncellendi; 47/47 test PASS; imzalı Android **v3.6** AAB (22.97 MB) + APK (23.24 MB) derlenip **Google Play Production**'a yayınlandı (`completed`) ve **Huawei AppGallery** incelemesine gönderildi (`State: 5`); macOS CI `#49562780784` (5m39s) **Build 75**'i yükledi, `VALID` olunca Export Compliance (`false`) + EN/TR v3.6 taslağıyla **Apple App Store incelemesine gönderildi (`WAITING_FOR_REVIEW`)**; Genel Müdürlük portföyü (`hq.mjs gonder`) 3.6 APK ile güncellendi.
- 2026-12-15 (Geliştirici): iPhone Dynamic Island / çentik (`safe-area-inset-top`) koruması tüm harita üst şeritlerine ve modallara eklendi (`.visa-mode-banner` `calc(env(safe-area-inset-top, 0px) + 10px/12px)`, `.btn-exit-visa-mode` 36px dokunma hedefi, `.map-active-mode-badge`, üst yüzen harita butonları ve 10 modal overlay/dialog; iPhone 15 Pro & 16 Pro Max 59px CDP simülasyonu + 47/47 test + `cap sync android` PASS).
- 2026-12-15 (Geliştirici): Sanal Pasaport modalı masaüstü/tablet/mobil için tam ortalandı (`.passport-modal-body` sarmalayıcısı + `min(540px, 94vw)` + `margin-inline: auto` + kısa ekran kaydırması + MRZ `clamp()`; 4 ekranda 0px simetri Puppeteer doğrulamalı) ve Filistin (`PS`) harita etiketinin `zoom >= 3.8` bölgesel görünümde Ürdün (`[30.6, 37.2]`) ile çakışmadan görünmesi onarılıp Puppeteer ile doğrulandı (`ProfileView.js`, `main.css`, `WorldMapView.js`; 47/47 test + `cap sync android` PASS).
- 2026-12-13 (Yayınlayıcı): **Roamo v3.5 (Android vc 22 / iOS 3.5 Derleme 74) yayını tamamlandı:** Google Play Production (`completed`) + Apple App Store (`READY_FOR_SALE`) + Genel Müdürlük portföyü güncellendi.
- 2026-12-13 (Geliştirici): **Web + Android + iOS (IDFA/ATT/AD_ID-siz) Firebase Analytics kuruldu:** `google-services.json` ve `GoogleService-Info.plist` `.gitignore` korumasıyla yerlerine alınıp `IOS_GOOGLE_SERVICE_INFO_PLIST_BASE64` GitHub Actions sırrı eklendi; `@capacitor-firebase/analytics@8.7.0` iOS'ta `AnalyticsWithoutAdIdSupport` SPM trait + `-ObjC` + reklamsız `Info.plist` (ATT izinsiz), Android'de `AD_ID` + `ACCESS_ADSERVICES_*` kaldırılmış manifest ile yapılandırıldı; `analyticsService.js`, dürüst gizlilik metinleri eklendi (47/47 test + `guvenlikci` TEMİZ).
- 2026-12-07 (Yayınlayıcı): **3 mağazanın tamamında Roamo v3.4 + `en-US` ana dil tamamlandı:** Huawei AppGallery v3.4 (`defaultLang: en-US`, EN/TR Roamo vitrini + 10 ekran görüntüsü), Google Play v3.4 (`en-US` + 20 görsel) ve Apple App Store v3.4 (`primaryLocale: en-US` + 30 görsel).
- 2026-12-07 (Geliştirici): **v3.4 Global (`Roamo` — EN varsayılan + TR) tamamlandı:** Telegram/geri bildirim butonu ve `api/feedback.js` kaldırıldı, 4 geri bildirim başarımı **Legacy / Hatıra** yapıldı, uygulama markası **Roamo** oldu, `firestore.rules` canlıya yayınlandı (39/39 test + `guvenlikci` TEMİZ).
- 2026-12-06 (Pazarlama): `store-metadata.json` "Ücretsiz Başla / Free to Start" diline güncellendi; TR & EN "Vibe Coding Günlüğü" final TikTok/Reels videoları (`pazarlama-ciktilari/`) üretildi.
- 2026-12-06: Firestore güvenlik kuralları (`firestore.rules`) ve istemci/API akışları kırmızı takım denetimiyle baştan sona sıkılaştırıldı (41/41 test + `guvenlikci` TEMİZ).
- 2026-12-05: 3 mağaza EN-US + TR-TR vitrini canlıya uygulandı ve Sürüm 3.3 (Apple girişi & hesap silme yeniden doğrulama, global EN varsayılan) yayınlandı.
