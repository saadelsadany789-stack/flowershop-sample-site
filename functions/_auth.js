export async function isAdmin(request, env) {
  const given = request.headers.get('x-admin') || '';
  const real = env.ADMIN_PASSWORD || '';
  if (!real) return false;
  const enc = new TextEncoder();
  const a = await crypto.subtle.digest('SHA-256', enc.encode(given));
  const b = await crypto.subtle.digest('SHA-256', enc.encode(real));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  if (d !== 0) await new Promise((r) => setTimeout(r, 500));
  return d === 0;
}
export const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
