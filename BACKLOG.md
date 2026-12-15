# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] `[Yayınlayıcı]` **Roamo v3.7 Mağaza Yayını (Harita-Öncelikli Açılış + Temiz Ekran Adları + Huawei AppGallery Analytics):** Huawei v3.6 incelemesi tamamlanınca (Google Play 🟢, Apple 🟢, Web 🟢 yayında) `build.gradle` (`vc 24`, `3.7`) + `deploy-ios.yml` (`3.7`) sürümünü artırıp imzalı Android AAB/APK + iOS CI ile 3 mağazayı ve Genel Müdürlük (`hq.mjs gonder`) portföyünü güncelle.
- [ ] `[Kullanıcı / Mağaza Paneli]` **Firebase Analytics Gizlilik Beyanı Teyidi:** App Store Connect **App Privacy** (`Usage Data → Product Interaction`, Purpose: `Analytics`, Tracking: `No`, Linked to User: `No`) ve Google Play Console **Data Safety** (`App activity → App interactions`, Purpose: `Analytics`, Advertising ID: `No`) kutucuklarını teyit et.
- [ ] `[Pazarlama]` **Imoley Studio 6 Hesapta Bölüm 1 Yayını:** Hazır `roamo-tiktok-tr-final.mp4` videosunu `@imoleystudiotr` TR hesaplarında (YouTube Shorts, Instagram Reels, TikTok) paylaş ve 2. video serisini planla *(EN `@imoleystudio` 3 platformda yayında 🟢)*.
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] **Gerçek iPhone Testi:** Apple App Store'daki **3.6 (`Roamo`, Derleme 75)** onaylanıp yayına girdikten sonra gerçek iPhone'da Vize Modu çentik boşluğunu, Apple ile Giriş + hesap silme akışını ve Firebase Analytics'i dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
