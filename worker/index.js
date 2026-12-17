// Cloudflare Worker for Genova.
//
// - /health: tiny JSON probe. If this opens from Iran but the main page does
//   not, the problem is the bundle size or the app, not the domain/network.
// - HTML: served with "no-cache" + ETag so repeat visits on slow networks can
//   revalidate with a small 304 response instead of re-downloading the bundle.
//   (The old "no-store" forced a full download on every visit.)
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return new Response(
        JSON.stringify({ ok: true, service: "genova", time: new Date().toISOString() }),
        {
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
        },
      );
    }

    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("text/html")) {
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-cache");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return response;
  },
};
