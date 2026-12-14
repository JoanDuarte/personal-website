Joan Mateo Duarte Politi's personal site, live at <https://joanduarte.com>: one screen that fits without scrolling.

Commands: `bun run check` (the CI gate) · `bun run design:contrast` after touching a color in `src/app/globals.css` · env vars come from `vercel env pull .env.local`, never typed by hand.

- The text is server HTML. Keep three.js and the ElevenLabs client behind `lazy` or `import()`: a static import of `voice-orb.tsx` once put 650 KB in front of the first paint.
- Drive the real page in a browser before calling UI work done.
- The orb and the grid are enhancements that degrade to a static disc and the plain background. Never add COOP/COEP headers: they break the orb.
- `DESIGN.md` is binding and wins over any design skill. Tokens only, no hardcoded `rgba`.
- Metadata image routes read files off disk: anything they touch goes in `outputFileTracingIncludes` in `next.config.ts`.
- `joan-kb.md` and `flare-product-kb.md` are what the voice orb knows: one document per subject, never a second one.
- Writing (docs, commits, UI copy) narrates what happened; no punchlines, no lists of benefits.
- A user-visible release bumps `VERSION` and gets a `CHANGELOG.md` entry.
- Features go through spec-kit (`/speckit-specify` in Claude Code, `$speckit-specify` in Codex); small changes do not. After `specify extension add <id>`, run `specify integration use codex` then `specify integration use claude` so both skill folders get the commands. Skills are installed, never hand-edited.

Production is the live site and the live voice agent. Vercel deploys `main` when a PR merges. A Vercel production deploy, promote, rollback, env or domain change, `bun run kb:upload` and any change to the ElevenLabs agent need a person's yes, every time.

Code work uses `jdstack` (`/poteto-mode` and its playbooks in `.agents/skills/`). When running inside Orca, also read `orca-harness` once per session for Orca orchestration, browser verification, and workspace tools.

Agents never merge. A person merges in GitHub.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan
at specs/002-one-screen-home/plan.md
<!-- SPECKIT END -->
