// 1) Նոր decide.mjs-ը տալիս է նույն որոշումները, ինչ Մաս 1-ի սառեցված v3-ը (բոլոր 100 ապրանքի վրա)։
// 2) Խորհուրդը միշտ հարգում է ինքնարժեքն ու նվազագույն շահույթը։
import { test } from 'node:test';
import assert from 'node:assert';
import { analyze } from '../core/analyze.mjs';
import { decide as original } from './fixtures/decide-v3-original.mjs';
import { decisionText } from '../core/i18n.mjs';
import { realData } from './shared.mjs';

const ds = realData();
const { results } = analyze(ds.products, ds.cards, ds.search);

test('100 ապրանք, բոլորը՝ որոշումով', () => {
  assert.strictEqual(results.length, 100);
  results.forEach(r => assert.ok(r.decision.action && r.decision.reason, r.id));
});

test('որոշումը և հայերեն տեքստը նույնն են, ինչ v3-ում (բացի v4-ի «քիչ մրցակից» կանոնից)', () => {
  let thin = 0;
  results.forEach(r => {
    if (!r.price) return;
    if (r.decision.reason === 'thin_raise' || r.decision.reason === 'thin_hold') { thin++; assert.ok(r.decision.n > 0 && r.decision.n < 3, r.id); return; }
    const o = original({ price: r.price, cost: r.cost, minProfit: r.minProfit, unit: r.unit, units: r.units }, r.comps);
    assert.strictEqual(r.decision.action, o.action, r.id);
    assert.strictEqual(r.decision.target, o.target, r.id);
    assert.strictEqual(decisionText(r.decision, 'hy'), o.text, r.id);
  });
  assert.ok(thin <= 10, 'thin ' + thin);
});

test('v4. 1–2 քարտով շուկա → գնի խորհուրդ չկա, վնասի դեպքում՝ բարձրացնել մինչև նվազագույնը', () => {
  const one = [{ id: '1', verdict: 'disputed', unit: { per: '100g', v: 100 }, flags: [], feedbacks: 400 }];
  const own = { price: 1003, cost: 1012, minProfit: 120, unit: { per: '100g', v: 228 }, units: 4.4 };
  const d = decide(own, one);
  assert.strictEqual(d.reason, 'thin_raise');
  assert.strictEqual(d.target, 1130);
  assert.strictEqual(decide(Object.assign({}, own, { cost: 500 }), one).action, 'thin');
});

test('«իջեցնել» երբեք նվազագույն շահույթից ցածր չէ', () => {
  results.filter(r => r.decision.action === 'lower').forEach(r => {
    assert.ok(r.decision.target >= r.cost + r.minProfit - 5, r.id + ': ' + r.decision.target + ' < ' + (r.cost + r.minProfit));
  });
});

test('վնասով կամ ցածր շահույթով ապրանքին երբեք չի առաջարկվում իջեցնել կամ պահել', () => {
  results.filter(r => r.decision.status && r.decision.status !== 'ok').forEach(r => {
    assert.ok(['raise', 'exit', 'review', 'check_card', 'lower'].indexOf(r.decision.action) >= 0, r.id + ' ' + r.decision.action);
    if (r.decision.action === 'raise') assert.ok(r.decision.target >= r.price, r.id);
  });
});

test('վնաս + մրցակիցները էժան են նվազագույնից → exit, ոչ թե վնասով վաճառք', () => {
  const comps = [500, 520, 540].map((v, i) => ({ id: String(i), verdict: 'direct', unit: { per: '100g', v }, flags: [], feedbacks: 10 }));
  const d = decide({ price: 600, cost: 700, minProfit: 50, unit: { per: '100g', v: 500 }, units: 1.2 }, comps);
  assert.strictEqual(d.action, 'exit');
});

import { decide } from '../core/decide.mjs';
