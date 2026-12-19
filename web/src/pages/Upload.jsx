import React, { useRef, useState } from 'react';
import { useApp } from '../ctx.js';
import { saveUploaded } from '../store.js';
import { detectKind } from '../../../core/dataset.mjs';

const headerOf = text => text.replace(/^﻿/, '').split(/\r?\n/, 1)[0].split(',').map(s => s.trim().replace(/^"|"$/g, ''));

export default function UploadPage() {
  const { t, index, reload } = useApp();
  const [files, setFiles] = useState([]);
  const [state, setState] = useState({});
  const [over, setOver] = useState(false);
  const input = useRef(null);

  const add = async list => {
    const read = await Promise.all(Array.from(list).filter(f => /\.csv$/i.test(f.name)).map(async f => {
      const text = await f.text();
      return { name: f.name, text, kind: detectKind(headerOf(text)), rows: Math.max(0, text.split('\n').length - 2) };
    }));
    setFiles(prev => prev.filter(p => !read.some(r => r.name === p.name)).concat(read));
    setState({});
  };
  const has = k => files.some(f => f.kind === k);
  const ready = has('cards') && has('search');

  const run = () => {
    setState({ running: true });
    // products.csv չկա → ներկայիս ապրանքները իրենց ինքնարժեքով
    const baseProducts = index.products.map(p => ({ product_id: p.id, title: p.title, cost_rub: String(p.cost), min_profit_rub: String(p.minProfit) }));
    const w = new Worker(new URL('../analyze.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = async e => {
      const m = e.data;
      if (m.error) { setState({ error: m.error === 'needCards' ? t('needCards') : m.error }); w.terminate(); return; }
      if (m.done) {
        await saveUploaded(m.data);
        setState({ done: true, n: m.data.index.products.length, dates: m.data.index.dates });
        w.terminate();
        reload();
      } else setState({ running: true, step: m.step });
    };
    w.onerror = e => { setState({ error: e.message || 'worker' }); w.terminate(); };
    w.postMessage({ files: files.filter(f => f.kind).map(f => ({ name: f.name, text: f.text })), baseProducts });
  };

  return (
    <div className="wrap page narrow">
      <h1>{t('upTitle')}</h1>
      <p className="lead">{t('upLead')}</p>
      <div className={'drop' + (over ? ' over' : '')}
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <button className="btn primary" onClick={() => input.current.click()}>{t('choose')}</button>
        <span>{t('drop')}</span>
        <input ref={input} id="files" type="file" accept=".csv,text/csv" multiple hidden onChange={e => add(e.target.files)} />
      </div>
      {files.length > 0 && (
        <ul className="files">
          {files.map(f => (
            <li key={f.name} className={f.kind ? '' : 'bad'}>
              <b>{f.name}</b> <span>{f.kind ? t('kind_' + f.kind) : t('kindUnknown')} · ~{f.rows} {t('rows')}</span>
              <button className="link" onClick={() => setFiles(files.filter(x => x !== f))}>✕</button>
            </li>
          ))}
        </ul>
      )}
      {files.length > 0 && !ready && <p className="msg">{t('needCards')}</p>}
      <p><button className="btn primary" disabled={!ready || state.running} onClick={run}>{state.running ? t('running') : t('run')}</button></p>
      {state.error && <p className="msg neg">{t('upErr')} {state.error}</p>}
      {state.done && <p className="msg ok">{t('upDone')} {state.n} ({state.dates.join(', ')}). <a href="#/">{t('upOpen')}</a></p>}
      <p className="small">{t('upHow')}</p>
      <p className="small">{t('upRepo')}</p>
    </div>
  );
}
