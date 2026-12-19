// Բեռնված CSV-ների վերլուծությունը բրաուզերում՝ նույն core/ կոդով, ինչ build-ում։
import { loadDataset } from '../../core/dataset.mjs';
import { analyzeAll } from '../../core/analyze.mjs';
import { compactProduct, summary } from '../../core/compact.mjs';

self.onmessage = e => {
  const { files, baseProducts } = e.data;
  try {
    self.postMessage({ step: 'parse' });
    const ds = loadDataset(files, { products: baseProducts });
    if (!ds.cards.length || !ds.search.length) { self.postMessage({ error: 'needCards', report: ds.report }); return; }
    self.postMessage({ step: 'analyze', report: ds.report });
    const res = analyzeAll(ds.products, ds.cards, ds.search);
    const products = {};
    res.results.forEach(r => { products[r.id] = compactProduct(r); });
    const index = { generated: new Date().toISOString(), dates: res.dates, source: ['upload'], products: res.results.map(summary).sort((a, b) => a.priority.score - b.priority.score) };
    self.postMessage({ done: true, data: { index, products }, report: ds.report });
  } catch (err) {
    self.postMessage({ error: String(err && err.message || err) });
  }
};
