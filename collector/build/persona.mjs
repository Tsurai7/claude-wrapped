import { config as personal } from '../lib/config.mjs';
import { T, name as tr } from '../lib/i18n.mjs';

// The playful stories: prompt age, the place you work with Claude, and your
// time-zone twin. Every number comes from the data; only the wording is a joke.
// The tables below are Russian; tr() gives the English names (collector/lib/i18n.mjs)
// when the Wrapped is in English. Add a new city or country to both places.

const ZODIAC = [
  ['Козерог', 1, 19], ['Водолей', 2, 18], ['Рыбы', 3, 20], ['Овен', 4, 19], ['Телец', 5, 20], ['Близнецы', 6, 20],
  ['Рак', 7, 22], ['Лев', 8, 22], ['Дева', 9, 22], ['Весы', 10, 22], ['Скорпион', 11, 21], ['Стрелец', 12, 21], ['Козерог', 12, 31],
];
export function zodiac(ms) {
  const d = new Date(ms);
  const m = d.getMonth() + 1, day = d.getDate();
  return tr(ZODIAC.find(([, mm, dd]) => m < mm || (m === mm && day <= dd))[0]);
}

// One city per UTC offset: [city, country, lat, lon].
const CITIES = {
  '-10': ['Гонолулу', 'США', 21.3, -157.9], '-8': ['Сан-Франциско', 'США', 37.8, -122.4], '-7': ['Денвер', 'США', 39.7, -105],
  '-6': ['Мехико', 'Мексика', 19.4, -99.1], '-5': ['Нью-Йорк', 'США', 40.7, -74], '-4': ['Сантьяго', 'Чили', -33.4, -70.6],
  '-3': ['Буэнос-Айрес', 'Аргентина', -34.6, -58.4], '-2': ['Нуук', 'Гренландия', 64.2, -51.7], '-1': ['Прая', 'Кабо-Верде', 14.9, -23.5],
  '0': ['Лиссабон', 'Португалия', 38.7, -9.1], '1': ['Берлин', 'Германия', 52.5, 13.4], '2': ['Афины', 'Греция', 37.98, 23.7],
  '3': ['Москва', 'Россия', 55.75, 37.6], '4': ['Дубай', 'ОАЭ', 25.2, 55.3], '5': ['Ташкент', 'Узбекистан', 41.3, 69.2],
  '6': ['Алматы', 'Казахстан', 43.2, 76.9], '7': ['Бангкок', 'Таиланд', 13.75, 100.5], '8': ['Сингапур', 'Сингапур', 1.35, 103.8],
  '9': ['Токио', 'Япония', 35.7, 139.7], '10': ['Сидней', 'Австралия', -33.9, 151.2], '11': ['Нумеа', 'Новая Каледония', -22.3, 166.4],
  '12': ['Окленд', 'Новая Зеландия', -36.85, 174.8],
};

// Where you are, from the system time zone (override: wrapped.config.json → city).
const HOME_CITIES = {
  'Europe/Moscow': ['Москва', 'Россия', 55.75, 37.6], 'Europe/Kaliningrad': ['Калининград', 'Россия', 54.7, 20.5],
  'Europe/Samara': ['Самара', 'Россия', 53.2, 50.1], 'Asia/Yekaterinburg': ['Екатеринбург', 'Россия', 56.8, 60.6],
  'Asia/Omsk': ['Омск', 'Россия', 55, 73.4], 'Asia/Novosibirsk': ['Новосибирск', 'Россия', 55, 82.9],
  'Asia/Krasnoyarsk': ['Красноярск', 'Россия', 56, 92.9], 'Asia/Irkutsk': ['Иркутск', 'Россия', 52.3, 104.3],
  'Asia/Vladivostok': ['Владивосток', 'Россия', 43.1, 131.9], 'Europe/Minsk': ['Минск', 'Беларусь', 53.9, 27.6],
  'Europe/Kiev': ['Киев', 'Украина', 50.45, 30.5], 'Europe/Kyiv': ['Киев', 'Украина', 50.45, 30.5],
  'Asia/Almaty': ['Алматы', 'Казахстан', 43.2, 76.9], 'Asia/Tashkent': ['Ташкент', 'Узбекистан', 41.3, 69.2],
  'Asia/Bishkek': ['Бишкек', 'Киргизия', 42.9, 74.6], 'Asia/Tbilisi': ['Тбилиси', 'Грузия', 41.7, 44.8],
  'Asia/Yerevan': ['Ереван', 'Армения', 40.2, 44.5], 'Asia/Baku': ['Баку', 'Азербайджан', 40.4, 49.9],
  'Europe/Istanbul': ['Стамбул', 'Турция', 41, 29], 'Asia/Dubai': ['Дубай', 'ОАЭ', 25.2, 55.3],
  'Asia/Jerusalem': ['Иерусалим', 'Израиль', 31.8, 35.2], 'Asia/Tel_Aviv': ['Тель-Авив', 'Израиль', 32.1, 34.8],
  'Europe/Berlin': ['Берлин', 'Германия', 52.5, 13.4], 'Europe/Warsaw': ['Варшава', 'Польша', 52.2, 21],
  'Europe/Prague': ['Прага', 'Чехия', 50.1, 14.4], 'Europe/Belgrade': ['Белград', 'Сербия', 44.8, 20.5],
  'Europe/Riga': ['Рига', 'Латвия', 56.95, 24.1], 'Europe/Vilnius': ['Вильнюс', 'Литва', 54.7, 25.3],
  'Europe/Tallinn': ['Таллин', 'Эстония', 59.4, 24.75], 'Europe/Helsinki': ['Хельсинки', 'Финляндия', 60.2, 24.9],
  'Europe/Amsterdam': ['Амстердам', 'Нидерланды', 52.4, 4.9], 'Europe/Paris': ['Париж', 'Франция', 48.85, 2.35],
  'Europe/London': ['Лондон', 'Великобритания', 51.5, -0.1], 'Europe/Madrid': ['Мадрид', 'Испания', 40.4, -3.7],
  'Europe/Lisbon': ['Лиссабон', 'Португалия', 38.7, -9.1], 'Europe/Rome': ['Рим', 'Италия', 41.9, 12.5],
  'Europe/Vienna': ['Вена', 'Австрия', 48.2, 16.4], 'Europe/Zurich': ['Цюрих', 'Швейцария', 47.4, 8.5],
  'Europe/Stockholm': ['Стокгольм', 'Швеция', 59.3, 18.1], 'Europe/Athens': ['Афины', 'Греция', 37.98, 23.7],
  'Europe/Bucharest': ['Бухарест', 'Румыния', 44.4, 26.1], 'Europe/Sofia': ['София', 'Болгария', 42.7, 23.3],
  'Europe/Chisinau': ['Кишинёв', 'Молдова', 47, 28.9], 'Asia/Nicosia': ['Никосия', 'Кипр', 35.2, 33.4],
  'Asia/Famagusta': ['Фамагуста', 'Кипр', 35.1, 33.9], 'Europe/Podgorica': ['Подгорица', 'Черногория', 42.4, 19.3],
  'Asia/Bangkok': ['Бангкок', 'Таиланд', 13.75, 100.5], 'Asia/Saigon': ['Хошимин', 'Вьетнам', 10.8, 106.7],
  'Asia/Ho_Chi_Minh': ['Хошимин', 'Вьетнам', 10.8, 106.7], 'Asia/Makassar': ['Бали', 'Индонезия', -8.65, 115.2],
  'Asia/Jakarta': ['Джакарта', 'Индонезия', -6.2, 106.8], 'Asia/Kuala_Lumpur': ['Куала-Лумпур', 'Малайзия', 3.1, 101.7],
  'Asia/Singapore': ['Сингапур', 'Сингапур', 1.35, 103.8], 'Asia/Shanghai': ['Шанхай', 'Китай', 31.2, 121.5],
  'Asia/Hong_Kong': ['Гонконг', 'Китай', 22.3, 114.2], 'Asia/Tokyo': ['Токио', 'Япония', 35.7, 139.7],
  'Asia/Seoul': ['Сеул', 'Южная Корея', 37.6, 127], 'Asia/Kolkata': ['Мумбаи', 'Индия', 19.1, 72.9],
  'Asia/Colombo': ['Коломбо', 'Шри-Ланка', 6.9, 79.9], 'Asia/Kathmandu': ['Катманду', 'Непал', 27.7, 85.3],
  'Australia/Sydney': ['Сидней', 'Австралия', -33.9, 151.2], 'Pacific/Auckland': ['Окленд', 'Новая Зеландия', -36.85, 174.8],
  'America/New_York': ['Нью-Йорк', 'США', 40.7, -74], 'America/Chicago': ['Чикаго', 'США', 41.9, -87.6],
  'America/Denver': ['Денвер', 'США', 39.7, -105], 'America/Los_Angeles': ['Лос-Анджелес', 'США', 34, -118.2],
  'America/Toronto': ['Торонто', 'Канада', 43.7, -79.4], 'America/Vancouver': ['Ванкувер', 'Канада', 49.3, -123.1],
  'America/Mexico_City': ['Мехико', 'Мексика', 19.4, -99.1], 'America/Sao_Paulo': ['Сан-Паулу', 'Бразилия', -23.55, -46.6],
  'America/Argentina/Buenos_Aires': ['Буэнос-Айрес', 'Аргентина', -34.6, -58.4], 'America/Bogota': ['Богота', 'Колумбия', 4.7, -74.1],
  'Africa/Cairo': ['Каир', 'Египет', 30, 31.2], 'Africa/Johannesburg': ['Йоханнесбург', 'ЮАР', -26.2, 28],
  'Europe/Dublin': ['Дублин', 'Ирландия', 53.35, -6.3], 'Europe/Oslo': ['Осло', 'Норвегия', 59.9, 10.75],
  'Europe/Copenhagen': ['Копенгаген', 'Дания', 55.7, 12.6], 'Europe/Brussels': ['Брюссель', 'Бельгия', 50.85, 4.35],
  'America/Phoenix': ['Финикс', 'США', 33.4, -112.1], 'Pacific/Honolulu': ['Гонолулу', 'США', 21.3, -157.9],
  'Australia/Melbourne': ['Мельбурн', 'Австралия', -37.8, 145], 'Australia/Brisbane': ['Брисбен', 'Австралия', -27.5, 153],
  'Australia/Perth': ['Перт', 'Австралия', -31.95, 115.9], 'Asia/Calcutta': ['Мумбаи', 'Индия', 19.1, 72.9],
};

/** Weighted circular mean of an hour histogram (handles 23:00 + 01:00 → 00:00). */
function meanHour(hist) {
  let x = 0, y = 0;
  hist.forEach((n, h) => { const a = (h / 24) * 2 * Math.PI; x += n * Math.cos(a); y += n * Math.sin(a); });
  return ((Math.atan2(y, x) / (2 * Math.PI)) * 24 + 24) % 24;
}

export function buildPersona({ history, activity, web, config, timeZone, utcOffsetH }) {
  const hist = activity.hour;
  const total = hist.reduce((a, b) => a + b, 0) || 1;
  const peakHour = hist.indexOf(Math.max(...hist));
  // Peak minute inside the peak hour, from Claude Code prompts.
  const mod = history.minuteOfDay.slice(peakHour * 60, peakHour * 60 + 60);
  const peakMinute = mod.indexOf(Math.max(...mod));
  const peakTime = `${String(peakHour).padStart(2, '0')}:${String(Math.max(peakMinute, 0)).padStart(2, '0')}`;

  // ---- prompt age ------------------------------------------------------------
  const night = [23, 0, 1, 2, 3, 4].reduce((n, h) => n + hist[h], 0) / total;
  const politeRate = (history.polite || 0) / (history.prompts || 1);
  const avgLen = (history.chars || 0) / (history.prompts || 1);
  const slang = (history.topWords || []).filter(([w]) => T.slang.test(w)).reduce((n, [, c]) => n + c, 0) / (history.prompts || 1);
  let age = 34 - night * 60 + politeRate * 120 + Math.min(avgLen / 120, 6) - slang * 40;
  age = Math.round(Math.max(16, Math.min(61, age)));
  const reasons = [];
  if (slang > 0.03) reasons.push(T.reasonSlang);
  else if (history.prompts && politeRate < 0.02) reasons.push(T.reasonNoThanks);
  if (night > 0.08) reasons.push(T.reasonNight(Math.round(night * 100)));
  if (avgLen > 200) reasons.push(T.reasonLength(Math.round(avgLen)));

  // ---- place -------------------------------------------------------------------
  const c = personal.city;
  const cityName = c ? (v) => v : tr; // a city from the config is the user's own wording
  const here = (c && [c.name, c.country || '', c.lat, c.lon]) || HOME_CITIES[timeZone] || CITIES[String(Math.round(utcOffsetH))] || [T.yourCity, '', 0, 0];
  const PLACES = [
    [5, 'Ночь', 'bed'],
    [10, 'Утро', 'kitchen'],
    [14, 'День', 'cowork'],
    [18, 'День', 'cafe'],
    [22, 'Вечер', 'cafe-evening'],
    [24, 'Ночь', 'sofa'],
  ];
  const [, placeName, placeKey] = PLACES.find(([to]) => peakHour < to);

  // ---- twin --------------------------------------------------------------------
  // The city where your average working hour lands at 14:00, mid office day.
  const meanLocal = meanHour(hist);
  const meanUtc = (meanLocal - utcOffsetH + 24) % 24;
  let off = Math.round(14 - meanUtc);
  if (off > 12) off -= 24;
  if (off < -10) off += 24;
  if (off === utcOffsetH) off = utcOffsetH >= 0 ? utcOffsetH - 4 : utcOffsetH + 4; // never your own city
  const twinCity = CITIES[String(off)] || CITIES['3'];
  const joined = config?.account?.accountCreatedAt || web?.account?.createdAt;
  const firstEver = web?.allTime?.firstEver?.created;
  const twinPeak = (peakHour - utcOffsetH + off + 24) % 24;

  return {
    timeZone,
    utcOffsetH,
    peakHour,
    peakTime,
    usually: T.partOfDay(peakHour),
    nightShare: night,
    age: { value: age, reasons },
    place: { key: placeKey, name: tr(placeName), city: cityName(here[0]), country: cityName(here[1]), lat: here[2], lon: here[3], time: peakTime },
    twin: {
      city: tr(twinCity[0]), country: tr(twinCity[1]), lat: twinCity[2], lon: twinCity[3], utcOffsetH: off,
      yourPeak: peakHour, twinPeak,
      sign: firstEver ? zodiac(Date.parse(firstEver)) : null,
      joined: joined ? new Date(joined).toISOString().slice(0, 7) : null,
      accountYears: joined ? Math.floor((Date.now() - Date.parse(joined)) / (365.25 * 86_400_000)) : null,
    },
  };
}
