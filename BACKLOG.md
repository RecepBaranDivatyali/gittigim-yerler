# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] `[Yayınlayıcı]` **v3.6 (vc 23) Hızlı UX & iPhone Düzeltme Yayını:** Gerçek iPhone kullanıcısının bildirdiği `🛂` Vize Modu Dynamic Island çentik onarımı + Sanal Pasaport merkezleme + Filistin (`PS`) düşük zoom etiketi iyileştirmelerini 3 mağazaya (Apple App Store, Google Play, Huawei AppGallery) + Genel Müdürlük'e çık.
- [ ] `[Yayınlayıcı]` **Huawei AppGallery v3.5 (Kod 22) Yüklemesi:** İncelemedeki 3.4 onaylandığında (veya kullanıcı panelden `Cancel release` yaptığında) hazır imzalı 3.5 APK'yı (`node scripts/deploy-stores.mjs deploy-huawei`) yükle.
- [ ] `[Kullanıcı / Mağaza Paneli]` **v3.5 Firebase Analytics Gizlilik Beyanı Teyidi:** App Store Connect **App Privacy** (`Usage Data → Product Interaction`, Purpose: `Analytics`, Tracking: `No`, Linked to User: `No`) ve Google Play Console **Data Safety** (`App activity → App interactions`, Purpose: `Analytics`, Advertising ID: `No`) kutucuklarını teyit et.
- [ ] `[Pazarlama]` **Imoley Studio 6 Hesapta Bölüm 1 Yayını:** Hazır `roamo-tiktok-en-final.mp4` ve `roamo-tiktok-tr-final.mp4` videolarını resmi 6 hesapta (`@imoleystudio` EN / `@imoleystudiotr` TR — YouTube Shorts, Instagram Reels, TikTok) paylaş ve 2. video serisini planla.
- [ ] `[Pazarlama]` **Rakip Yorum & ASO Boşluk Analizi (İlk Tur):** *Countries Been*, *Been*, *Skratch* gibi rakiplerin son olumsuz mağaza yorumlarını tarayıp (özellikle *Countries Been*'deki veri kaybı şikayetleri), Roamo'nun mevcut **"Optional Cloud Sync / İsteğe Bağlı Bulut Yedekleme"** ve diğer güçlü yanlarını kısa açıklamaya (`store-metadata.json`, ≤80 krk) ve 1. ekran görüntüsüne taşıyacak A/B test önerisini hazırla.
- [ ] **Gerçek iPhone Testi:** Apple App Store'daki **3.5 (`Roamo`, Derleme 74)** onaylanıp yayına girdikten sonra gerçek iPhone'da Apple ile Giriş + hesap silme akışını ve Firebase Analytics DebugView'ı dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
