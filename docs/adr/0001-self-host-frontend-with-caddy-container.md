# 0001. Self-Host unwreck-web with a Caddy Container Behind the VPS Reverse Proxy

- Status: accepted
- Date: 2026-12-13

---

## Context

`unwreck-web` compiles down to a static Vue 3 SPA bundle (`dist/`) that needs to be served at `unwreck.dev` alongside `unwreck-api` running on a single VPS behind an existing Caddy reverse proxy and Cloudflare Tunnel.

Unlike a standalone static frontend, `unwreck.dev` plans to share the apex domain with server-handled paths over time: same-origin `/api/*` and `/health` routing, `HttpOnly; SameSite=Lax` session cookies for the private admin panel, server-injected Open Graph tags on `/projects/:repo`, an RSS/Atom feed at `/feed.xml`, and `curl unwreck.dev` content negotiation. We need a hosting setup that keeps those routes straightforward to wire without adding unnecessary web server tooling or complicating deploys.

---

## Options Considered

1. **Self-hosted `caddy:2-alpine` container behind the existing VPS Caddy proxy**:
    - _Pros:_ Keeps `unwreck.dev` and `unwreck.dev/api/*` strictly same-origin (no CORS setup required for the main frontend, straightforward `SameSite=Lax` admin cookies, and simple Caddy rules for future `/projects/*` OG tags, `/feed.xml`, and `curl` routing). Uses the exact Caddyfile syntax already used on the VPS, supports GHCR image-SHA deploys and rollbacks, and keeps the full site on the self-hosted pipeline documented on `/infra`. Cloudflare in front of the tunnel still caches hashed `/assets/*` files at the edge.
    - _Cons:_ Uses a small amount of VPS memory for the container, requires maintaining a `Dockerfile`, `Caddyfile`, `docker-compose.prod.yml`, and CD workflow in `unwreck-web`, and does not provide automatic PR preview URLs out of the box.
2. **Cloudflare Pages (static hosting on the edge)**:
    - _Pros:_ Free global CDN, zero VPS compute or memory for static files, automatic PR previews, and no Docker or SSH deploy workflow needed for the frontend.
    - _Cons:_ Splits the frontend and backend across origins (`unwreck.dev` vs `api.unwreck.dev`), requiring CORS for the main app, cross-subdomain cookie scoping for admin auth, and Cloudflare Pages Functions or Workers later to intercept `/projects/:repo` OG tags, `/feed.xml`, and `curl` requests on the apex domain.
3. **Self-hosted Nginx container (`nginxinc/nginx-unprivileged:alpine`)**:
    - _Pros:_ Small memory footprint and fast static file serving with the same same-origin benefits as a Caddy container.
    - _Cons:_ Introduces a second web server and configuration syntax when Caddy is already the standard proxy on the VPS, with minimal practical gain for a small static SPA.
4. **Serve `dist/` directly from a bind mount on the existing VPS Caddy container**:
    - _Pros:_ Same-origin routing with zero extra container overhead.
    - _Cons:_ Requires modifying the main VPS Caddy container's volume mounts and scripting SSH `rsync` uploads with atomic directory swaps instead of clean GHCR image deploys and SHA rollbacks.

---

## Decision

We will package `unwreck-web` into its own `caddy:2-alpine` container (`unwreckWeb`) defined in `unwreck-web/docker-compose.prod.yml` and attached to the external `edge` Docker network. The existing VPS Caddy proxy remains the single ingress proxy, routing `/api/*` and `/health` to `unwreckApi:3000` and everything else to `unwreckWeb:8080`. Inside `unwreckWeb`, a minimal `Caddyfile` handles `file_server`, `encode zstd gzip`, SPA fallback (`try_files {path} /index.html`), immutable caching for hashed `/assets/*`, and `no-cache` for `index.html`.

---

## Consequences

- **What gets easier:** All apex-domain features (same-origin API calls, admin session cookies, server-injected link previews, `/feed.xml`, and `curl` responses) stay clean Caddy routing rules with no cross-origin glue or second web server syntax, and frontend deploys follow the same GHCR SHA rollback model as `unwreck-api`.
- **What gets harder:** We maintain a lightweight container image and deploy workflow in `unwreck-web` and give up automatic Cloudflare Pages PR previews.
- **When to revisit:** If serving static assets from a single VPS ever becomes a traffic bottleneck or if we drop server-intercepted apex routes; because `src/api/apiClient.ts` already reads `VITE_API_BASE_URL`, moving to Cloudflare Pages later only requires pointing it at `api.unwreck.dev`.
