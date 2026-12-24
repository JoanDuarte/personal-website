---
name: verify-personal-website
description: "End-to-end browser verification for joanduarte.com (Next.js 16: the landing and its intro, project pills and hover cards, the contribution graph, the voice orb, the five Writing posts, SSR HTML and metadata image routes) using Orca browser automation. Use before shipping UI, layout, data, or config changes in personal-website."
---

# Verify personal-website

This skill launches an isolated local build (or attaches to a preview or production URL), checks instance health, drives `joanduarte.com` through Orca's embedded browser (`orca`), captures durable proof artifacts, and tears down only the process and browser tab it started.

Resolve the Orca CLI once as `$ORCA_CLI_COMMAND` when set, otherwise `orca`. All browser commands below pin `--page <browserPageId>` so concurrent tabs never collide.

## Launch

Start an isolated local production server on an ephemeral `127.0.0.1` port and open a dedicated Orca browser tab:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs launch
```

What `launch` does:

1. Runs `bun run build` (skip with `--skip-build` if `.next` is already fresh, or pass `--mode dev` to verify development mode).
2. Starts `bun run start -- -H 127.0.0.1 -p <free-port>` with logs in `/tmp/verify-personal-website-<runId>/server.log`.
3. Polls `http://127.0.0.1:<free-port>/` until HTTP `200` returns the server-rendered title and `Joan Mateo Duarte Politi` (usable HTML, not only an open socket).
4. Opens a background Orca tab with `orca tab create --url <url> --json`, waits for `--load load`, and writes `/tmp/verify-personal-website-<runId>/state.json`.

To verify a live Vercel preview or `https://joanduarte.com` without starting a local server, pass `--url`:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs launch --url https://joanduarte.com
```

Isolation rules:

- Never run `bun run build` while `bun dev` is running in the same checkout. Both write to `.next` and break font loading.
- Each run uses its own ephemeral TCP port, its own `/tmp/verify-personal-website-<runId>/` scratch directory, and its own pinned `browserPageId`. Never reuse another session's tab.
- Local runs require no `.env.local` file. `voice-orb.tsx` falls back to the public agent ID in `agents.json`, and `layout.tsx` falls back to `https://joanduarte.com` for `metadataBase`.

## Doctor

Run the read-only health check before driving features or whenever an observation looks off:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs doctor --state /tmp/verify-personal-website-<runId>/state.json
```

Doctor checks four things and exits `0` only when all four hold:

1. `orca status --json` reports `result.runtime.reachable === true`.
2. For local runs, the recorded server PID is alive.
3. `GET <url>/` returns HTTP `200` containing `<title>Joan Mateo Duarte Politi</title>`.
4. `orca tab list --json` contains the recorded `browserPageId` on the target origin.

## Drive

Read [features/README.md](./features/README.md) first. The feature map owns every user path, stable handle, and assertion across five mapped features:

- [Home layout](./features/home-layout.md)
- [Links and cards](./features/links-and-cards.md)
- [Voice orb](./features/voice-orb.md)
- [Posts](./features/posts.md)
- [Metadata and SSR](./features/metadata-and-ssr.md)

Run the full mapped suite through the helper:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state /tmp/verify-personal-website-<runId>/state.json
```

Drive a single feature by name (`home-layout`, `links-and-cards`, `voice-orb`, `posts`, or `metadata-and-ssr`):

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state /tmp/verify-personal-website-<runId>/state.json --feature home-layout
```

Manual Orca commands for direct inspection on the pinned tab:

```bash
orca viewport --page <id> --width 1440 --height 900 --json
orca reload --page <id> --json
orca wait --page <id> --fn "!document.documentElement.classList.contains('intro')" --timeout 10000 --json
orca snapshot --page <id> --interactive --urls
orca eval --page <id> --expression "document.documentElement.scrollWidth <= document.documentElement.clientWidth" --json
orca console --page <id> --limit 50 --json
orca network --page <id> --limit 50 --json
orca screenshot --page <id> --json
```

Stable handles in this repo:

- Voice orb: `button.orb-row` starts and ends a call (`aria-pressed="true"` during it); labels in `.t1` and `.t2`; the call bar is `.callbar` on `document.body`, state in `.s1`, timer in `.s2`, End or Close is its button; state classes `listening` and `speaking` on `.orb`
- Intro: `html.intro` while it plays; `.splash`
- Project pills: `.pill` (`a` with an href, or `span` for Inception Crypto and Jdbrain); their cards: `.pill .tip`
- Dotted prose links: `.home a.ul`; the Rosario link `a.loc` and its map card `a.loc .map`
- Contribution cells: `.grid i[data-t]`, tooltip in `::after`
- Writing rows: `.posts a.post`; post pages: `main.article`, `a.back`
- Sound toggle: `.controls button.ctl.sound` (hidden without JS, `aria-pressed`); the pick is `localStorage.sound` and `html[data-sound="on"]`, off by default
- Theme toggle: `.controls button.ctl.theme` (hidden without JS); the pick is `localStorage.theme` and `html[data-theme]`
- EN/ES switch: `.controls a.ctl.lang` (a plain link to the same page in the other language; clicking sets the `lang` cookie). Spanish pages live at `/es` and `/es/writing/<slug>` with `<html lang="es">`

## Evidence

Proof artifacts are written outside the scratch run directory so teardown never deletes them. Default path: `/tmp/verify-personal-website-evidence-<runId>/` (override with `--evidence-dir <path>`).

Every verification run saves:

- `report.json` with every assertion, measured value, and artifact path
- `home-layout/{desktop,phone}-{intro,after-intro}.png`
- `links-and-cards/{hover-card,map-card,contribution-tooltip}.png`
- `voice-orb/{idle,after-click}.png`
- `posts/{desktop,phone}-<slug>.png`
- `metadata-and-ssr/{home-ssr.html,opengraph-image.png,twitter-image.png,apple-icon.png}`

Proof standards:

- Exercise real user interactions (`orca hover`, `orca focus`, `orca click`) and inspect resulting DOM, console, and network state, not only a final screenshot.
- Verify SSR HTML and metadata PNG headers over real HTTP alongside rendered browser checks.
- Do not mock browser APIs to hide broken asset requests. Live microphone conversations ("Listening" and "Joan is talking") require microphone hardware and permission; in an automated browser the click stops at "Connecting…" or an error line in the call bar, and that is reported as such.

## Cleanup

Tear down the exact tab and server started by the run:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs cleanup --state /tmp/verify-personal-website-<runId>/state.json
```

Cleanup rules:

- Closes only `browserPageId` via `orca tab close --page <browserPageId> --json`.
- Stops only the recorded `pid` (`SIGTERM`, then `SIGKILL` after 3 seconds). Never kills by process name (`pkill next`).
- Removes `/tmp/verify-personal-website-<runId>/` scratch state and verifies that `/tmp/verify-personal-website-evidence-<runId>/` still exists on disk.

## Helpers

`scripts/verify.mjs` is executable and runs on Node 20+ with zero extra packages.

One-command end-to-end run (runs `launch`, `doctor`, `drive`, and `cleanup` in a `try/finally` block so failed runs still release ports and tabs):

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs all
```

Common flags for `all`:

- `--mode dev` verifies `bun run dev` instead of `bun run build && bun run start`.
- `--skip-build` reuses an existing `.next` production build.
- `--url https://joanduarte.com` verifies a deployed site without launching Next.js locally.
- `--feature <name>` drives one feature (`home-layout`, `links-and-cards`, `voice-orb`, `posts`, or `metadata-and-ssr`).
- `--evidence-dir <dir>` writes proof artifacts to a caller-chosen folder.
- `--check-external-links` fetches all 24 external pill links and records their status codes (advisory).
