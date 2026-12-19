import React, { useEffect, useState } from 'react';
import { Ctx } from './ctx.js';
import { createRoot } from 'react-dom/client';
import { makeT } from './t.js';
import { loadIndex, getSource, clearUploaded } from './store.js';
import ListPage from './pages/List.jsx';
import ProductPage from './pages/Product.jsx';
import UploadPage from './pages/Upload.jsx';
import AccuracyPage from './pages/Accuracy.jsx';
import AboutPage from './pages/About.jsx';
import './style.css';

const REPO = import.meta.env.VITE_REPO_URL || '';

function readLang() {
  try { const l = localStorage.getItem('sx-lang'); if (l === 'hy' || l === 'ru') return l; } catch (e) { /* */ }
  return (navigator.language || '').startsWith('ru') ? 'ru' : 'hy';
}
function parseHash() {
  const h = (location.hash || '#/').slice(1);
  const parts = h.split('/').filter(Boolean);
  return { page: parts[0] || 'list', id: parts[1] || null };
}

function App() {
  const [lang, setLang] = useState(readLang);
  const [route, setRoute] = useState(parseHash);
  const [index, setIndex] = useState(null);
  const [err, setErr] = useState(null);
  const [source, setSource] = useState(getSource());
  const t = makeT(lang);

  useEffect(() => {
    const f = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t('appName');
    try { localStorage.setItem('sx-lang', lang); } catch (e) { /* */ }
  }, [lang]);
  const reload = () => { setIndex(null); setErr(null); setSource(getSource()); loadIndex().then(setIndex, e => setErr(String(e))); };
  useEffect(reload, []);

  const nav = [['list', '#/', t('navList')], ['upload', '#/upload', t('navUpload')], ['accuracy', '#/accuracy', t('navAccuracy')], ['about', '#/about', t('navAbout')]];
  const active = route.page === 'p' ? 'list' : route.page;
  let body;
  if (err) body = <p className="wrap msg">{t('loadError')} {err}</p>;
  else if (!index) body = <p className="wrap msg">{t('loading')}</p>;
  else if (route.page === 'p') body = <ProductPage id={route.id} />;
  else if (route.page === 'upload') body = <UploadPage />;
  else if (route.page === 'accuracy') body = <AccuracyPage />;
  else if (route.page === 'about') body = <AboutPage />;
  else body = <ListPage />;

  return (
    <Ctx.Provider value={{ lang, t, index, source, reload }}>
      <header className="top">
        <div className="wrap topin">
          <a className="brand" href="#/"><span className="logo" aria-hidden="true"><i /><i /><i /></span>{t('appName')}</a>
          <nav className="nav">
            {nav.map(([k, href, label]) => <a key={k} href={href} className={active === k ? 'on' : ''}>{label}</a>)}
          </nav>
          <div className="lang" role="group" aria-label="Language">
            <button className={lang === 'hy' ? 'on' : ''} onClick={() => setLang('hy')}>Հայ</button>
            <button className={lang === 'ru' ? 'on' : ''} onClick={() => setLang('ru')}>Рус</button>
          </div>
        </div>
      </header>
      {source === 'uploaded' && (
        <div className="banner"><div className="wrap">
          {t('uploadedBanner')} <button className="link" onClick={() => { clearUploaded().then(() => { location.hash = '#/'; reload(); }); }}>{t('backToBase')}</button>
        </div></div>
      )}
      <main>{body}</main>
      <footer className="foot"><div className="wrap">
        {index && <span>{t('dataOf')} {index.dates.join(', ')} · {index.products.length} SKU</span>}
        {REPO && <a href={REPO}>GitHub</a>}
      </div></footer>
    </Ctx.Provider>
  );
}

createRoot(document.getElementById('root')).render(<App />);
