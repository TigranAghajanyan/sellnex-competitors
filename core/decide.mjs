// Վաճառողի որոշումը՝ ինքնարժեքով, նվազագույն շահույթով և ուղիղ մրցակիցների գներով։
// Տրամաբանությունը ../algoritm/decide.mjs-ից է (v3) + v4-ի MIN_POOL կանոնը։ Տեքստի փոխարեն
// վերադարձվում է `reason` կոդը։ Տեքստը (հայերեն/ռուսերեն) կազմում է i18n.mjs-ը։
// Ստուգում. test/decide.test.mjs-ը համեմատում է երկու տարբերակի ելքը 100 ապրանքի վրա։

const median = xs => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
// v4. 1–2 քարտով շուկայական գինը անվստահելի է (Twix-ի դեպքը. միակ «մրցակիցը» Коммунарка-ի կշռովի կոնֆետներն էին)
export const MIN_POOL = 3;
export const r10 = x => Math.round(x / 10) * 10;

export const isClean = (c, ownUnit) =>
  !!(c.unit && ownUnit && c.unit.per === ownUnit.per && c.flags.indexOf('անհեթեթ գին') < 0);

// own: { price, cost, minProfit, unit: {per, v} | null, units }  units = քաշ (100 գ) կամ հատ
// comps: [{ verdict, unit, flags, sameItem, feedbacks }]
export function decide(own, comps) {
  const floor = own.cost + own.minProfit;
  const profit = own.price - own.cost;
  const status = own.price < own.cost ? 'loss' : profit < own.minProfit ? 'low' : 'ok';
  const clean = c => isClean(c, own.unit);
  let pool = comps.filter(c => c.verdict === 'direct' && clean(c));
  let basis = 'direct';
  if (pool.length < 3) {
    const wider = comps.filter(c => (c.verdict === 'direct' || c.verdict === 'disputed') && clean(c));
    if (wider.length > pool.length) { pool = wider; basis = 'direct+disputed'; }
  }
  // Շուկայական գինը՝ միայն «կենդանի» քարտերով (≥1 կարծիք), եթե այդպիսիք ≥ 3 են
  const live = pool.filter(c => c.feedbacks > 0);
  if (live.length >= 3) { pool = live; basis += ', live'; }
  const same = comps.filter(c => c.sameItem && clean(c));
  const out = { status, profit, floor, basis, n: pool.length, nSame: same.length, poolIds: pool.map(c => c.id) };
  const thin = pool.length > 0 && pool.length < MIN_POOL;
  const done = (action, reason, extra) => Object.assign(out, { action, reason }, extra || {});

  if (!own.unit) return done('check_card', 'no_size');
  if (!pool.length) {
    if (status !== 'ok') return done('raise', 'nocomp_raise', { target: r10(floor) });
    return done('free', 'nocomp_free');
  }

  const med = median(pool.map(c => c.unit.v));
  const market = med * own.units;
  Object.assign(out, { marketUnit: med, market: Math.round(market), ownUnit: own.unit.v, gap: own.unit.v / med - 1 });

  // Նույն ապրանքը ուրիշներից. ամենաէժան «կենդանի» վաճառողը (միայն ✅)
  const liveSame = same.filter(c => c.feedbacks > 0 && c.verdict === 'direct');
  if (liveSame.length) {
    const cheapest = Math.min.apply(null, liveSame.map(c => c.unit.v)) * own.units;
    out.sameCheapest = Math.round(cheapest);
    if (cheapest < floor && own.price > cheapest * 1.1) {
      if (status !== 'ok') return done('exit', 'same_exit');
      if (own.price > floor * 1.02) return done('lower', 'same_lower', { target: r10(floor) });
    }
  }

  // Նույն ապրանքի համեմատությունը վերևում է. այն վստահելի է նաև 1 քարտով
  if (thin) {
    if (status !== 'ok') return done('raise', 'thin_raise', { target: r10(floor) });
    return done('thin', 'thin_hold');
  }

  // Չափազանց մեծ տարբերությունը հավանաբար չափման սխալ է
  if (out.gap > 1.5 || out.gap < -0.6) return done('review', 'gap_review');

  if (status !== 'ok') {
    if (market >= floor) return done('raise', 'floor_raise', { target: r10(Math.min(market, Math.max(floor, own.price))) });
    return done('exit', 'floor_exit');
  }
  if (out.gap > 0.2) {
    const t = Math.max(floor, market);
    if (t < own.price * 0.98) return done('lower', 'over_lower', { target: r10(t) });
    return done('hold', 'over_hold');
  }
  if (out.gap < -0.2) return done('raise', 'under_raise', { target: r10(market) });
  return done('hold', 'in_range');
}
