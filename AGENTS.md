Joan Mateo Duarte Politi's personal site at <https://joanduarte.com>: the landing and the Writing posts, ported from the HTML design Joan approved.

Gates: `bun run check` (lint, types, knip, guard and repo rules, WCAG contrast) and `verify-personal-website` for real browser verification before shipping UI changes. Pull env vars with `vercel env pull .env.local`, never type them by hand.

- `DESIGN.md` is binding and wins over any design skill.
- The intro, the moving background and the voice session are progressive enhancements: without JavaScript or with reduced motion, the text, links and graph are all there.
- Writing (docs, commits, UI copy) narrates what happened, with no punchlines or benefit lists.
- A user-visible release bumps `VERSION` and adds a `CHANGELOG.md` entry.
- Features go through spec-kit (`/speckit-specify` in Claude Code, `$speckit-specify` in Codex); small changes do not. Never hand-edit installed upstream skills.

Production is the live site and the live voice agent. Vercel deploys `main` when a PR merges. A Vercel production deploy, promote, rollback, env or domain change, `bun run kb:upload`, and any change to the ElevenLabs agent need a person's yes, every time.

Code work uses `jdstack` (`/poteto-mode` and its playbooks in `.agents/skills/`). Inside Orca, read `orca-harness` once per session for orchestration, browser verification, and workspace tools.

Agents never merge. A person merges in GitHub.
