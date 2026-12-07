import { isAdmin, json } from '../_auth.js';
const STATUSES = ['new', 'accepted', 'prepared', 'out', 'delivered', 'cancelled'];
async function read(env) {
  try { return JSON.parse((await env.SHOP_KV.get('orders')) || '[]'); } catch (e) { return []; }
}
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  return json({ orders: await read(env) });
}
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  let j;
  try { j = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (j && j.delete === true && j.id) {
    const all = await read(env);
    const rest = all.filter((x) => x.id !== j.id);
    if (rest.length === all.length) return json({ error: 'not found' }, 404);
    await env.SHOP_KV.put('orders', JSON.stringify(rest));
    return json({ ok: true, deleted: true });
  }
  if (!j || (j.status && !STATUSES.includes(j.status)) || (j.paystatus && !['pending', 'paid', 'refunded'].includes(j.paystatus)) || !(j.status || j.paystatus)) return json({ error: 'bad status' }, 400);
  const list = await read(env);
  const o = list.find((x) => x.id === j.id);
  if (!o) return json({ error: 'not found' }, 404);
  if (j.status) { o.status = j.status; o.cancel_reason = j.status === 'cancelled' ? String(j.reason || '').slice(0, 120) : ''; o.cancelled_by = j.status === 'cancelled' ? 'owner' : ''; }
  if (j.paystatus) o.paystatus = j.paystatus;
  await env.SHOP_KV.put('orders', JSON.stringify(list));
  return json({ ok: true });
}
