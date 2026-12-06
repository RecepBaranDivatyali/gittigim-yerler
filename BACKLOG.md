# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] **Yayınlayıcı — Android v3.4 (`Roamo`) Yayını:** Genel Müdürlük sohbetinde `onay gezgin-20261206234025` onayını ver (Google Play v3.4 AAB + Huawei v3.4 APK).
- [ ] **Yayınlayıcı — Apple App Store v3.4 (`Roamo`) İncelemeye Gönderim:** GitHub Actions iOS 3.4 derlemesi App Store Connect'e düştüğünde hazır olan `3.4` taslağına bağlayıp incelemeye gönder; ardından gerçek iPhone'da Apple ile Giriş + hesap silme akışını test et.
- [ ] **Yayınlayıcı — Huawei AppGallery Ana Dil & Roamo Vitrini:** Huawei v3.3 incelemesi onaylandıktan sonra `npm run stores:sync-listings -- --store=huawei` ile `defaultLang: en-US` + Roamo EN/TR vitrinini uygula.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
