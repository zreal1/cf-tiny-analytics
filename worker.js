// Made by taim (https://taim.lol) - 2026-12-28
// Feel free to use this code, edit, modify, and publish it. Giving credit is optional :)


const BOT_RE = /bot|crawl|spider|slurp|curl|wget|python|headless|preview|lighthouse|gtmetrix|uptime|monitor|facebookexternalhit|twitterbot|discordbot|telegrambot/i;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function normalizePath(raw) {
  let p = String(raw || "/").split("?")[0].split("#")[0];
  if (!p.startsWith("/")) p = "/" + p;
  p = p.replace(/\/index\.html$/i, "/").replace(/\.html$/i, "");
  if (p.length > 1 && p.endsWith("/") && p.split("/").filter(Boolean).length === 1) {
    p = p.slice(0, -1);
  }
  if (p.length > 120 || !/^\/[a-zA-Z0-9/._-]*$/.test(p)) return "/";
  return p || "/";
}

async function listAllKeys(kv) {
  const keys = [];
  let cursor;
  do {
    const res = await kv.list({ limit: 1000, cursor });
    keys.push(...res.keys);
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  return keys;
}

async function dailyVisitorHash(day, ip, ua) {
  const buf = new TextEncoder().encode(day + "|" + ip + "|" + ua);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest)).slice(0, 6).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function getSitemapPaths(sitemapUrl) {
  if (!sitemapUrl) return [];
  try {
    const res = await fetch(sitemapUrl);
    if (!res.ok) return [];
    const xml = await res.text();
    const matches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)];
    return matches.map((m) => {
      try { return normalizePath(new URL(m[1].trim()).pathname); } catch { return null; }
    }).filter(Boolean);
  } catch {
    return [];
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const prefix = env.ROUTE_PREFIX || "/_a";
    const p = url.pathname.startsWith(prefix) ? (url.pathname.slice(prefix.length) || "/") : url.pathname;
    const allowedOrigin = env.SITE_ORIGIN || "";
    const origin = request.headers.get("origin") || "";
    const cors = allowedOrigin && origin === allowedOrigin ? {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin"
    } : {};

    if (request.method === "OPTIONS" && p === "/hit") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (p === "/hit" && request.method === "POST") {
      if (allowedOrigin && origin && origin !== allowedOrigin) {
        return new Response("Forbidden", { status: 403 });
      }
      const ua = request.headers.get("user-agent") || "";
      if (!ua || BOT_RE.test(ua)) {
        return new Response(null, { status: 204, headers: cors });
      }
      const page = normalizePath(url.searchParams.get("p") || "/");
      const day = new Date().toISOString().slice(0, 10);

      const viewKey = "v:" + day + ":" + page;
      const current = Number(await env.STATS.get(viewKey)) || 0;
      await env.STATS.put(viewKey, String(current + 1));

      if (env.ENABLE_UNIQUE_VISITORS === "true") {
        const ip = request.headers.get("cf-connecting-ip") || "";
        const hash = await dailyVisitorHash(day, ip, ua);
        const uKey = "u:" + day + ":" + hash;
        if (!(await env.STATS.get(uKey))) {
          await env.STATS.put(uKey, "1", { expirationTtl: 86400 * 14 });
        }
      }

      return new Response(null, { status: 204, headers: cors });
    }

    if (p === "/" || p === "/stats") {
      const [keys, sitemapPaths] = await Promise.all([
        listAllKeys(env.STATS),
        getSitemapPaths(env.SITEMAP_URL)
      ]);

      const pageCounts = new Map();
      for (const sp of sitemapPaths) pageCounts.set(sp, 0);

      let totalViews = 0;
      let totalVisitors = 0;
      const showUnique = env.ENABLE_UNIQUE_VISITORS === "true";

      for (const k of keys) {
        if (k.name.startsWith("u:")) {
          if (showUnique) totalVisitors += 1;
          continue;
        }
        const name = k.name.startsWith("v:") ? k.name.slice(2) : k.name;
        const idx = name.indexOf(":");
        const page = normalizePath(idx > -1 ? name.slice(idx + 1) : "/");
        const count = Number(await env.STATS.get(k.name)) || 0;
        pageCounts.set(page, (pageCounts.get(page) || 0) + count);
        totalViews += count;
      }

      const rows = Array.from(pageCounts.entries()).map(([page, count]) => ({ page, count }));
      rows.sort((a, b) => b.count - a.count || a.page.localeCompare(b.page));

      const viewHtml = rows.map((r) =>
        `<tr><td>${esc(r.page)}</td><td class="num">${r.count}</td></tr>`
      ).join("");

      const uniqueCard = showUnique
        ? `<div class="card"><div class="label">Unique Daily Visitors</div><div class="val">${totalVisitors}</div></div>`
        : "";

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Analytics</title>
  <meta name="robots" content="noindex, nofollow" />
  <style>
    body { font-family: system-ui, sans-serif; background: #0f1012; color: #f4f4f5; max-width: 720px; margin: 40px auto; padding: 0 20px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 20px; }
    .card { background: #17181c; border: 1px solid #272930; border-radius: 12px; padding: 16px; }
    .card .label { color: #a1a1aa; font-size: 0.85rem; }
    .card .val { font-size: 1.8rem; font-weight: 700; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; background: #17181c; border: 1px solid #272930; border-radius: 10px; overflow: hidden; }
    th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid #272930; font-size: 0.92rem; }
    tr:last-child td { border-bottom: none; }
    th { color: #a1a1aa; font-weight: 600; }
    td.num, th.num { text-align: right; }
  </style>
</head>
<body>
  <div class="cards">
    ${uniqueCard}
    <div class="card"><div class="label">Total Page Views</div><div class="val">${totalViews}</div></div>
  </div>
  <table>
    <thead><tr><th>Page</th><th class="num">Views</th></tr></thead>
    <tbody>${viewHtml || '<tr><td colspan="2">No pages found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "no-referrer",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'"
        }
      });
    }

    return new Response("Not found", { status: 404 });
  }
};
