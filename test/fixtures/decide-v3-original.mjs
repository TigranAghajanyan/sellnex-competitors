// Վաճառողի որոշումը՝ ինքնարժեքով, նվազագույն շահույթով և ուղիղ մրցակիցների գներով։
// Գինը համեմատվում է միայն ✅ խմբի ներսում (Մաս 1, քայլ 7)։

const median = xs => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r10 = x => Math.round(x / 10) * 10;

// own: { price, cost, minProfit, unit: {per, v} | null, units }  units = քաշ (100 գ) կամ հատ
// comps: [{ verdict, unit, flags, sameItem, feedbacks }]
export function decide(own, comps) {
  const floor = own.cost + own.minProfit;
  const profit = own.price - own.cost;
  const status = own.price < own.cost ? 'loss' : profit < own.minProfit ? 'low' : 'ok';
  const clean = c => c.unit && own.unit && c.unit.per === own.unit.per && c.flags.indexOf('անհեթեթ գին') < 0;
  let pool = comps.filter(c => c.verdict === 'direct' && clean(c));
  let basis = 'direct';
  if (pool.length < 3) {
    const wider = comps.filter(c => (c.verdict === 'direct' || c.verdict === 'disputed') && clean(c));
    if (wider.length > pool.length) { pool = wider; basis = 'direct+disputed'; }
  }
  // Շուկայական գինը՝ միայն «կենդանի» քարտերով (≥1 կարծիք), եթե այդպիսիք ≥ 3 են.
  // 0 կարծիքով քարտերի գները հաճախ անհեթեթ են (կեղծ «վերավաճառողներ»)
  const live = pool.filter(c => c.feedbacks > 0);
  if (live.length >= 3) { pool = live; basis += ', live'; }
  const same = comps.filter(c => c.sameItem && clean(c));
  const out = { status, profit, floor, basis, n: pool.length, nSame: same.length };

  if (!own.unit) {
    return Object.assign(out, { action: 'check_card', text: 'Անունից չհաջողվեց որոշել քաշը կամ քանակը, ուստի գինը համեմատել հնարավոր չէ։ Ստուգեք քարտի անվանումը։' });
  }
  if (!pool.length) {
    if (status !== 'ok') return Object.assign(out, { action: 'raise', target: r10(floor), text: 'Ուղիղ մրցակից չգտնվեց, իսկ գինը չի ծածկում ինքնարժեքն ու նվազագույն շահույթը։ Կարելի է բարձրացնել մինչև ' + r10(floor) + ' ₽։' });
    return Object.assign(out, { action: 'free', text: 'Ուղիղ մրցակից չգտնվեց։ Գինը կարող եք որոշել ազատ, բայց ստուգեք, որ ճիշտ հարցումներով եք երևում։' });
  }

  const med = median(pool.map(c => c.unit.v));
  const market = med * own.units;
  Object.assign(out, { marketUnit: med, market: Math.round(market), ownUnit: own.unit.v, gap: own.unit.v / med - 1 });

  // Նույն ապրանքը ուրիշներից. ամենաէժան «կենդանի» վաճառողը
  // միայն նույն չափի (✅) և «կենդանի» քարտերը. մեծածախ տուփը չի որոշում փոքրի գինը
  const liveSame = same.filter(c => c.feedbacks > 0 && c.verdict === 'direct');
  if (liveSame.length) {
    const cheapest = Math.min.apply(null, liveSame.map(c => c.unit.v)) * own.units;
    out.sameCheapest = Math.round(cheapest);
    if (cheapest < floor && own.price > cheapest * 1.1) {
      if (status !== 'ok') return Object.assign(out, { action: 'exit', text: 'Նույն ապրանքը ուրիշ վաճառողը վաճառում է ' + Math.round(cheapest) + ' ₽-ով, իսկ ձեր նվազագույն թույլատրելի գինը ' + Math.round(floor) + ' ₽ է։ Գնով մրցել հնարավոր չէ. փնտրեք էժան մատակարար կամ դուրս եկեք։' });
      if (own.price > floor * 1.02) return Object.assign(out, { action: 'lower', target: r10(floor), text: 'Նույն ապրանքը ուրիշ վաճառողի մոտ ' + Math.round(cheapest) + ' ₽ է։ Նրա գնին չեք հասնի, բայց կարող եք մոտենալ՝ իջեցնելով մինչև ' + r10(floor) + ' ₽ (ձեր նվազագույնը)։' });
    }
  }

  // Չափազանց մեծ տարբերությունը հավանաբար չափման սխալ է (հատ ↔ ռոլ, քաշը չի գտնվել)
  if (out.gap > 1.5 || out.gap < -0.6) {
    return Object.assign(out, { action: 'review', text: 'Ձեր միավորի գինը շատ է տարբերվում մրցակիցներից (' + Math.round(out.gap * 100) + '%)։ Հավանաբար քաշը կամ քանակը սխալ է ճանաչվել։ Ստուգեք ձեռքով։' });
  }

  if (status !== 'ok') {
    if (market >= floor) return Object.assign(out, { action: 'raise', target: r10(Math.min(market, Math.max(floor, own.price))), text: (status === 'loss' ? 'Վաճառում եք վնասով։ ' : 'Շահույթը նվազագույնից ցածր է։ ') + 'Շուկան թույլ է տալիս բարձրացնել մինչև ' + r10(Math.min(market, Math.max(floor, own.price))) + ' ₽։' });
    return Object.assign(out, { action: 'exit', text: (status === 'loss' ? 'Վաճառում եք վնասով, ' : 'Շահույթը նվազագույնից ցածր է, ') + 'իսկ մրցակիցների գինը (' + Math.round(market) + ' ₽) ցածր է ձեր նվազագույնից (' + Math.round(floor) + ' ₽)։ Կամ իջեցրեք ինքնարժեքը, կամ դուրս եկեք։' });
  }
  if (out.gap > 0.2) {
    const t = Math.max(floor, market);
    if (t < own.price * 0.98) return Object.assign(out, { action: 'lower', target: r10(t), text: 'Ձեր միավորի գինը ' + Math.round(out.gap * 100) + '%-ով բարձր է ուղիղ մրցակիցների միջինից։ Կարելի է իջեցնել մինչև ' + r10(t) + ' ₽՝ պահպանելով նվազագույն շահույթը։' });
    return Object.assign(out, { action: 'hold', text: 'Թանկ եք մրցակիցներից, բայց ավելի իջեցնելը կհամընկնի նվազագույն շահույթի հետ։ Պահեք գինը և աշխատեք քարտի վրա։' });
  }
  if (out.gap < -0.2) {
    return Object.assign(out, { action: 'raise', target: r10(market), text: 'Ձեր միավորի գինը ' + Math.round(-out.gap * 100) + '%-ով ցածր է մրցակիցների միջինից։ Կարելի է բարձրացնել մինչև ' + r10(market) + ' ₽։' });
  }
  return Object.assign(out, { action: 'hold', text: 'Գինը ուղիղ մրցակիցների միջակայքում է։ Պահեք։' });
}
