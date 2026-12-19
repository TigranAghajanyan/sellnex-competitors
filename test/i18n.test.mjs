// Երկու լեզուն. իրական տվյալների բոլոր նշումներն ու որոշումները պետք է թարգմանված լինեն։
import { test } from 'node:test';
import assert from 'node:assert';
import { analyze } from '../core/analyze.mjs';
import { note, flag, knownNote, knownFlag, decisionText, REASONS, TYPE, typeName } from '../core/i18n.mjs';
import { realData } from './shared.mjs';

const ds = realData();
const { results } = analyze(ds.products, ds.cards, ds.search);
const hasArmenian = s => /[Ա-֏]/.test(s);

test('բոլոր նշումներն ու դրոշները ճանաչված են', () => {
  const unknown = new Set();
  results.forEach(r => r.comps.forEach(c => {
    c.notes.forEach(n => { if (!knownNote(n)) unknown.add(n); });
    c.flags.forEach(f => { if (!knownFlag(f)) unknown.add(f); });
  }));
  assert.deepStrictEqual(Array.from(unknown), []);
});

test('ռուսերենում հայերեն տառ չկա', () => {
  results.forEach(r => {
    assert.ok(!hasArmenian(decisionText(r.decision, 'ru')), r.id);
    r.comps.forEach(c => {
      c.notes.forEach(n => assert.ok(!hasArmenian(note(n, 'ru')), n));
      c.flags.forEach(f => assert.ok(!hasArmenian(flag(f, 'ru')), f));
    });
  });
});

test('ամեն որոշման կոդ ունի երկու տեքստ', () => {
  const d = { target: 100, sameCheapest: 90, floor: 120, market: 95, gap: 0.3, status: 'loss' };
  REASONS.forEach(k => {
    const x = Object.assign({ reason: k }, d);
    assert.ok(decisionText(x, 'hy').length > 10 && decisionText(x, 'ru').length > 10, k);
    assert.notStrictEqual(decisionText(x, 'hy'), decisionText(x, 'ru'), k);
  });
});

test('բոլոր տեսակները թարգմանված են', () => {
  results.forEach(r => { assert.ok(TYPE[r.type], r.type); r.comps.forEach(c => assert.ok(TYPE[c.type], c.type)); });
  assert.strictEqual(typeName('gum', 'ru'), 'жвачка');
});
