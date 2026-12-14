# Metadata and SSR

Initial server HTML for `/` includes the full readable page text and link-preview metadata before any client JavaScript runs, serves no COOP/COEP headers, generates valid PNG images for Open Graph, Twitter, and Apple touch icons, and returns HTTP 404 for unknown routes.

## Sub-features

- `ssr-first-paint-html` verifies raw `GET /` HTML contains the title, name, positioning line, all five fact rows, and `Talk to me` label without executing JavaScript.
- `ssr-headers` verifies `Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy` headers are absent.
- `metadata-og-twitter` verifies `/opengraph-image` and `/twitter-image` return HTTP `200`, `image/png`, and `1200x630` pixels.
- `metadata-icons` verifies `/apple-icon` returns HTTP `200`, `image/png`, `180x180`, and `/favicon.ico` returns HTTP `200`.
- `route-not-found` verifies an unknown path returns HTTP `404`.

## How to get to it (user POV)

- Load `/` with JavaScript disabled or as a link-preview crawler (`curl <url>/`).
- Share `https://joanduarte.com` on social platforms or messaging apps that fetch `/opengraph-image`, `/twitter-image`, and `/apple-icon`.
- Visit an unknown path such as `/verify-nonexistent-404`.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.

- **Run SSR and metadata route checks.** Run `node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state <state.json> --feature metadata-and-ssr`. The script fetches `/`, `/opengraph-image`, `/twitter-image`, `/apple-icon`, `/favicon.ico`, and `/verify-nonexistent-404` over HTTP without JavaScript.
- **Inspect saved metadata artifacts.** Open `metadata-and-ssr/opengraph-image.png`, `metadata-and-ssr/twitter-image.png`, and `metadata-and-ssr/apple-icon.png` in the evidence directory. The OG and Twitter PNGs are `1200x630` dark Geist Mono text cards matching `src/data/bio.json`; the Apple icon is `180x180` showing Joan's avatar.
- **Verify SSR HTML contents.** Inspect `metadata-and-ssr/home-ssr.html`. `<title>Joan Mateo Duarte Politi</title>`, all five fact rows, `Talk to me`, `opengraph-image`, and `twitter-image` metadata tags appear in the server HTML.
- **Proof.** `report.json` under the evidence directory records `ok: true` for every SSR and image route check alongside the saved PNG files.

## Gotchas

- Metadata image routes read `src/app/fonts/GeistMono-Regular.ttf` and `public/images/joan-avatar.jpg` off disk. Always test them on a production build (`bun run build && bun run start`), not only `bun dev`, and ensure any new file read by a metadata route is listed in `outputFileTracingIncludes` in `next.config.ts`.
- Satori does not support the CSS `inset` shorthand on absolutely positioned elements; use explicit `top`/`left`/`width`/`height` in metadata image routes.
