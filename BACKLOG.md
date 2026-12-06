# Yapılacaklar (BACKLOG)

Öncelik: **P0** acil/kırık · **P1** önemli · **P2** iyileştirme. Biten maddeyi `[x]` yapıp `STATE.md` → Son Değişiklikler'e taşı, sonra buradan sil.

## P0
- Şu an açık P0 görev yok.

## P1
- [ ] **Marka Değişikliği — Gezgin → Roamo (v3.4 Ortak İş):**
  - [x] **Geliştirici:** Uygulama içi görünen adlar (`Gezgin` → `Roamo`, EN varsayılan), telefon ana ekranı adı (`strings.xml`, `Info.plist`, `index.html`, `manifest.json`, `privacy.html`, `capacitor.config.json`) ve sanal pasaport başlıkları güncellendi (`com.gittigimyerler.app` sabit).
  - [ ] **Pazarlama:** `store-metadata.json` içindeki `googlePlay.tr-TR.shortDescription` 82 karakter (Google Play sınırı 80 — `npm test` yakaladı!) → ≤80 karaktere çek ve v3.3 incelemeleri bitince tüm EN/TR vitrin metinlerini **`Roamo: Travel Scratch Map`** / **`Roamo: Seyahat Haritası`** olarak güncelle.
  - [ ] **Yayınlayıcı:** v3.4 (`Roamo` + Telegram temizliği + 4 Legacy başarım) için yeni `Roamo` görsellerini üret (`stores:screenshots`), Android/iOS v3.4 derlemelerini al ve 3 mağaza + Genel Müdürlük (`hq.mjs`) vitrinlerini senkronla (Firestore kural yayını artık `npm run firebase:deploy-rules` ile otomatik hazır).
- [ ] **Yayınlayıcı'ya Devir (Pazarlama):** `store-metadata.json` içindeki "100% Free & Ad-Free / %100 Ücretsiz & Reklamsız" ifadeleri ilerideki gelir modeline (Freemium/Pro/Ödüllü Reklam) uyumlu olacak şekilde "Free to Start / Ücretsiz Başla" olarak güncellendi — bir sonraki mağaza senkronizasyonunda (`stores:screenshots` + `stores:sync-listings`) 3 mağazaya yansıtılacak.
- [ ] Apple App Store: İncelemedeki **3.3 (Derleme 69)** onaylanıp yayına girdikten sonra `npm run stores:sync-listings -- --store=apple --skip-images` çalıştırarak Apple ana dilini (`primaryLocale`) **`en-US`** yap ve gerçek iPhone'da Apple ile Giriş + hesap silme akışını test et.
- [ ] Huawei AppGallery: v3.3 incelemesi onaylandıktan sonra `npm run stores:sync-listings -- --store=huawei` çalıştırarak Huawei ana dilini (`defaultLang`) **`en-US`** + EN/TR vitrini uygula.

## P2
- [ ] İsteğe bağlı hijyen: Kaldırılan eski Telegram bot anahtarını Telegram BotFather'dan iptal/revoke et (artık uygulamada hiç kullanılmıyor).
- [ ] İleride isteğe bağlı Push / Yerel Bildirim (`@capacitor/local-notifications`) hatırlatıcıları.
