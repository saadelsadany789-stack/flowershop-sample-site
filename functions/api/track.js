import { json } from '../_auth.js';
const ORIGINS = ['https://areej-t-be977853cacb.pages.dev'];
function cors(request) {
  const o = request.headers.get('origin') || '';
  const h = { vary: 'origin' };
  if (ORIGINS.includes(o)) h['access-control-allow-origin'] = o;
  return h;
}
const digits = (s) => String(s || '').replace(/[^0-9]/g, '');
export async function onRequestGet({ request, env }) {
  const h = cors(request);
  const reply = (o, s = 200) => { const r = json(o, s); for (const k in h) r.headers.set(k, h[k]); return r; };
  const u = new URL(request.url);
  const no = (u.searchParams.get('no') || '').trim().toUpperCase();
  const ph = digits(u.searchParams.get('phone')).slice(-8);
  if (!no || ph.length < 7) return reply({ error: 'bad request' }, 400);
  let list = [];
  try { list = JSON.parse((await env.SHOP_KV.get('orders')) || '[]'); } catch (e) {}
  const o = list.find((x) => String(x.no).toUpperCase() === no && digits(x.phone).slice(-8) === ph);
  if (!o) return reply({ error: 'not found' }, 404);
  return reply({ no: o.no, status: o.status, payment: o.payment, paystatus: o.paystatus || '', reason: o.cancel_reason || '', by: o.cancelled_by || '', total: o.total, date: o.date, time: o.time, created: o.created });
}
