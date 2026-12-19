// Վաճառողի նշումները («մրցակից չէ» / «ուղիղ մրցակից է»)։
// Տեղում՝ localStorage (խորհուրդը վերահաշվելու համար), սերվերում՝ D1 (ճշտության հաջորդ չափման համար)։
const KEY = 'sx-marks';

function all() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
}
function save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* */ } }

export function clientId() {
  try {
    let id = localStorage.getItem('sx-client');
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem('sx-client', id); }
    return id;
  } catch (e) { return 'anon'; }
}

export const getMarks = pid => all()[pid] || {};

export function setMark(pid, card, mark, model) {
  const m = all();
  m[pid] = m[pid] || {};
  if (mark) m[pid][card] = mark; else delete m[pid][card];
  save(m);
  fetch('/api/feedback', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client: clientId(), product: pid, card, mark: mark || 'clear', model }),
  }).catch(() => {});
  return m[pid];
}

export function clearMarks(pid) {
  const m = all();
  Object.keys(m[pid] || {}).forEach(card => setMark(pid, card, null, null));
  delete m[pid];
  save(m);
}

export async function feedbackSummary() {
  const r = await fetch('/api/feedback/summary');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
