// Pages Function for /data/*: serves the game data from the private R2 bucket (binding DATA).
// The bucket has no public access; only the keys listed here can be read.
const PUBLIC_DATA = {
  'game-data.json': 'application/json; charset=utf-8',
};

export async function onRequest({ request, env, params }) {
  const key = [].concat(params.path || []).join('/');
  const type = PUBLIC_DATA[key];
  if (!type || !['GET', 'HEAD'].includes(request.method)) return new Response('Not found', { status: 404 });
  const obj = await env.DATA.get(key, { onlyIf: request.headers });
  if (!obj) return new Response('Not found', { status: 404 });
  const headers = new Headers({ 'content-type': type, etag: obj.httpEtag, 'cache-control': 'no-cache' });
  if (!('body' in obj)) return new Response(null, { status: 304, headers }); // If-None-Match hit
  return new Response(request.method === 'HEAD' ? null : obj.body, { headers });
}
