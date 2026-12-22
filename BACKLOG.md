# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- [ ] `[Geliştirici]` Veri kaybı onarımlarını canlıda gerçek test hesabıyla iki cihazda dene.
- [ ] `[Geliştirici / Kullanıcı]` Daha önce kendiliğinden yayınlanmış özel notları `community_reviews` içinde kontrol et ve temizle.
- [ ] `[Geliştirici]` Kalanlar: eski uygulama sürümü silinenleri geri yazabilir. Diğer bulgular: yerel `inceleme/ONCELIK-LISTESI.md` (Sıra 2+).

## P1
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] `[Pazarlama]` **Genel Müdürlük & Mağaza Metin Güncellemesi:** `proje.json` ve ASO açıklamalarında **6 sanatsal harita çizim stili + temaya göre değişen dinamik uygulama logosu + 199 ülke küresel vize haritası + ülkeye özel Memleket başarımları** özelliklerini öne çıkar (eski `Tr / Global` ifadesini küresel kapsama güncelle).
- [ ] `[Yayınlayıcı]` **Huawei AppGallery v3.10 Takibi:** Huawei `3.8 (vc 25)` incelemesi (`State: 5`) sonuçlandıktan sonra hazır imzalı **v3.10 (`vc 27`)** APK paketini (`23.46 MB`) Huawei AppGallery'ye yükle ve EN+TR sürüm notlarını senkronize et.
- [ ] **Gerçek Cihaz Testi:** **Roamo v3.10** (Google Play `vc 27`, Apple `Build 82` onay sonrası) ve Huawei v3.8/v3.10 yayına girdikten sonra gerçek cihazda **241 ülke cep rehberini**, **9:16 dikey hikâye kartı dışa aktarımını**, **çoklu para birimli cüzdanı**, **6 sanatsal harita çizim temasını**, **dinamik uygulama ikonu değişimini** (Android/iOS), `Download Poster (PNG)`, `Add Remaining to Wishlist`, `Export Backup (.json)`, yeni Pasaport Seçici ve Memleket başarımlarını dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
