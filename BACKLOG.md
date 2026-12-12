# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] `[Yayınlayıcı]` **v3.5 Firebase Analytics Mağaza Yayını & Gizlilik Beyanı:** Yeni Web + Android + iOS (IDFA/ATT/AD_ID-siz) Firebase Analytics sürümünü bir sonraki güncellemede (v3.5) 3 mağazaya çıkarken App Store Connect **App Privacy** (Usage Data → Product Interaction / Analytics, Tracking = Hayır) ve Google Play **Data Safety** (App activity → App interactions / Analytics, Reklam Kimliği = Hayır) kutucuklarını teyit et; iOS CI derlemesinin (`deploy-ios.yml`) yeşil geçtiğini doğrula.
- [ ] `[Pazarlama]` **Imoley Studio 6 Hesapta Bölüm 1 Yayını:** Hazır `roamo-tiktok-en-final.mp4` ve `roamo-tiktok-tr-final.mp4` videolarını resmi 6 hesapta (`@imoleystudio` EN / `@imoleystudiotr` TR — YouTube Shorts, Instagram Reels, TikTok) paylaş ve 2. video serisini planla.
- [ ] **Gerçek iPhone Testi:** Apple App Store'daki **3.4 (`Roamo`, Derleme 71)** onaylanıp yayına girdikten sonra gerçek iPhone'da Apple ile Giriş + hesap silme akışını son kez dene.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
