# Metadata and SSR

The landing and every post are server-rendered: the prose, pills, graph and orb label are in the HTML without JavaScript. Each page has a title, description, Open Graph and Twitter tags; the metadata image routes return PNGs of the right size.

## Sub-features

- `ssr-home` verifies the title, description, "Talk to me", the prose and at least 365 graph cells in the raw HTML.
- `ssr-posts` verifies each post returns 200 with "<title> · Joan Duarte", `og:type` article and an `og:image`.
- `no-coop-coep` verifies neither header is set (they break the voice session).
- `image-routes` verifies `/opengraph-image` and `/twitter-image` at 1200x630 and `/apple-icon` at 180x180.
- `not-found` verifies an unknown post slug returns 404.

## How to get to it (user POV)

- Share a link to `/` or a post in a chat app; open the site with JavaScript off.

## Driving it with orca browser

Preconditions:

- The server answers `GET /` with 200.

- **SSR.** `fetch(<url>/)` and each `/writing/<slug>` over HTTP and search the HTML.
- **Images.** Fetch each image route and read the PNG IHDR size.
- **Proof.** `verify.mjs drive --state <state.json> --feature metadata-and-ssr` writes `metadata-and-ssr/{home-ssr.html,opengraph-image.png,twitter-image.png,apple-icon.png}`.

## Gotchas

- `og:image` URLs use `NEXT_PUBLIC_SITE_URL`, so on a preview they point at production until it is merged.
