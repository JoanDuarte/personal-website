# Personal website verification map

This directory is the maintained source for verifying the user-facing behavior of `joanduarte.com`. Read this index before driving the site, then follow each feature file as the recipe.

## Baseline preconditions

- Launch an isolated local production build on `http://127.0.0.1:<port>` (or target a preview or live URL with `--url`) via `node .agents/skills/verify-personal-website/scripts/verify.mjs launch`.
- Run `node .agents/skills/verify-personal-website/scripts/verify.mjs doctor --state <state.json>` and require exit code `0`.
- Pin every Orca browser command with `--page <browserPageId>` from `state.json`.
- Never drive a browser tab or Next.js server that was not started by this verification run.

## Driving conventions

- Start each feature from a clean viewport and page reload so measurements do not inherit prior viewport or orb state.
- Prefer ARIA labels (`button[aria-label="Talk to Joan"]`, `[aria-live="polite"]`) and semantic landmarks (`main`, `h1`, `ul li`, `nav a`) over pixel coordinates.
- Wait for `document.fonts.status === 'loaded'` and the lazy-mounted orb button before measuring layout or taking screenshots.
- Check `orca console` and `orca network` on the pinned page for every rendered view.
- Leave proof artifacts untouched during cleanup.

## Proof and skip reporting

- Capture both the user action and the resulting state (for example before and after clicking the voice orb).
- UI proof includes an ARIA snapshot (`*.aria.txt`), a viewport PNG (`*.png`), measured DOM assertions, and console/network error counts.
- Metadata proof includes raw SSR HTML (`home-ssr.html`) and downloaded PNGs with verified IHDR dimensions (`1200x630` and `180x180`).
- Report any path blocked by host capabilities (such as a live microphone session in an automated browser) with the exact attempted action and observed state. Never report a skipped path as verified.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses four H2 sections in this order:

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with orca browser` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Home layout](./home-layout.md) covers single-screen fit without scrolling across desktop, laptop, and phone viewports, responsive date stacking, typography rules, and clean console/network logs.
- [Links and facts](./links-and-facts.md) covers all five fact rows, project and social link targets, active versus past color tokens, uniform underlines, and keyboard focus navigation.
- [Voice orb and grid](./voice-orb-and-grid.md) covers lazy mounting of the WebGL orb and wireframe grid, `crossOriginIsolated` safety, self-hosted texture loading, and real hover/click state transitions.
- [Metadata and SSR](./metadata-and-ssr.md) covers server-rendered HTML without JavaScript, response headers, `/opengraph-image`, `/twitter-image`, `/apple-icon`, `/favicon.ico`, and 404 handling.
