// Ապրանքի անունից հանում է տեսակը, քաշը, քանակը, համը, գնման պատճառը և բրենդը։
// Կանոնները բխում են Մաս 1-ի ձեռքով ստուգումից (Տ, Ք, Հ, Ս, Բ)։

export function norm(s) {
  return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

const num = s => parseFloat(String(s).replace(',', '.'));

// ---------- Տեսակ (Տ) ----------
// Հերթականությունը կարևոր է. առաջին համընկնումն է որոշում։
const TYPES = [
  ['nonfood', /никорет|лекарствен|спрей|зубн|полости рта|мыло|шампун|бальзам|гель для|крем для|носки|кружк|свеч|бомбочк|батарейк|аккумулятор|парфюм|туалетн\S* вода|духи|антистресс|сквиш|симуляц|футболк|бейсболк|кепк|вкладыш/],
  ['egg', /яйц|сюрприз|kinder joy|киндер джой|(^|[^a-z])joy([^a-z]|$)/],
  ['meat_snack', /джерки|мясн\S* чипс|вялен/],
  ['chips', /чипс|crisps|pringles|принглс|\blays\b|лейс|брускет|сухарик|кириешк/],
  ['toy_candy', /(pop ?up|игрушк|автомат)[^]*(карамел|леден|жвач|чупа|конфет)|(карамел|леден|жвач|чупа|конфет)[^]*(pop ?up|игрушк)/],
  ['gum', /жевательн\S* резинк|резинк\S* жевательн|(^|[^а-я])ж\.? ?р\.?([^а-я]|$)|жвачк|жвачек|orbit|орбит|trident|тридент|eclipse|эклипс|wrigley|ригли|five|dirol|дирол|бабол|babol|pure fresh|refreshers|рефрешерс/],
  ['marmalade', /мармелад|gummi|haribo|харибо|trolli|тролли|желейн|жевательн\S* змей/],
  ['chewy', /жевательн\S* конфет|живинк|chew|mamba|мамба|skittles|скитлс|фруттелл|тянучк|ирис/],
  ['lollipop', /на палочк|(^|[^а-я])чупа|chupa/],
  ['mints', /tic ?tac|тик ?так|освежающ|холс|halls|ментос|mentos|леденц|монпансье|холодок/],
  ['dragee', /драже|m&m|ммдемс|эмендемс/],
  ['bar', /батончик|snickers|сникерс|twix|твикс|\bmars\b|марс|milky way|милки вэй|bounty|баунти|bueno|буэно|picnic|пикник|kit ?kat|кит ?кат|натс/],
  ['boxed', /конфет|ассорти|пралине|трюфел/],
  ['bakery', /бисквит|печень|вафл|пирожн|торт|рулет|кекс|маффин|choco[- ]?pie|чоко[- ]?пай|круассан|пряник|delice|делис|hippo|хиппо|choco ?boy|чоко ?бой/],
  ['tablet', /плиточн|плитк|(^|[^а-я])шоколад([^а-я]|$)|(молочн|темн|горьк|бел)\S* шоколад(?!н)/],
  ['boxed', /ferrero|ферреро|raffaello|рафаэлло|рафаэло|merci|мерси|коркунов/],
  ['lollipop', /(^|[^а-я])карамель([^а-я]|$)|b-pop/],
  ['nuts', /орех|арахис|кешью|миндал|фисташ|фундук жарен/],
  ['drink', /(^|[^а-я])сок|напиток|лимонад|газировк|(^|[^а-я])вода([^а-я]|$)|(^|[^а-я])чай([^а-я]|$)|кофе/],
  ['nonfood', /игрушк|открытк|пазл|книг|наклейк|ручк/],
];

const FAMILY = {
  egg: 'choc', dragee: 'choc', bar: 'choc', tablet: 'choc', boxed: 'choc',
  marmalade: 'sugar', chewy: 'sugar', lollipop: 'sugar', toy_candy: 'sugar',
  gum: 'fresh', mints: 'fresh',
  bakery: 'bakery',
  chips: 'snack', meat_snack: 'snack', nuts: 'snack',
  drink: 'drink', nonfood: 'nonfood', unknown: 'unknown',
};

export function detectType(name) {
  const n = norm(name);
  for (const [t, re] of TYPES) if (re.test(n)) return t;
  return 'unknown';
}
export const familyOf = t => FAMILY[t] || 'unknown';

// ---------- Քաշ և քանակ (Ք) ----------
const W_RE = /(\d+(?:[.,]\d+)?)\s*(кг|килограмм\S*|гр\.?|грамм\S*|г\.?|мл|л)(?![а-яa-z])/g;
const C_RE = /(\d+)\s*(шт\S*|штук\S*|пач\S*|упак\S*|уп\.?|ролл\S*|пакет\S*|батончик\S*|леденц\S*|конфет\S*|банк\S*|бутыл\S*|коробк\S*|коробок|блок\S*)(?![а-яa-z])/g;

function toGrams(v, unit) {
  return /^к|^л$/.test(unit) ? v * 1000 : v;
}

// weightKg — WB «weight» դաշտը (տուփի քաշ, անվստահելի)։ Օգտագործվում է միայն
// «N հատ, X գ» երկիմաստ դեպքում ընտրելու համար՝ X-ը մեկ հատի՞, թե՞ ընդհանուր։
export function parseSize(name, weightKg) {
  const n = norm(name).replace(/(\d)\s*[x×х*]\s*(\d)/g, '$1 x $2');
  const ws = [];
  let m;
  W_RE.lastIndex = 0;
  while ((m = W_RE.exec(n))) ws.push({ g: toGrams(num(m[1]), m[2]), at: m.index, end: m.index + m[0].length });
  const cs = [];
  C_RE.lastIndex = 0;
  while ((m = C_RE.exec(n))) cs.push({ c: parseInt(m[1], 10), at: m.index });
  // «8 x 20 г», «6шт*68г», «10 шт по 33.5г»
  const mult = n.match(/(\d+)\s*(?:шт\S*|пач\S*|ролл\S*|пакет\S*)?\s*(?:по|x)\s*(\d+(?:[.,]\d+)?)\s*(кг|гр\.?|грамм\S*|г\.?|мл|л)(?![а-яa-z])/);
  // «19г 20 пачек», «25г 10 шт», «100г, 4 шт», «150 шт (12г)»
  let count = cs.length ? cs[0].c : null;
  let unitG = null, total = null, how = 'none';
  if (mult) {
    count = parseInt(mult[1], 10);
    unitG = toGrams(num(mult[2]), mult[3]);
    total = count * unitG;
    how = 'explicit';
  } else if (ws.length) {
    const g = Math.max.apply(null, ws.map(w => w.g));
    if (count && count > 1) {
      // երկիմաստ է. ընտրում ենք weight դաշտին ավելի մոտ տարբերակը
      const perUnit = count * g, asTotal = g;
      const W = num(weightKg) * 1000;
      const fit = t => (W > 0 ? Math.abs(Math.log(W / t) - Math.log(1.3)) : 0);
      if (W > 0 && fit(asTotal) + 0.2 < fit(perUnit)) { total = asTotal; unitG = g / count; how = 'total_by_weight'; }
      else { total = perUnit; unitG = g; how = W > 0 ? 'per_unit_by_weight' : 'per_unit_default'; }
    } else {
      total = g; unitG = g; count = count || 1; how = 'single';
    }
  }
  // Ստուգում WB weight դաշտով. տուփի քաշը սովորաբար 1–2,5× ապրանքի քաշից է
  let weightFlag = null;
  const W = num(weightKg) * 1000;
  if (total && W > 0) {
    const r = W / total;
    if (r < 0.7) weightFlag = 'weight_field_too_small';
    else if (r > 4 && W - total > 300) weightFlag = 'weight_field_too_big';
  }
  return { count, unitG, totalG: total, how, weightFlag };
}

// ---------- Համ (Հ) ----------
const FLAVORS = {
  strawberry: /клубник|strawberry/, mint: /мят|mint|ментол|эвкалипт|freeze|frost|ледян/,
  watermelon: /арбуз|watermelon/, cherry: /вишн|cherry/, apple: /яблок|apple/, banana: /банан/,
  raspberry: /малин/, pomegranate: /гранат/, pineapple: /ананас/, citrus: /цитрус|лимон|апельсин|orange|lemon/,
  grape: /виноград|grape/, berry: /ягод|berry|черник|смородин/, tropical: /тропич|манго|tropic/,
  bubble: /bubble|бабл/, cola: /(^|[^а-я])кола|cola/, caramel: /карамел/, nut: /фундук|орех|hazelnut|арахис|миндал/,
  sourcream: /сметан/, crab: /краб/, cheese: /сыр/, bacon: /бекон/, paprika: /паприк/, tomato: /томат|tomato/,
  coconut: /кокос|coconut/, yogurt: /йогурт/, tiramisu: /тирамису/,
};
export function detectFlavors(name) {
  const n = norm(name);
  if (/ассорти|микс|mix|набор \d+ вид|\d+ вкус/.test(n)) return { mix: true, set: [] };
  const set = Object.keys(FLAVORS).filter(k => FLAVORS[k].test(n));
  return { mix: false, set };
}

// ---------- Գնման պատճառ (Ս) ----------
export function detectPurpose(name, size) {
  const n = norm(name);
  if (/pop ?up|игрушк|автомат|с игрой|санки/.test(n)) return 'kids_gift';
  if (/подар|новогод|новый год|адвент|календар|сундук|елк|дед мороз|открытк|бокс([^а-я]|$)|box\b/.test(n)) return 'gift';
  if (size && ((size.count && size.count >= 30) || (size.totalG && size.totalG >= 1500))) return 'bulk';
  return 'self';
}

// ---------- Հատկանիշներ ----------
export function detectAttrs(name) {
  const n = norm(name);
  const a = [];
  if (/без сахара|sugar ?free|0 ?сахар/.test(n)) a.push('sugar_free');
  if (/протеин|protein/.test(n)) a.push('protein');
  if (/кисл|sour|fizz/.test(n)) a.push('sour');
  return a;
}

// ---------- Բրենդ (Բ) ----------
const BRANDS = {
  orbit: /orbit|орбит/, chupachups: /chupa|чупа/, kinder: /kinder|киндер/, trolli: /trolli|тролли/,
  haribo: /haribo|харибо/, trident: /trident|тридент/, tictac: /tic ?tac|тик ?так/, mms: /m&m|ммдемс|эмендемс/,
  snickers: /snickers|сникерс/, twix: /twix|твикс/, mars: /\bmars\b|марс/, milkyway: /milky way|милки вэй/,
  ferrero: /ferrero rocher|ферреро роше|ferrero|ферреро/, raffaello: /raffaello|рафаэлло|рафаэло/,
  balconi: /balconi|балкони/, lacasitos: /lacasitos/, wrigley: /wrigley|five|ригли/, eclipse: /eclipse|эклипс/,
  halls: /halls|холс/, chocopie: /choco[- ]?pie|чоко[- ]?пай/, chocoboy: /choco ?boy|чоко ?бой/, bigbabol: /babol|бабол/,
  purefresh: /pure ?fresh/, pringles: /pringles|принглс/, megachips: /mega ?chips|мега ?чипс/, refreshers: /refreshers/,
  bueno: /bueno|буэно/, grand: /\bgrand\b/,
};
export function detectBrands(name, brandField) {
  const fromName = Object.keys(BRANDS).filter(k => BRANDS[k].test(norm(name)));
  if (fromName.length) return fromName;
  const b = norm(brandField);
  if (!b) return [];
  const known = Object.keys(BRANDS).filter(k => BRANDS[k].test(b));
  return known.length ? known : ['raw:' + b];
}

// ---------- Անվան «բառեր» նույն ապրանքը ճանաչելու համար ----------
const STOP = new Set(['жевательная', 'резинка', 'конфеты', 'шоколадные', 'шоколадный', 'набор', 'вкусом', 'со', 'с', 'и', 'по', 'для', 'шт', 'штук', 'гр', 'без', 'сахара', 'мармелад', 'леденец', 'палочке', 'на', 'драже', 'вкус', 'упаковка', 'пачек']);
export function tokens(name) {
  return norm(name).replace(/[^a-zа-я0-9& ]/g, ' ').split(' ')
    .filter(t => t.length >= 3 && !/^\d/.test(t) && !STOP.has(t));
}

export function profile(card) {
  const size = parseSize(card.name, card.weight);
  const type = detectType(card.name);
  return {
    type, family: familyOf(type), size,
    flavors: detectFlavors(card.name),
    purpose: detectPurpose(card.name, size),
    attrs: detectAttrs(card.name),
    brands: detectBrands(card.name, card.brand),
    tokens: tokens(card.name),
  };
}
