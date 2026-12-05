// worldData.js - Tam Dünya Ülkeleri ve Kıtaları Veri Seti (241 Ülke)
import { getLanguage } from '../utils/i18n.js';

export const WORLD_CONTINENTS = [
  { id: 'europe', name: 'Avrupa', nameEn: 'Europe', color: '#6366f1' },
  { id: 'asia', name: 'Asya', nameEn: 'Asia', color: '#f59e0b' },
  { id: 'africa', name: 'Afrika', nameEn: 'Africa', color: '#10b981' },
  { id: 'north_america', name: 'Kuzey Amerika', nameEn: 'North America', color: '#ef4444' },
  { id: 'south_america', name: 'Güney Amerika', nameEn: 'South America', color: '#ec4899' },
  { id: 'oceania', name: 'Okyanusya', nameEn: 'Oceania', color: '#06b6d4' }
];

const EXTRA_CONTINENT_NAMES = {
  antarctica: { name: 'Antarktika', nameEn: 'Antarctica' }
};

export function getContinentName(continentKey, lang = getLanguage()) {
  if (!continentKey) return '';
  const normalized = String(continentKey).trim();
  const lower = normalized.toLowerCase();
  const match = WORLD_CONTINENTS.find(
    c => c.id === lower || c.name.toLowerCase() === lower || c.nameEn.toLowerCase() === lower
  ) || EXTRA_CONTINENT_NAMES[lower];
  if (match) {
    return lang === 'en' ? match.nameEn : match.name;
  }
  if (lower === 'antarktika' || lower === 'antarctica') {
    return lang === 'en' ? 'Antarctica' : 'Antarktika';
  }
  return normalized;
}

export const TOTAL_WORLD_COUNTRIES_BENCHMARK = 195;

export const WORLD_COUNTRIES = [
  {
    "code": "ID",
    "name": "Endonezya",
    "nameEn": "Indonesia",
    "continent": "asia",
    "flag": "🇮🇩"
  },
  {
    "code": "MY",
    "name": "Malezya",
    "nameEn": "Malaysia",
    "continent": "asia",
    "flag": "🇲🇾"
  },
  {
    "code": "CL",
    "name": "Şili",
    "nameEn": "Chile",
    "continent": "south_america",
    "flag": "🇨🇱"
  },
  {
    "code": "BO",
    "name": "Bolivya",
    "nameEn": "Bolivia",
    "continent": "south_america",
    "flag": "🇧🇴"
  },
  {
    "code": "PE",
    "name": "Peru",
    "nameEn": "Peru",
    "continent": "south_america",
    "flag": "🇵🇪"
  },
  {
    "code": "AR",
    "name": "Arjantin",
    "nameEn": "Argentina",
    "continent": "south_america",
    "flag": "🇦🇷"
  },
  {
    "code": "CY",
    "name": "Kıbrıs",
    "nameEn": "Cyprus",
    "continent": "europe",
    "flag": "🇨🇾"
  },
  {
    "code": "IN",
    "name": "Hindistan",
    "nameEn": "India",
    "continent": "asia",
    "flag": "🇮🇳"
  },
  {
    "code": "CN",
    "name": "Çin",
    "nameEn": "China",
    "continent": "asia",
    "flag": "🇨🇳"
  },
  {
    "code": "IL",
    "name": "İsrail",
    "nameEn": "Israel",
    "continent": "asia",
    "flag": ""
  },
  {
    "code": "PS",
    "name": "Filistin",
    "nameEn": "Palestine",
    "continent": "asia",
    "flag": "🇵🇸"
  },
  {
    "code": "LB",
    "name": "Lübnan",
    "nameEn": "Lebanon",
    "continent": "asia",
    "flag": "🇱🇧"
  },
  {
    "code": "ET",
    "name": "Etiyopya",
    "nameEn": "Ethiopia",
    "continent": "africa",
    "flag": "🇪🇹"
  },
  {
    "code": "SS",
    "name": "Güney Sudan",
    "nameEn": "South Sudan",
    "continent": "africa",
    "flag": "🇸🇸"
  },
  {
    "code": "SO",
    "name": "Somali",
    "nameEn": "Somalia",
    "continent": "africa",
    "flag": "🇸🇴"
  },
  {
    "code": "KE",
    "name": "Kenya",
    "nameEn": "Kenya",
    "continent": "africa",
    "flag": "🇰🇪"
  },
  {
    "code": "MW",
    "name": "Malavi",
    "nameEn": "Malawi",
    "continent": "africa",
    "flag": "🇲🇼"
  },
  {
    "code": "TZ",
    "name": "Tanzanya",
    "nameEn": "United Republic of Tanzania",
    "continent": "africa",
    "flag": "🇹🇿"
  },
  {
    "code": "SY",
    "name": "Suriye",
    "nameEn": "Syria",
    "continent": "asia",
    "flag": "🇸🇾"
  },
  {
    "code": "XS",
    "name": "Somaliland",
    "nameEn": "Somaliland",
    "continent": "africa",
    "flag": "🇽🇸"
  },
  {
    "code": "FR",
    "name": "Fransa",
    "nameEn": "France",
    "continent": "europe",
    "flag": "🇫🇷"
  },
  {
    "code": "SR",
    "name": "Surinam",
    "nameEn": "Suriname",
    "continent": "south_america",
    "flag": "🇸🇷"
  },
  {
    "code": "GY",
    "name": "Guyana",
    "nameEn": "Guyana",
    "continent": "south_america",
    "flag": "🇬🇾"
  },
  {
    "code": "KR",
    "name": "Güney Kore",
    "nameEn": "South Korea",
    "continent": "asia",
    "flag": "🇰🇷"
  },
  {
    "code": "KP",
    "name": "Kuzey Kore",
    "nameEn": "North Korea",
    "continent": "asia",
    "flag": "🇰🇵"
  },
  {
    "code": "MA",
    "name": "Fas",
    "nameEn": "Morocco",
    "continent": "africa",
    "flag": "🇲🇦"
  },
  {
    "code": "EH",
    "name": "Batı Sahra",
    "nameEn": "Western Sahara",
    "continent": "africa",
    "flag": "🇪🇭"
  },
  {
    "code": "CR",
    "name": "Kosta Rika",
    "nameEn": "Costa Rica",
    "continent": "north_america",
    "flag": "🇨🇷"
  },
  {
    "code": "NI",
    "name": "Nikaragua",
    "nameEn": "Nicaragua",
    "continent": "north_america",
    "flag": "🇳🇮"
  },
  {
    "code": "CG",
    "name": "Kongo Cumhuriyeti",
    "nameEn": "Republic of the Congo",
    "continent": "africa",
    "flag": "🇨🇬"
  },
  {
    "code": "CD",
    "name": "Demokratik Kongo Cumhuriyeti",
    "nameEn": "Democratic Republic of the Congo",
    "continent": "africa",
    "flag": "🇨🇩"
  },
  {
    "code": "BT",
    "name": "Butan",
    "nameEn": "Bhutan",
    "continent": "asia",
    "flag": "🇧🇹"
  },
  {
    "code": "UA",
    "name": "Ukrayna",
    "nameEn": "Ukraine",
    "continent": "europe",
    "flag": "🇺🇦"
  },
  {
    "code": "BY",
    "name": "Belarus",
    "nameEn": "Belarus",
    "continent": "europe",
    "flag": "🇧🇾"
  },
  {
    "code": "NA",
    "name": "Namibya",
    "nameEn": "Namibia",
    "continent": "africa",
    "flag": "🇳🇦"
  },
  {
    "code": "ZA",
    "name": "Güney Afrika",
    "nameEn": "South Africa",
    "continent": "africa",
    "flag": "🇿🇦"
  },
  {
    "code": "MF",
    "name": "Saint Martin",
    "nameEn": "Saint Martin",
    "continent": "north_america",
    "flag": "🇲🇫"
  },
  {
    "code": "SX",
    "name": "Sint Maarten",
    "nameEn": "Sint Maarten",
    "continent": "north_america",
    "flag": "🇸🇽"
  },
  {
    "code": "OM",
    "name": "Umman",
    "nameEn": "Oman",
    "continent": "asia",
    "flag": "🇴🇲"
  },
  {
    "code": "UZ",
    "name": "Özbekistan",
    "nameEn": "Uzbekistan",
    "continent": "asia",
    "flag": "🇺🇿"
  },
  {
    "code": "KZ",
    "name": "Kazakistan",
    "nameEn": "Kazakhstan",
    "continent": "asia",
    "flag": "🇰🇿"
  },
  {
    "code": "TJ",
    "name": "Tacikistan",
    "nameEn": "Tajikistan",
    "continent": "asia",
    "flag": "🇹🇯"
  },
  {
    "code": "LT",
    "name": "Litvanya",
    "nameEn": "Lithuania",
    "continent": "europe",
    "flag": "🇱🇹"
  },
  {
    "code": "BR",
    "name": "Brezilya",
    "nameEn": "Brazil",
    "continent": "south_america",
    "flag": "🇧🇷"
  },
  {
    "code": "UY",
    "name": "Uruguay",
    "nameEn": "Uruguay",
    "continent": "south_america",
    "flag": "🇺🇾"
  },
  {
    "code": "MN",
    "name": "Moğolistan",
    "nameEn": "Mongolia",
    "continent": "asia",
    "flag": "🇲🇳"
  },
  {
    "code": "RU",
    "name": "Rusya",
    "nameEn": "Russia",
    "continent": "europe",
    "flag": "🇷🇺"
  },
  {
    "code": "CZ",
    "name": "Çekya",
    "nameEn": "Czechia",
    "continent": "europe",
    "flag": "🇨🇿"
  },
  {
    "code": "DE",
    "name": "Almanya",
    "nameEn": "Germany",
    "continent": "europe",
    "flag": "🇩🇪"
  },
  {
    "code": "EE",
    "name": "Estonya",
    "nameEn": "Estonia",
    "continent": "europe",
    "flag": "🇪🇪"
  },
  {
    "code": "LV",
    "name": "Letonya",
    "nameEn": "Latvia",
    "continent": "europe",
    "flag": "🇱🇻"
  },
  {
    "code": "NO",
    "name": "Norveç",
    "nameEn": "Norway",
    "continent": "europe",
    "flag": "🇳🇴"
  },
  {
    "code": "SE",
    "name": "İsveç",
    "nameEn": "Sweden",
    "continent": "europe",
    "flag": "🇸🇪"
  },
  {
    "code": "FI",
    "name": "Finlandiya",
    "nameEn": "Finland",
    "continent": "europe",
    "flag": "🇫🇮"
  },
  {
    "code": "VN",
    "name": "Vietnam",
    "nameEn": "Vietnam",
    "continent": "asia",
    "flag": "🇻🇳"
  },
  {
    "code": "KH",
    "name": "Kamboçya",
    "nameEn": "Cambodia",
    "continent": "asia",
    "flag": "🇰🇭"
  },
  {
    "code": "LU",
    "name": "Lüksemburg",
    "nameEn": "Luxembourg",
    "continent": "europe",
    "flag": "🇱🇺"
  },
  {
    "code": "AE",
    "name": "Birleşik Arap Emirlikleri",
    "nameEn": "United Arab Emirates",
    "continent": "asia",
    "flag": "🇦🇪"
  },
  {
    "code": "BE",
    "name": "Belçika",
    "nameEn": "Belgium",
    "continent": "europe",
    "flag": "🇧🇪"
  },
  {
    "code": "GE",
    "name": "Gürcistan",
    "nameEn": "Georgia",
    "continent": "asia",
    "flag": "🇬🇪"
  },
  {
    "code": "MK",
    "name": "Kuzey Makedonya",
    "nameEn": "North Macedonia",
    "continent": "europe",
    "flag": "🇲🇰"
  },
  {
    "code": "AL",
    "name": "Arnavutluk",
    "nameEn": "Albania",
    "continent": "europe",
    "flag": "🇦🇱"
  },
  {
    "code": "AZ",
    "name": "Azerbaycan",
    "nameEn": "Azerbaijan",
    "continent": "asia",
    "flag": "🇦🇿"
  },
  {
    "code": "XK",
    "name": "Kosova",
    "nameEn": "Kosovo",
    "continent": "europe",
    "flag": "🇽🇰"
  },
  {
    "code": "TR",
    "name": "Türkiye",
    "nameEn": "Türkiye",
    "continent": "europe",
    "flag": "🇹🇷"
  },
  {
    "code": "ES",
    "name": "İspanya",
    "nameEn": "Spain",
    "continent": "europe",
    "flag": "🇪🇸"
  },
  {
    "code": "LA",
    "name": "Laos",
    "nameEn": "Laos",
    "continent": "asia",
    "flag": "🇱🇦"
  },
  {
    "code": "KG",
    "name": "Kırgızistan",
    "nameEn": "Kyrgyzstan",
    "continent": "asia",
    "flag": "🇰🇬"
  },
  {
    "code": "AM",
    "name": "Ermenistan",
    "nameEn": "Armenia",
    "continent": "asia",
    "flag": "🇦🇲"
  },
  {
    "code": "DK",
    "name": "Danimarka",
    "nameEn": "Denmark",
    "continent": "europe",
    "flag": "🇩🇰"
  },
  {
    "code": "LY",
    "name": "Libya",
    "nameEn": "Libya",
    "continent": "africa",
    "flag": "🇱🇾"
  },
  {
    "code": "TN",
    "name": "Tunus",
    "nameEn": "Tunisia",
    "continent": "africa",
    "flag": "🇹🇳"
  },
  {
    "code": "RO",
    "name": "Romanya",
    "nameEn": "Romania",
    "continent": "europe",
    "flag": "🇷🇴"
  },
  {
    "code": "HU",
    "name": "Macaristan",
    "nameEn": "Hungary",
    "continent": "europe",
    "flag": "🇭🇺"
  },
  {
    "code": "SK",
    "name": "Slovakya",
    "nameEn": "Slovakia",
    "continent": "europe",
    "flag": "🇸🇰"
  },
  {
    "code": "PL",
    "name": "Polonya",
    "nameEn": "Poland",
    "continent": "europe",
    "flag": "🇵🇱"
  },
  {
    "code": "IE",
    "name": "İrlanda",
    "nameEn": "Ireland",
    "continent": "europe",
    "flag": "🇮🇪"
  },
  {
    "code": "GB",
    "name": "İngiltere",
    "nameEn": "United Kingdom",
    "continent": "europe",
    "flag": "🇬🇧"
  },
  {
    "code": "GR",
    "name": "Yunanistan",
    "nameEn": "Greece",
    "continent": "europe",
    "flag": "🇬🇷"
  },
  {
    "code": "ZM",
    "name": "Zambiya",
    "nameEn": "Zambia",
    "continent": "africa",
    "flag": "🇿🇲"
  },
  {
    "code": "SL",
    "name": "Sierra Leone",
    "nameEn": "Sierra Leone",
    "continent": "africa",
    "flag": "🇸🇱"
  },
  {
    "code": "GN",
    "name": "Gine",
    "nameEn": "Guinea",
    "continent": "africa",
    "flag": "🇬🇳"
  },
  {
    "code": "LR",
    "name": "Liberya",
    "nameEn": "Liberia",
    "continent": "africa",
    "flag": "🇱🇷"
  },
  {
    "code": "CF",
    "name": "Orta Afrika Cumhuriyeti",
    "nameEn": "Central African Republic",
    "continent": "africa",
    "flag": "🇨🇫"
  },
  {
    "code": "SD",
    "name": "Sudan",
    "nameEn": "Sudan",
    "continent": "africa",
    "flag": "🇸🇩"
  },
  {
    "code": "DJ",
    "name": "Cibuti",
    "nameEn": "Djibouti",
    "continent": "africa",
    "flag": "🇩🇯"
  },
  {
    "code": "ER",
    "name": "Eritre",
    "nameEn": "Eritrea",
    "continent": "africa",
    "flag": "🇪🇷"
  },
  {
    "code": "AT",
    "name": "Avusturya",
    "nameEn": "Austria",
    "continent": "europe",
    "flag": "🇦🇹"
  },
  {
    "code": "IQ",
    "name": "Irak",
    "nameEn": "Iraq",
    "continent": "asia",
    "flag": "🇮🇶"
  },
  {
    "code": "IT",
    "name": "İtalya",
    "nameEn": "Italy",
    "continent": "europe",
    "flag": "🇮🇹"
  },
  {
    "code": "CH",
    "name": "İsviçre",
    "nameEn": "Switzerland",
    "continent": "europe",
    "flag": "🇨🇭"
  },
  {
    "code": "IR",
    "name": "İran",
    "nameEn": "Iran",
    "continent": "asia",
    "flag": "🇮🇷"
  },
  {
    "code": "NL",
    "name": "Hollanda",
    "nameEn": "Netherlands",
    "continent": "europe",
    "flag": "🇳🇱"
  },
  {
    "code": "LI",
    "name": "Lihtenştayn",
    "nameEn": "Liechtenstein",
    "continent": "europe",
    "flag": "🇱🇮"
  },
  {
    "code": "CI",
    "name": "Fildişi Sahili",
    "nameEn": "Ivory Coast",
    "continent": "africa",
    "flag": "🇨🇮"
  },
  {
    "code": "RS",
    "name": "Sırbistan",
    "nameEn": "Republic of Serbia",
    "continent": "europe",
    "flag": "🇷🇸"
  },
  {
    "code": "ML",
    "name": "Mali",
    "nameEn": "Mali",
    "continent": "africa",
    "flag": "🇲🇱"
  },
  {
    "code": "SN",
    "name": "Senegal",
    "nameEn": "Senegal",
    "continent": "africa",
    "flag": "🇸🇳"
  },
  {
    "code": "NG",
    "name": "Nijerya",
    "nameEn": "Nigeria",
    "continent": "africa",
    "flag": "🇳🇬"
  },
  {
    "code": "BJ",
    "name": "Benin",
    "nameEn": "Benin",
    "continent": "africa",
    "flag": "🇧🇯"
  },
  {
    "code": "AO",
    "name": "Angola",
    "nameEn": "Angola",
    "continent": "africa",
    "flag": "🇦🇴"
  },
  {
    "code": "HR",
    "name": "Hırvatistan",
    "nameEn": "Croatia",
    "continent": "europe",
    "flag": "🇭🇷"
  },
  {
    "code": "SI",
    "name": "Slovenya",
    "nameEn": "Slovenia",
    "continent": "europe",
    "flag": "🇸🇮"
  },
  {
    "code": "QA",
    "name": "Katar",
    "nameEn": "Qatar",
    "continent": "asia",
    "flag": "🇶🇦"
  },
  {
    "code": "SA",
    "name": "Suudi Arabistan",
    "nameEn": "Saudi Arabia",
    "continent": "asia",
    "flag": "🇸🇦"
  },
  {
    "code": "BW",
    "name": "Botswana",
    "nameEn": "Botswana",
    "continent": "africa",
    "flag": "🇧🇼"
  },
  {
    "code": "ZW",
    "name": "Zimbabve",
    "nameEn": "Zimbabwe",
    "continent": "africa",
    "flag": "🇿🇼"
  },
  {
    "code": "PK",
    "name": "Pakistan",
    "nameEn": "Pakistan",
    "continent": "asia",
    "flag": "🇵🇰"
  },
  {
    "code": "BG",
    "name": "Bulgaristan",
    "nameEn": "Bulgaria",
    "continent": "europe",
    "flag": "🇧🇬"
  },
  {
    "code": "TH",
    "name": "Tayland",
    "nameEn": "Thailand",
    "continent": "asia",
    "flag": "🇹🇭"
  },
  {
    "code": "SM",
    "name": "San Marino",
    "nameEn": "San Marino",
    "continent": "europe",
    "flag": "🇸🇲"
  },
  {
    "code": "HT",
    "name": "Haiti",
    "nameEn": "Haiti",
    "continent": "north_america",
    "flag": "🇭🇹"
  },
  {
    "code": "DO",
    "name": "Dominik Cumhuriyeti",
    "nameEn": "Dominican Republic",
    "continent": "north_america",
    "flag": "🇩🇴"
  },
  {
    "code": "TD",
    "name": "Çad",
    "nameEn": "Chad",
    "continent": "africa",
    "flag": "🇹🇩"
  },
  {
    "code": "KW",
    "name": "Kuveyt",
    "nameEn": "Kuwait",
    "continent": "asia",
    "flag": "🇰🇼"
  },
  {
    "code": "SV",
    "name": "El Salvador",
    "nameEn": "El Salvador",
    "continent": "north_america",
    "flag": "🇸🇻"
  },
  {
    "code": "GT",
    "name": "Guatemala",
    "nameEn": "Guatemala",
    "continent": "north_america",
    "flag": "🇬🇹"
  },
  {
    "code": "TL",
    "name": "Doğu Timor",
    "nameEn": "East Timor",
    "continent": "asia",
    "flag": "🇹🇱"
  },
  {
    "code": "BN",
    "name": "Brunei",
    "nameEn": "Brunei",
    "continent": "asia",
    "flag": "🇧🇳"
  },
  {
    "code": "MC",
    "name": "Monako",
    "nameEn": "Monaco",
    "continent": "europe",
    "flag": "🇲🇨"
  },
  {
    "code": "DZ",
    "name": "Cezayir",
    "nameEn": "Algeria",
    "continent": "africa",
    "flag": "🇩🇿"
  },
  {
    "code": "MZ",
    "name": "Mozambik",
    "nameEn": "Mozambique",
    "continent": "africa",
    "flag": "🇲🇿"
  },
  {
    "code": "SZ",
    "name": "Esvatini",
    "nameEn": "eSwatini",
    "continent": "africa",
    "flag": "🇸🇿"
  },
  {
    "code": "BI",
    "name": "Burundi",
    "nameEn": "Burundi",
    "continent": "africa",
    "flag": "🇧🇮"
  },
  {
    "code": "RW",
    "name": "Ruanda",
    "nameEn": "Rwanda",
    "continent": "africa",
    "flag": "🇷🇼"
  },
  {
    "code": "MM",
    "name": "Myanmar",
    "nameEn": "Myanmar",
    "continent": "asia",
    "flag": "🇲🇲"
  },
  {
    "code": "BD",
    "name": "Bangladeş",
    "nameEn": "Bangladesh",
    "continent": "asia",
    "flag": "🇧🇩"
  },
  {
    "code": "AD",
    "name": "Andorra",
    "nameEn": "Andorra",
    "continent": "europe",
    "flag": "🇦🇩"
  },
  {
    "code": "AF",
    "name": "Afganistan",
    "nameEn": "Afghanistan",
    "continent": "asia",
    "flag": "🇦🇫"
  },
  {
    "code": "ME",
    "name": "Karadağ",
    "nameEn": "Montenegro",
    "continent": "europe",
    "flag": "🇲🇪"
  },
  {
    "code": "BA",
    "name": "Bosna-Hersek",
    "nameEn": "Bosnia and Herzegovina",
    "continent": "europe",
    "flag": "🇧🇦"
  },
  {
    "code": "UG",
    "name": "Uganda",
    "nameEn": "Uganda",
    "continent": "africa",
    "flag": "🇺🇬"
  },
  {
    "code": "CU",
    "name": "Küba",
    "nameEn": "Cuba",
    "continent": "north_america",
    "flag": "🇨🇺"
  },
  {
    "code": "HN",
    "name": "Honduras",
    "nameEn": "Honduras",
    "continent": "north_america",
    "flag": "🇭🇳"
  },
  {
    "code": "EC",
    "name": "Ekvador",
    "nameEn": "Ecuador",
    "continent": "south_america",
    "flag": "🇪🇨"
  },
  {
    "code": "CO",
    "name": "Kolombiya",
    "nameEn": "Colombia",
    "continent": "south_america",
    "flag": "🇨🇴"
  },
  {
    "code": "PY",
    "name": "Paraguay",
    "nameEn": "Paraguay",
    "continent": "south_america",
    "flag": "🇵🇾"
  },
  {
    "code": "PT",
    "name": "Portekiz",
    "nameEn": "Portugal",
    "continent": "europe",
    "flag": "🇵🇹"
  },
  {
    "code": "MD",
    "name": "Moldova",
    "nameEn": "Moldova",
    "continent": "europe",
    "flag": "🇲🇩"
  },
  {
    "code": "TM",
    "name": "Türkmenistan",
    "nameEn": "Turkmenistan",
    "continent": "asia",
    "flag": "🇹🇲"
  },
  {
    "code": "JO",
    "name": "Ürdün",
    "nameEn": "Jordan",
    "continent": "asia",
    "flag": "🇯🇴"
  },
  {
    "code": "NP",
    "name": "Nepal",
    "nameEn": "Nepal",
    "continent": "asia",
    "flag": "🇳🇵"
  },
  {
    "code": "LS",
    "name": "Lesoto",
    "nameEn": "Lesotho",
    "continent": "africa",
    "flag": "🇱🇸"
  },
  {
    "code": "CM",
    "name": "Kamerun",
    "nameEn": "Cameroon",
    "continent": "africa",
    "flag": "🇨🇲"
  },
  {
    "code": "GA",
    "name": "Gabon",
    "nameEn": "Gabon",
    "continent": "africa",
    "flag": "🇬🇦"
  },
  {
    "code": "NE",
    "name": "Nijer",
    "nameEn": "Niger",
    "continent": "africa",
    "flag": "🇳🇪"
  },
  {
    "code": "BF",
    "name": "Burkina Faso",
    "nameEn": "Burkina Faso",
    "continent": "africa",
    "flag": "🇧🇫"
  },
  {
    "code": "TG",
    "name": "Togo",
    "nameEn": "Togo",
    "continent": "africa",
    "flag": "🇹🇬"
  },
  {
    "code": "GH",
    "name": "Gana",
    "nameEn": "Ghana",
    "continent": "africa",
    "flag": "🇬🇭"
  },
  {
    "code": "GW",
    "name": "Gine-Bissau",
    "nameEn": "Guinea-Bissau",
    "continent": "africa",
    "flag": "🇬🇼"
  },
  {
    "code": "GI",
    "name": "Cebelitarık",
    "nameEn": "Gibraltar",
    "continent": "europe",
    "flag": "🇬🇮"
  },
  {
    "code": "US",
    "name": "Amerika Birleşik Devletleri",
    "nameEn": "United States of America",
    "continent": "north_america",
    "flag": "🇺🇸"
  },
  {
    "code": "CA",
    "name": "Kanada",
    "nameEn": "Canada",
    "continent": "north_america",
    "flag": "🇨🇦"
  },
  {
    "code": "MX",
    "name": "Meksika",
    "nameEn": "Mexico",
    "continent": "north_america",
    "flag": "🇲🇽"
  },
  {
    "code": "BZ",
    "name": "Belize",
    "nameEn": "Belize",
    "continent": "north_america",
    "flag": "🇧🇿"
  },
  {
    "code": "PA",
    "name": "Panama",
    "nameEn": "Panama",
    "continent": "north_america",
    "flag": "🇵🇦"
  },
  {
    "code": "VE",
    "name": "Venezuela",
    "nameEn": "Venezuela",
    "continent": "south_america",
    "flag": "🇻🇪"
  },
  {
    "code": "PG",
    "name": "Papua Yeni Gine",
    "nameEn": "Papua New Guinea",
    "continent": "oceania",
    "flag": "🇵🇬"
  },
  {
    "code": "EG",
    "name": "Mısır",
    "nameEn": "Egypt",
    "continent": "africa",
    "flag": "🇪🇬"
  },
  {
    "code": "YE",
    "name": "Yemen",
    "nameEn": "Yemen",
    "continent": "asia",
    "flag": "🇾🇪"
  },
  {
    "code": "MR",
    "name": "Moritanya",
    "nameEn": "Mauritania",
    "continent": "africa",
    "flag": "🇲🇷"
  },
  {
    "code": "GQ",
    "name": "Ekvator Ginesi",
    "nameEn": "Equatorial Guinea",
    "continent": "africa",
    "flag": "🇬🇶"
  },
  {
    "code": "GM",
    "name": "Gambiya",
    "nameEn": "Gambia",
    "continent": "africa",
    "flag": "🇬🇲"
  },
  {
    "code": "HK",
    "name": "Hong Kong",
    "nameEn": "Hong Kong S.A.R.",
    "continent": "asia",
    "flag": "🇭🇰"
  },
  {
    "code": "VA",
    "name": "Vatikan",
    "nameEn": "Vatican",
    "continent": "europe",
    "flag": "🇻🇦"
  },
  {
    "code": "XN",
    "name": "Kuzey Kıbrıs",
    "nameEn": "Northern Cyprus",
    "continent": "asia",
    "flag": "🇨🇾"
  },
  {
    "code": "AQ",
    "name": "Antarktika",
    "nameEn": "Antarctica",
    "continent": "europe",
    "flag": "🇦🇶"
  },
  {
    "code": "AU",
    "name": "Avustralya",
    "nameEn": "Australia",
    "continent": "oceania",
    "flag": "🇦🇺"
  },
  {
    "code": "GL",
    "name": "Grönland",
    "nameEn": "Greenland",
    "continent": "north_america",
    "flag": "🇬🇱"
  },
  {
    "code": "FJ",
    "name": "Fiji",
    "nameEn": "Fiji",
    "continent": "oceania",
    "flag": "🇫🇯"
  },
  {
    "code": "NZ",
    "name": "Yeni Zelanda",
    "nameEn": "New Zealand",
    "continent": "oceania",
    "flag": "🇳🇿"
  },
  {
    "code": "NC",
    "name": "Yeni Kaledonya",
    "nameEn": "New Caledonia",
    "continent": "oceania",
    "flag": "🇳🇨"
  },
  {
    "code": "MG",
    "name": "Madagaskar",
    "nameEn": "Madagascar",
    "continent": "africa",
    "flag": "🇲🇬"
  },
  {
    "code": "PH",
    "name": "Filipinler",
    "nameEn": "Philippines",
    "continent": "asia",
    "flag": "🇵🇭"
  },
  {
    "code": "LK",
    "name": "Sri Lanka",
    "nameEn": "Sri Lanka",
    "continent": "asia",
    "flag": "🇱🇰"
  },
  {
    "code": "CW",
    "name": "Curaçao",
    "nameEn": "Curaçao",
    "continent": "north_america",
    "flag": "🇨🇼"
  },
  {
    "code": "AW",
    "name": "Aruba",
    "nameEn": "Aruba",
    "continent": "north_america",
    "flag": "🇦🇼"
  },
  {
    "code": "BS",
    "name": "Bahamalar",
    "nameEn": "The Bahamas",
    "continent": "north_america",
    "flag": "🇧🇸"
  },
  {
    "code": "TC",
    "name": "Turks ve Caicos Adaları",
    "nameEn": "Turks and Caicos Islands",
    "continent": "north_america",
    "flag": "🇹🇨"
  },
  {
    "code": "TW",
    "name": "Tayvan (Çin Taipeisi)",
    "nameEn": "Taiwan (Chinese Taipei)",
    "continent": "asia",
    "flag": "🌏"
  },
  {
    "code": "JP",
    "name": "Japonya",
    "nameEn": "Japan",
    "continent": "asia",
    "flag": "🇯🇵"
  },
  {
    "code": "PM",
    "name": "Saint Pierre ve Miquelon",
    "nameEn": "Saint Pierre and Miquelon",
    "continent": "north_america",
    "flag": "🇵🇲"
  },
  {
    "code": "IS",
    "name": "İzlanda",
    "nameEn": "Iceland",
    "continent": "europe",
    "flag": "🇮🇸"
  },
  {
    "code": "PN",
    "name": "Pitcairn Adaları",
    "nameEn": "Pitcairn Islands",
    "continent": "europe",
    "flag": "🇵🇳"
  },
  {
    "code": "PF",
    "name": "Fransız Polinezyası",
    "nameEn": "French Polynesia",
    "continent": "oceania",
    "flag": "🇵🇫"
  },
  {
    "code": "TF",
    "name": "Fransız Güney Toprakları",
    "nameEn": "French Southern and Antarctic Lands",
    "continent": "europe",
    "flag": "🇹🇫"
  },
  {
    "code": "SC",
    "name": "Seyşeller",
    "nameEn": "Seychelles",
    "continent": "africa",
    "flag": "🇸🇨"
  },
  {
    "code": "KI",
    "name": "Kiribati",
    "nameEn": "Kiribati",
    "continent": "oceania",
    "flag": "🇰🇮"
  },
  {
    "code": "MH",
    "name": "Marshall Adaları",
    "nameEn": "Marshall Islands",
    "continent": "oceania",
    "flag": "🇲🇭"
  },
  {
    "code": "TT",
    "name": "Trinidad ve Tobago",
    "nameEn": "Trinidad and Tobago",
    "continent": "north_america",
    "flag": "🇹🇹"
  },
  {
    "code": "GD",
    "name": "Grenada",
    "nameEn": "Grenada",
    "continent": "north_america",
    "flag": "🇬🇩"
  },
  {
    "code": "VC",
    "name": "Saint Vincent ve Grenadinler",
    "nameEn": "Saint Vincent and the Grenadines",
    "continent": "north_america",
    "flag": "🇻🇨"
  },
  {
    "code": "BB",
    "name": "Barbados",
    "nameEn": "Barbados",
    "continent": "north_america",
    "flag": "🇧🇧"
  },
  {
    "code": "LC",
    "name": "Saint Lucia",
    "nameEn": "Saint Lucia",
    "continent": "north_america",
    "flag": "🇱🇨"
  },
  {
    "code": "DM",
    "name": "Dominika",
    "nameEn": "Dominica",
    "continent": "north_america",
    "flag": "🇩🇲"
  },
  {
    "code": "UM",
    "name": "ABD Küçük Dış Adaları",
    "nameEn": "United States Minor Outlying Islands",
    "continent": "europe",
    "flag": "🇺🇲"
  },
  {
    "code": "MS",
    "name": "Montserrat",
    "nameEn": "Montserrat",
    "continent": "north_america",
    "flag": "🇲🇸"
  },
  {
    "code": "AG",
    "name": "Antigua ve Barbuda",
    "nameEn": "Antigua and Barbuda",
    "continent": "north_america",
    "flag": "🇦🇬"
  },
  {
    "code": "KN",
    "name": "Saint Kitts ve Nevis",
    "nameEn": "Saint Kitts and Nevis",
    "continent": "north_america",
    "flag": "🇰🇳"
  },
  {
    "code": "VI",
    "name": "ABD Virgin Adaları",
    "nameEn": "United States Virgin Islands",
    "continent": "north_america",
    "flag": "🇻🇮"
  },
  {
    "code": "BL",
    "name": "Saint Barthélemy",
    "nameEn": "Saint Barthelemy",
    "continent": "north_america",
    "flag": "🇧🇱"
  },
  {
    "code": "PR",
    "name": "Porto Riko",
    "nameEn": "Puerto Rico",
    "continent": "north_america",
    "flag": "🇵🇷"
  },
  {
    "code": "AI",
    "name": "Anguilla",
    "nameEn": "Anguilla",
    "continent": "north_america",
    "flag": "🇦🇮"
  },
  {
    "code": "VG",
    "name": "Britanya Virgin Adaları",
    "nameEn": "British Virgin Islands",
    "continent": "north_america",
    "flag": "🇻🇬"
  },
  {
    "code": "JM",
    "name": "Jamaika",
    "nameEn": "Jamaica",
    "continent": "north_america",
    "flag": "🇯🇲"
  },
  {
    "code": "KY",
    "name": "Cayman Adaları",
    "nameEn": "Cayman Islands",
    "continent": "north_america",
    "flag": "🇰🇾"
  },
  {
    "code": "BM",
    "name": "Bermuda",
    "nameEn": "Bermuda",
    "continent": "north_america",
    "flag": "🇧🇲"
  },
  {
    "code": "HM",
    "name": "Heard ve McDonald Adaları",
    "nameEn": "Heard Island and McDonald Islands",
    "continent": "europe",
    "flag": "🇭🇲"
  },
  {
    "code": "SH",
    "name": "Saint Helena",
    "nameEn": "Saint Helena",
    "continent": "africa",
    "flag": "🇸🇭"
  },
  {
    "code": "MU",
    "name": "Mauritius",
    "nameEn": "Mauritius",
    "continent": "africa",
    "flag": "🇲🇺"
  },
  {
    "code": "KM",
    "name": "Komorlar",
    "nameEn": "Comoros",
    "continent": "africa",
    "flag": "🇰🇲"
  },
  {
    "code": "ST",
    "name": "São Tomé ve Príncipe",
    "nameEn": "São Tomé and Principe",
    "continent": "africa",
    "flag": "🇸🇹"
  },
  {
    "code": "CV",
    "name": "Cabo Verde",
    "nameEn": "Cabo Verde",
    "continent": "africa",
    "flag": "🇨🇻"
  },
  {
    "code": "MT",
    "name": "Malta",
    "nameEn": "Malta",
    "continent": "europe",
    "flag": "🇲🇹"
  },
  {
    "code": "JE",
    "name": "Jersey",
    "nameEn": "Jersey",
    "continent": "europe",
    "flag": "🇯🇪"
  },
  {
    "code": "GG",
    "name": "Guernsey",
    "nameEn": "Guernsey",
    "continent": "europe",
    "flag": "🇬🇬"
  },
  {
    "code": "IM",
    "name": "Man Adası",
    "nameEn": "Isle of Man",
    "continent": "europe",
    "flag": "🇮🇲"
  },
  {
    "code": "AX",
    "name": "Åland Adaları",
    "nameEn": "Aland",
    "continent": "europe",
    "flag": "🇦🇽"
  },
  {
    "code": "FO",
    "name": "Faroe Adaları",
    "nameEn": "Faroe Islands",
    "continent": "europe",
    "flag": "🇫🇴"
  },
  {
    "code": "IO",
    "name": "Britanya Hint Okyanusu Toprakları",
    "nameEn": "British Indian Ocean Territory",
    "continent": "europe",
    "flag": "🇮🇴"
  },
  {
    "code": "SG",
    "name": "Singapur",
    "nameEn": "Singapore",
    "continent": "asia",
    "flag": "🇸🇬"
  },
  {
    "code": "NF",
    "name": "Norfolk Adası",
    "nameEn": "Norfolk Island",
    "continent": "europe",
    "flag": "🇳🇫"
  },
  {
    "code": "CK",
    "name": "Cook Adaları",
    "nameEn": "Cook Islands",
    "continent": "oceania",
    "flag": "🇨🇰"
  },
  {
    "code": "TO",
    "name": "Tonga",
    "nameEn": "Tonga",
    "continent": "oceania",
    "flag": "🇹🇴"
  },
  {
    "code": "WF",
    "name": "Wallis ve Futuna",
    "nameEn": "Wallis and Futuna",
    "continent": "oceania",
    "flag": "🇼🇫"
  },
  {
    "code": "WS",
    "name": "Samoa",
    "nameEn": "Samoa",
    "continent": "oceania",
    "flag": "🇼🇸"
  },
  {
    "code": "SB",
    "name": "Solomon Adaları",
    "nameEn": "Solomon Islands",
    "continent": "oceania",
    "flag": "🇸🇧"
  },
  {
    "code": "TV",
    "name": "Tuvalu",
    "nameEn": "Tuvalu",
    "continent": "oceania",
    "flag": "🇹🇻"
  },
  {
    "code": "MV",
    "name": "Maldivler",
    "nameEn": "Maldives",
    "continent": "asia",
    "flag": "🇲🇻"
  },
  {
    "code": "NR",
    "name": "Nauru",
    "nameEn": "Nauru",
    "continent": "oceania",
    "flag": "🇳🇷"
  },
  {
    "code": "FM",
    "name": "Mikronezya",
    "nameEn": "Federated States of Micronesia",
    "continent": "oceania",
    "flag": "🇫🇲"
  },
  {
    "code": "GS",
    "name": "Güney Georgia ve Güney Sandwich Adaları",
    "nameEn": "South Georgia and the Islands",
    "continent": "europe",
    "flag": "🇬🇸"
  },
  {
    "code": "FK",
    "name": "Falkland Adaları",
    "nameEn": "Falkland Islands",
    "continent": "south_america",
    "flag": "🇫🇰"
  },
  {
    "code": "VU",
    "name": "Vanuatu",
    "nameEn": "Vanuatu",
    "continent": "oceania",
    "flag": "🇻🇺"
  },
  {
    "code": "NU",
    "name": "Niue",
    "nameEn": "Niue",
    "continent": "oceania",
    "flag": "🇳🇺"
  },
  {
    "code": "AS",
    "name": "Amerikan Samoası",
    "nameEn": "American Samoa",
    "continent": "oceania",
    "flag": "🇦🇸"
  },
  {
    "code": "PW",
    "name": "Palau",
    "nameEn": "Palau",
    "continent": "oceania",
    "flag": "🇵🇼"
  },
  {
    "code": "GU",
    "name": "Guam",
    "nameEn": "Guam",
    "continent": "oceania",
    "flag": "🇬🇺"
  },
  {
    "code": "MP",
    "name": "Kuzey Mariana Adaları",
    "nameEn": "Northern Mariana Islands",
    "continent": "oceania",
    "flag": "🇲🇵"
  },
  {
    "code": "BH",
    "name": "Bahreyn",
    "nameEn": "Bahrain",
    "continent": "asia",
    "flag": "🇧🇭"
  },
  {
    "code": "MO",
    "name": "Makao",
    "nameEn": "Macao S.A.R",
    "continent": "asia",
    "flag": "🇲🇴"
  }
];
