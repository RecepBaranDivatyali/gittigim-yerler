// i18n.js - Turkish & English Internationalization
import { escapeHtml } from './security.js';

const STORAGE_KEY = 'gv_language';

const TRANSLATIONS = {
  tr: {
    appName: 'Roamo',
    appSubtitle: 'Keşfet, kaydet, paylaş',
    loading: 'Harita yükleniyor...',
    loadError: 'Harita yüklenemedi. Sayfayı yenileyin.',
    profile: 'Profilim',
    backToMap: '← Haritaya Dön',
    logout: '🚪 Çıkış Yap',
    importBackupConfirm: 'Bu yedek mevcut ziyaret kayıtlarının yerine geçecek. Yedekte olmayan kayıtlar bu cihazdan ve bulut hesabınızdan silinebilir. Devam edilsin mi?',
    logoutConfirm: 'Çıkmak istiyor musunuz? Bu cihazdaki seyahat verileri temizlenir; hesabınıza eşitlenmiş olanlar tekrar giriş yapınca geri gelir. Fotoğraflarınız bu cihazda, yalnızca hesabınıza özel olarak saklanır.',
    logoutUnsynced: 'Son değişiklikleriniz buluta eşitlenemedi. Şimdi çıkarsanız eşitlenmemiş değişiklikler kalıcı olarak kaybolur. Yine de çıkılsın mı?',
    logoutPhotoError: 'Fotoğraflarınız güvenle saklanamadı, bu yüzden çıkış yapılmadı. Lütfen tekrar deneyin.',
    unmarkConfirm: 'Bu yerde kayıtlı notlar, seyahatler, harcamalar, puan veya fotoğraflar var. "Gidilmedi" yaparsanız kalıcı olarak silinir. Devam edilsin mi?',
    tripWithLabel: '{user} ile birlikte',
    tripWithBuddy: '{user} ile birlikte gezildi',
    shareNote: '🌍 Toplulukla paylaş',
    shareNoteConfirm: 'Bu not herkese açık olacak; adınız ve fotoğrafınızla birlikte herkes görebilecek. Paylaşılsın mı?',
    shareNoteEmpty: 'Paylaşmak için önce bir not yazın.',
    shareNoteLogin: 'Toplulukla paylaşmak için giriş yapmalısınız.',
    shareNoteDone: '✅ Paylaşıldı',
    shareNoteFailed: 'Not paylaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
    ugcReportBtn: 'Şikâyet Et',
    ugcBlockBtn: 'Engelle',
    ugcReportConfirmTitle: 'İçeriği Şikâyet Et',
    ugcReportConfirmMsg: 'Bu paylaşımı topluluk kurallarına aykırı olduğu için şikâyet edip haritandan gizlemek istiyor musun?',
    ugcReportDone: '✓ Şikâyetin alındı ve içerik görünümünden gizlendi.',
    ugcBlockConfirmTitle: 'Kullanıcıyı Engelle',
    ugcBlockConfirmMsg: '@{user} engellensin mi? Bu kullanıcının tüm mekan ve yorum paylaşımları anında gizlenecek.',
    ugcBlockDone: '✓ @{user} engellendi.',
    settingsNotificationsTitle: 'Bildirimler ve Topluluk Denetimi',
    mutePopupsLabel: 'Başarım ve davet pencerelerini sessize al',
    mutePopupsDesc: 'Rozetler ve davetler haritanı bölmeden arka planda sessizce kaydedilir.',
    blockedUsersLabel: 'Engellenen topluluk kullanıcıları',
    unblockAllBtn: 'Engelleri Kaldır',
    unblockAllDone: '✓ Engellenen kullanıcı listesi temizlendi.',
    reset: '🗑 Sıfırla',
    resetConfirm: 'Haritadaki tüm işaretlemeleri temizlemek istiyor musunuz? Hesabınız ve profiliniz korunacaktır.',
    notePrivacy: 'Verileriniz yalnızca tarayıcınızda saklanır',
    copy: 'Kopyala',
    copied: 'Kopyalandı!',
    visited: 'Gidildi',
    planned: 'Planlanıyor',
    wishlist: 'İsteniyor',
    unvisited: 'Gidilmedi',
    countriesVisited: 'Ülke Gezildi',
    statesVisited: 'Eyalet Gezildi',
    provincesVisited: 'İl Gezildi',
    regionsVisited: 'Bölge Gezildi',
    citiesVisited: 'Şehir Gezildi',
    homeCountry: 'Ana Ülke / Memleket',
    homeCountryDesc: 'İstatistiklerde ve harita sayacında takip edilecek kendi ülkeniz',
    travelScore: 'Gezgin Skoru',
    totalWorld: 'Dünya',
    totalTurkey: 'Türkiye',
    selectAvatar: 'Bir Avatar Seç',
    username: 'Kullanıcı Adı',
    usernamePlaceholder: 'Maceracı',
    bio: 'Biyografi (İsteğe Bağlı)',
    bioPlaceholder: 'Dünyayı geziyorum...',
    startMap: 'Haritaya Başla',
    tabProfile: 'Profil',
    tabMedals: 'Madalyalar',
    tabCompare: 'Kıyasla',
    shareCodeTitle: 'Profil Paylaşım Kodu',
    shareCodeDesc: 'Bu kodu arkadaşlarınızla paylaşarak seyahat haritanızı gösterebilirsiniz:',
    comparePlaceholder: 'Arkadaşının paylaşım kodunu buraya yapıştır...',
    loadProfile: 'Profili Yükle',
    invalidCode: 'Geçersiz paylaşım kodu!',
    medalsEarned: '{count} / {total} Madalya Kazanıldı (%{percent})',
    markStatus: 'Durumu Değiştir:',
    close: 'Kapat',
    theme: 'Görünüm',
    themeDark: 'Karanlık',
    themeLight: 'Aydınlık',
    language: 'Dil',
    settings: 'Ayarlar',
    customizeColors: 'Harita Renklerini Özelleştir',
    colorVisited: 'Gidildi Rengi',
    colorPlanned: 'Planlanıyor Rengi',
    colorWishlist: 'İsteniyor Rengi',
    legend: 'Lejant',
    legacyBadge: 'Hatıra',
    supportContact: 'Destek & İletişim',
    tabBucket: 'Hedefler',
    tabFlights: 'Uçuşlar',
    searchPlaceholder: 'Ülke, il veya şehir ara...',
    searchNoResults: 'Eşleşen konum bulunamadı',
    ratingAndNotes: 'Puan & Seyahat Notu',
    rateAndReview: 'Değerlendirme Yap',
    reviewScore: 'Değerlendirme',
    rateThisPlace: 'Puan Verin',
    notePlaceholder: 'Bu yer hakkında anı veya not...',
    save: 'Kaydet',
    saved: 'Kaydedildi!',
    savedFriends: 'Kayıtlı Arkadaşlarım',
    saveFriend: 'Arkadaşı Kaydet',
    friendSaved: 'Arkadaş kaydedildi!',
    createPoster: 'Seyahat Posteri',
    downloadPoster: 'Posteri İndir (PNG)',
    sharePoster: 'Paylaş',
    layer1Countries: '1. Katman: Ülkeler',
    layer2Regions: '2. Katman: Eyaletler / Bölgeler',
    layer3Cities: '3. Katman: İller / Şehirler',
    compareProvinces: 'Türkiye 81 İl Kıyaslaması',
    compareCities: 'Dünya Şehirleri Kıyaslaması',
    airlinesTracked: 'Binilen Havayolları',
    totalFlights: 'Toplam Uçuş',
    customAirline: 'Özel Havayolu Ekle',
    dangerZone: 'Tehlikeli Bölge',
    resetDataDesc: 'Tüm seyahat ve işaretleme verilerinizi temizler. Profiliniz ve hesabınız korunur.',
    themeStudio: 'Tema & Görünüm Stüdyosu',
    themeStudioDesc: 'Harita zeminini ve arayüz atmosferini zevkinize göre seçin:',
    themeOcean: 'Okyanus',
    themeEmerald: 'Zümrüt',
    themeVintage: 'Nostalji',
    syncAppIconTitle: 'Uygulama logosu temayla değişsin',
    syncAppIconDesc: 'Sanatsal temalarda ana ekran ve sekme logosunu temaya uyarla',
    syncAppIconHomeNote: 'Yeni uygulama logosu ana ekrana döndüğünüzde yansır.',
    uiScaleTitle: 'Arayüz & Yazı Boyutu',
    uiScaleDesc: 'Uygulama yazılarını ve simgelerini ekranınıza en uygun boyuta getirin:',
    uiSizeSmall: 'Kompakt (%88)',
    uiSizeMedium: 'Standart (%100)',
    uiSizeLarge: 'Büyük (%120)',
    profileSettingsTitle: 'Gezgin Kimliği',
    profileSettingsDesc: 'Profil avatarınızı, kullanıcı adınızı ve biyografinizi dilediğiniz an güncelleyin:',
    editProfile: 'Profili Düzenle',
    saveProfile: 'Değişiklikleri Kaydet',
    profileSaved: 'Profiliniz başarıyla güncellendi!',
    backupTitle: 'Veri Yedekleme & Aktarma',
    backupDesc: 'İşaretlemelerinizi, filonuzu, rotalarınızı ve tüm seyahat geçmişinizi JSON dosyası olarak yedekleyin ya da başka cihaza aktarın:',
    downloadBackup: 'JSON Yedeği İndir (Dışa Aktar)',
    restoreBackup: 'Yedekten Geri Yükle (İçe Aktar)',
    backupRestored: 'Yedek başarıyla yüklendi ve haritanız güncellendi!',
    backupError: 'Yedek dosyası okunamadı veya biçim geçersiz!',
    resetColors: 'Varsayılan Renklere Dön',
    colorsReset: 'Durum renkleri varsayılana sıfırlandı.',
    appInfoTitle: 'Roamo Hakkında',
    appInfoDesc: 'Sürüm 3.4 • %100 Çevrimdışı ve Kişisel Cihaz Güvenliği',
    // Visa Mode
    visaMode: 'Vize Modu',
    exitVisaMode: 'Haritama Dön',
    visaFree: 'Vizesiz',
    visaReq: 'Vize',
    visaVoa: 'Kapıda Vize',
    visaEvisa: 'e-Vize',
    myVisa: 'Vizem Var',
    myVisas: 'Vizelerim',
    passportBordo: 'Bordo',
    passportYesil: 'Yeşil',
    // Routes
    routes: 'Rotalar',
    travelRoutes: 'Seyahat Rotaları',
    noRoutesYet: 'Henüz seyahat kaydı yok. Ziyaret ettiğin yerleri eklediğinde rotaların burada canlanacak!',
    // Day / Night Mode
    dayNight: 'Gece/Gündüz',
    dayNightMode: 'Gece/Gündüz Haritası',
    sunZenith: '☀️ Güneş Öğle Noktası (Zenith)',
    moonZenith: '🌙 Gece Yarısı Noktası (Nadir)',
    // Popups & Drawers
    drawerStamp: 'Tarih',
    drawerJournal: 'Günlük',
    drawerPlaces: 'Mekanlar',
    drawerReview: 'Puan',
    drawerGuide: 'Rehber',
    entryStamp: 'GİRİŞ (ENTRY)',
    exitStamp: 'ÇIKIŞ (EXIT)',
    transportFlight: '✈️ Uçak',
    transportTrain: '🚆 Tren',
    transportCar: '🚗 Araba',
    transportBus: '🚌 Otobüs',
    transportShip: '🚢 Gemi',
    transportWalk: '🚶 Yürüyüş',
    searchBuddies: '@kullanıcı adı ara ve seç...',
    addBuddy: '+ Ekle',
    saveDetails: '💾 Bilgileri Kaydet',
    memoriesJournal: '📸 Seyahat Anıları & Günlük',
    moodSection: 'HİS & SEYAHAT MODU:',
    uploadPhoto: '➕ Fotoğraf Yükle',
    loadingPhotos: 'Fotoğraflar yükleniyor...',
    journalNote: 'GÜNLÜK NOTUNUZ:',
    journalPlaceholder: 'Bu seyahatten unutulmaz bir anı, his veya tavsiye yazın...',
    saveJournal: '💾 Günlüğü Kaydet',
    discoveredPlaces: '🍽️ Keşfedilen Mekanlar & Rota Durakları',
    catRestaurant: '🍽️ Restoran',
    catCafe: '☕ Kafe',
    catMuseum: '🏛️ Müze',
    catNature: '🏖️ Doğa/Plaj',
    catShopping: '🛍️ Alışveriş',
    catHotel: '🏨 Otel',
    placeNamePlaceholder: 'Mekan adı (Örn: Café de Flore)...',
    placeNotePlaceholder: 'Gurme/ziyaret notu (Örn: Kruvasanı ve kahvesi şahane!)...',
    plugType: '🔌 Priz Tipi:',
    currency: '💵 Para Birimi:',
    emergency: '🚨 Acil Durum:',
    topFoods: '🍽️ Meşhur 3 Lezzet:',
    topSights: '📍 Görülmesi Gereken 3 Yer:',
    tripsCount: '✈️ SEYAHATLER:',
    addTrip: '➕ Ekle',
    deleteTrip: '🗑️ Sil',
    tripInvite: 'Seyahat Daveti',
    activeVisasBadge: 'Aktif Vize',
    back_to_map: 'Haritaya Dön',
    backup_nudge_title: 'Haritanı buluta yedekle',
    backup_nudge_desc: 'Yerlerin cihazlar arasında kaybolmasın — Apple, Google veya E-posta ile ücretsiz koru.',
    backup_nudge_cta: 'Ücretsiz Yedekle',
    guest_sign_in_cta: 'Giriş Yap ve Yedekle',
    guest_profile_banner_title: 'Misafir Modu (Sadece bu cihazda)',
    guest_profile_banner_desc: 'Haritanı kaybetmemek ve telefonlar arasında eşitlemek için ücretsiz hesap aç.',
    visa_select_passport_title: 'Pasaport Ülkeni Seç',
    visa_select_passport_desc: '195+ ülke pasaportu için gerçek vizesiz, e-vize ve kapıda vize haritanı gör.',
    visa_select_passport_search: 'Ülke ara (örn. Türkiye, Almanya, ABD)...',
    visa_select_passport_cta: 'Vize bilgisi için pasaport seç',
    visa_change_passport: 'Değiştir',
    visa_passport_label: 'Pasaportu',
    visa_home_country: 'Ana Ülkeniz',
    visa_eta_label: 'eTA / e-Vize',
    visa_restricted_label: 'Giriş Kısıtlı',
    posterFormatCard: 'Poster',
    posterFormatStory: 'Hikâye (9:16)',
    storyDownloadBtn: 'Hikâyeyi İndir (9:16)',
    storyTitleTag: 'SEYAHAT KARNEM',
    reviewPromptTitle: 'Roamo hoşuna gitti mi?',
    reviewPromptDesc: 'Haritan büyüyor! 10 saniyelik bir puanın Roamo’yu daha fazla gezgine ulaştırır.',
    reviewPromptRate: '⭐ Puan Ver',
    reviewPromptLater: 'Daha Sonra'
  },
  en: {
    appName: 'Roamo',
    appSubtitle: 'Explore, track, share',
    loading: 'Loading map...',
    loadError: 'Failed to load map. Please refresh.',
    profile: 'My Profile',
    backToMap: '← Back to Map',
    logout: '🚪 Logout',
    importBackupConfirm: 'This backup will replace your current visit records. Records that are not in the backup may be removed from this device and your cloud account. Continue?',
    logoutConfirm: 'Log out? Travel data on this device will be cleared; anything synced to your account returns when you sign in again. Your photos stay on this device, private to your account.',
    logoutUnsynced: 'Your latest changes could not be synced to the cloud. If you log out now, unsynced changes will be lost permanently. Log out anyway?',
    logoutPhotoError: 'Your photos could not be stored safely, so you were not logged out. Please try again.',
    unmarkConfirm: 'This place has saved notes, trips, expenses, a rating or photos. Marking it as not visited will delete them permanently. Continue?',
    tripWithLabel: 'With {user}',
    tripWithBuddy: 'Traveled with {user}',
    shareNote: '🌍 Share with community',
    shareNoteConfirm: 'This note will be public: everyone will see it with your name and photo. Share it?',
    shareNoteEmpty: 'Write a note first to share it.',
    shareNoteLogin: 'Sign in to share with the community.',
    shareNoteDone: '✅ Shared',
    shareNoteFailed: 'The note could not be shared. Check your connection and try again.',
    ugcReportBtn: 'Report',
    ugcBlockBtn: 'Block User',
    ugcReportConfirmTitle: 'Report Content',
    ugcReportConfirmMsg: 'Report this shared content for violating community guidelines and hide it from your map?',
    ugcReportDone: '✓ Report received. Content hidden from your view.',
    ugcBlockConfirmTitle: 'Block Traveler',
    ugcBlockConfirmMsg: 'Block @{user}? All shared places and reviews from this user will be hidden immediately.',
    ugcBlockDone: '✓ @{user} blocked.',
    settingsNotificationsTitle: 'Popups & Community Moderation',
    mutePopupsLabel: 'Mute achievement & invite popups',
    mutePopupsDesc: 'Badges and invites are still saved quietly without interrupting your map.',
    blockedUsersLabel: 'Blocked community users',
    unblockAllBtn: 'Unblock All',
    unblockAllDone: '✓ Blocked users list cleared.',
    reset: '🗑 Reset Map Data',
    resetConfirm: 'Do you want to clear all marked locations? Your profile and account will be kept safe.',
    notePrivacy: 'Your data is stored strictly in your browser',
    copy: 'Copy',
    copied: 'Copied!',
    visited: 'Visited',
    planned: 'Planned',
    wishlist: 'Wishlist',
    unvisited: 'Unvisited',
    countriesVisited: 'Countries Visited',
    statesVisited: 'States Visited',
    provincesVisited: 'Provinces Visited',
    regionsVisited: 'Regions Visited',
    homeCountry: 'Home Country',
    homeCountryDesc: 'Your native country tracked in statistics and the map counter',
    citiesVisited: 'Cities Visited',
    travelScore: 'Travel Score',
    totalWorld: 'World',
    totalTurkey: 'Türkiye',
    selectAvatar: 'Choose an Avatar',
    username: 'Username',
    usernamePlaceholder: 'Adventurer',
    bio: 'Bio (Optional)',
    bioPlaceholder: 'Exploring the world...',
    startMap: 'Start Exploring',
    tabProfile: 'Profile',
    tabMedals: 'Medals',
    tabCompare: 'Compare',
    shareCodeTitle: 'Profile Share Code',
    shareCodeDesc: 'Share this code with friends to show your personal travel map:',
    comparePlaceholder: 'Paste friend\'s share code here...',
    loadProfile: 'Load Profile',
    invalidCode: 'Invalid share code!',
    medalsEarned: '{count} / {total} Medals Earned ({percent}%)',
    markStatus: 'Change Status:',
    close: 'Close',
    theme: 'Appearance',
    themeDark: 'Dark',
    themeLight: 'Light',
    language: 'Language',
    settings: 'Settings',
    customizeColors: 'Customize Map Colors',
    colorVisited: 'Visited Color',
    colorPlanned: 'Planned Color',
    colorWishlist: 'Wishlist Color',
    legend: 'Legend',
    legacyBadge: 'Legacy',
    supportContact: 'Support & Contact',
    tabBucket: 'Bucket',
    tabFlights: 'Flights',
    searchPlaceholder: 'Search country, province or city...',
    searchNoResults: 'No matching location found',
    ratingAndNotes: 'Rating & Travel Notes',
    rateAndReview: 'Rate & Review',
    reviewScore: 'Review',
    rateThisPlace: 'Rate this place',
    notePlaceholder: 'Add memory or travel notes...',
    save: 'Save',
    saved: 'Saved!',
    savedFriends: 'Saved Friends',
    saveFriend: 'Save Friend',
    friendSaved: 'Friend saved!',
    createPoster: 'Travel Poster',
    downloadPoster: 'Download Poster (PNG)',
    sharePoster: 'Share',
    layer1Countries: 'Layer 1: Countries',
    layer2Regions: 'Layer 2: States / Regions',
    layer3Cities: 'Layer 3: Provinces / Cities',
    compareProvinces: 'Turkey 81 Provinces Comparison',
    compareCities: 'World Cities Comparison',
    airlinesTracked: 'Airlines Flown',
    totalFlights: 'Total Flights',
    customAirline: 'Add Custom Airline',
    dangerZone: 'Danger Zone',
    resetDataDesc: 'Clears all marked travel data from the map. Your profile and account will remain safe.',
    themeStudio: 'Theme & Appearance Studio',
    themeStudioDesc: 'Customize the map background and interface vibe to your liking:',
    themeOcean: 'Ocean',
    themeEmerald: 'Emerald',
    themeVintage: 'Vintage',
    syncAppIconTitle: 'Sync app icon with theme',
    syncAppIconDesc: 'Match home screen & browser tab icon to artistic themes',
    syncAppIconHomeNote: 'Your new app icon will appear when you return to the home screen.',
    uiScaleTitle: 'UI & Font Scale',
    uiScaleDesc: 'Adjust text size and app controls for your screen:',
    uiSizeSmall: 'Compact (88%)',
    uiSizeMedium: 'Standard (100%)',
    uiSizeLarge: 'Large (120%)',
    profileSettingsTitle: 'Traveler Identity',
    profileSettingsDesc: 'Update your avatar, username, and bio anytime:',
    editProfile: 'Edit Profile',
    saveProfile: 'Save Changes',
    profileSaved: 'Profile updated successfully!',
    backupTitle: 'Data Backup & Transfer',
    backupDesc: 'Safely backup all your visits, fleet, and routes as a JSON file, or restore to another device:',
    downloadBackup: 'Download JSON Backup (Export)',
    restoreBackup: 'Restore from Backup (Import)',
    backupRestored: 'Backup successfully restored and map updated!',
    backupError: 'Failed to read backup file or invalid format!',
    resetColors: 'Reset to Default Colors',
    colorsReset: 'Colors reset to default',
    appInfoTitle: 'About Roamo',
    appInfoDesc: 'Version 3.4 • 100% Offline & Personal Device Privacy',
    // Visa Mode
    visaMode: 'Visa Mode',
    exitVisaMode: 'Back to My Map',
    visaFree: 'Visa-Free',
    visaReq: 'Visa Req.',
    visaVoa: 'Visa on Arrival',
    visaEvisa: 'e-Visa',
    myVisa: 'My Visa',
    myVisas: 'My Visas',
    passportBordo: 'Regular',
    passportYesil: 'Special',
    // Routes
    routes: 'Routes',
    travelRoutes: 'Travel Routes',
    noRoutesYet: 'No travel routes yet. Add visited places to see them here!',
    // Day / Night Mode
    dayNight: 'Day/Night',
    dayNightMode: 'Day/Night Map',
    sunZenith: '☀️ Solar Zenith Point',
    moonZenith: '🌙 Midnight Point (Nadir)',
    // Popups & Drawers
    drawerStamp: 'Dates',
    drawerJournal: 'Journal',
    drawerPlaces: 'Places',
    drawerReview: 'Rating',
    drawerGuide: 'Guide',
    entryStamp: 'ENTRY',
    exitStamp: 'EXIT',
    transportFlight: '✈️ Flight',
    transportTrain: '🚆 Train',
    transportCar: '🚗 Car',
    transportBus: '🚌 Bus',
    transportShip: '🚢 Ship',
    transportWalk: '🚶 Walking',
    searchBuddies: '@search travel buddy...',
    addBuddy: '+ Add',
    saveDetails: '💾 Save Details',
    memoriesJournal: '📸 Travel Memories & Journal',
    moodSection: 'MOOD & TRAVEL VIBE:',
    uploadPhoto: '➕ Upload Photo',
    loadingPhotos: 'Loading photos...',
    journalNote: 'YOUR JOURNAL NOTE:',
    journalPlaceholder: 'Write a memorable moment, thought, or tip from this trip...',
    saveJournal: '💾 Save Journal',
    discoveredPlaces: '🍽️ Discovered Places & Spots',
    catRestaurant: '🍽️ Restaurant',
    catCafe: '☕ Cafe',
    catMuseum: '🏛️ Museum',
    catNature: '🏖️ Nature/Beach',
    catShopping: '🛍️ Shopping',
    catHotel: '🏨 Hotel',
    placeNamePlaceholder: 'Place name (e.g. Café de Flore)...',
    placeNotePlaceholder: 'Gourmet/travel note (e.g. Croissants were divine!)...',
    plugType: '🔌 Plug Type:',
    currency: '💵 Currency:',
    emergency: '🚨 Emergency:',
    topFoods: '🍽️ Top 3 Foods:',
    topSights: '📍 Top 3 Sights:',
    tripsCount: '✈️ TRIPS:',
    addTrip: '➕ Add',
    deleteTrip: '🗑️ Delete',
    tripInvite: 'Trip Invitation',
    activeVisasBadge: 'Active Visa',
    back_to_map: 'Back to Map',
    backup_nudge_title: 'Save your travel map',
    backup_nudge_desc: 'Sign in free with Apple, Google or Email so your places stay safe across devices.',
    backup_nudge_cta: 'Back Up Free',
    guest_sign_in_cta: 'Sign In & Back Up',
    guest_profile_banner_title: 'Guest Mode (Saved on this device)',
    guest_profile_banner_desc: 'Create a free account to sync across phones and never lose your map.',
    visa_select_passport_title: 'Select Your Passport',
    visa_select_passport_desc: 'See accurate visa-free, e-Visa, and arrival rules for 195+ passports worldwide.',
    visa_select_passport_search: 'Search country (e.g. United States, Germany, Turkey)...',
    visa_select_passport_cta: 'Select passport for visa info',
    visa_change_passport: 'Change',
    visa_passport_label: 'Passport',
    visa_home_country: 'Home Country',
    visa_eta_label: 'eTA / e-Visa',
    visa_restricted_label: 'Entry Restricted',
    posterFormatCard: 'Poster',
    posterFormatStory: 'Story (9:16)',
    storyDownloadBtn: 'Download Story (9:16)',
    storyTitleTag: 'MY TRAVEL STORY',
    reviewPromptTitle: 'Enjoying Roamo?',
    reviewPromptDesc: 'Your map is growing! A quick rating helps more travelers discover Roamo.',
    reviewPromptRate: '⭐ Rate Roamo',
    reviewPromptLater: 'Maybe Later'
  }
};

let currentLang = 'en';
const langListeners = [];

export function detectDefaultLanguage() {
  try {
    if (typeof navigator !== 'undefined' && navigator) {
      const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : (navigator.language ? [navigator.language] : []);
      const primary = String(langs[0] || '').trim().toLowerCase();
      if (primary.startsWith('tr')) return 'tr';
    }
  } catch {}
  return 'en';
}

export function applyDocumentLanguage(lang = getLanguage()) {
  if (typeof document === 'undefined' || !document) return;
  const resolved = lang === 'tr' ? 'tr' : 'en';
  if (document.documentElement) {
    document.documentElement.lang = resolved;
  }
  document.title = resolved === 'tr'
    ? 'Roamo — İnteraktif Dünya & Türkiye Seyahat Haritası'
    : 'Roamo — Interactive World Travel Map';
}

export function getLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') {
      currentLang = saved;
      return currentLang;
    }
  } catch {}
  currentLang = detectDefaultLanguage();
  return currentLang;
}

export function setLanguage(lang) {
  if (lang !== 'tr' && lang !== 'en') return;
  currentLang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {}
  applyDocumentLanguage(lang);
  langListeners.forEach(fn => {
    try { fn(lang); } catch {}
  });
}

export function onLanguageChange(fn) {
  langListeners.push(fn);
  return () => {
    const idx = langListeners.indexOf(fn);
    if (idx !== -1) langListeners.splice(idx, 1);
  };
}

export function t(key, params = {}) {
  const lang = getLanguage();
  let str = TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en?.[key] || TRANSLATIONS.tr?.[key] || key;
  Object.entries(params).forEach(([k, v]) => {
    str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), v);
  });
  return str;
}

export function getCountryDisplayName(c) {
  if (!c) return '';
  const lang = getLanguage();
  if (lang === 'en') {
    return c.nameEn || c.name || '';
  }
  return c.name || c.nameEn || '';
}

export function getLocalizedName(rawName, countryCode) {
  if (!rawName) return '';
  return rawName;
}

export function getCountryFlagHtml(countryCode, fallbackEmoji = '🇹🇷', options = {}) {
  const code = (countryCode || 'TR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'TR';
  if (code === 'IL') return '';
  const width = parseInt(options.width, 10) || 24;
  const height = parseInt(options.height, 10) || 16;
  const safeClassName = escapeHtml(options.className || 'country-flag-icon');
  const safeStyle = (options.style || '').replace(/[<>"']/g, '');
  const safeFallback = escapeHtml(fallbackEmoji || '🏳️');

  if (code === 'TR') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 -30000 90000 60000" class="${safeClassName}" style="width:${width}px;height:${height}px;border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,0.35);vertical-align:middle;display:inline-block;flex-shrink:0;${safeStyle}" aria-label="Türkiye">
      <title>Türkiye</title>
      <path fill="#e30a17" d="m0-30000h90000v60000H0z"/>
      <path fill="#fff" d="m41750 0 13568-4408-8386 11541V-7133l8386 11541zm925 8021a15000 15000 0 1 1 0-16042 12000 12000 0 1 0 0 16042z"/>
    </svg>`;
  }

  const lower = code.toLowerCase();
  return `<span class="${safeClassName}" style="display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex-shrink:0;${safeStyle}">
    <img src="https://flagcdn.com/w40/${lower}.png" 
         srcset="https://flagcdn.com/w80/${lower}.png 2x" 
         width="${width}" 
         height="${height}" 
         alt="${code}" 
         style="width:${width}px;height:${height}px;border-radius:3px;object-fit:cover;box-shadow:0 1px 3px rgba(0,0,0,0.35);display:inline-block;" 
         onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-block';" />
    <span style="display:none;font-size:${height}px;line-height:1;">${safeFallback}</span>
  </span>`;
}

export { TRANSLATIONS };


