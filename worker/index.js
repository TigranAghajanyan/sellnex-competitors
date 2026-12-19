// Cloudflare Worker. ստատիկ կայքը (web/dist) + վաճառողների նշումների API-ն (D1)։
//   POST /api/feedback          { client, product, card, mark: 'not'|'yes'|'clear', model }
//   GET  /api/feedback/summary  → { total, not, yes, agree }
//   GET  /api/feedback/export   → բոլոր նշումները CSV-ով (ճշտության հաջորդ չափման համար)
const ID = /^[0-9]{1,15}$/;
const VERDICTS = ['direct', 'disputed', 'indirect', 'no'];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.DB) return json({ error: 'no db' }, 503);
    try {
      if (url.pathname === '/api/feedback' && req.method === 'POST') {
        const len = parseInt(req.headers.get('content-length') || '0', 10);
        if (len > 2000) return json({ error: 'too large' }, 413);
        const b = await req.json();
        const client = String(b.client || '').slice(0, 64);
        if (!client || !ID.test(String(b.product)) || !ID.test(String(b.card))) return json({ error: 'bad input' }, 400);
        if (b.mark === 'clear') {
          await env.DB.prepare('DELETE FROM feedback WHERE client = ? AND product = ? AND card = ?').bind(client, String(b.product), String(b.card)).run();
          return json({ ok: true });
        }
        if (b.mark !== 'not' && b.mark !== 'yes') return json({ error: 'bad mark' }, 400);
        const model = VERDICTS.indexOf(b.model) >= 0 ? b.model : null;
        await env.DB.prepare(
          'INSERT INTO feedback (client, product, card, mark, model, ts) VALUES (?, ?, ?, ?, ?, ?) ' +
          'ON CONFLICT (client, product, card) DO UPDATE SET mark = excluded.mark, model = excluded.model, ts = excluded.ts'
        ).bind(client, String(b.product), String(b.card), b.mark, model, new Date().toISOString()).run();
        return json({ ok: true });
      }
      if (url.pathname === '/api/feedback/summary' && req.method === 'GET') {
        const r = await env.DB.prepare(
          "SELECT COUNT(*) AS total, SUM(mark = 'not') AS no_, SUM(mark = 'yes') AS yes_, " +
          "SUM((mark = 'not' AND model IN ('indirect','no')) OR (mark = 'yes' AND model IN ('direct','disputed'))) AS agree FROM feedback"
        ).first();
        return json({ total: r.total || 0, not: r.no_ || 0, yes: r.yes_ || 0, agree: r.agree || 0 });
      }
      if (url.pathname === '/api/feedback/export' && req.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT product, card, mark, model, ts FROM feedback ORDER BY ts').all();
        const csv = 'product_id,card_id,mark,model,ts\n' + results.map(r => [r.product, r.card, r.mark, r.model || '', r.ts].join(',')).join('\n') + '\n';
        return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8' } });
      }
      return json({ error: 'not found' }, 404);
    } catch (e) {
      return json({ error: 'server' }, 500);
    }
  },
};
