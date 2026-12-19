// Կայքի համար փոքրացված տվյալներ։ ✅ և ⚠️ մրցակիցները՝ բոլորը,
// 🟡 և ❌՝ միայն առաջին KEEP_FAR-ը ըստ որոնման դիրքի (մնացածը՝ միայն քանակով)։
export const KEEP_FAR = 30;

export function compactProduct(r) {
  const keep = [];
  const shown = { indirect: 0, no: 0 };
  r.comps.forEach(c => {
    if (c.verdict === 'indirect' || c.verdict === 'no') {
      if (shown[c.verdict] >= KEEP_FAR) return;
      shown[c.verdict]++;
    }
    const o = Object.assign({}, c);
    delete o.supplierId; delete o.type; delete o.purpose;
    if (!o.glued.length) delete o.glued;
    if (!o.sameItem) delete o.sameItem;
    if (o.unit) o.unit = { per: o.unit.per, v: Math.round(o.unit.v * 100) / 100 };
    keep.push(o);
  });
  return Object.assign({}, r, { comps: keep, shown });
}

// Ցուցակի էջի համար՝ առանց մրցակիցների
export function summary(r) {
  const o = {};
  ['id', 'title', 'date', 'cost', 'minProfit', 'price', 'rating', 'feedbacks', 'stock', 'type', 'unit', 'counts', 'priority', 'history'].forEach(k => { o[k] = r[k]; });
  const d = r.decision;
  o.decision = { action: d.action, reason: d.reason, status: d.status, target: d.target, market: d.market, floor: d.floor, gap: d.gap, sameCheapest: d.sameCheapest, n: d.n };
  return o;
}
