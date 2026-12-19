import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../ctx.js';
import { loadProduct } from '../store.js';
import { getMarks, setMark, clearMarks } from '../marks.js';
import { decide } from '../../../core/decide.mjs';
import { priority } from '../../../core/priority.mjs';
import { actionName, decisionText, note, flag, typeName } from '../../../core/i18n.mjs';
import { rub, pct, unitPrice, sizeText, wbUrl, VERD } from '../fmt.js';

const GROUPS = ['direct', 'disputed', 'indirect', 'no'];

export default function ProductPage({ id }) {
  const { t, lang } = useApp();
  const [p, setP] = useState(null);
  const [err, setErr] = useState(null);
  const [marks, setMarks] = useState(() => getMarks(id));
  const [tab, setTab] = useState('direct');
  const [last, setLast] = useState(null); // վերջին նշման ազդեցությունը

  useEffect(() => { setP(null); setErr(null); setLast(null); setMarks(getMarks(id)); loadProduct(id).then(setP, e => setErr(String(e))); }, [id]);

  // Վաճառողի նշումները փոխում են խմբերը. «մրցակից չէ» → ❌, «ուղիղ է» → ✅։ Խորհուրդը վերահաշվվում է նույն decide()-ով։
  const view = useMemo(() => {
    if (!p) return null;
    const comps = p.comps.map(c => {
      const m = marks[c.id];
      const verdict = m === 'not' ? 'no' : m === 'yes' ? 'direct' : c.verdict;
      return Object.assign({}, c, { verdict, model: c.verdict, mark: m });
    });
    const hasMarks = Object.keys(marks).length > 0;
    let decision = p.decision;
    if (hasMarks && p.price) decision = decide({ price: p.price, cost: p.cost, minProfit: p.minProfit, unit: p.unit, units: p.units }, comps);
    const counts = {};
    GROUPS.forEach(g => {
      const shownHere = comps.filter(c => c.verdict === g).length;
      // 🟡 և ❌ խմբերից կայքում պահված են միայն առաջին 30-ը (core/compact.mjs)
      const hidden = (g === 'indirect' || g === 'no') ? Math.max(0, p.counts[g] - (p.shown ? p.shown[g] : 0)) : 0;
      counts[g] = { shown: shownHere, hidden };
    });
    const pool = new Set(decision.poolIds || []);
    return { comps, decision, counts, hasMarks, pool, prio: priority(Object.assign({}, p, { decision })) };
  }, [p, marks]);

  if (err) return <p className="wrap msg">{t('loadError')} {err}</p>;
  if (!p || !view) return <p className="wrap msg">{t('loading')}</p>;
  const d = view.decision;
  const profit = p.price != null ? p.price - p.cost : null;
  const mark = (c, m) => {
    setLast({ name: c.name, mark: m, wasInPool: view.pool.has(c.id), prev: view.decision });
    setMarks(Object.assign({}, setMark(p.id, c.id, m, c.model)));
  };
  // Նշված քարտը մնում է նաև իր սկզբնական խմբում (գունաթափ), որ չանհետանա աչքի առջևից
  const list = view.comps.filter(c => c.verdict === tab || (c.mark && c.model === tab));
  const short = x => actionName(x.action, lang) + (x.target ? ' → ' + rub(x.target) : '') + (x.market != null ? ' · ' + t('marketShort') + ' ' + rub(x.market) : '');
  const same = (a, b) => a.action === b.action && a.target === b.target;
  let effect = null;
  if (last) {
    const now = view.decision;
    if (!last.mark) effect = t('effUndo') + ' ' + short(now);
    else if (!same(last.prev, now)) effect = t('effChanged') + ' ' + short(last.prev) + '  ⟶  ' + short(now);
    else if (last.prev.market !== now.market) effect = t('effMarket') + ' ' + rub(last.prev.market) + ' → ' + rub(now.market) + '. ' + t('effSameAdvice');
    else if (!last.wasInPool && last.mark === 'not') effect = t('effNotInPool');
    else effect = t('effSameAdvice');
  }

  return (
    <div className="wrap page">
      <a className="back" href="#/">{t('back')}</a>
      <div className="phead">
        <h1>{p.title}</h1>
        <p className="sub">
          <a href={wbUrl(p.id)} target="_blank" rel="noopener noreferrer">{p.id}</a> · {typeName(p.type, lang)} · {sizeText(p.size, lang)} · {p.date}
        </p>
      </div>

      <section className={'advice t-' + view.prio.key}>
        <div className="adv-main">
          <span className="pbadge">{t('tier_' + view.prio.key)}</span>
          <h2>{actionName(d.action, lang)}{d.target ? ' → ' + rub(d.target) : ''}</h2>
          <p>{decisionText(d, lang)}</p>
          {effect && <p className="effect" role="status">{effect}</p>}
          {view.hasMarks && <p className="note">{t('recalculated')} {t('withoutMarks')}: {short(p.decision)}. <button className="link" onClick={() => { clearMarks(p.id); setMarks({}); setLast(null); }}>{t('resetMarks')}</button></p>}
        </div>
        <dl className="figs">
          <div><dt>{t('yourPrice')}</dt><dd>{rub(p.price)}<small>{unitPrice(p.unit, t)}</small></dd></div>
          <div><dt>{t('cost')} + {t('minProfit').toLowerCase()}</dt><dd>{rub(p.cost)} + {rub(p.minProfit)}<small>{t('floor')}: {rub(p.cost + p.minProfit)}</small></dd></div>
          <div><dt>{t('profitNow')}</dt><dd className={profit != null && profit < p.minProfit ? 'neg' : ''}>{rub(profit)}</dd></div>
          {d.market != null && (
            <div><dt>{t('market')}</dt><dd>{rub(d.market)} <span className={d.gap > 0.2 ? 'neg' : d.gap < -0.2 ? 'pos' : ''}>({pct(d.gap)})</span>
              <small>{t('median')} {rub(d.marketUnit)} · {t('marketBasis')} {d.n} {t('basis_' + d.basis.split(',')[0])}{d.basis.indexOf('live') >= 0 ? ', ' + t('live') : ''}</small></dd></div>
          )}
          {d.sameCheapest != null && <div><dt>{t('sameCheapest')}</dt><dd>{rub(d.sameCheapest)}</dd></div>}
        </dl>
      </section>

      {p.history && p.history.length > 1 && (
        <section className="hist">
          <h3>{t('history')}</h3>
          <div className="scroll"><table>
            <thead><tr><th>{t('date')}</th><th>{t('yourPrice')}</th><th>{t('market')}</th><th>✅ / ⚠️</th><th>{t('colAdvice')}</th></tr></thead>
            <tbody>{p.history.map(h => <tr key={h.date}><td>{h.date}</td><td>{rub(h.price)}</td><td>{rub(h.market)}</td><td>{h.direct} / {h.disputed}</td><td>{actionName(h.action, lang)}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}

      <section>
        <h3>{t('compTitle')}</h3>
        <p className="lead small">{t('compLead')}</p>
        <div className="tabs" role="tablist">
          {GROUPS.map(g => (
            <button key={g} role="tab" aria-selected={tab === g} className={'tab v-' + g + (tab === g ? ' on' : '')} onClick={() => setTab(g)}>
              <span>{VERD[g]} {t('v_' + g)}</span><b>{view.counts[g].shown + view.counts[g].hidden}</b>
            </button>
          ))}
        </div>
        <p className="vhint">{VERD[tab]} {t('vHint_' + tab)}
          {view.counts[tab].hidden > 0 && <> · {t('shownOf')} {view.counts[tab].shown} {t('of')} {view.counts[tab].shown + view.counts[tab].hidden}</>}
        </p>
        {!list.length && <p className="msg">{t('noComps')}</p>}
        <ul className="clist">
          {list.map(c => (
            <li key={c.id} className={'comp v-' + c.verdict + (view.pool.has(c.id) ? ' inpool' : '') + (c.mark && c.verdict !== tab ? ' moved' : '')}>
              <div className="c-top">
                <a className="c-name" href={wbUrl(c.id)} target="_blank" rel="noopener noreferrer">{c.name}</a>
                <span className="c-price"><b>{rub(c.price)}</b><small>{unitPrice(c.unit, t)}</small></span>
              </div>
              <div className="c-meta">
                {c.brand && <span>{c.brand}</span>}
                <span>{t('seller')}: {c.supplier}</span>
                <span>★ {c.rating || '—'} · {c.feedbacks} {t('reviews')}</span>
                <span>{t('pos')} {c.pos} · {c.nQueries} {t('queries')}</span>
                {c.glued && <span>+{c.glued.length} {t('glued')}</span>}
              </div>
              <ul className="why">
                {c.notes.map((n, i) => <li key={i}>{note(n, lang)}</li>)}
                {(c.flags || []).map((f, i) => <li key={'f' + i} className="flag">{flag(f, lang)}</li>)}
                {view.pool.has(c.id) && <li className="pool">{t('inPool')}</li>}
              </ul>
              <div className="c-act">
                {c.mark ? (
                  <><span className="marked">{t('marked_' + c.mark)} ({VERD[c.model]} → {VERD[c.verdict]})</span>
                    <button className="btn ghost" onClick={() => mark(c, null)}>{t('undo')}</button></>
                ) : (
                  <>{c.verdict !== 'no' && <button className="btn" onClick={() => mark(c, 'not')}>✕ {t('markNot')}</button>}
                    {c.verdict !== 'direct' && <button className="btn" onClick={() => mark(c, 'yes')}>✓ {t('markYes')}</button>}</>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {p.queries && p.queries.length > 0 && (
        <section className="queries">
          <h3>{t('searchQueries')}</h3>
          <p>{p.queries.map(q => <span key={q} className="chip">{q}</span>)}</p>
        </section>
      )}
    </div>
  );
}
