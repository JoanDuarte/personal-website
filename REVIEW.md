# Review instructions

If the PR links or contains a spec, answer each numbered requirement with met, not met, or could not see.

Review the PR diff and anything it can break outside it, including callers, docs, and numbers quoted elsewhere.

## What `bun run check` does not catch

- The home page fits one screen without scrolling at desktop, laptop, and phone widths. UI changes need browser screenshots or `verify-personal-website` output in the PR.
- The orb and the grid degrade cleanly to a static disc and the plain background when WebGL or the voice agent is missing.
- Hex colors in `og-card.tsx`, `apple-icon.tsx` (Satori cannot read CSS variables), `voice-orb.tsx`, and `ui/orb.tsx` (three.js shader) are intentional, not findings.
- Editing `joan-kb.md` or `flare-product-kb.md` does not change the live voice agent until a person approves `bun run kb:upload`.
- A user-visible change bumps `VERSION` and adds a `CHANGELOG.md` entry.

Do not report installed vendored skills in `.agents/skills/` and `.claude/skills/`, `bun.lock`, `skills-lock.json`, or anything `bun run check` catches.
