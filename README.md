# Personal website

Personal website for Joan Mateo Duarte Politi: a light landing in the Apple
system font with project pills and their hover cards, a live GitHub
contribution graph, the Writing section with one page per post, and the
ElevenLabs voice orb at the top. Built with Next.js 16.

Production: <https://joanduarte.com>. `NEXT_PUBLIC_SITE_URL` supplies the public URL for link previews (see [Voice and metadata setup](#voice-and-metadata-setup)).

## Getting Started

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

- `src/app/page.tsx` is the landing, a server component. It renders the copy and pills, reads the contribution calendar, and lists the posts. It revalidates every 6 hours.
- `src/components/pill.tsx` is a project pill with its hover card.
- `src/components/voice-orb.tsx` is the orb row, the only client component. It fetches the ElevenLabs client on hover, focus or click.
- `src/lib/contributions.ts` reads the calendar from GitHub GraphQL with `GITHUB_TOKEN`. Without the token, or when GitHub fails, it returns `src/data/contributions.json`, a committed snapshot.
- `src/app/writing/[slug]/page.tsx` renders the posts from `src/data/posts.json`, statically, with per-post metadata.
- `scripts/import-posts.ts` (`bun run posts:import`) rebuilds `src/data/posts.json` and `public/writing/` from jdbrain. See `DESIGN.md`, Posts.
- `src/app/globals.css` holds all styles, ported from the approved HTML design.
- `scripts/design/check-contrast.ts` measures every text/background token pair (`bun run design:contrast`).
- `src/app/og-card.tsx` is the Satori card behind `opengraph-image` and `twitter-image`.

The metadata image routes read `public/images/joan-avatar.jpg` off disk, so it
is declared in `outputFileTracingIncludes` in `next.config.ts`. Satori has no
`inset` shorthand.

## Design System

See [DESIGN.md](./DESIGN.md). The source design files live in jdbrain under `career/website-v7/`.

## Deploy

Designed for Vercel. Merging to `main` deploys.

## Voice and metadata setup

The first two variables are set in all three Vercel environments. Pull them with
`vercel env pull .env.local` rather than writing them by hand.

```bash
NEXT_PUBLIC_ELEVENLABS_AGENT_ID=your_public_agent_id
NEXT_PUBLIC_SITE_URL=https://joanduarte.com
GITHUB_TOKEN=a_github_token   # server only, for the contribution graph
```

`GITHUB_TOKEN` only needs to read public data (a fine-grained token with no
repository access is enough). Until it is set, the graph shows the snapshot in
`src/data/contributions.json`. Refresh the snapshot with
`GITHUB_TOKEN=$(gh auth token) bun run contributions:snapshot`.

`NEXT_PUBLIC_SITE_URL` is the `metadataBase` for every generated link preview. If
it points anywhere that does not serve a 200, crawlers get broken preview URLs.

`/images/joan-avatar.jpg` is the orb's photo, the intro splash, the link-preview card and the apple icon.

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
