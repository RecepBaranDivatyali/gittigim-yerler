# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- [ ] `[Geliştirici]` Veri kaybı onarımlarını canlıda gerçek test hesabıyla iki cihazda dene.
- [ ] `[Geliştirici / Kullanıcı]` Daha önce kendiliğinden yayınlanmış özel notları `community_reviews` içinde kontrol et ve temizle.
- [ ] `[Geliştirici]` Kalanlar: 500 kayıt / belge sınırı; eski uygulama sürümü silinenleri geri yazabilir. Diğer bulgular: yerel `inceleme/ONCELIK-LISTESI.md` (Sıra 2+).

## P1
- [ ] `[Kullanıcı / Mağaza Paneli]` **Firebase Analytics Gizlilik Beyanı Teyidi:** App Store Connect **App Privacy** (`Usage Data → Product Interaction`, Purpose: `Analytics`, Tracking: `No`, Linked to User: `No`) ve Google Play Console **Data Safety** (`App activity → App interactions`, Purpose: `Analytics`, Advertising ID: `No`) kutucuklarını teyit et.
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] `[Pazarlama]` **Genel Müdürlük & Mağaza Metin Güncellemesi:** `proje.json` ve ASO açıklamalarında **6 sanatsal harita çizim stili + temaya göre değişen dinamik uygulama logosu + 199 ülke küresel vize haritası + ülkeye özel Memleket başarımları** özelliklerini öne çıkar (eski `Tr / Global` ifadesini küresel kapsama güncelle).
- [ ] `[Yayınlayıcı]` **Huawei AppGallery v3.9 Takibi:** Huawei `3.8 (vc 25)` incelemesi (`State: 5`) sonuçlandıktan sonra hazır imzalı **v3.9 (`vc 26`)** APK paketini (`24.63 MB`) Huawei AppGallery'ye yükle ve EN+TR sürüm notlarını senkronize et.
- [ ] **Gerçek Cihaz Testi:** **Roamo v3.9** (Google Play `vc 26`, Apple `Build 81` onay sonrası) ve Huawei v3.8/v3.9 yayına girdikten sonra gerçek cihazda **6 sanatsal harita çizim temasını**, **dinamik uygulama ikonu değişimini** (Android/iOS), `Download Poster (PNG)`, `Add Remaining to Wishlist`, `Export Backup (.json)`, yeni Pasaport Seçici ve Memleket başarımlarını dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
