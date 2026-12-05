import { clientEnv } from "@/lib/env";

const ALLOWED_PREFIXES = ["/health", "/api/v1/"] as const;
const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "authorization",
  "content-type",
  "x-guest-session",
  "x-llm-api-key",
  "x-llm-provider",
] as const;

function getUpstreamBaseUrl(): string {
  const raw =
    process.env.BACKEND_INTERNAL_URL ||
    clientEnv.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:8000";
  return raw.replace(/\/$/, "");
}

function isAllowedUpstreamPath(path: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix));
}

function isTransientStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

async function handleProxy(request: Request): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const upstreamPath = incomingUrl.pathname.replace(/^\/api\/backend/, "") || "/";

  if (!isAllowedUpstreamPath(upstreamPath)) {
    return Response.json({ detail: "Unsupported backend proxy path." }, { status: 400 });
  }

  const upstreamBase = getUpstreamBaseUrl();
  const targetUrl = `${upstreamBase}${upstreamPath}${incomingUrl.search}`;
  const method = request.method.toUpperCase();

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const val = request.headers.get(name);
    if (val) headers.set(name, val);
  }

  const body =
    method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();

  const canRetry =
    method === "GET" ||
    method === "HEAD" ||
    (method === "POST" && upstreamPath === "/api/v1/study-sets");

  const forwardOnce = async (): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 85_000);
    try {
      return await fetch(targetUrl, {
        method,
        headers,
        body,
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let upstreamRes: Response;
  try {
    upstreamRes = await forwardOnce();
    if (canRetry && isTransientStatus(upstreamRes.status)) {
      await upstreamRes.body?.cancel();
      await new Promise((resolve) => setTimeout(resolve, 1200));
      upstreamRes = await forwardOnce();
    }
  } catch (err) {
    if (canRetry) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      try {
        upstreamRes = await forwardOnce();
      } catch (retryErr) {
        const msg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        return Response.json(
          {
            detail: `Backend API (${upstreamBase}) could not be reached via proxy (${msg}). Please retry in a moment.`,
          },
          { status: 502 }
        );
      }
    } else {
      const msg = err instanceof Error ? err.message : String(err);
      return Response.json(
        {
          detail: `Backend API (${upstreamBase}) could not be reached via proxy (${msg}). Please retry in a moment.`,
        },
        { status: 502 }
      );
    }
  }

  // Strip hop-by-hop and encoding headers because Fetch yields a decoded body stream.
  const responseHeaders = new Headers();
  const contentType = upstreamRes.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  const cacheControl = upstreamRes.headers.get("cache-control");
  if (cacheControl) responseHeaders.set("cache-control", cacheControl);
  const xAccel = upstreamRes.headers.get("x-accel-buffering");
  if (xAccel) responseHeaders.set("x-accel-buffering", xAccel);

  if (upstreamRes.status === 204) {
    return new Response(null, { status: 204, headers: responseHeaders });
  }

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: responseHeaders,
  });
}

export async function GET(request: Request) {
  return handleProxy(request);
}

export async function HEAD(request: Request) {
  return handleProxy(request);
}

export async function POST(request: Request) {
  return handleProxy(request);
}

export async function PUT(request: Request) {
  return handleProxy(request);
}

export async function PATCH(request: Request) {
  return handleProxy(request);
}

export async function DELETE(request: Request) {
  return handleProxy(request);
}
