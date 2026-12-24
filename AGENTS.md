# personal-website

Joan's site, <https://joanduarte.com>: the landing and the Writing posts.

Check: `bun run check`. A UI change also needs the `verify-personal-website` skill. Code changes follow jdstack's `poteto-mode`. Pull env vars with `vercel env pull .env.local`.

If `~/.agents/skills/poteto-mode/SKILL.md` is missing or has no `orca-harness` beside it, stop and give the person this command: `npx -y skills add JoanDuarte/jdstack -s '*' -a claude-code -a codex -a antigravity -g -y`.

- `DESIGN.md` is binding and wins over any design skill.
- The intro, the moving background and the voice session are extras. Without JavaScript or with reduced motion, the text, links and graph are all there. When a call cannot start, the call bar shows an error and the page stays the same.
- Hex colors in `og-card.tsx` and `apple-icon.tsx` are intentional: Satori cannot read CSS variables.
- Writing narrates what happened, with no punchlines or benefit lists.
- The site does not list Joan's courses or credentials.
- A user-visible release bumps `VERSION` and adds a `CHANGELOG.md` entry.
- Never hand-edit the skills listed in `skills-lock.json`. They are copies of other repos.
- Production is the live site and the live voice agent. A merge to `main` deploys the site, and so does a production deploy from the Vercel CLI. A promote, a rollback or a domain change acts on the live site at once. An env change reaches it on the next deploy. `bun run kb:upload` and any change in ElevenLabs act on the live agent. Editing `joan-kb.md` or `flare-product-kb.md` changes nothing live until the upload.
