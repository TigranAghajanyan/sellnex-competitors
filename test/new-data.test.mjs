// Նոր օր և նոր ապրանքներ՝ առանց կոդի փոփոխության։
import { test } from 'node:test';
import assert from 'node:assert';
import { loadDataset, detectKind } from '../core/dataset.mjs';
import { analyze, analyzeAll } from '../core/analyze.mjs';
import { toCsv } from './fixtures/to-csv.mjs';
import { realData } from './shared.mjs';

const ds = realData();
const PID = '677199104'; // Батончики шоколадные с злаками 40 шт по 23,5 г

test('ֆայլի տեսակը որոշվում է սյունակներով, ոչ անունով', () => {
  assert.strictEqual(detectKind(['product_id', 'title', 'cost_rub', 'min_profit_rub']), 'products');
  assert.strictEqual(detectKind(['date', 'product_id', 'query', 'position', 'found_id', 'all_results_read']), 'search');
  assert.strictEqual(detectKind(['date', 'id', 'name', 'brand', 'supplierId', 'reviewRating', 'feedbacks', 'price_rub']), 'cards');
  assert.strictEqual(detectKind(['foo', 'bar']), null);
  const r = loadDataset([{ name: 'x.csv', text: 'foo,bar\n1,2\n' }]);
  assert.strictEqual(r.report[0].error, 'columns');
});

test('նոր օրվա գները. վերցվում է վերջին օրը, որոշումը փոխվում է', () => {
  const day = '2026-12-09';
  // Նոր օր. նույն որոնումները, բայց բոլոր մրցակիցները 40%-ով էժանացել են
  const search = ds.search.filter(s => s.product_id === PID && s.date === '2026-12-08').map(s => Object.assign({}, s, { date: day }));
  const ids = new Set(search.map(s => s.found_id).concat(PID));
  const cards = ds.cards.filter(c => c.date === '2026-12-08' && ids.has(c.id)).map(c => Object.assign({}, c, {
    date: day, price_rub: c.id === PID ? c.price_rub : String(Math.round(parseFloat(c.price_rub) * 0.6)),
  }));
  const files = [
    { name: 'cards-new.csv', text: toCsv(cards) },
    { name: 'search-new.csv', text: toCsv(search) },
  ];
  const merged = loadDataset(files, ds);
  const before = analyze(ds.products, ds.cards, ds.search).results.find(r => r.id === PID);
  const after = analyzeAll(merged.products, merged.cards, merged.search);
  const r = after.results.find(x => x.id === PID);
  assert.strictEqual(r.date, day);
  assert.ok(after.dates.indexOf(day) >= 0);
  // Գները փոխվել են → փոխվում են նաև որոշ դատավճիռներ (տուփի գին), ուստի շուկան իջնում է ոչ ճիշտ 40%-ով
  assert.ok(r.decision.market < before.decision.market * 0.85, r.decision.market + ' vs ' + before.decision.market);
  assert.deepStrictEqual(r.history.map(h => h.date), ['2026-12-07', '2026-12-08', day]);
});

test('նոր ապրանք products.csv-ում → վերլուծվում է', () => {
  const NEW = '999000111';
  const products = [{ product_id: NEW, title: 'Батончики шоколадные с злаками 40 шт по 23,5 г', cost_rub: '2000', min_profit_rub: '200' }];
  const src = ds.search.filter(s => s.product_id === PID && s.date === '2026-12-08');
  const search = src.map(s => Object.assign({}, s, { product_id: NEW }));
  const own = Object.assign({}, ds.cards.find(c => c.date === '2026-12-08' && c.id === PID), { id: NEW, price_rub: '2600' });
  const merged = loadDataset([
    { name: 'p.csv', text: toCsv(products) }, { name: 's.csv', text: toCsv(search) }, { name: 'c.csv', text: toCsv([own]) },
  ], ds);
  assert.strictEqual(merged.products.length, 101);
  const r = analyze(merged.products, merged.cards, merged.search).results.find(x => x.id === NEW);
  assert.ok(r, 'նոր ապրանքը վերլուծված է');
  assert.ok(r.counts.direct > 0);
  assert.strictEqual(r.price, 2600);
});

test('ինքնարժեքի փոփոխություն products.csv-ով → նոր որոշում', () => {
  const p = Object.assign({}, ds.products.find(x => x.product_id === PID), { cost_rub: '100', min_profit_rub: '10' });
  const merged = loadDataset([{ name: 'p.csv', text: toCsv([p]) }], ds);
  assert.strictEqual(merged.products.length, 100);
  const r = analyze(merged.products, merged.cards, merged.search).results.find(x => x.id === PID);
  assert.strictEqual(r.decision.status, 'ok');
});
