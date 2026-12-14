---
name: verify-personal-website
description: "End-to-end browser verification for joanduarte.com (Next.js 16 web UI, responsive one-screen layout, links, WebGL voice orb and wireframe grid, SSR HTML, and metadata image routes) using Orca browser automation. Use before shipping UI, layout, data, or config changes in personal-website."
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

1. Runs `bun run build` (skip with `--skip-build` if `.next` is already fresh, or pass `--mode dev` to verify development mode including WebGL orb rendering).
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

Read [features/README.md](./features/README.md) first. The feature map owns every user path, stable handle, and assertion across four mapped features:

- [Home layout](./features/home-layout.md)
- [Links and facts](./features/links-and-facts.md)
- [Voice orb and grid](./features/voice-orb-and-grid.md)
- [Metadata and SSR](./features/metadata-and-ssr.md)

Run the full mapped suite through the helper:

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state /tmp/verify-personal-website-<runId>/state.json
```

Drive a single feature by name (`home-layout`, `links-and-facts`, `voice-orb-and-grid`, or `metadata-and-ssr`):

```bash
node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state /tmp/verify-personal-website-<runId>/state.json --feature home-layout
```

Manual Orca commands for direct inspection on the pinned tab:

```bash
orca viewport --page <id> --width 1440 --height 900 --json
orca reload --page <id> --json
orca wait --page <id> --selector 'button[aria-label="Talk to Joan"]' --timeout 10000 --json
orca snapshot --page <id> --interactive --urls
orca eval --page <id> --expression "document.documentElement.scrollHeight <= window.innerHeight" --json
orca console --page <id> --limit 50 --json
orca network --page <id> --limit 50 --json
orca screenshot --page <id> --json
```

Stable handles in this repo:

- Voice orb trigger: `button[aria-label="Talk to Joan"]` (changes to `button[aria-label="End the conversation"]` while listening or talking)
- Orb status label: `[aria-live="polite"]` (`Talk to me`, `Requesting microphone…`, `Listening`, `Joan is talking`, `Voice unavailable`)
- Main heading and positioning line: `main h1` and `main h1 + p`
- Five dated fact rows: `main ul li`
- Social navigation links: `main nav a` (`GitHub`, `LinkedIn`, `X`)
- Wireframe grid host: `div[aria-hidden].fixed.inset-0`

## Evidence

Proof artifacts are written outside the scratch run directory so teardown never deletes them. Default path: `/tmp/verify-personal-website-evidence-<runId>/` (override with `--evidence-dir <path>`).

Every verification run saves:

- `report.json` with every assertion, measured value, and artifact path
- `home-layout/{desktop,laptop,phone}.{png,aria.txt}` proving zero scroll, responsive date stacking, and 0 console errors at `1440x900`, `1280x720`, and `390x844`
- `links-and-facts/links.{aria.txt,json}` (plus `external-links.json` when `--check-external-links` is passed)
- `voice-orb-and-grid/{before-click,after-click}.{png,aria.txt}` proving both pre-action and post-action orb states
- `metadata-and-ssr/{home-ssr.html,opengraph-image.png,twitter-image.png,apple-icon.png}`

Proof standards:

- Exercise real user interactions (`orca hover`, `orca focus`, `orca click`) and inspect resulting DOM, console, and network state, not only a final screenshot.
- Verify SSR HTML and metadata PNG headers over real HTTP alongside rendered browser checks.
- Do not mock browser APIs to hide broken WebGL, font loading, or asset requests. Live microphone conversations ("Listening" and "Joan is talking") require microphone hardware and permission; in an automated browser without mic permission, clicking the orb proves the degraded transition to `Voice unavailable` with zero layout overflow and is reported honestly as such.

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
- `--feature <name>` drives one feature (`home-layout`, `links-and-facts`, `voice-orb-and-grid`, or `metadata-and-ssr`).
- `--evidence-dir <dir>` writes proof artifacts to a caller-chosen folder.
- `--check-external-links` probes all 9 external `href` targets over HTTP and records their status codes.
