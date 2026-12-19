// Տվյալների աղբյուրը. հիմնականը (/data/*.json, կառուցված build-ի ժամանակ)
// կամ վաճառողի բեռնածը (պահվում է բրաուզերի IndexedDB-ում)։
const DB = 'sellnex-competitors', STORE = 'kv';
let mem = null; // բեռնված տվյալները հիշողության մեջ

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function kv(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => res(out && out.result);
    tx.onerror = () => rej(tx.error);
  });
}

export function getSource() {
  try { return localStorage.getItem('sx-source') === 'uploaded' ? 'uploaded' : 'base'; } catch (e) { return 'base'; }
}

async function uploaded() {
  if (mem) return mem;
  mem = await kv('readonly', s => s.get('uploaded'));
  return mem;
}

export async function loadIndex() {
  if (getSource() === 'uploaded') {
    const u = await uploaded().catch(() => null);
    if (u) return u.index;
    try { localStorage.removeItem('sx-source'); } catch (e) { /* */ }
  }
  const r = await fetch('/data/index.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export async function loadProduct(id) {
  if (getSource() === 'uploaded') {
    const u = await uploaded();
    if (u && u.products[id]) return u.products[id];
  }
  const r = await fetch('/data/p/' + encodeURIComponent(id) + '.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export async function loadAccuracy() {
  const r = await fetch('/data/accuracy.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export async function saveUploaded(data) {
  await kv('readwrite', s => s.put(data, 'uploaded'));
  mem = data;
  try { localStorage.setItem('sx-source', 'uploaded'); } catch (e) { /* */ }
}

export async function clearUploaded() {
  mem = null;
  try { localStorage.removeItem('sx-source'); } catch (e) { /* */ }
  await kv('readwrite', s => s.delete('uploaded')).catch(() => {});
}
