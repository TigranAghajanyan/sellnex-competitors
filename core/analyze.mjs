// Ամբողջ վերլուծությունը՝ CSV տողերից մինչև ամեն ապրանքի մրցակիցներն ու որոշումը։
// Մաքուր ֆունկցիա է (առանց fs-ի), աշխատում է և՛ Node-ում (build), և՛ բրաուզերում (բեռնում)։
// Տրամաբանությունը ../algoritm/run.mjs-ից է (v3). ավելացել է միայն `opts.date`-ը և պատմությունը։
import { profile } from './parse.mjs';
import { classify, dataFlags, unitPrice } from './classify.mjs';
import { decide } from './decide.mjs';
import { priority } from './priority.mjs';

export const SELLER_FALLBACK = '4048090';
const ORDER = { direct: 0, disputed: 1, indirect: 2, no: 3 };

// Ամսաթվերը, որոնց համար ապրանքը որոնվել է
export function datesOf(search) {
  const s = new Set();
  search.forEach(r => s.add(r.date));
  return Array.from(s).sort();
}

// opts.date — վերլուծել կոնկրետ օր (լռելյայն՝ ամեն ապրանքի վերջին օրը)
export function analyze(products, cards, search, opts) {
  opts = opts || {};
  const cardsBy = {};
  cards.forEach(c => { (cardsBy[c.date] = cardsBy[c.date] || {})[c.id] = c; });
  const lastDate = {};
  search.forEach(s => {
    if (opts.date && s.date !== opts.date) return;
    if (!lastDate[s.product_id] || s.date > lastDate[s.product_id]) lastDate[s.product_id] = s.date;
  });
  const hits = {};
  search.forEach(s => {
    if (s.date !== lastDate[s.product_id]) return;
    const m = (hits[s.product_id] = hits[s.product_id] || {});
    const p = parseInt(s.position, 10);
    if (!m[s.found_id]) m[s.found_id] = { pos: p, queries: new Set() };
    m[s.found_id].pos = Math.min(m[s.found_id].pos, p);
    m[s.found_id].queries.add(s.query);
  });

  const results = [];
  const pairVerdict = {};
  const pairNoWeight = {};
  products.forEach(pr => {
    const date = lastDate[pr.product_id];
    if (!date) return; // այս օրվա համար ապրանքը չի որոնվել
    const day = cardsBy[date] || {};
    const ownCard = day[pr.product_id] || { name: pr.title, id: pr.product_id };
    const own = { card: Object.assign({}, ownCard, { name: pr.title }), prof: profile({ name: pr.title, weight: ownCard.weight, brand: ownCard.brand }) };
    own.card.supplierId = ownCard.supplierId || SELLER_FALLBACK;

    const groups = {};
    const comps = [];
    let ownCards = 0, missing = 0;
    const queries = new Set();
    Object.keys(hits[pr.product_id] || {}).forEach(id => {
      hits[pr.product_id][id].queries.forEach(q => queries.add(q));
      if (id === pr.product_id) return;
      const c = day[id];
      if (!c) { missing++; return; }
      const prof = profile(c);
      const res = classify(own, { card: c, prof });
      pairVerdict[pr.product_id + ':' + id] = res.verdict;
      if (res.noWeight) pairNoWeight[pr.product_id + ':' + id] = 1;
      if (res.verdict === 'own') { ownCards++; return; }
      const fb = parseInt(c.feedbacks, 10) || 0;
      const item = {
        id, name: c.name, brand: c.brand, supplier: c.supplier, supplierId: c.supplierId,
        price: parseFloat(c.price_rub) || null, oldPrice: parseFloat(c.price_before_discount_rub) || null,
        rating: parseFloat(c.reviewRating) || 0, feedbacks: fb, stock: parseInt(c.totalQuantity, 10) || 0,
        pos: hits[pr.product_id][id].pos, nQueries: hits[pr.product_id][id].queries.size,
        type: prof.type, size: { count: prof.size.count, unitG: prof.size.unitG, totalG: prof.size.totalG }, purpose: prof.purpose,
        unit: unitPrice(c.price_rub, prof), verdict: res.verdict, why: res.why, notes: res.notes,
        sameItem: !!res.sameItem, prof,
      };
      // Склейка. նույն վաճառող + նույն կարծիքների քանակ + նույն վարկանիշ
      if (fb > 0) {
        const k = c.supplierId + '|' + fb + '|' + c.reviewRating;
        if (groups[k]) { groups[k].glued.push(id); return; }
        groups[k] = item;
      }
      item.glued = [];
      comps.push(item);
    });

    const ownUnit = unitPrice(own.card.price_rub, own.prof);
    const peer = comps.filter(c => (c.verdict === 'direct' || c.verdict === 'disputed') && c.unit && ownUnit && c.unit.per === ownUnit.per).map(c => c.unit.v).sort((a, b) => a - b);
    const peerMed = peer.length ? peer[peer.length >> 1] : null;
    comps.forEach(c => { c.flags = dataFlags(c, c.prof, peerMed); delete c.prof; });

    const price = parseFloat(own.card.price_rub) || null;
    const units = ownUnit ? (ownUnit.per === '100g' ? own.prof.size.totalG / 100 : own.prof.size.count) : 0;
    const ownIn = { price, cost: parseFloat(pr.cost_rub), minProfit: parseFloat(pr.min_profit_rub), unit: ownUnit, units };
    const decision = price ? decide(ownIn, comps) : { action: 'no_price', reason: 'no_price' };

    comps.sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || a.pos - b.pos);
    const count = v => comps.filter(c => c.verdict === v).length;
    const r = {
      id: pr.product_id, title: pr.title, date, cost: ownIn.cost, minProfit: ownIn.minProfit,
      price, oldPrice: parseFloat(own.card.price_before_discount_rub) || null, rating: parseFloat(own.card.reviewRating) || 0,
      feedbacks: parseInt(own.card.feedbacks, 10) || 0, stock: parseInt(own.card.totalQuantity, 10) || 0,
      brand: own.card.brand || '', type: own.prof.type, size: own.prof.size, purpose: own.prof.purpose,
      unit: ownUnit, units, decision, queries: Array.from(queries),
      counts: { direct: count('direct'), disputed: count('disputed'), indirect: count('indirect'), no: count('no'), own: ownCards, missing },
      comps,
    };
    r.priority = priority(r);
    results.push(r);
  });
  return { results, pairVerdict, pairNoWeight };
}

// Բոլոր օրերը. վերջին օրը՝ ամբողջությամբ, նախորդները՝ կարճ ամփոփմամբ (գին, շուկա, որոշում)
export function analyzeAll(products, cards, search) {
  const dates = datesOf(search);
  const main = analyze(products, cards, search);
  const hist = {};
  const last = dates[dates.length - 1];
  dates.forEach(d => {
    // Վերջին օրը արդեն հաշված է main-ում. նախորդ օրերը հաշվում ենք առանձին
    const day = d === last ? { results: main.results.filter(r => r.date === d) } : analyze(products, cards, search, { date: d });
    day.results.forEach(r => {
      (hist[r.id] = hist[r.id] || []).push({
        date: d, price: r.price, market: r.decision.market || null, action: r.decision.action,
        direct: r.counts.direct, disputed: r.counts.disputed,
      });
    });
  });
  main.results.forEach(r => { r.history = hist[r.id] || []; });
  return Object.assign(main, { dates });
}
