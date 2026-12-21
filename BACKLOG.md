# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- [ ] `[Yayınlayıcı / Kullanıcı]` **Huawei AppGallery 3 Buton Onarımı KODDA BİTTİ (`NativeFileBridge` + Wishlist düzeltmesi, `main`'de):** v3.8 derlenip Huawei'ye yeniden gönderilmeden önce gerçek bir Huawei (EMUI) telefonda `Download Poster (PNG)`, `Add Remaining to Wishlist` ve `Export Backup (.json)` butonlarını elle dene (Galeri → `Pictures/Roamo`, Dosyalar → `Downloads/Roamo`). Gönderirken inceleme notuna 3 butonun onarıldığını yaz.
- [ ] `[Geliştirici]` Veri kaybı onarımlarını canlıda gerçek test hesabıyla iki cihazda dene (mağaza derlemesinden önce zorunlu).
- [ ] `[Geliştirici / Kullanıcı]` Daha önce kendiliğinden yayınlanmış özel notları `community_reviews` içinde kontrol et ve temizle.
- [ ] `[Geliştirici]` Kalanlar: 500 kayıt / belge sınırı; eski uygulama sürümü silinenleri geri yazabilir. Diğer bulgular: yerel `inceleme/ONCELIK-LISTESI.md` (Sıra 2+).

## P1
- [ ] `[Yayınlayıcı]` **Roamo v3.8 Mağaza Yayını (R8 DEX Optimizasyonu + 2026 199 Ülke Vize & Gerçek Pasaport Kapakları + Ülkeye Özel Memleket Başarımları):** P0 doğrulaması ve Apple/Huawei v3.7 incelemeleri tamamlanınca `build.gradle` (`vc 25`, `3.8`) + `deploy-ios.yml` (`3.8`) sürümünü artırıp R8 karartmalı (`%92,1`) imzalı Android AAB/APK + iOS CI ile 3 mağazayı ve Genel Müdürlük (`hq.mjs gonder`) portföyünü güncelle.
- [ ] `[Kullanıcı / Mağaza Paneli]` **Firebase Analytics Gizlilik Beyanı Teyidi:** App Store Connect **App Privacy** (`Usage Data → Product Interaction`, Purpose: `Analytics`, Tracking: `No`, Linked to User: `No`) ve Google Play Console **Data Safety** (`App activity → App interactions`, Purpose: `Analytics`, Advertising ID: `No`) kutucuklarını teyit et.
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] **Gerçek iPhone Testi:** Apple App Store'daki **3.7 (`Roamo`, Derleme 77)** onaylanıp yayına girdikten sonra gerçek iPhone'da doğrudan harita açılışını, misafir yedekleme kartını ve Apple ile Giriş + hesap silme akışını dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
