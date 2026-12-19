// Ճշտության չափում ձեռքով նշված զույգերի դեմ (տրամաբանությունը՝ ../algoritm/eval.mjs-ից)։
// labelSets: [{ name: 'A', rows: [{n, product_id, card_id, label, reason}] }]
const H = { direct: 'direct', disp: 'disputed', ind: 'indirect', no: 'no' };
export const K = ['direct', 'disputed', 'indirect', 'no'];
const isComp = v => v === 'direct' || v === 'disputed';

export function evaluate(pairVerdict, pairNoWeight, labelSets) {
  const sets = labelSets.map(s => ({ name: s.name, ...score(pairVerdict, pairNoWeight, s.rows.filter(r => H[r.label]).map(r => Object.assign({}, r, { n: s.name + r.n })) ) }));
  const all = score(pairVerdict, pairNoWeight, [].concat(...labelSets.map(s => s.rows.filter(r => H[r.label]).map(r => Object.assign({}, r, { n: s.name + r.n })))));
  return { all, sets };
}

function score(pv, nw, rows) {
  const M = {}; K.forEach(a => { M[a] = {}; K.concat('own', '?').forEach(b => { M[a][b] = 0; }); });
  let exact = 0, bin = 0, near = 0, cautious = 0, exactX = 0, nX = 0;
  const miss = [];
  rows.forEach(l => {
    const key = l.product_id + ':' + l.card_id;
    const h = H[l.label], a = pv[key] || '?';
    M[h][a]++;
    const caut = !!(nw[key] && a === 'disputed' && h === 'direct');
    if (caut) cautious++; else { nX++; if (h === a) exactX++; }
    if (h === a) exact++;
    if (isComp(h) === isComp(a)) bin++;
    if (Math.abs(K.indexOf(h) - K.indexOf(a)) <= 1 && K.indexOf(a) >= 0) near++;
    if (h !== a) miss.push({ n: l.n, product: l.product_id, card: l.card_id, human: h, model: a, binaryWrong: isComp(h) !== isComp(a), cautious: caut, reason: l.reason || '' });
  });
  return { n: rows.length, exact, binary: bin, near, cautious, exactWithoutCautious: exactX, nWithoutCautious: nX, matrix: M, miss };
}
