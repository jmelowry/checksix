// Pages Function for /data/*: serves the game data from the private R2 bucket (binding DATA).
// The bucket has no public access; only the keys listed here can be read.
//
// Caching, fastest first: this isolate's memory, then Cloudflare's edge cache, then R2. Both caches
// hold a copy for TTL_S seconds, so `npm run data:push` reaches players within about a minute.
// Browsers always revalidate (no-cache + ETag) and get a bodyless 304 when nothing changed.
// `x-data-cache` says which layer answered.
const PUBLIC_DATA = {
  'game-data.json': 'application/json; charset=utf-8',
};
const TTL_S = 60;
const mem = new Map(); // key -> { etag, body: ArrayBuffer, at }

async function load(key, origin, ctx, env) {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < TTL_S * 1000) return { ...hit, layer: 'memory' };

  const cacheKey = new Request(`${origin}/__edge/data/${key}`);
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const edge = cache && (await cache.match(cacheKey).catch(() => null));
  if (edge) {
    const entry = { etag: edge.headers.get('etag'), body: await edge.arrayBuffer(), at: Date.now() };
    mem.set(key, entry);
    return { ...entry, layer: 'edge' };
  }

  const obj = await env.DATA.get(key);
  if (!obj) return null;
  const entry = { etag: obj.httpEtag, body: await obj.arrayBuffer(), at: Date.now() };
  mem.set(key, entry);
  if (cache) {
    const copy = new Response(entry.body, { headers: { etag: entry.etag, 'cache-control': `public, max-age=${TTL_S}` } });
    ctx.waitUntil(cache.put(cacheKey, copy).catch(() => {}));
  }
  return { ...entry, layer: 'r2' };
}

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const key = [].concat(params.path || []).join('/');
  const type = PUBLIC_DATA[key];
  if (!type || !['GET', 'HEAD'].includes(request.method)) return new Response('Not found', { status: 404 });
  const d = await load(key, new URL(request.url).origin, ctx, env);
  if (!d) return new Response('Not found', { status: 404 });
  const headers = new Headers({ 'content-type': type, etag: d.etag, 'cache-control': 'no-cache', 'x-data-cache': d.layer });
  const inm = request.headers.get('if-none-match');
  if (inm && inm.split(',').map((s) => s.trim().replace(/^W\//, '')).includes(d.etag.replace(/^W\//, ''))) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : d.body, { headers });
}
