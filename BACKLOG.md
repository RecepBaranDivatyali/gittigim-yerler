# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] Firebase Firestore: Güncellenmiş `firestore.rules` kurallarını canlı `gezgin-app-c269d` projesine yayınla (`npx -y firebase-tools@latest login` → `npx -y firebase-tools@latest deploy --only firestore:rules` veya Firebase Console → Firestore → Rules → Publish).
- [ ] Güvenlik (Vercel/Telegram): `api/feedback.js` içindeki yedek `TELEGRAM_BOT_TOKEN` ve `TELEGRAM_CHAT_ID` değerlerini Vercel Environment Variables'a taşı, BotFather üzerinden token'ı yenile ve kod içi fallback'i kaldır.
- [ ] Apple App Store: İncelemedeki **3.3 (Derleme 69)** onaylanıp yayına girdikten sonra `npm run stores:sync-listings -- --store=apple --skip-images` çalıştırarak Apple ana dilini (`primaryLocale`) **`en-US`** yap ve gerçek iPhone'da Apple ile Giriş + hesap silme akışını test et.
- [ ] Huawei AppGallery: v3.3 incelemesi onaylandıktan sonra `npm run stores:sync-listings -- --store=huawei` çalıştırarak Huawei ana dilini (`defaultLang`) **`en-US`** + EN/TR vitrini uygula.

## P2
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
