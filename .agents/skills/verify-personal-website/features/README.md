# Personal website verification map

This directory is the maintained source for verifying the user-facing behavior of `joanduarte.com`. Read this index before driving the site, then follow each feature file as the recipe.

## Baseline preconditions

- Launch an isolated local production build on `http://127.0.0.1:<port>` (or target a preview or live URL with `--url`) via `node .agents/skills/verify-personal-website/scripts/verify.mjs launch`.
- Run `node .agents/skills/verify-personal-website/scripts/verify.mjs doctor --state <state.json>` and require exit code `0`.
- Pin every Orca browser command with `--page <browserPageId>` from `state.json`.
- Never drive a browser tab or Next.js server that was not started by this verification run.

## Driving conventions

- Start each feature from a fresh `goto` so the intro and viewport do not carry over.
- Prefer stable classes from the design (`button.talk-btn`, `.pill`, `.tip`, `.grid i[data-t]`, `.posts a.post`, `main.article`) over pixel coordinates.
- Wait for `html.intro` to be gone before measuring the landing.
- Check `orca console` and `orca network` on the pinned page for every rendered view.
- Leave proof artifacts untouched during cleanup.

## Proof and skip reporting

- Capture both the user action and the resulting state (for example the landing during and after the intro, or before and after clicking the voice orb).
- UI proof includes a viewport PNG (`*.png`), measured DOM assertions, and console/network error counts.
- Metadata proof includes raw SSR HTML (`home-ssr.html`) and downloaded PNGs with verified IHDR dimensions (`1200x630` and `180x180`).
- Report any path blocked by host capabilities (such as a live microphone session in an automated browser) with the exact attempted action and observed state. Never report a skipped path as verified.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses four H2 sections in this order:

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with orca browser` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Home layout](./home-layout.md) covers the intro, the column, the graph fitting on a phone, and clean console and network logs.
- [Links and cards](./links-and-cards.md) covers every pill link, hover and focus cards, the contribution tooltip and the Writing links.
- [Voice orb](./voice-orb.md) covers the orb's idle state, its halo, and the click into a session.
- [Posts](./posts.md) covers the five post pages, their photos and their layout on desktop and a phone.
- [Metadata and SSR](./metadata-and-ssr.md) covers server-rendered HTML, per-post metadata, response headers, the image routes and 404s.
