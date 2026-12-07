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
const digits = (s) => String(s || '').replace(/[^0-9]/g, '');
export async function onRequestPost({ request, env }) {
  const h = cors(request);
  const reply = (o, s = 200) => { const r = json(o, s); for (const k in h) r.headers.set(k, h[k]); return r; };
  if (!env.SHOP_KV) return reply({ error: 'no storage' }, 500);
  const raw = await request.text();
  if (raw.length > 2000) return reply({ error: 'too large' }, 413);
  let j;
  try { j = JSON.parse(raw); } catch (e) { return reply({ error: 'bad json' }, 400); }
  const no = String((j && j.no) || '').trim().toUpperCase();
  const ph = digits(j && j.phone).slice(-8);
  if (!no || ph.length < 7) return reply({ error: 'bad request' }, 400);
  let list = [];
  try { list = JSON.parse((await env.SHOP_KV.get('orders')) || '[]'); } catch (e) {}
  const o = list.find((x) => String(x.no).toUpperCase() === no && digits(x.phone).slice(-8) === ph);
  if (!o) return reply({ error: 'not found' }, 404);
  if (o.status !== 'new' && o.status !== 'accepted') return reply({ error: 'locked', status: o.status }, 409);
  o.status = 'cancelled';
  o.cancelled_by = 'customer';
  o.cancel_reason = String((j && j.reason) || '').slice(0, 120);
  await env.SHOP_KV.put('orders', JSON.stringify(list));
  return reply({ ok: true, status: 'cancelled' });
}
