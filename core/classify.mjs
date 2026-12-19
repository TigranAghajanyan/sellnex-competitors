// Մեկ զույգի (մեր ապրանք + թեկնածու) դատավճիռը՝ Մաս 1-ի կանոններով։
//   direct   ✅ ուղիղ մրցակից
//   disputed ⚠️ վիճելի. մեկ չափանիշ սահմանին է կամ անհայտ
//   indirect 🟡 անուղղակի. փոխարինող, բայց այլ տեսակ/պատճառ/չափ
//   no       ❌ մրցակից չէ
// Պատճառի կոդեր. Տ տեսակ, Ք քաշ/չափ, Գ միավորի գին, Հ համ, Բ նույն ապրանք, Ս գնման պատճառ, Վ վաճառող։

export function unitPrice(price, prof) {
  const p = parseFloat(price);
  if (!(p > 0)) return null;
  if (prof.size.totalG) return { per: '100g', v: (p / prof.size.totalG) * 100 };
  if (prof.size.count) return { per: 'pc', v: p / prof.size.count };
  return null;
}

function sizeRatio(a, b) {
  if (a.size.totalG && b.size.totalG) return Math.max(a.size.totalG, b.size.totalG) / Math.min(a.size.totalG, b.size.totalG);
  if (a.size.count && b.size.count && a.size.count > 1 && b.size.count > 1) return Math.max(a.size.count, b.size.count) / Math.min(a.size.count, b.size.count);
  return null;
}

function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  if (!A.size || !B.size) return 0;
  let i = 0;
  A.forEach(x => { if (B.has(x)) i++; });
  return i / (A.size + B.size - i);
}

export function sameBrand(a, b) {
  return a.brands.some(x => b.brands.indexOf(x) >= 0);
}

function flavorConflict(a, b) {
  if (a.flavors.mix || b.flavors.mix) return false;
  if (!a.flavors.set.length || !b.flavors.set.length) return false;
  return !a.flavors.set.some(x => b.flavors.set.indexOf(x) >= 0);
}

// own, cand — { card, prof }
// v3 (2026-12-17) — A և B նշումների «միջինը», B-ին ավելի մոտ (տե՛ս chapumner.md)։
//  - Նույն բրենդ + նույն տեսակ. քաշը չի պատժվում, եթե տարբերությունը < 6×։
//  - Նույն բրենդ, այլ տեսակ → 🟡 (v2-ում՝ ⚠️)։
//  - Տարբեր բրենդ. քաշը թուլացնող է միայն ≥ 4× (v2-ում՝ > 2.5×), միավորի գինը՝ ≥ 2.5× (v2-ում՝ ≥ 2×)։
//  - Տուփի գին. թույլատրելի տարբերությունը ≈ 30·√(գին), նվազագույնը 1,3× (տե՛ս checkAllowance)։
//  - Քաշը անհայտ → ⚠️ (զգուշություն. մարդը այդ դեպքում նայում էր WB էջը, ալգորիթմը՝ ոչ)։
// v2 (2026-12-16) — փոփոխված առաջին 50 նշված զույգերից հետո։
//  1. Այլ տեսակ → ❌ (նույն բրենդ → ⚠️)։ Ձու գնողը սովորական կոնֆետ չի առնում։
//  2. Նույն ապրանքը (բրենդ + տեսակ + մեկ հատի քաշ) → ✅՝ անկախ տուփի քանակից։
//  3. Գնային սեգմենտ. միավորի գինը ≥ 6× → ❌ (Mercedes ↔ Kia)։ Նույն բրենդի ներսում գինը չի պատժվում։
//  4. Տարբերությունը հաշվի է առնվում, երբ մեծ է և՛ հարաբերականորեն, և՛ բացարձակ թվով
//     (50 ↔ 150 գ — նորմալ, 1 ↔ 3 կգ — այլ գնում)։
//  5. Թուլացնողների թիվը → 0 ✅, 1 ⚠️, 2–3 🟡, ≥4 ❌։
const SIZE_X = 4;           // չափի տարբերությունը հաշվվում է, եթե ≥ 4× և ≥ 100 գ
const SIZE_X_BRAND = 6;     // նույն բրենդի դեպքում՝ ≥ 6×
const UNIT_X = 2.5;         // միավորի գնի տարբերությունը թուլացնող է ≥ 2.5×-ից
const SIZE_ABS_G = 100;
// Տուփի գնի թույլատրելի տարբերությունը (v3, օգտատիրոջ գաղափարը)։ Փոքր գներում գնորդը հանդուրժում է
// մեծ հարաբերական տարբերություն (500 ↔ 1000 ₽), մեծ գներում՝ ոչ (5000 ↔ 10000 ₽)։
// Թույլատրելի = 30 × √(էժան տուփի գինը), բայց ոչ պակաս, քան էժանի 30%-ը (1,3×)։
// 300 ₽ → 2,7× · 500 → 2,3× · 1000 → 2× · 2000 → 1,7× · 5000 → 1,4× · ≥10000 → 1,3×
const CHECK_K = 30, CHECK_MIN_X = 0.3;
export function checkAllowance(cheaper) {
  return Math.max(CHECK_K * Math.sqrt(cheaper), CHECK_MIN_X * cheaper);
}
const SEGMENT_X = 6;        // միավորի գնի այս տարբերությունից՝ այլ գնային սեգմենտ

const FOOD_HINT = /сладост|сладк|конфет|шоколад|киндер|kinder|желе|леден|жеват|карамел|мармелад|десерт|угощен|вкус|печен|вафл|торт|зефир|пастил|драже|глазур|какао|орех|ягод|фрукт|chocolate|candy|sweet|(^|[^а-я])\d+[.,]?\d* ?(г|гр|грамм|кг)([^а-я]|$)/;

export function classify(own, cand) {
  const a = own.prof, b = cand.prof;
  const why = [];
  const notes = [];
  const add = (code, note) => { if (code && why.indexOf(code) < 0) why.push(code); notes.push(note); };

  // Վ. նույն վաճառող → սեփական քարտ
  if (own.card.supplierId && own.card.supplierId === cand.card.supplierId) {
    return { verdict: 'own', why: ['Վ'], notes: ['նույն վաճառողի քարտ'] };
  }

  const brand = sameBrand(a, b);

  // Տ. տեսակ
  if (a.type === 'nonfood' || b.type === 'nonfood') {
    return { verdict: 'no', why: ['Տ'], notes: ['ուտելիք չէ'] };
  }
  // v4. անհայտ տեսակի թեկնածուն, որը նման չէ ուտելիքի (կարաոկե, սրբիչ, վիտամին…) → ❌։
  // WB-ի որոնումը մաքրված չէ, և նման քարտերը v3-ում սխալմամբ 🟡 էին։
  if (b.type === 'unknown' && !FOOD_HINT.test(String(cand.card.name || '').toLowerCase())) {
    return { verdict: 'no', why: ['Տ'], notes: ['տեսակը անհայտ է, նման չէ ուտելիքի'] };
  }
  if (a.type === 'unknown' || b.type === 'unknown') {
    return { verdict: 'indirect', why: ['Տ'], notes: ['տեսակը չհաջողվեց որոշել'] };
  }
  if (b.type !== a.type) {
    if (brand) return { verdict: 'indirect', why: ['Տ', 'Բ'], notes: ['այլ տեսակ (' + b.type + '), բայց նույն բրենդը'] };
    return { verdict: 'no', why: ['Տ'], notes: ['այլ տեսակ՝ ' + b.type + ' ↔ ' + a.type] };
  }

  // Բ. նույն ապրանքը. մեկ հատի քաշը պետք է հայտնի լինի երկու կողմում
  const sim = jaccard(a.tokens, b.tokens);
  const unitClose = a.size.unitG && b.size.unitG &&
    Math.abs(a.size.unitG - b.size.unitG) / Math.max(a.size.unitG, b.size.unitG) < 0.15;
  const sameItem = brand && !flavorConflict(a, b) && sim >= 0.34 && !!unitClose;
  const r = sizeRatio(a, b);
  if (sameItem) {
    return { verdict: 'direct', why: ['Բ'], notes: ['նույն ապրանքը ուրիշ վաճառողից' + (r && r > 1.5 ? ', այլ քանակով (' + r.toFixed(1) + '×)' : '')], ratio: r, sameItem };
  }

  // Գ. գնային սեգմենտ (միայն տարբեր բրենդների դեպքում)
  const ua = unitPrice(own.card.price_rub, a), ub = unitPrice(cand.card.price_rub, b);
  const upr = ua && ub && ua.per === ub.per ? Math.max(ua.v, ub.v) / Math.min(ua.v, ub.v) : null;
  if (!brand && upr && upr >= SEGMENT_X) {
    return { verdict: 'no', why: ['Գ'], notes: ['այլ գնային սեգմենտ՝ միավորի գինը ' + upr.toFixed(1) + '×'], ratio: r };
  }

  // Թուլացնողներ
  let w = 0;
  // Ք. չափ
  let noWeight = false;
  if (r === null) { w++; noWeight = true; add('Ք', 'քաշը անհայտ է'); }
  else if (r >= (brand ? SIZE_X_BRAND : SIZE_X)) {
    const absG = a.size.totalG && b.size.totalG ? Math.abs(a.size.totalG - b.size.totalG) : null;
    if (absG === null || absG >= SIZE_ABS_G) { w++; add('Ք', 'չափը ' + r.toFixed(1) + '×'); }
  }
  // Ս. գնման պատճառ (նվեր ↔ իր համար)
  const giftLike = p => p === 'gift' || p === 'kids_gift';
  if (giftLike(a.purpose) !== giftLike(b.purpose)) { w++; add('Ս', 'գնման պատճառ՝ ' + b.purpose + ' ↔ ' + a.purpose); }
  // Հ. համ
  if (flavorConflict(a, b)) { w++; add('Հ', 'այլ համ'); }
  // հատկանիշ (առանց շաքարի, թթու…)
  const attrDiff = a.attrs.filter(x => b.attrs.indexOf(x) < 0).concat(b.attrs.filter(x => a.attrs.indexOf(x) < 0));
  if (attrDiff.length) { w++; add(null, 'հատկանիշ՝ ' + attrDiff.join(', ')); }
  // Գ. միավորի գին — նույն բրենդի ներսում չի պատժվում
  if (!brand) {
    if (upr && upr >= UNIT_X) { w++; add('Գ', 'միավորի գինը ' + upr.toFixed(1) + '×'); }
  } else { add('Բ', 'նույն բրենդ'); }
  // Գ. տուփի գին («որքան է վճարում հիմա») — բոլորի համար
  const pa = parseFloat(own.card.price_rub), pb = parseFloat(cand.card.price_rub);
  if (pa > 0 && pb > 0) {
    const over = Math.abs(pa - pb) / checkAllowance(Math.min(pa, pb));
    if (over > 1) {
      w += over > 2 ? 2 : 1;
      add('Գ', 'տուփի գինը՝ ' + Math.round(pb) + ' ↔ ' + Math.round(pa) + ' ₽' + (over > 2 ? ' (այլ գնում)' : ''));
    }
  }

  const v = w === 0 ? 'direct' : w === 1 ? 'disputed' : w <= 3 ? 'indirect' : 'no';
  return { verdict: v, why, notes, ratio: r, sameItem, weak: w, noWeight: noWeight && w === 1 };
}

// Տվյալների որակի նշաններ. թեկնածուն մնում է, բայց գնի համեմատությունից դուրս է
export function dataFlags(card, prof, peerUnitMedian) {
  const f = [];
  const fb = parseInt(card.feedbacks, 10) || 0;
  if (fb === 0) f.push('0 կարծիք');
  else if (fb <= 3) f.push('քիչ կարծիք (' + fb + ')');
  if (!card.brand) f.push('բրենդը դատարկ է');
  if (prof.size.weightFlag) f.push('weight դաշտը չի համապատասխանում անվանը');
  const p = parseFloat(card.price_rub), old = parseFloat(card.price_before_discount_rub);
  if (old > 0 && p > 0 && p / old < 0.2) f.push('կեղծ զեղչ (−' + Math.round((1 - p / old) * 100) + '%)');
  const u = unitPrice(card.price_rub, prof);
  if (u && peerUnitMedian && (u.v > peerUnitMedian * 5 || u.v < peerUnitMedian / 5)) f.push('անհեթեթ գին');
  return f;
}
