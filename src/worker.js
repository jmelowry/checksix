// Serves the static app (ASSETS) and the game data from the private R2 bucket (DATA).
// The bucket has no public access; only the keys listed here can be read through the Worker.
const PUBLIC_DATA = {
  'game-data.json': 'application/json; charset=utf-8',
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/data/')) {
      const key = url.pathname.slice('/data/'.length);
      const type = PUBLIC_DATA[key];
      if (!type || !['GET', 'HEAD'].includes(req.method)) return new Response('Not found', { status: 404 });
      const obj = await env.DATA.get(key, { onlyIf: req.headers });
      if (!obj) return new Response('Not found', { status: 404 });
      const headers = new Headers({ 'content-type': type, etag: obj.httpEtag, 'cache-control': 'no-cache' });
      if (!('body' in obj)) return new Response(null, { status: 304, headers }); // If-None-Match hit
      return new Response(req.method === 'HEAD' ? null : obj.body, { headers });
    }
    return env.ASSETS.fetch(req);
  },
};
