# AGENTS.md

This is Joan Mateo Duarte Politi's personal site, live at
<https://joanduarte.com>: one screen that fits without scrolling. This file is the one set of instructions for every coding
agent that works here — Codex, Claude Code, anything else that reads `AGENTS.md`.
`CLAUDE.md` imports it and adds only what is specific to Claude Code.

## Read these before changing anything

- `README.md` — how the site actually works, with the reasoning.
- `specs/002-one-screen-home/` — why the page is one screen, with the mockup and the
  alternatives that were rejected.
- `DESIGN.md` — the design system. Binding on new work, not aspirational.
- `.specify/memory/constitution.md` — five principles and the quality gates. Every
  plan is checked against it.
- `CHANGELOG.md` and `VERSION` — release history. `TODOS.md` — open items, and the
  ones that were decided rather than deferred, with the research behind them.
- `joan-kb.md` and `flare-product-kb.md` — what the voice orb knows. One document
  per subject; do not create a second one about either.

## Commands

```bash
bun install
bun dev                           # http://localhost:3000

bun run check                     # lint + typecheck + knip. This is the CI gate.
bun run build                     # what Vercel runs on deploy

bun run design:contrast           # WCAG ratio of every text token pair. After touching
                                  # a color in globals.css.

bun run kb:upload                 # push the two knowledge-base docs to ElevenLabs.
                                  # Needs ~/.elevenlabs/api_key. Does not touch the agent prompt.
```

Environment variables come from `vercel env pull .env.local`, never typed by hand.

## Stack

Next.js 16 App Router on Turbopack, React 19, Tailwind CSS v4, TypeScript strict,
`bun` for install and scripts. The entrance is a CSS keyframe; the grid is plain
three.js and the orb is react-three-fiber.
The voice orb is `@elevenlabs/client` over WebRTC. Vercel
deploys `main`.

## Where things live

| Path | What it is |
|---|---|
| `src/app/page.tsx` | Renders `src/components/home.tsx`, which is the whole page. |
| `src/components/home.tsx`, `facts.tsx`, `voice-stage.tsx`, `voice-orb.tsx`, `grid-background.tsx` | The page and the five fact rows (server HTML), then the client part: the stage that mounts the orb and the grid after the entrance, the orb button, the wireframe grid. |
| `src/app/globals.css` | oklch tokens, the grain, the vignette behind the text. |
| `src/app/og-card.tsx` | The Satori card behind `opengraph-image` and `twitter-image`. |
| `src/data/` | `bio.json`, `projects.json`. |
| `scripts/design/` | The contrast check. It is `entry` in `knip.jsonc`; nothing imports it. |
| `agents.json`, `agent_configs/`, `tools.json`, `tests.json` | ElevenLabs agents CLI layout. `voice-orb.tsx` imports `agents.json` as the fallback agent id. Leave them at the root. |
| `README.md` → Deploy | Why React StrictMode is off in `next.config.ts` (the orb under fiber 9.5). |
| `.specify/` | spec-kit: templates, scripts, extensions, and the constitution. |
| `.agents/skills/` | Skills every agent sees: spec-kit's core skills and the taste-skill pack. |
| `.claude/skills/` | Claude Code's view: spec-kit's Claude copies, plus symlinks into `.agents/skills/`. |

## Rules that cost something to learn

The reasons are in the constitution and the README; the rules are here so they are
not missed.

- **The text is server HTML and nothing may hide it.** `home.tsx` and `facts.tsx`
  are server components. Anything imported from `voice-stage.tsx` at the top level
  ships with the page, so three.js and the ElevenLabs client stay behind `lazy` or
  `import()`. A static import of `voice-orb.tsx` from the page once put 650 KB in
  front of the first paint.
- **Drive the real page** in a browser before calling UI work done. Types and tests
  passed on the last two bugs that shipped.
- **Enhancements degrade, they never become requirements.** The orb falls back to a
  static disc, the grid to the plain background. Never add COOP/COEP headers; they
  break the orb.
- **Tokens only.** No hardcoded `rgba`. Borders are opaque oklch. Contrast is judged at
  the size the thing renders, not zoomed. Every animation earns
  its place and respects `prefers-reduced-motion`. The "What This Site Is NOT" list in
  `DESIGN.md` is binding.
- **One document per subject.** Prose narrates; it does not pitch.
- **Metadata image routes** read files off disk. Anything they touch goes in
  `outputFileTracingIncludes` in `next.config.ts`. Satori has no `inset` shorthand.

## Workflow

Work is spec-driven with spec-kit. A feature goes `specify → clarify (if the shape
is ambiguous) → plan → tasks → implement`, with `converge` to pick up what
`implement` left. A bug goes `bug-assess → bug-fix → bug-test`. An idea that is not
yet a committed feature goes through `assess-intake → research → define → shape →
decide` first.

How to invoke them depends on the agent:

- Claude Code: slash commands, `/speckit-specify`, `/speckit-plan`, and so on.
- Codex: skills, `$speckit-specify`, `$speckit-plan`, and so on.

spec-kit deploys an extension's commands only to the *default* integration. After
`specify extension add <id>`, run `specify integration use codex` and then
`specify integration use claude` so both `.agents/skills/` and `.claude/skills/`
carry the new commands; switching the default is what triggers the sync, and it
does not remove anything from the other side.

`speckit-specify` creates the feature branch itself (`001-<slug>`, sequential) through
the git extension's `before_specify` hook. Every `auto_commit` in
`.specify/extensions/git/git-config.yml` is `false`: commits are Joan's, never a side
effect of a command.

For visual work, use the `design-taste-frontend` skill. Where it and `DESIGN.md`
disagree, `DESIGN.md` wins — it describes this site, the skill describes sites in
general.

## Commits and pull requests

Branch from `main`, open a PR to `main`. Commit titles are sentences that say what
changed and why, like the existing log ("Rebuild the home page as one screen"). Bodies explain the reasoning, including what was tried and
rejected. A user-visible release bumps `VERSION` and gets a `CHANGELOG.md` entry
written the same way: what changed, what it broke, how it was reproduced.

## Writing

Everything written here — docs, commit messages, comments, UI copy — reads like a
person explaining what happened. No punchlines, no marketing rhythm, no lists of
benefits. Joan has rejected drafts for reading as "muy IA"; that is the failure mode
to avoid.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
at specs/002-one-screen-home/plan.md
<!-- SPECKIT END -->
