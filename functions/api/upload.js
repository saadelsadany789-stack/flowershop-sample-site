import { isAdmin, json } from '../_auth.js';
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) return json({ error: 'unauthorized' }, 401);
  const text = await request.text();
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+\/=]+)$/.exec(text);
  if (!m || text.length > 900000) return json({ error: 'bad image' }, 400);
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  await env.SHOP_KV.put('img:' + id, m[2], { metadata: { type: 'image/' + m[1] } });
  return json({ url: '/img/' + id + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]) });
}
