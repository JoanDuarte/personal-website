# Home layout

The home page fits a single viewport without vertical or horizontal scrolling across desktop, laptop, and mobile sizes, displays Joan's name, positioning line, five dated fact rows, and social links inside a centered 560px column, and loads with zero console or local network errors.

## Sub-features

- `layout-desktop` verifies single-screen fit and inline 10ch dates at `1440x900`.
- `layout-laptop` verifies single-screen fit at `1280x720`.
- `layout-phone` verifies single-screen fit and stacked block dates at `390x844` mobile emulation.
- `layout-copy-hygiene` verifies rendered bio text matches `src/data/bio.json` with zero em-dashes.
- `layout-clean-logs` verifies zero browser console errors and zero HTTP `>= 400` local requests.

## How to get to it (user POV)

- Visit `/` in a desktop browser (`1440x900` or `1280x720`).
- Visit `/` on a mobile phone (`390x844`).

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.
- `browserPageId` is pinned to the verification tab on `/`.

- **Desktop viewport.** Resize to `1440x900` and reload. Run `orca viewport --page <id> --width 1440 --height 900 --json`, `orca reload --page <id> --json`, and `orca wait --page <id> --selector 'button[aria-label="Talk to Joan"]' --timeout 10000 --json`. Evaluate `document.documentElement.scrollHeight <= window.innerHeight` and `document.documentElement.scrollWidth <= window.innerWidth`; both return `true`, the column width is at most `560px`, and the first date span uses `display: inline-block`.
- **Laptop viewport.** Resize to `1280x720` and reload. Run `orca viewport --page <id> --width 1280 --height 720 --json` and repeat the reload, font/orb waits, and scroll assertions. Both vertical and horizontal fit return `true`.
- **Phone viewport.** Emulate `390x844` mobile and reload. Run `orca viewport --page <id> --width 390 --height 844 --scale 3 --mobile --json` and repeat the reload and waits. Both scroll assertions return `true` and the first date span switches to `display: block` above its row text.
- **Console and network.** Inspect logs after each viewport load. Run `orca console --page <id> --limit 100 --json` and `orca network --page <id> --limit 100 --json`. Zero error-level console messages and zero failed same-origin requests appear.
- **Proof.** Capture ARIA snapshots and screenshots at all three sizes via `node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state <state.json> --feature home-layout`. `home-layout/{desktop,laptop,phone}.{png,aria.txt}` appear in the evidence directory and show all five fact rows and social links unclipped.

## Gotchas

- Measuring `scrollHeight` before `document.fonts.status === 'loaded'` checks the fallback font metrics instead of Geist Mono.
- Measuring before `button[aria-label="Talk to Joan"]` mounts captures the pre-hydration skeleton instead of the mounted orb.
- Start `orca capture start --page <id> --json` before reloading, or `orca console` and `orca network` return empty arrays.
- On local `next start` (`127.0.0.1`), `@vercel/analytics` requests `/_vercel/insights/script.js` and receives HTTP `404` because Vercel injects that endpoint only in deployed environments. `verify.mjs` exempts that single path on localhost and enforces `200` on preview and production URLs.
- Always run `orca viewport --page <id> --reset --json` after mobile checks so later tests do not stay stuck at `390x844`.
