# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- [ ] `[Geliştirici]` **Huawei AppGallery v3.7 Reddi (Kural 3.1 — EMUI 10.1/12.0 P30 Pro & P40 Pro) 3 Buton Onarımı:**
  1. `Profile > Camera > Download Poster (PNG)` → Android/Huawei WebView'da `<a download>` tepkisiz kalıyor ("Nothing happens"); yerli Android kaydet/paylaş köprüsü (`MainActivity.java` / `MediaStore` veya `FileProvider` ShareSheet) ile çalıştır.
  2. `Profile > Add Remaining to Wishlist` → Basınca tepkisiz kalıyor ve ülkeler istek listesine eklenmiyor; kök sebebi onar ve anlık görsel geri bildirim/yenileme sağla.
  3. `Profile > Settings > Export Backup (.json)` → Android/Huawei WebView'da `blob:`/`data:` indirme tepkisiz kalıyor; yerli dosya kaydet/paylaş köprüsü ile çalıştır.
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
