# Feature Specification: Landing v7 and Writing

**Feature branch**: `feat/landing-v7`
**Created**: 2026-12-16
**Status**: Implemented
**Input**: Rebuild joanduarte.com as the landing Joan approved in
`jdbrain/career/website-v7/landing.html`, plus a Writing section with the five
posts in `jdbrain/writing/*.md`, laid out like `career/website-v7/post-drafts/`.

## User scenarios

1. **A visitor opens the site.** On the first load of `/` a splash shows Joan's
   photo and name, the text rises in, and the contribution graph fills left to
   right. Under reduced motion there is no splash and nothing moves.
2. **A visitor hovers a project.** The pill lifts and a card shows its status,
   a meta line, one sentence, and where clicking goes. Clicking opens the
   project. On touch screens a tap opens it.
3. **A visitor hovers a day in the graph.** A tooltip reads "N contributions on
   Mon D".
4. **A visitor taps the orb.** The ElevenLabs agent with Joan's cloned voice
   starts over WebRTC. Tapping again ends it.
5. **A visitor opens a post** from the Writing list and reads it at
   `/writing/<slug>`, with its photos laid out as in its draft, then goes back
   with "← Joan Duarte".

## Requirements

- FR-1: The landing matches `landing.html` with background `bb`, without the
  Play bar. The orb halo does not rotate.
- FR-2: Contributions come from GitHub GraphQL for `JoanDuarte` on the server.
  No token reaches the client. Without `GITHUB_TOKEN` the page renders a
  committed snapshot.
- FR-3: Five post pages, statically rendered, with title, description, Open
  Graph and Twitter metadata. `messi-trophy-press.jpg` is never published.
- FR-4: The voice orb keeps the existing ElevenLabs agent.
- FR-5: Lighthouse reports no accessibility failures. Text pairs reach 4.5:1.
- FR-6: Desktop and a 390px phone both render without horizontal scrolling.

## Out of scope

- Video in posts (no post uses one).
- Changes to the ElevenLabs agent or its knowledge base.

## Success criteria

- `bun run check` passes, and the PR's Vercel preview renders all six pages.
- Screenshots of the landing (during and after the intro), a hover card, a
  contribution tooltip and each post, on desktop and mobile.
