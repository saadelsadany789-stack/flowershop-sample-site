import { isAdmin, json } from '../_auth.js';
export async function onRequestGet({ env }) {
  const v = env.SHOP_KV ? await env.SHOP_KV.get('catalog') : null;
  return new Response(v || '{}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
export async function onRequestPut({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  const text = await request.text();
  if (text.length > 400000) return json({ error: 'too large' }, 413);
  let j;
  try { j = JSON.parse(text); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (!j || !Array.isArray(j.products) || !Array.isArray(j.categories)) return json({ error: 'bad shape' }, 400);
  await env.SHOP_KV.put('catalog', JSON.stringify({ products: j.products, categories: j.categories, settings: j.settings || {} }));
  return json({ ok: true });
}
