# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] `[Yayınlayıcı]` **Huawei AppGallery v3.7 (Kod 24) Yüklemesi:** İncelemedeki 3.6 onaylandığında (veya kullanıcı Huawei panelinden `Cancel release` yaptığında) hazır imzalı **3.7 APK**'yı (`node scripts/deploy-stores.mjs deploy-huawei`) yükle *(Huawei'ye özel `install_source` + HMS Analytics yedeği v3.7 içinde)*.
- [ ] `[Kullanıcı / Mağaza Paneli]` **Firebase Analytics Gizlilik Beyanı Teyidi:** App Store Connect **App Privacy** (`Usage Data → Product Interaction`, Purpose: `Analytics`, Tracking: `No`, Linked to User: `No`) ve Google Play Console **Data Safety** (`App activity → App interactions`, Purpose: `Analytics`, Advertising ID: `No`) kutucuklarını teyit et.
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] **Gerçek iPhone Testi:** Apple App Store'daki **3.7 (`Roamo`, Derleme 77)** onaylanıp yayına girdikten sonra gerçek iPhone'da doğrudan harita açılışını, misafir yedekleme kartını ve Apple ile Giriş + hesap silme akışını dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
