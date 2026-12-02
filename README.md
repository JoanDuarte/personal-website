# Personal website

Personal website for Joan Mateo Duarte Politi: one screen, no scroll, Geist Mono over a faint
wireframe grid, with the ElevenLabs voice orb above the name. Built with Next.js 16,
Tailwind CSS v4 and three.js.

Production: <https://joanduarte.com>. `NEXT_PUBLIC_SITE_URL` supplies the public URL for link previews (see [Voice and metadata setup](#voice-and-metadata-setup)).

## Getting Started

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

- `src/app/page.tsx` — Renders `Home`; nothing else
- `src/components/home.tsx` — The page, a server component: the name, the line, the facts and the social links, each with its place in the CSS entrance
- `src/components/voice-stage.tsx` — The only client code the page ships up front: owns the orb's session status and an activity ref, and mounts the grid and the orb (both behind an `ErrorBoundary`) once the entrance has finished and the browser is idle
- `src/components/orb-skeleton.tsx` — The disc that holds the orb's place. Its own file so rendering it does not import three.js
- `src/components/facts.tsx` — The five rows. Project names are looked up in `projects.json` by name, so links and dates come from the data; an unknown name fails the build with the name
- `src/components/voice-orb.tsx` — The ElevenLabs orb as a 56px button; fetches the ElevenLabs client on hover, focus or click. Reports its status to the page and writes the session's output volume into the activity ref for the grid
- `src/components/ui/orb.tsx` — The official ElevenLabs orb renderer (react-three-fiber)
- `src/components/grid-background.tsx` — The wireframe grid, in plain three.js. Why not fiber is explained at the top of the file; what it does is in `DESIGN.md`
- `src/components/error-boundary.tsx` — Used around the grid and the orb so neither can take the page down
- `src/app/globals.css` — oklch tokens, the grain, the vignette behind the text, the entrance keyframe and its reduced-motion rule
- `scripts/design/check-contrast.ts` — Measures the WCAG ratio of every text/background token pair (`bun run design:contrast`); the gate for any palette change
- `src/app/og-card.tsx` — Shared Satori card behind `opengraph-image` and `twitter-image`: name and line in Geist Mono, no photo

The metadata image routes read their font off disk, so anything they
touch has to be declared in `outputFileTracingIncludes` in `next.config.ts` or it
gets dropped from the deployed bundle. Satori also has no `inset` shorthand:
absolutely positioned elements need explicit `top`/`left`/`width`/`height` or
they silently collapse to zero size.

## Design System

See [DESIGN.md](./DESIGN.md): palette, typography, the one-screen layout, the orb's states, the grid, motion. The reasoning behind the November 2026 rewrite is in `specs/002-one-screen-home/spec.md`.

## Deploy

Designed for Vercel. Push to `main` to deploy.

React StrictMode is off in `next.config.ts`, with the reason in a comment: under
its simulated remount, react-three-fiber 9.5 force-loses the orb's WebGL context
and the orb renders black in `bun dev`. Production is unaffected.

## Voice and metadata setup

Both variables are already set in all three Vercel environments. Pull them with
`vercel env pull .env.local` rather than writing them by hand.

```bash
NEXT_PUBLIC_ELEVENLABS_AGENT_ID=your_public_agent_id
NEXT_PUBLIC_SITE_URL=https://joanduarte.com
```

`NEXT_PUBLIC_SITE_URL` is the `metadataBase` for every generated link preview. If
it points anywhere that does not serve a 200, crawlers get broken preview URLs.

`/images/joan-avatar.jpg` is only used by the apple icon now; the orb no longer shows a portrait.

For local/dev convenience, the voice orb also falls back to the agent ID recorded in `agents.json` if `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` is not set. Use the env var in deployed environments so the frontend always points at the intended public agent.

The orb uses the public agent path over WebRTC, so the agent must allow unauthenticated website access in ElevenLabs. Restrict it there with the website allowlist rather than a server-side token proxy.

## Knowledge base

The orb answers from two markdown files in the repo root: `joan-kb.md` (who Joan is)
and `flare-product-kb.md` (the earlier Flare project, paused in July 2026). Catherby's current story is in `joan-kb.md`. One document per subject, on purpose —
the earlier split into `joan-founder-kb.md` and `joan-context-v1.md` told the same
story twice and drifted apart.

Editing them changes nothing on its own. They have to be uploaded and linked:

```bash
echo "YOUR_KEY" > ~/.elevenlabs/api_key && chmod 600 ~/.elevenlabs/api_key
./upload-kb.sh
```

Each run creates new documents rather than updating in place, so the previous set
is left unreferenced. The script lists those orphans and prints the delete
commands; it does not remove them for you.

The script does not touch the agent's prompt or settings. Change those in the
ElevenLabs dashboard.
