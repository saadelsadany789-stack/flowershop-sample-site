import { json } from '../_auth.js';
const ORIGINS = ['https://areej-t-be977853cacb.pages.dev'];
function cors(request) {
  const o = request.headers.get('origin') || '';
  const h = { 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
  if (ORIGINS.includes(o)) h['access-control-allow-origin'] = o;
  return h;
}
export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: cors(request) });
}
const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
export async function onRequestPost({ request, env }) {
  const h = cors(request);
  const reply = (o, s = 200) => { const r = json(o, s); for (const k in h) r.headers.set(k, h[k]); return r; };
  if (!env.SHOP_KV) return reply({ error: 'no storage' }, 500);
  const raw = await request.text();
  if (raw.length > 6000) return reply({ error: 'too large' }, 413);
  let j;
  try { j = JSON.parse(raw); } catch (e) { return reply({ error: 'bad json' }, 400); }
  if (!j || !j.name || !j.phone) return reply({ error: 'missing fields' }, 400);
  const o = {
    id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    no: cut(j.order_no, 20), name: cut(j.name, 80), phone: cut(j.phone, 30), address: cut(j.address, 300),
    date: cut(j.date, 20), time: cut(j.time, 40), payment: cut(j.payment, 40), note: cut(j.note, 400),
    total: Number(j.total) || 0, items: cut(j.items, 1200), status: 'new', paystatus: /تحويل/.test(cut(j.payment, 40)) ? 'pending' : '', created: new Date().toISOString(),
  };
  let list = [];
  try { list = JSON.parse((await env.SHOP_KV.get('orders')) || '[]'); } catch (e) {}
  list.unshift(o);
  list = list.slice(0, 300);
  await env.SHOP_KV.put('orders', JSON.stringify(list));
  if (env.SHEET_URL) {
    try { await fetch(env.SHEET_URL, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(o), redirect: 'follow' }); } catch (e) {}
  }
  if (env.TG_TOKEN && env.TG_CHAT_ID) {
    const text = '🌹 طلب جديد ' + o.no + '\n' + o.name + ' - ' + o.phone + '\n' + o.address + '\n' + o.items + '\nالإجمالي: ' + o.total + ' ر.س\nالموعد: ' + o.date + ' ' + o.time + '\nالدفع: ' + o.payment + (o.note ? '\nالبطاقة: ' + o.note : '');
    try {
      await fetch('https://api.telegram.org/bot' + env.TG_TOKEN + '/sendMessage', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TG_CHAT_ID, text }),
      });
    } catch (e) {}
  }
  return reply({ ok: true, id: o.id });
}
