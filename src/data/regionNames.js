// regionNames.js - Genişletilmiş Türkçe Bölge, Eyalet ve Şehir İsimleri Sözlüğü
import { getLanguage } from '../utils/i18n.js';

export const REGION_TR_NAMES = {
  // ─── İTALYA ───────────────────────────────────────────────
  'Lombardia': 'Lombardiya (Milano)', 'Piemonte': 'Piemont (Torino)', 'Veneto': 'Veneto (Venedik)',
  'Emilia-Romagna': 'Emilia-Romagna (Bolonya)', 'Toscana': 'Toskana (Floransa)', 'Lazio': 'Lazio (Roma)',
  'Campania': 'Kampanya (Napoli)', 'Sicilia': 'Sicilya (Palermo)', 'Sardegna': 'Sardunya',
  'Puglia': 'Puglia (Bari)', 'Calabria': 'Kalabria', 'Liguria': 'Ligurya (Cenova)',
  'Marche': 'Marche', 'Abruzzo': 'Abruzzo', 'Umbria': 'Umbria',
  'Basilicata': 'Basilicata', "Valle d'Aosta": "Aosta Vadisi",
  'Molise': 'Molise', 'Trentino-Alto Adige': 'Trentino-Güney Tirol',
  'Friuli-Venezia Giulia': 'Friuli-Venedik Giulia (Trieste)',

  // ─── ALMANYA ──────────────────────────────────────────────
  'Bayern': 'Bavyera', 'Nordrhein-Westfalen': 'Kuzey Ren-Vestfalya (Köln)',
  'Baden-Württemberg': 'Baden-Württemberg (Stuttgart)', 'Niedersachsen': 'Aşağı Saksonya (Hannover)',
  'Hessen': 'Hessen (Frankfurt)', 'Sachsen': 'Saksonya (Dresden)', 'Rheinland-Pfalz': 'Ren-Palatinat (Mainz)',
  'Berlin': 'Berlin', 'Schleswig-Holstein': 'Schleswig-Holstein (Kiel)',
  'Brandenburg': 'Brandenburg (Potsdam)', 'Sachsen-Anhalt': 'Saksonya-Anhalt (Magdeburg)',
  'Thüringen': 'Türingen (Erfurt)', 'Hamburg': 'Hamburg', 'Mecklenburg-Vorpommern': 'Mecklenburg-Ön Pomeranya',
  'Bremen': 'Bremen', 'Saarland': 'Saarland (Saarbrücken)',

  // ─── FRANSA ───────────────────────────────────────────────
  'Île-de-France': 'Paris ve Çevresi', 'Provence-Alpes-Côte d\'Azur': 'Provence - Riviera (Marsilya, Nice)',
  'Auvergne-Rhône-Alpes': 'Auvergne-Rhône-Alpler (Lyon)', 'Nouvelle-Aquitaine': 'Yeni Akvitanya (Bordeaux)',
  'Occitanie': 'Oksitanya (Toulouse)', 'Hauts-de-France': 'Kuzey Fransa (Lille)',
  'Grand Est': 'Büyük Doğu (Strazburg)', 'Bretagne': 'Bretanya (Rennes)', 'Normandie': 'Normandiya (Rouen)',
  'Pays de la Loire': 'Loire Bölgesi (Nantes)', 'Centre-Val de Loire': 'Loire Vadisi (Orléans)',
  'Bourgogne-Franche-Comté': 'Burgonya (Dijon)', 'Corse': 'Korsika Adası (Ajaccio)',

  // ─── İSPANYA ──────────────────────────────────────────────
  'Cataluña': 'Katalonya (Barselona)', 'Andalucía': 'Endülüs (Sevilla, Granada)', 'Madrid': 'Madrid',
  'Comunidad Valenciana': 'Valensiya', 'Galicia': 'Galiçya (Santiago)', 'Castilla y León': 'Kastilya-León (Valladolid)',
  'Castilla-La Mancha': 'Kastilya-La Mancha (Toledo)', 'País Vasco': 'Bask Bölgesi (Bilbao)',
  'Canarias': 'Kanarya Adaları (Tenerife)', 'Aragón': 'Aragon (Zaragoza)', 'Extremadura': 'Extremadura (Mérida)',
  'Principado de Asturias': 'Asturya (Oviedo)', 'Región de Murcia': 'Murcia',
  'Navarra': 'Navarra (Pamplona)', 'Cantabria': 'Kantabriya (Santander)', 'La Rioja': 'La Rioja (Logroño)',
  'Islas Baleares': 'Balear Adaları (Mallorca, İbiza)',

  // ─── YUNANİSTAN ───────────────────────────────────────────
  'Attica': 'Attika (Atina)', 'Central Macedonia': 'Orta Makedonya (Selanik)',
  'Thessaly': 'Teselya (Larisa)', 'Central Greece': 'Orta Yunanistan (Lamia)',
  'Peloponnese': 'Pelopones (Tripoli)', 'Epirus': 'Epir (Yanya)', 'Western Macedonia': 'Batı Makedonya (Kozani)',
  'Eastern Macedonia and Thrace': 'Doğu Makedonya ve Trakya (Gümülcine, Dedeağaç)',
  'Ionian Islands': 'İyon Adaları (Korfu, Zakintos)', 'Northern Aegean': 'Kuzey Ege (Midilli, Sakız)',
  'Southern Aegean': 'Güney Ege (Rodos, Mikonos, Santorini)', 'Crete': 'Girit (Kandiye)',
  'Western Greece': 'Batı Yunanistan (Patras)', 'Mount Athos': 'Aynoroz (Athos Dağı)',

  // ─── AMERİKA BİRLEŞİK DEVLETLERİ (ABD) ────────────────────
  'California': 'Kaliforniya (Los Angeles, San Francisco)', 'Texas': 'Teksas (Houston, Dallas)',
  'Florida': 'Florida (Miami, Orlando)', 'New York': 'New York', 'Illinois': 'Illinois (Chicago)',
  'Pennsylvania': 'Pensilvanya (Philadelphia)', 'Ohio': 'Ohio (Columbus)', 'Georgia': 'Georgia (Atlanta)',
  'North Carolina': 'Kuzey Karolina (Charlotte)', 'Michigan': 'Michigan (Detroit)',
  'New Jersey': 'New Jersey', 'Virginia': 'Virginia', 'Washington': 'Washington (Seattle)',
  'Arizona': 'Arizona (Phoenix)', 'Massachusetts': 'Massachusetts (Boston)', 'Tennessee': 'Tennessee (Nashville)',
  'Indiana': 'Indiana (Indianapolis)', 'Missouri': 'Missouri (Kansas City)', 'Maryland': 'Maryland (Baltimore)',
  'Wisconsin': 'Wisconsin (Milwaukee)', 'Colorado': 'Colorado (Denver)', 'Minnesota': 'Minnesota (Minneapolis)',
  'South Carolina': 'Güney Karolina', 'Alabama': 'Alabama', 'Louisiana': 'Louisiana (New Orleans)',
  'Kentucky': 'Kentucky (Louisville)', 'Oregon': 'Oregon (Portland)', 'Oklahoma': 'Oklahoma',
  'Connecticut': 'Connecticut', 'Utah': 'Utah (Salt Lake City)', 'Iowa': 'Iowa',
  'Nevada': 'Nevada (Las Vegas)', 'Arkansas': 'Arkansas', 'Mississippi': 'Mississippi',
  'Kansas': 'Kansas', 'New Mexico': 'New Mexico (Albuquerque)', 'Nebraska': 'Nebraska (Omaha)',
  'West Virginia': 'Batı Virginia', 'Idaho': 'Idaho (Boise)', 'Hawaii': 'Hawaii (Honolulu)',
  'New Hampshire': 'New Hampshire', 'Maine': 'Maine', 'Rhode Island': 'Rhode Island (Providence)',
  'Montana': 'Montana', 'Delaware': 'Delaware', 'South Dakota': 'Güney Dakota',
  'North Dakota': 'Kuzey Dakota', 'Alaska': 'Alaska (Anchorage)', 'Vermont': 'Vermont',
  'Wyoming': 'Wyoming', 'District of Columbia': 'Washington D.C. (Başkent)',

  // ─── İNGİLTERE & BİRLEŞİK KRALLIK ───────────────────────────
  'England': 'İngiltere (Londra, Manchester)', 'Scotland': 'İskoçya (Edinburgh, Glasgow)',
  'Wales': 'Galler (Cardiff)', 'Northern Ireland': 'Kuzey İrlanda (Belfast)',
  'Greater London': 'Büyük Londra', 'Greater Manchester': 'Büyük Manchester',
  'West Midlands': 'Batı Midlands (Birmingham)', 'West Yorkshire': 'Batı Yorkshire (Leeds)',
  'East of England': 'Doğu İngiltere (Cambridge, Norwich)',
  'South East': 'Güneydoğu İngiltere (Oxford, Brighton)',
  'South West': 'Güneybatı İngiltere (Bristol, Bath)',
  'North West': 'Kuzeybatı İngiltere (Manchester, Liverpool)',
  'North East': 'Kuzeydoğu İngiltere (Newcastle)',
  'East Midlands': 'Doğu Midlands (Nottingham, Leicester)',
  'Yorkshire and the Humber': 'Yorkshire (Leeds, York)',
  'Highlands': 'İskoç Dağlık Bölgesi (Highlands)',

  // ─── HOLLANDA ─────────────────────────────────────────────
  'Noord-Holland': 'Kuzey Hollanda (Amsterdam)', 'Zuid-Holland': 'Güney Hollanda (Rotterdam, Lahey)',
  'Utrecht': 'Utrecht', 'Noord-Brabant': 'Kuzey Brabant (Eindhoven)', 'Gelderland': 'Gelderland (Arnhem)',
  'Overijssel': 'Overijssel (Zwolle)', 'Groningen': 'Groningen', 'Friesland': 'Frizya (Leeuwarden)',
  'Zeeland': 'Zelanda (Middelburg)', 'Limburg': 'Limburg (Maastricht)', 'Drenthe': 'Drenthe (Assen)',
  'Flevoland': 'Flevoland (Almere)',

  // ─── İSVİÇRE ──────────────────────────────────────────────
  'Zurich': 'Zürih', 'Bern': 'Bern (Başkent)', 'Vaud': 'Vaud (Lozan)', 'Aargau': 'Aargau',
  'Lucerne': 'Luzern', 'Geneva': 'Cenevre', 'Ticino': 'Ticino (Lugano)',
  'Fribourg': 'Fribourg', 'Valais': 'Valais (Sion, Zermatt)', 'St. Gallen': 'St. Gallen',
  'Basel-Stadt': 'Basel', 'Grisons': 'Graubünden (Davos, St. Moritz)',

  // ─── AVUSTURYA ────────────────────────────────────────────
  'Wien': 'Viyana (Başkent)', 'Niederösterreich': 'Aşağı Avusturya', 'Oberösterreich': 'Yukarı Avusturya (Linz)',
  'Steiermark': 'Styria (Graz)', 'Tirol': 'Tirol (Innsbruck)', 'Kärnten': 'Karintya (Klagenfurt)',
  'Salzburg': 'Salzburg', 'Vorarlberg': 'Vorarlberg (Bregenz)', 'Burgenland': 'Burgenland (Eisenstadt)',

  // ─── RUSYA ────────────────────────────────────────────────
  'Moscow': 'Moskova (Başkent)', 'Saint Petersburg': 'Sankt-Peterburg', 'Moscow City': 'Moskova Şehri',
  'Tatarstan': 'Tataristan (Kazan)', 'Krasnodar': 'Krasnodar (Soçi)', 'Sverdlovsk': 'Sverdlovsk (Yekaterinburg)',
  'Novosibirsk': 'Novosibirsk', 'Nizhny Novgorod': 'Nijniy Novgorod', 'Samara': 'Samara',
  'Bashkortostan': 'Başkurtistan (Ufa)', 'Rostov': 'Rostov-na-Donu', 'Chelyabinsk': 'Çelyabinsk',

  // ─── JAPONYA ──────────────────────────────────────────────
  'Tokyo': 'Tokyo (Başkent)', 'Osaka': 'Osaka', 'Kyoto': 'Kyoto', 'Hokkaido': 'Hokkaido (Sapporo)',
  'Kanagawa': 'Kanagawa (Yokohama)', 'Aichi': 'Aichi (Nagoya)', 'Fukuoka': 'Fukuoka', 'Hyogo': 'Hyogo (Kobe)',
  'Hiroshima': 'Hiroşima', 'Okinawa': 'Okinawa (Naha)',

  // ─── AVUSTRALYA ───────────────────────────────────────────
  'New South Wales': 'Yeni Güney Galler (Sidney)', 'Victoria': 'Victoria (Melbourne)',
  'Queensland': 'Queensland (Brisbane)', 'Western Australia': 'Batı Avustralya (Perth)',
  'South Australia': 'Güney Avustralya (Adelaide)', 'Tasmania': 'Tazmanya (Hobart)',
  'Australian Capital Territory': 'Avustralya Başkent Bölgesi (Canberra)', 'Northern Territory': 'Kuzey Bölgesi (Darwin)',

  // ─── KANADA ───────────────────────────────────────────────
  'Ontario': 'Ontario (Toronto, Ottawa)', 'Quebec': 'Quebec (Montreal, Quebec City)',
  'British Columbia': 'Britanya Kolumbiyası (Vancouver)', 'Alberta': 'Alberta (Calgary, Edmonton)',
  'Manitoba': 'Manitoba (Winnipeg)', 'Saskatchewan': 'Saskatchewan (Regina)',
  'Nova Scotia': 'Yeni İskoçya (Halifax)', 'New Brunswick': 'New Brunswick',

  // ─── SLOVENYA ─────────────────────────────────────────────
  'Ljubljana': 'Ljubljana (Başkent)', 'Kamnik': 'Ljubljana ve Çevresi', 'Piran': 'Piran (Sahil & Koper)',
  'Kranjska Gora': 'Kranjska Gora (Bled & Alpler)', 'Bovec': 'Bovec (Soča Vadisi)',
  'Šentilj': 'Maribor ve Çevresi', 'Radlje ob Dravi': 'Drava Vadisi', 'Solcava': 'Savinja Alpleri',
  'Brežice': 'Brežice (Krka Vadisi)', 'Šentjernej': 'Güneydoğu Slovenya (Novo Mesto)',
  'Loška dolina': 'İç Karniola (Postojna)', 'Zasavska': 'Orta Sava Bölgesi',

  // ─── MACARİSTAN ───────────────────────────────────────────
  'Budapest': 'Budapeşte (Başkent)', 'Pest': 'Peşte Bölgesi', 'Fejér': 'Fejér (Székesfehérvár)',
  'Komárom-Esztergom': 'Komárom-Esztergom (Estergon)', 'Veszprém': 'Veszprém (Balaton Gölü)',
  'Győr-Moson-Sopron': 'Győr-Moson-Sopron', 'Gyor-Moson-Sopron': 'Győr-Moson-Sopron', 'Vas': 'Vas (Szombathely)',
  'Zala': 'Zala (Zalaegerszeg)', 'Somogy': 'Somogy (Kaposvár)', 'Baranya': 'Baranya (Peç)',
  'Tolna': 'Tolna (Szekszárd)', 'Bács-Kiskun': 'Bács-Kiskun (Kecskemét)', 'Csongrád': 'Csongrád (Szeged)',
  'Békés': 'Békés (Békéscsaba)', 'Jász-Nagykun-Szolnok': 'Szolnok', 'Hajdú-Bihar': 'Hajdú-Bihar (Debrecen)',
  'Heves': 'Heves (Eger)', 'Nógrád': 'Nógrád (Salgótarján)', 'Borsod-Abaúj-Zemplén': 'Miskolc ve Çevresi',
  'Szabolcs-Szatmár-Bereg': 'Nyíregyháza',

  // ─── ÇEKYA ───────────────────────────────────────────────
  'Prague': 'Prag (Başkent)', 'Hlavní město Praha': 'Prag (Başkent)',
  'Středočeský': 'Orta Bohemya', 'Jihočeský': 'Güney Bohemya (Český Krumlov)',
  'Plzeňský': 'Plzeň', 'Karlovarský': 'Karlovy Vary', 'Ústecký': 'Ústí nad Labem',
  'Liberecký': 'Liberec', 'Královéhradecký': 'Hradec Králové', 'Pardubický': 'Pardubice',
  'Vysočina': 'Vysočina', 'Jihomoravský': 'Güney Moravya (Brno)', 'Olomoucký': 'Olomouc',
  'Zlínský': 'Zlín', 'Moravskoslezský': 'Moravya-Silezya (Ostrava)',

  // ─── POLONYA ──────────────────────────────────────────────
  'Masovian': 'Masovya (Varşova)', 'Mazowieckie': 'Masovya (Varşova)',
  'Lesser Poland': 'Küçük Polonya (Kraków)', 'Małopolskie': 'Küçük Polonya (Kraków)',
  'Lower Silesian': 'Aşağı Silezya (Wrocław)', 'Dolnośląskie': 'Aşağı Silezya (Wrocław)',
  'Pomeranian': 'Pomeranya (Gdańsk)', 'Pomorskie': 'Pomeranya (Gdańsk)',
  'Greater Poland': 'Büyük Polonya (Poznań)', 'Wielkopolskie': 'Büyük Polonya (Poznań)',
  'Silesian': 'Silezya (Katowice)', 'Śląskie': 'Silezya (Katowice)',

  // ─── PORTEKİZ ─────────────────────────────────────────────
  'Lisboa': 'Lizbon (Başkent)', 'Porto': 'Porto', 'Faro': 'Algarve (Faro)',
  'Braga': 'Braga', 'Setúbal': 'Setúbal', 'Coimbra': 'Coimbra', 'Aveiro': 'Aveiro',
  'Madeira': 'Madeira Adası (Funchal)', 'Azores': 'Azor Adaları (Ponta Delgada)',

  // ─── BREZİLYA ─────────────────────────────────────────────
  'São Paulo': 'Sao Paulo', 'Rio de Janeiro': 'Rio de Janeiro', 'Bahia': 'Bahia (Salvador)',
  'Minas Gerais': 'Minas Gerais (Belo Horizonte)', 'Paraná': 'Parana (Curitiba)',
  'Rio Grande do Sul': 'Rio Grande do Sul (Porto Alegre)', 'Distrito Federal': 'Brasilia (Başkent)',
// ─── GÜRCİSTAN ─────────────────────────────────────────────
  'Ajaria': 'Acara (Batum)', 'Tbilisi': 'Tiflis (Başkent)', 'Imereti': 'İmereti (Kutaisi)',
  'Abkhazia': 'Abhazya (Sohum)', 'Samegrelo-Zemo Svaneti': 'Samegrelo (Zugdidi)',
  'Samtskhe-Javakheti': 'Samtshe-Cavaheti (Ahıska)', 'Kakheti': 'Kaheti (Telavi)',
  'Mtskheta-Mtianeti': 'Mtsheta-Mtianeti (Kazbegi)', 'Shida Kartli': 'Şida Kartli (Gori)',
  'Kvemo Kartli': 'Kvemo Kartli (Rustavi)', 'Guria': 'Guria (Ozurgeti)',
  'Racha-Lechkhumi-Kvemo Svaneti': 'Raça-Leçhumi (Ambrolauri)',

  // ─── AZERBAYCAN ────────────────────────────────────────────
  'Qazax': 'Gence-Qazax (Gence)', 'Xizı': 'Abşeron (Bakü, Sumqayıt)',
  'Xaçmaz': 'Quba-Xaçmaz (Quba)', 'Şərur': 'Nahçıvan (Şərur)',
  'Balakən': 'Şeki-Zaqatala (Şəki, Balakən)', 'İmişli': 'Aran (Mingəçevir, İmişli)',
  'Cəlilabad': 'Lenkeran-Astara (Cəlilabad)', 'Kəlbəcər': 'Karabağ (Kəlbəcər, Şuşa)',
  'Cəbrayıl': 'Cebrayıl-Füzuli', 'Ağsu': 'Şirvan (Ağsu, Şamaxı)',

  // ─── ERMENİSTAN ────────────────────────────────────────────
  'Erevan': 'Erivan (Başkent)', 'Shirak': 'Şirak (Gümrü)', 'Lori': 'Lori (Vanadzor)',
  'Tavush': 'Tavuş (Dilican)', 'Kotayk': 'Kotayk (Garni)', 'Gegharkunik': 'Geğarkunik (Sevan Gölü)',
  'Syunik': 'Sünik (Goris, Tatev)', 'Ararat': 'Ararat (Artashat)', 'Armavir': 'Armavir (Eçmiadzin)',
  'Aragatsotn': 'Aragatsotn (Aştarak)', 'Vayots Dzor': 'Vayots Dzor (Cermuk)',

  // ─── UKRAYNA ───────────────────────────────────────────────
  'L\'viv': 'Lviv', 'Odessa': 'Odessa', 'Kiev': 'Kiev Bölgesi', 'Kiev City': 'Kiev (Başkent)',
  'Kharkiv': 'Harkov (Kharkiv)', 'Dnipropetrovs\'k': 'Dnipro', 'Zaporizhzhya': 'Zaporijya',
  'Donets\'k': 'Donetsk', 'Luhans\'k': 'Luhansk', 'Chernivtsi': 'Çernivtsi',
  'Ivano-Frankivs\'k': 'İvano-Frankivsk', 'Transcarpathia': 'Zakarpatya (Ujhorod)',
  'Kherson': 'Herson', 'Mykolayiv': 'Mıkolayiv', 'Poltava': 'Poltava', 'Chernihiv': 'Çernihiv',
  'Crimea': 'Kırım (Sivastopol, Yalta)',

  // ─── ROMANYA ───────────────────────────────────────────────
  'Constanta': 'Köstence (Constanța)', 'Cluj': 'Kaloşvar (Cluj-Napoca)',
  'Timis': 'Temeşvar (Timișoara)', 'Brasov': 'Braşov (Brașov)', 'Sibiu': 'Sibiu',
  'Iasi': 'Yaş (Iași)', 'Prahova': 'Prahova (Ploiești, Sinaia)', 'Bihor': 'Bihor (Oradea)',
  'Arad': 'Arad', 'Maramures': 'Maramureș (Baia Mare)', 'Suceava': 'Suceava (Bucovina)',
  'Tulcea': 'Tulça (Tuna Deltası)', 'Bucharest': 'Bükreş (Başkent)', 'Ilfov': 'Ilfov (Bükreş Çevresi)',

  // ─── BULGARİSTAN ───────────────────────────────────────────
  'Varna': 'Varna', 'Burgas': 'Burgaz', 'Plovdiv': 'Filibe (Plovdiv)',
  'Grad Sofiya': 'Sofya (Başkent)', 'Sofia': 'Sofya Bölgesi', 'Ruse': 'Rusçuk (Ruse)',
  'Stara Zagora': 'Eski Zağra', 'Veliko Tarnovo': 'Veliko Tırnovo', 'Kardzhali': 'Kırcaali',
  'Haskovo': 'Hasköy', 'Shumen': 'Şumnu', 'Dobrich': 'Hacıoğlu Pazarcık (Dobriç)',
  'Blagoevgrad': 'Yukarı Cuma (Bansko)', 'Smolyan': 'Paşmaklı (Smolyan, Pamporovo)',
  'Pleven': 'Plevne', 'Sliven': 'İslimiye',

  // ─── BOSNA-HERSEK ──────────────────────────────────────────
  'Herzegovina-Neretva': 'Hersek (Mostar)', 'Sarajevo': 'Saraybosna (Başkent)',
  'Banja Luka': 'Banja Luka', 'Tuzla': 'Tuzla', 'Zenica-Doboj': 'Zenica',
  'Una-Sana': 'Una-Sana (Bihać)', 'Central Bosnia': 'Orta Bosna (Travnik, Jajce)',
  'Trebinje': 'Trebinje', 'West Herzegovina': 'Batı Hersek (Široki Brijeg)',
  'Brčko Distrikt': 'Brčko Bölgesi', 'Bijeljina': 'Bijeljina',

  // ─── KARADAĞ ───────────────────────────────────────────────
  'Kotor': 'Kotor', 'Budva': 'Budva', 'Podgorica': 'Podgorica (Başkent)',
  'Herceg Novi': 'Herceg Novi', 'Tivat': 'Tivat', 'Bar': 'Bar', 'Ulcinj': 'Ülgün (Ulcinj)',
  'Cetinje': 'Çetine', 'Žabljak': 'Žabljak (Durmitor)', 'Kolašin': 'Kolašin',
  'Nikšic': 'Nikšić',

  // ─── HIRVATİSTAN ───────────────────────────────────────────
  'Dubrovacko-Neretvanska': 'Dubrovnik', 'Splitsko-Dalmatinska': 'Dalmaçya (Split)',
  'Zadarska': 'Zadar', 'Istarska': 'İstriya (Pula, Rovinj)',
  'Primorsko-Goranska': 'Kvarner (Rijeka, Opatija)', 'Grad Zagreb': 'Zagreb (Başkent)',
  'Šibensko-Kninska': 'Şibenik (Šibenik, Krka)', 'Licko-Senjska': 'Lika (Plitvice Gölleri)',
  'Osjecko-Baranjska': 'Slavonya (Osijek)', 'Varaždinska': 'Varaždin',

  // ─── KUZEY MAKEDONYA ───────────────────────────────────────
  'Güneybatı (Ohri / Struga)': 'Ohri ve Struga', 'Polog (Kalkandelen / Tetovo)': 'Kalkandelen (Tetovo)',
  'Pelagonya (Manastır / Bitola)': 'Manastır (Bitola)', 'Üsküp Bölgesi (Skopje)': 'Üsküp (Başkent)',
  'Güneydoğu (Ustrumca)': 'Ustrumca', 'Vardar (Köprülü / Veles)': 'Köprülü (Veles)',
  'Kuzeydoğu (Kumanova)': 'Kumanova', 'Doğu (İştip)': 'İştip',

  // ─── ARNAVUTLUK ────────────────────────────────────────────
  'Tiranë': 'Tiran (Başkent)', 'Durrës': 'Dıraç (Durrës)', 'Vlorë': 'Avlonya (Vlorë, Saranda)',
  'Shkodër': 'İşkodra', 'Berat': 'Berat', 'Gjirokastër': 'Ergiri (Gjirokastër)',
  'Korçë': 'Görice (Korçë)', 'Elbasan': 'İlbasan', 'Lezhë': 'Leş',

  // ─── SIRBİSTAN ─────────────────────────────────────────────
  'Grad Beograd': 'Belgrad (Başkent)', 'Južno-Backi': 'Voyvodina (Novi Sad)',
  'Nišavski': 'Niş', 'Raški': 'Sancak (Yeni Pazar)', 'Zlatiborski': 'Zlatibor (Užice)',
  'Šumadijski': 'Kragujevac', 'Severno-Backi': 'Subotica',

  // ─── KIBRIS ────────────────────────────────────────────────
  'Nicosia': 'Lefkoşa (Başkent)', 'Limassol': 'Limasol', 'Larnaca': 'Larnaka',
  'Paphos': 'Baf (Paphos)', 'Famagusta': 'Gazimağusa',

  // ─── ÖZBEKİSTAN ────────────────────────────────────────────
  'Samarkand': 'Semerkant', 'Bukhoro': 'Buhara', 'Khorezm': 'Harezm (Hive)',
  'Tashkent': 'Taşkent (Başkent)', 'Ferghana': 'Fergana Vadisi', 'Namangan': 'Namangan',
  'Andijon': 'Andican',

  // ─── KAZAKİSTAN ────────────────────────────────────────────
  'Almaty City': 'Almatı', 'Astana': 'Astana (Başkent)', 'Almaty': 'Almatı Eyaleti',
  'South Kazakhstan': 'Güney Kazakistan (Çimkent, Türkistan)', 'Mangghystau': 'Mangıstau (Aktau)',

  // ─── BİRLEŞİK ARAP EMİRLİKLERİ ─────────────────────────────
  'Dubay': 'Dubai', 'Abu Dhabi': 'Abu Dabi (Başkent)', 'Sharjah': 'Şarika (Sharjah)',
  'Ras Al Khaymah': 'Resü\'l-Hayme', 'Ajman': 'Acman', 'Fujayrah': 'Füceyre',

  // ─── MISIR ─────────────────────────────────────────────────
  'Al Qahirah': 'Kahire (Başkent)', 'Al Jizah': 'Gize (Piramitler)',
  'Al Iskandariyah': 'İskenderiye (Alexandria)', 'Janub Sina\'': 'Güney Sina (Şarm El-Şeyh)',
  'Al Bahr al Ahmar': 'Kızıldeniz (Hurgada)', 'Luxor': 'Luksor', 'Aswan': 'Asvan',

  // ─── FAS ───────────────────────────────────────────────────
  'Grand Casablanca': 'Kazablanka', 'Marrakech - Tensift - Al Haouz': 'Marakeş',
  'Fès - Boulemane': 'Fes', 'Tanger - Tétouan': 'Tanca (Cebelitarık)',
  'Rabat - Salé - Zemmour - Zaer': 'Rabat (Başkent)', 'Souss - Massa - Draâ': 'Agadir',

  // ─── SUUDİ ARABİSTAN ───────────────────────────────────────
  'Makkah': 'Mekke (Cidde)', 'Al Madinah': 'Medine', 'Ar Riyad': 'Riyad (Başkent)',
  'Ash Sharqiyah': 'Doğu Eyaleti (Dammam, Khobar)',

  // ─── TAYLAND ───────────────────────────────────────────────
  'Phuket': 'Phuket', 'Bangkok Metropolis': 'Bangkok (Başkent)',
  'Chon Buri': 'Pattaya (Chonburi)', 'Chiang Mai': 'Chiang Mai',
  'Krabi': 'Krabi (Phi Phi)', 'Surat Thani': 'Koh Samui',

  // ─── ENDONEZYA ─────────────────────────────────────────────
  'Bali': 'Bali', 'Jakarta Raya': 'Cakarta (Başkent)', 'Yogyakarta': 'Yogyakarta',
  'Jawa Timur': 'Doğu Cava (Surabaya)', 'Jawa Barat': 'Batı Cava (Bandung)',
  'Nusa Tenggara Barat': 'Lombok (Gili Adaları)',
};

export const COUNTRY_TR_NAMES = {
  'Turkey': 'Türkiye', 'Germany': 'Almanya', 'France': 'Fransa', 'Italy': 'İtalya',
  'Spain': 'İspanya', 'United Kingdom': 'İngiltere', 'United States of America': 'Amerika Birleşik Devletleri',
  'United States': 'Amerika Birleşik Devletleri', 'Netherlands': 'Hollanda', 'Greece': 'Yunanistan',
  'Austria': 'Avusturya', 'Switzerland': 'İsviçre', 'Japan': 'Japonya', 'United Arab Emirates': 'Birleşik Arap Emirlikleri',
  'Russia': 'Rusya', 'Portugal': 'Portekiz', 'Belgium': 'Belçika', 'Sweden': 'İsveç',
  'Norway': 'Norveç', 'Finland': 'Finlandiya', 'Denmark': 'Danimarka', 'Poland': 'Polonya',
  'Czech Republic': 'Çekya', 'Czechia': 'Çekya', 'Hungary': 'Macaristan', 'Romania': 'Romanya',
  'Bulgaria': 'Bulgaristan', 'Croatia': 'Hırvatistan', 'Serbia': 'Sırbistan', 'Bosnia and Herzegovina': 'Bosna-Hersek',
  'Montenegro': 'Karadağ', 'Albania': 'Arnavutluk', 'North Macedonia': 'Kuzey Makedonya',
  'Macedonia': 'Kuzey Makedonya', 'Kosovo': 'Kosova', 'Slovenia': 'Slovenya', 'Slovakia': 'Slovakya',
  'Ireland': 'İrlanda', 'Iceland': 'İzlanda', 'Cyprus': 'Kıbrıs', 'Malta': 'Malta',
  'Luxembourg': 'Lüksemburg', 'Georgia': 'Gürcistan', 'Armenia': 'Ermenistan', 'Azerbaijan': 'Azerbaycan',
  'Iran': 'İran', 'Iraq': 'Irak', 'Syria': 'Suriye', 'Lebanon': 'Lübnan', 'Jordan': 'Ürdün',
  'Israel': 'İsrail', 'Saudi Arabia': 'Suudi Arabistan', 'Qatar': 'Katar', 'Kuwait': 'Kuveyt',
  'Oman': 'Umman', 'Yemen': 'Yemen', 'Egypt': 'Mısır', 'Morocco': 'Fas', 'Algeria': 'Cezayir',
  'Tunisia': 'Tunus', 'Libya': 'Libya', 'South Africa': 'Güney Afrika', 'Kenya': 'Kenya',
  'Tanzania': 'Tanzanya', 'Ethiopia': 'Etiyopya', 'Nigeria': 'Nijerya', 'Ghana': 'Gana',
  'Senegal': 'Senegal', 'China': 'Çin', 'India': 'Hindistan', 'South Korea': 'Güney Kore',
  'Korea': 'Güney Kore', 'North Korea': 'Kuzey Kore', 'Thailand': 'Tayland', 'Vietnam': 'Vietnam',
  'Indonesia': 'Endonezya', 'Malaysia': 'Malezya', 'Singapore': 'Singapur', 'Philippines': 'Filipinler',
  'Pakistan': 'Pakistan', 'Bangladesh': 'Bangladeş', 'Kazakhstan': 'Kazakistan', 'Uzbekistan': 'Özbekistan',
  'Turkmenistan': 'Türkmenistan', 'Kyrgyzstan': 'Kırgızistan', 'Tajikistan': 'Tacikistan',
  'Mongolia': 'Moğolistan', 'Canada': 'Kanada', 'Mexico': 'Meksika', 'Brazil': 'Brezilya',
  'Argentina': 'Arjantin', 'Chile': 'Şili', 'Colombia': 'Kolombiya', 'Peru': 'Peru',
  'Ecuador': 'Ekvador', 'Uruguay': 'Uruguay', 'Paraguay': 'Paraguay', 'Bolivia': 'Bolivya',
  'Venezuela': 'Venezuela', 'Cuba': 'Küba', 'Dominican Republic': 'Dominik Cumhuriyeti',
  'Costa Rica': 'Kosta Rika', 'Panama': 'Panama', 'Australia': 'Avustralya', 'New Zealand': 'Yeni Zelanda'
};

export const REGION_EN_NAMES = {
  'Güneybatı (Ohri / Struga)': 'Southwestern (Ohrid / Struga)',
  'Polog (Kalkandelen / Tetovo)': 'Polog (Tetovo)',
  'Pelagonya (Manastır / Bitola)': 'Pelagonia (Bitola)',
  'Üsküp Bölgesi (Skopje)': 'Skopje Region',
  'Güneydoğu (Ustrumca)': 'Southeastern (Strumica)',
  'Vardar (Köprülü / Veles)': 'Vardar (Veles)',
  'Kuzeydoğu (Kumanova)': 'Northeastern (Kumanovo)',
  'Doğu (İştip)': 'Eastern (Štip)'
};

export function getLocalizedName(rawName, _countryCode, lang = getLanguage()) {
  if (!rawName) return lang === 'en' ? 'Unknown Region' : 'Bilinmeyen Bölge';
  if (lang === 'en') {
    return REGION_EN_NAMES[rawName] || rawName;
  }
  return REGION_TR_NAMES[rawName] || rawName;
}

export function getCountryLocalizedName(englishName, lang = getLanguage()) {
  if (!englishName) return lang === 'en' ? 'Unknown Country' : 'Bilinmeyen Ülke';
  if (lang === 'en') return englishName;
  return COUNTRY_TR_NAMES[englishName] || englishName;
}
