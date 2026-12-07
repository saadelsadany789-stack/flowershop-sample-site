import { isAdmin, json } from '../_auth.js';
const STATUSES = ['new', 'prepared', 'out', 'delivered'];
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
  if (!j || !STATUSES.includes(j.status)) return json({ error: 'bad status' }, 400);
  const list = await read(env);
  const o = list.find((x) => x.id === j.id);
  if (!o) return json({ error: 'not found' }, 404);
  o.status = j.status;
  await env.SHOP_KV.put('orders', JSON.stringify(list));
  return json({ ok: true });
}
