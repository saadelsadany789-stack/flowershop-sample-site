export async function onRequestGet({ params, env }) {
  const id = String(params.id).replace(/\.(jpg|png|webp)$/i, '');
  if (!/^[a-f0-9]{16}$/.test(id)) return new Response('not found', { status: 404 });
  const r = await env.SHOP_KV.getWithMetadata('img:' + id);
  if (!r.value) return new Response('not found', { status: 404 });
  const bin = atob(r.value);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Response(u, { headers: { 'content-type': (r.metadata && r.metadata.type) || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
}
