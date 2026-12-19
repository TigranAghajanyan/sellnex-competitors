import React, { useEffect, useState } from 'react';
import { useApp } from '../ctx.js';
import { loadAccuracy } from '../store.js';
import { feedbackSummary } from '../marks.js';
import { VERD } from '../fmt.js';

const K = ['direct', 'disputed', 'indirect', 'no'];
// Չափումների պատմությունը (algoritm/chapumner.md)։ * — մոդելը ուղղվել է հենց այս նշումներով
const HISTORY = [
  ['v1', 'A', 58, 24, ''], ['v2', 'A', 80, 56, '*'], ['v1', 'B', 56, 24, ''], ['v2', 'B', 52, 28, ''],
  ['v3', 'A', 80, 54, '*'], ['v3', 'B', 66, 42, '*'], ['v3', 'A+B', 73, 48, '*'], ['v4', 'A+B', 73, 48, '*'],
];
const TXT = {
  histNote: ['v1-ը գրվել և սառեցվել է (sha256) նշումներից առաջ։ v2-ը ուղղվել է A-ով և B-ի վրա չի լավացել (52%)՝ «անգիր» է արել։ v3-ը A-ի և B-ի միջինն է, ուստի նրա 73%-ը լավատեսական է. իրական ստուգումը վաճառողների նշումներն են կայքում։ v4-ը (2026-12-19) ուղղվել է կայքում գտնված սխալից, ոչ թե նշումներից. անհայտ տեսակի ոչ ուտելիք քարտերը (կարաոկե, սրբիչներ…) 🟡-ից դարձան ❌, իսկ 1–2 քարտով շուկայի դեպքում գնի խորհուրդ այլևս չի տրվում։ Նշված 100 զույգի արդյունքը չի փոխվել, քանի որ այդ զույգերի մեջ նման քարտեր չկային։',
    'v1 написана и заморожена (sha256) до разметки. v2 подогнана под A и на B не улучшилась (52%) — переобучение. v3 — среднее A и B, поэтому её 73% оптимистичны; настоящая проверка — отметки продавцов на сайте. v4 (2026-12-19) исправлена по ошибке, найденной на сайте, а не по разметке: карточки неизвестного типа, не похожие на еду (караоке, полотенца…), из 🟡 стали ❌, а при рынке из 1–2 карточек совет по цене больше не даётся. Результат на 100 размеченных парах не изменился — таких карточек среди них не было.'],
  ver: ['Տարբերակ', 'Версия'], set: ['Փուլ', 'Этап'],
  fails: ['Ինչու է սխալվում (ըստ մարդու պատճառների)', 'Почему ошибается (по причинам человека)'],
  failList: [[
    'Գնի զգացողություն. մարդը հաշվի է առնում «որքան է վճարում հիմա», մոդելը՝ միայն բանաձևով (տուփի գնի թույլատրելի տարբերություն)։',
    'Քաշը անվան մեջ չկա. մարդը տեսնում է էջում, մոդելը դնում է ⚠️ (զգուշության դեպքեր)։',
    '⚠️ ↔ ✅ սահմանը անորոշ է նույնիսկ մարդու համար. նույն մարդը A-ում ավելի խիստ էր, քան B-ում։',
    'Տեսակը սխալ է ճանաչվում հազվադեպ անուններում (օր.՝ «карамель» ↔ Чоко-Пай)։',
  ], [
    'Ощущение цены: человек учитывает «сколько платит сейчас», модель — только формулой (допуск по цене упаковки).',
    'Веса нет в названии: человек видит его на странице, модель ставит ⚠️ (осторожные случаи).',
    'Граница ⚠️ ↔ ✅ размыта даже для человека: тот же человек в A был строже, чем в B.',
    'Тип неверно распознаётся в редких названиях (напр. «карамель» ↔ Чоко-Пай).',
  ]],
};

export default function AccuracyPage() {
  const { t, lang } = useApp();
  const L = lang === 'ru' ? 1 : 0;
  const [a, setA] = useState(null);
  const [err, setErr] = useState(null);
  const [fb, setFb] = useState(undefined);
  useEffect(() => {
    loadAccuracy().then(setA, e => setErr(String(e)));
    feedbackSummary().then(setFb, () => setFb(null));
  }, []);
  if (err) return <p className="wrap msg">{t('loadError')} {err}</p>;
  if (!a) return <p className="wrap msg">{t('loading')}</p>;
  const s = a.all, pc = x => Math.round(100 * x / s.n) + '%';

  return (
    <div className="wrap page">
      <h1>{t('accTitle')}</h1>
      <p className="lead">{t('accLead')} ({a.date})</p>

      <div className="kpis">
        <div className="kpi main"><b>{pc(s.binary)}</b><span>{t('accBinary')}</span><small>{s.binary} / {s.n}</small></div>
        <div className="kpi"><b>{pc(s.exact)}</b><span>{t('accExact')}</span><small>{s.exact} / {s.n} · {Math.round(100 * s.exactWithoutCautious / s.nWithoutCautious)}% {lang === 'ru' ? 'без осторожных' : 'առանց զգուշության դեպքերի'}</small></div>
        <div className="kpi"><b>{pc(s.near)}</b><span>{t('accNear')}</span><small>{s.near} / {s.n}</small></div>
        <div className="kpi"><b>{s.cautious}</b><span>{t('accCaut')}</span><small>{t('accCautHint')}</small></div>
      </div>

      <div className="two">
        <section>
          <h3>{t('accMatrix')}</h3>
          <div className="scroll"><table className="matrix">
            <thead><tr><th></th>{K.map(k => <th key={k}>{VERD[k]}</th>)}</tr></thead>
            <tbody>{K.map(h => (
              <tr key={h}><th>{VERD[h]} {t('v_' + h)}</th>{K.map(m => {
                const v = s.matrix[h][m];
                const cls = h === m ? 'diag' : ((h === 'direct' || h === 'disputed') !== (m === 'direct' || m === 'disputed')) ? 'bad' : 'near';
                return <td key={m} className={v ? cls : ''}>{v || ''}</td>;
              })}</tr>
            ))}</tbody>
          </table></div>
        </section>
        <section>
          <h3>{t('accHistory')}</h3>
          <div className="scroll"><table>
            <thead><tr><th>{TXT.ver[L]}</th><th>{TXT.set[L]}</th><th>{t('accBinary')}</th><th>{t('accExact')}</th></tr></thead>
            <tbody>{HISTORY.map((r, i) => <tr key={i} className={r[0] === 'v4' ? 'hl' : ''}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}%{r[4]}</td><td>{r[3]}%{r[4]}</td></tr>)}</tbody>
          </table></div>
          <p className="small">* {TXT.histNote[L]}</p>
        </section>
      </div>

      <section>
        <h3>{t('accSets')}</h3>
        <div className="scroll"><table>
          <thead><tr><th>{TXT.set[L]}</th><th>n</th><th>{t('accBinary')}</th><th>{t('accExact')}</th></tr></thead>
          <tbody>{a.sets.map(x => <tr key={x.name}><td>{x.name}</td><td>{x.n}</td><td>{Math.round(100 * x.binary / x.n)}%</td><td>{Math.round(100 * x.exact / x.n)}%</td></tr>)}</tbody>
        </table></div>
      </section>

      <section>
        <h3>{TXT.fails[L]}</h3>
        <ul className="bul">{TXT.failList[L].map((x, i) => <li key={i}>{x}</li>)}</ul>
      </section>

      <section>
        <h3>{t('feedTitle')}</h3>
        <p className="small">{t('feedLead')}</p>
        {fb === undefined ? <p className="msg">{t('loading')}</p> : fb === null ? <p className="msg">{t('feedOff')}</p> : !fb.total ? <p className="msg">{t('feedNone')}</p> : (
          <p className="msg"><b>{fb.total}</b> {t('feedTotal')} · {fb.agree} {t('feedAgree')} ({Math.round(100 * fb.agree / fb.total)}%) · ✕ {fb.not} · ✓ {fb.yes}</p>
        )}
      </section>

      <section>
        <h3>{t('accMiss')} ({s.miss.length})</h3>
        <p className="small">{t('accMissLead')}</p>
        <ul className="miss">
          {s.miss.map(m => (
            <li key={m.n} className={m.binaryWrong ? 'bad' : m.cautious ? 'caut' : ''}>
              <span className="mn">{m.n}</span>
              <span className="mv">{t('human')} {VERD[m.human]} · {t('model')} {VERD[m.model]}</span>
              <a href={'#/p/' + m.product}>{m.productName}</a>
              <span className="vs">↔ {m.cardName}</span>
              {m.reason && <q>{m.reason}</q>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
