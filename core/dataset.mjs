// CSV ֆայլերի ճանաչում և միավորում։ Ֆայլի տեսակը որոշվում է սյունակներով, ոչ թե անունով,
// որ վաճառողը կարողանա բեռնել ցանկացած անունով ֆայլ։ Նույն տողը մի քանի ֆայլում → մեկ անգամ։
import { parseCsv } from './csv.mjs';

export const KINDS = {
  products: ['product_id', 'title', 'cost_rub', 'min_profit_rub'],
  search: ['date', 'product_id', 'query', 'position', 'found_id'],
  cards: ['date', 'id', 'name', 'supplierId', 'feedbacks', 'reviewRating', 'price_rub'],
};

export function detectKind(header) {
  for (const k of Object.keys(KINDS)) if (KINDS[k].every(c => header.indexOf(c) >= 0)) return k;
  return null;
}

// files: [{ name, text }] → { products, cards, search, report: [{name, kind, rows, error}] }
export function loadDataset(files, base) {
  const out = { products: [], cards: [], search: [], report: [] };
  const seen = { products: {}, cards: {}, search: {} };
  const key = {
    products: r => r.product_id,
    cards: r => r.date + '|' + r.id,
    search: r => r.date + '|' + r.product_id + '|' + r.query + '|' + r.position,
  };
  const add = (kind, rows) => rows.forEach(r => {
    const k = key[kind](r);
    if (seen[kind][k] !== undefined) out[kind][seen[kind][k]] = r; // վերջինը հաղթում է
    else { seen[kind][k] = out[kind].length; out[kind].push(r); }
  });
  if (base) ['products', 'cards', 'search'].forEach(k => base[k] && add(k, base[k]));
  files.forEach(f => {
    let rows;
    try { rows = parseCsv(f.text); } catch (e) { out.report.push({ name: f.name, kind: null, rows: 0, error: 'parse' }); return; }
    const header = rows.length ? Object.keys(rows[0]) : [];
    const kind = detectKind(header);
    if (!kind) { out.report.push({ name: f.name, kind: null, rows: rows.length, error: 'columns' }); return; }
    const bad = rows.filter(r => kind === 'products' ? !(parseFloat(r.cost_rub) >= 0) : !r.date).length;
    add(kind, rows);
    out.report.push({ name: f.name, kind, rows: rows.length, bad });
  });
  return out;
}
