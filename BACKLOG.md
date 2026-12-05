# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] Apple App Store: Hazır olan **3.3 (Derleme 69)** taslağını incelemeye gönder; onaylanıp yayına girdikten sonra `npm run stores:sync-listings -- --store=apple --skip-images` çalıştırarak Apple ana dilini (`primaryLocale`) **`en-US`** yap ve gerçek iPhone'da Apple ile Giriş + hesap silme akışını test et.
- [ ] Huawei AppGallery: v3.3 incelemesi onaylandıktan sonra `npm run stores:sync-listings -- --store=huawei` çalıştırarak Huawei ana dilini (`defaultLang`) **`en-US`** + EN/TR vitrini uygula.

## P2
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
