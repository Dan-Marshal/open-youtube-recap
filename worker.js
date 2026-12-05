/**
 * Open YouTube Recap — Cloudflare Worker
 *
 * Routes:
 *   GET /geo                  -> { "country": "UA" | "US" | ... }
 *   GET /avatar?id=UC...      -> Proxied YouTube channel avatar (CORS *, cached 7 days)
 *   GET /avatar?handle=Name   -> Proxied YouTube channel avatar by handle
 *   GET /*                    -> Static assets from ./public (index.html, guide.html, guide-*.png)
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function extractAvatarUrl(html) {
  const patterns = [
    /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i,
    /<meta\s+content=["']([^"']+)["']\s+property=["']og:image["']/i,
    /<link\s+rel=["']image_src["']\s+href=["']([^"']+)["']/i,
    /"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"([^"]+)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) {
      const decoded = m[1]
        .replace(/\\u0026/g, '&')
        .replace(/&amp;/g, '&')
        .replace(/\\\//g, '/');
      if (/yt3\.(googleusercontent\.com|ggpht\.com)|ggpht\.com/i.test(decoded)) {
        return decoded.startsWith('//') ? `https:${decoded}` : decoded;
      }
    }
  }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/geo') {
      const country = (request.cf && request.cf.country) ? String(request.cf.country).toUpperCase() : '';
      return new Response(JSON.stringify({ country }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }

    if (url.pathname !== '/avatar') {
      if (env && env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response('Use /avatar?id=UC... or /avatar?handle=...', {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const id = (url.searchParams.get('id') || '').trim();
    const handle = (url.searchParams.get('handle') || '').trim().replace(/^@/, '');

    let ytPageUrl = null;
    if (/^UC[a-zA-Z0-9_-]{10,}$/.test(id)) {
      ytPageUrl = `https://www.youtube.com/channel/${id}`;
    } else if (/^[a-zA-Z0-9._-]{2,60}$/.test(handle)) {
      ytPageUrl = `https://www.youtube.com/@${handle}`;
    } else {
      return new Response('Invalid id or handle', { status: 400, headers: CORS_HEADERS });
    }

    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: 'GET' });
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    try {
      const pageRes = await fetch(ytPageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cookie': 'SOCS=CAI',
        },
        redirect: 'follow',
      });

      if (!pageRes.ok) {
        return new Response(`YouTube page error: ${pageRes.status}`, { status: 502, headers: CORS_HEADERS });
      }

      const html = await pageRes.text();
      const avatarUrl = extractAvatarUrl(html);
      if (!avatarUrl) {
        return new Response('Avatar not found', { status: 404, headers: CORS_HEADERS });
      }

      const imgRes = await fetch(avatarUrl);
      if (!imgRes.ok) {
        return new Response(`Image fetch failed: ${imgRes.status}`, { status: 502, headers: CORS_HEADERS });
      }

      const contentType = imgRes.headers.get('Content-Type') || 'image/jpeg';
      const response = new Response(imgRes.body, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=604800',
        },
      });

      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return response;
    } catch (err) {
      return new Response(`Proxy error: ${err && err.message ? err.message : String(err)}`, {
        status: 500,
        headers: CORS_HEADERS,
      });
    }
  },
};
