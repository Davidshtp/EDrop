import type { Env } from "./_lib/types";

interface CacheEntry {
  published: boolean;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30_000;
const NEGATIVE_TTL_MS = 10_000;

const PASSTHROUGH = new Set([
  "admin",
  "api",
  "login",
  "auth",
  "dashboard",
  "checkout",
  "gracias",
  "privacidad",
  "terminos",
  "assets",
  "images",
  "robots",
  "sitemap",
  "favicon",
  "functions",
  "_next",
]);

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const pathname = url.pathname;

  if (context.request.method !== "GET" && context.request.method !== "HEAD") {
    return context.next();
  }

  if (pathname === "/" || /\.[a-z0-9]+$/i.test(pathname)) {
    return context.next();
  }

  const match = pathname.match(/^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  if (!match) return context.next();

  const slug = match[1];
  if (PASSTHROUGH.has(slug)) return context.next();

  if (!context.env.SUPABASE_URL || !context.env.SUPABASE_ANON_KEY) {
    return context.next();
  }

  const cached = cache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.published ? context.next() : notFoundResponse(slug);
  }

  try {
    const baseUrl = context.env.SUPABASE_URL.replace(/\/$/, "");
    const response = await fetch(
      `${baseUrl}/rest/v1/landings?slug=eq.${encodeURIComponent(
        slug,
      )}&published=eq.true&select=id,product:products!inner(id,status)&product.status=eq.active&limit=1`,
      {
        headers: {
          apikey: context.env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${context.env.SUPABASE_ANON_KEY}`,
        },
      },
    );

    if (!response.ok) {
      console.error("landing lookup failed", response.status);
      return context.next();
    }

    const rows = (await response.json()) as { id: string }[];
    const published = rows.length > 0;
    cache.set(slug, {
      published,
      expiresAt: Date.now() + (published ? CACHE_TTL_MS : NEGATIVE_TTL_MS),
    });
    if (cache.size > 500) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }

    return published ? context.next() : notFoundResponse(slug);
  } catch (error) {
    console.error("landing lookup error", error);
    return context.next();
  }
};

function notFoundResponse(slug: string): Response {
  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>Página no disponible · EDrop</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f5f1e8; color: #17211b; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; padding: 24px; }
    main { max-width: 460px; text-align: center; }
    .mark { width: 52px; height: 52px; margin: 0 auto 24px; border-radius: 16px; background: #17211b; color: #c8f169; display: grid; place-items: center; font: 700 22px Georgia, serif; }
    .code { margin: 0; font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: #6b746e; }
    h1 { margin: 10px 0 0; font: 400 clamp(32px, 7vw, 44px)/1.05 Georgia, "Times New Roman", serif; letter-spacing: -.02em; }
    p { margin: 16px 0 0; font-size: 14px; line-height: 1.7; color: #6b746e; }
    a { display: inline-flex; margin-top: 26px; padding: 12px 20px; border-radius: 999px; background: #c8f169; color: #17211b; text-decoration: none; font-size: 13px; font-weight: 700; }
    small { display: block; margin-top: 28px; font-size: 10px; letter-spacing: .16em; text-transform: uppercase; color: #9aa19c; }
  </style>
</head>
<body>
  <main>
    <div class="mark">E</div>
    <p class="code">404 · ${escapeHtml(slug)}</p>
    <h1>Esta página no está disponible.</h1>
    <p>La oferta terminó o no está activa en este momento. Gracias por tu interés.</p>
    <small>EDrop · Pago contraentrega</small>
  </main>
</body>
</html>`;

  return new Response(html, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[character] ?? character;
  });
}