North star: someone at a trading firm in Geneva, Zug or London understands who Joan is and writes to him.

Commands: `bun run lint` · `bun run typecheck` · `bun run test` · all of them plus knip (dead code): `bun run check`

- Drive the real page in a browser before calling UI work done: types and checks passed on the last two bugs that shipped.
- `DESIGN.md` is binding, its "What This Site Is NOT" list included, and wins over any design skill; judge contrast at the size the text renders.
- Prose narrates and never pitches, with one document per subject: `joan-kb.md` and `flare-product-kb.md` are what the voice orb knows.

Production (merging or pushing to main, which Vercel deploys; any `vercel` production deploy, promote, rollback, env var or domain change; `bun run kb:upload` or `elevenlabs agents push`, which change the live voice agent) needs a person's yes, every time.
