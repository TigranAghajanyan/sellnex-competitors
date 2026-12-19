import React, { useMemo, useState } from 'react';
import { useApp } from '../ctx.js';
import { actionName, decisionText } from '../../../core/i18n.mjs';
import { TIERS } from '../../../core/priority.mjs';
import { rub } from '../fmt.js';

export default function ListPage() {
  const { t, lang, index } = useApp();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState('all');
  const products = index.products;

  const counts = useMemo(() => {
    const c = {}; TIERS.forEach(k => { c[k] = 0; });
    products.forEach(p => { c[p.priority.key]++; });
    return c;
  }, [products]);

  const shown = products.filter(p => (tier === 'all' || p.priority.key === tier) &&
    (!q || p.title.toLowerCase().indexOf(q.toLowerCase()) >= 0 || p.id.indexOf(q) >= 0));

  return (
    <div className="wrap page">
      <h1>{t('listTitle')}</h1>
      <p className="lead">{t('listLead')}</p>

      <div className="tiers" role="group">
        {TIERS.map(k => (
          <button key={k} className={'tier t-' + k + (tier === k ? ' on' : '')} onClick={() => setTier(tier === k ? 'all' : k)} aria-pressed={tier === k}>
            <b>{counts[k]}</b><span>{t('tier_' + k)}</span><small>{t('tierHint_' + k)}</small>
          </button>
        ))}
      </div>

      <div className="tools">
        <input id="q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} />
        {tier !== 'all' && <button className="chip" onClick={() => setTier('all')}>{t('all')} ✕</button>}
      </div>

      {!shown.length && <p className="msg">{t('nothing')}</p>}
      <ol className="plist">
        {shown.map(p => {
          const d = p.decision;
          const profit = p.price != null ? p.price - p.cost : null;
          return (
            <li key={p.id}>
              <a className={'prow t-' + p.priority.key} href={'#/p/' + p.id}>
                <span className="pbadge">{t('tier_' + p.priority.key)}</span>
                <span className="ptitle">{p.title}<small>{p.id}</small></span>
                <span className="pprice">
                  <b>{rub(p.price)}</b>
                  {d.target && d.target !== p.price && <span className="arrow">→ {rub(d.target)}</span>}
                </span>
                <span className="padvice"><b>{actionName(d.action, lang)}</b><span>{decisionText(d, lang)}</span></span>
                <span className="pmeta">
                  <span className={profit != null && profit < p.minProfit ? 'neg' : ''}>{t('colProfit')}: {rub(profit)}</span>
                  <span>✅ {p.counts.direct} · ⚠️ {p.counts.disputed}</span>
                  {p.priority.impact > 0 && <span className="impact">{rub(p.priority.impact)} {t('perSale')}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
