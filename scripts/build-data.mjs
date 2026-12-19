// data/<օր>/ թղթապանակների CSV-ներից կառուցում է կայքի JSON-ները (web/public/data/)։
// Նոր օրվա կամ նոր ապրանքների համար բավական է ավելացնել թղթապանակ data/-ում. կոդը չի փոխվում։
//   node scripts/build-data.mjs [data dir] [out dir]
import fs from 'fs';
import path from 'path';
import { parseCsv } from '../core/csv.mjs';
import { loadDataset } from '../core/dataset.mjs';
import { analyzeAll, analyze } from '../core/analyze.mjs';
import { compactProduct, summary } from '../core/compact.mjs';
import { evaluate } from '../core/evaluate.mjs';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const dataDir = process.argv[2] || path.join(root, 'data');
const outDir = process.argv[3] || path.join(root, 'web', 'public', 'data');

const folders = fs.readdirSync(dataDir).filter(f => fs.statSync(path.join(dataDir, f)).isDirectory()).sort();
const files = [];
folders.forEach(f => fs.readdirSync(path.join(dataDir, f)).filter(n => n.endsWith('.csv')).forEach(n => {
  files.push({ name: n, text: fs.readFileSync(path.join(dataDir, f, n), 'utf8') });
}));
const ds = loadDataset(files);
console.log('folders', folders.join(', '), '| products', ds.products.length, '| cards', ds.cards.length, '| search', ds.search.length);

const t0 = Date.now();
const res = analyzeAll(ds.products, ds.cards, ds.search);
console.log('analyzed', res.results.length, 'products in', Date.now() - t0, 'ms; dates', res.dates.join(', '));

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'p'), { recursive: true });
res.results.forEach(r => fs.writeFileSync(path.join(outDir, 'p', r.id + '.json'), JSON.stringify(compactProduct(r))));
const index = { generated: new Date().toISOString(), dates: res.dates, source: folders, products: res.results.map(summary).sort((a, b) => a.priority.score - b.priority.score) };
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index));

// Ճշտություն. նշումները արվել են կոնկրետ օրվա տվյալների վրա, ուստի չափում ենք հենց այդ օրով
const labDir = path.join(root, 'labels');
const meta = JSON.parse(fs.readFileSync(path.join(labDir, 'meta.json'), 'utf8'));
const sets = fs.readdirSync(labDir).filter(n => n.endsWith('.csv')).sort().map(n => ({ name: n[0], file: n, rows: parseCsv(fs.readFileSync(path.join(labDir, n), 'utf8')) }));
const atDate = res.dates.indexOf(meta.date) >= 0 ? analyze(ds.products, ds.cards, ds.search, { date: meta.date }) : null;
if (atDate) {
  const ev = evaluate(atDate.pairVerdict, atDate.pairNoWeight, sets);
  // Տարբերությունների համար՝ երկու ապրանքների անունները
  const names = {};
  ds.cards.forEach(c => { if (c.date === meta.date) names[c.id] = c.name; });
  ds.products.forEach(p => { names[p.product_id] = p.title; });
  const withNames = m => m.map(x => Object.assign(x, { productName: names[x.product] || '', cardName: names[x.card] || '' }));
  withNames(ev.all.miss);
  ev.sets.forEach(s => { delete s.miss; });
  fs.writeFileSync(path.join(outDir, 'accuracy.json'), JSON.stringify(Object.assign({ date: meta.date, files: sets.map(s => s.file) }, ev)));
  console.log('accuracy: binary', ev.all.binary + '/' + ev.all.n, 'exact', ev.all.exact + '/' + ev.all.n);
} else {
  console.log('labels date', meta.date, 'not in data; accuracy skipped');
}
const size = fs.readdirSync(path.join(outDir, 'p')).reduce((s, f) => s + fs.statSync(path.join(outDir, 'p', f)).size, 0);
console.log('index.json', fs.statSync(path.join(outDir, 'index.json')).size, 'B; products total', size, 'B');
