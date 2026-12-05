const DEFAULT_TARGET_URL = "https://learnloop-t9b1.onrender.com/health";

async function pingRenderHealth(targetUrl) {
  const startedAt = Date.now();
  const res = await fetch(targetUrl, {
    method: "GET",
    headers: {
      "User-Agent": "learnloop-keepalive/1.0 (+https://learnloop-web.parth1404.workers.dev)",
      Accept: "application/json",
      "Cache-Control": "no-store",
    },
  });

  const latencyMs = Date.now() - startedAt;
  let upstream = null;
  try {
    upstream = await res.json();
  } catch {
    upstream = null;
  }

  return {
    ok: res.ok,
    status: res.status,
    target: targetUrl,
    latency_ms: latencyMs,
    checked_at: new Date().toISOString(),
    upstream,
  };
}

export default {
  async scheduled(_controller, env, ctx) {
    const targetUrl = env?.RENDER_HEALTH_URL || DEFAULT_TARGET_URL;
    ctx.waitUntil(
      pingRenderHealth(targetUrl).then((result) => {
        console.log(
          JSON.stringify({
            event: "render_keepalive_cron",
            ok: result.ok,
            status: result.status,
            latency_ms: result.latency_ms,
            db_ok: result.upstream?.db_ok ?? null,
          })
        );
      })
    );
  },

  async fetch(request, env) {
    const targetUrl = env?.RENDER_HEALTH_URL || DEFAULT_TARGET_URL;
    const url = new URL(request.url);
    if (url.pathname === "/favicon.ico") {
      return new Response(null, { status: 204 });
    }

    try {
      const result = await pingRenderHealth(targetUrl);
      return new Response(JSON.stringify(result, null, 2), {
        status: result.ok ? 200 : 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({
          ok: false,
          target: targetUrl,
          error: err instanceof Error ? err.message : "Health probe failed",
          checked_at: new Date().toISOString(),
        }),
        {
          status: 502,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          },
        }
      );
    }
  },
};
