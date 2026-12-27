# cf-tiny-analytics

Minimal, privacy-first analytics running on Cloudflare Workers + KV. Zero cookies, zero third-party trackers, zero stored IP addresses.

## Features
- Same-origin endpoint on your own domain with any **custom route prefix** (e.g. `/_a`, `/_b`, `/_analytics`)
- Clean path normalization (`/blog.html` and `/blog` merge into `/blog`)
- Automatic bot and crawler filtering
- Syncs the dashboard table directly with your `sitemap.xml` (shows every page, even with `0` views)
- Optional **Unique Daily Visitors** counter using a daily-rotating one-way SHA-256 hash (14-day TTL)
- Private dashboard protected by **Cloudflare Zero Trust Access** (One-time PIN)
- Full security headers (`CSP`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `no-store`)

## Set up with an AI Agent
> **Note:** You do **not** need to create a KV namespace or find its ID yourself — your AI agent will create the KV namespace, grab its ID, update `wrangler.jsonc`, deploy the Worker, and configure Zero Trust Access for you automatically once you sign in to Cloudflare.

Copy and paste this prompt into your AI coding agent (Claude Code, Antigravity, Cursor, Codex, etc.):

```text
Set up cf-tiny-analytics on my Cloudflare account by cloning and deploying https://github.com/zreal1/cf-tiny-analytics.git.

Before making changes, ask me for:
1. My website domain (e.g. https://example.com)
2. My sitemap URL (e.g. https://example.com/sitemap.xml)
3. The custom route prefix I want to use (optional — default: /_a)
4. Whether I want Unique Daily Visitors enabled (optional — default: true)
5. The email address allowed to access the private dashboard via Cloudflare Zero Trust Access

If I do not specify the route prefix or unique visitors option, use the defaults (/_a and true).

Then do the following step by step:
1. Check whether I am authenticated with Cloudflare using Cloudflare MCP, Wrangler (`npx wrangler`), or the Cloudflare CLI (`cf`). If none are set up or signed in, help me sign in first.
2. Clone https://github.com/zreal1/cf-tiny-analytics.git.
3. Create a Cloudflare KV namespace named STATS (if it does not already exist) and get its ID using Cloudflare MCP, Wrangler, or `cf`.
4. Update wrangler.jsonc with my KV namespace ID, SITE_ORIGIN, SITEMAP_URL, ROUTE_PREFIX, and ENABLE_UNIQUE_VISITORS.
5. Update snippet.js to use my chosen ROUTE_PREFIX instead of /_a.
6. Deploy worker.js with Wrangler (`npx wrangler deploy`) or the Cloudflare API/CLI, and attach the route <my-domain><ROUTE_PREFIX>/* to the worker.
7. Create a Cloudflare Zero Trust Access self-hosted application for <my-domain><ROUTE_PREFIX>/stats allowing only my email with the One-time PIN identity provider.
8. Confirm both <ROUTE_PREFIX>/hit and <ROUTE_PREFIX>/stats are live, and give me the exact snippet.js line to add to my website.
```

## Manual Setup
1. Clone the repo:
   ```bash
   git clone https://github.com/zreal1/cf-tiny-analytics.git
   cd cf-tiny-analytics
   ```
2. Create a Cloudflare KV namespace:
   ```bash
   npx wrangler kv namespace create STATS
   ```
3. Edit `wrangler.jsonc` with your KV `id`, `SITE_ORIGIN`, `SITEMAP_URL`, `ROUTE_PREFIX` (default `/_a`), and `ENABLE_UNIQUE_VISITORS` (`"true"` or `"false"`).
4. If you changed `ROUTE_PREFIX`, update the `/_a` path in `snippet.js` to match.
5. Deploy the Worker:
   ```bash
   npx wrangler deploy
   ```
6. In the Cloudflare Dashboard, add a Worker Route: `<your-domain><ROUTE_PREFIX>/*` -> `cf-tiny-analytics`.
7. In **Cloudflare Zero Trust -> Access -> Applications**, create a self-hosted app for `<your-domain><ROUTE_PREFIX>/stats` allowing only your email with the **One-time PIN** identity provider.
8. Add `snippet.js` to your website.

---
Made by taim (https://taim.lol) - 2026-12-28
