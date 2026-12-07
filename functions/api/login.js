import { isAdmin, json } from '../_auth.js';
export async function onRequestPost({ request, env }) {
  return (await isAdmin(request, env)) ? json({ ok: true }) : json({ error: 'unauthorized' }, 401);
}
