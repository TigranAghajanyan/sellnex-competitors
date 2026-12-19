import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import { priority } from '../core/priority.mjs';
import { analyze } from '../core/analyze.mjs';
import { evaluate } from '../core/evaluate.mjs';
import { parseCsv } from '../core/csv.mjs';
import { realData, ROOT } from './shared.mjs';

test('հերթականություն. վնաս > ցածր շահույթ > թանկ > էժան > տվյալներ > կարգին', () => {
  const mk = (decision, price = 100, cost = 80, minProfit = 10) => priority({ price, cost, minProfit, decision });
  const loss = mk({ action: 'raise', status: 'loss', target: 130 }, 70);
  const low = mk({ action: 'raise', status: 'low', target: 95 }, 85);
  const over = mk({ action: 'lower', status: 'ok', target: 90 }, 120);
  const under = mk({ action: 'raise', status: 'ok', target: 150 });
  const data = mk({ action: 'review', status: 'ok' });
  const ok = mk({ action: 'hold', status: 'ok' });
  const s = [ok, data, under, over, low, loss].sort((a, b) => a.score - b.score).map(x => x.key);
  assert.deepStrictEqual(s, ['loss', 'low', 'over', 'under', 'data', 'ok']);
  assert.ok(mk({ action: 'lower', status: 'ok', target: 90 }, 200).score < over.score, 'ավելի մեծ ազդեցություն → ավելի վերև');
});

test('ճշտությունը ձեռքով նշված 100 զույգի վրա չի վատացել (73% / 48%)', () => {
  const ds = realData();
  const res = analyze(ds.products, ds.cards, ds.search, { date: '2026-12-08' });
  const sets = ['A-2026-12-16.csv', 'B-2026-12-17.csv'].map(f => ({ name: f[0], rows: parseCsv(fs.readFileSync(path.join(ROOT, 'labels', f), 'utf8')) }));
  const ev = evaluate(res.pairVerdict, res.pairNoWeight, sets);
  assert.strictEqual(ev.all.n, 100);
  assert.ok(ev.all.binary >= 73, 'binary ' + ev.all.binary);
  assert.ok(ev.all.exact >= 48, 'exact ' + ev.all.exact);
  assert.strictEqual(ev.sets.length, 2);
});
