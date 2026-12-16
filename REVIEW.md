# Review instructions

If the PR links or contains a spec, answer each numbered requirement with met, not met, or could not see.

Review the PR diff and anything it can break outside it, including callers, docs, and numbers quoted elsewhere.

## What `bun run check` does not catch

- The landing has no horizontal scroll at desktop and phone widths, and matches `DESIGN.md`. UI changes need browser screenshots or `verify-personal-website` output in the PR.
- Without JavaScript or with reduced motion, the intro and the moving background are skipped and the text, links and graph are all there. When the voice session cannot start, the orb says "Voice unavailable" and the page is unchanged.
- Hex colors in `og-card.tsx` and `apple-icon.tsx` (Satori cannot read CSS variables) and the decorative colors in `globals.css` outside `:root` are intentional, not findings.
- Editing `joan-kb.md` or `flare-product-kb.md` does not change the live voice agent until a person approves `bun run kb:upload`.
- A user-visible change bumps `VERSION` and adds a `CHANGELOG.md` entry.

Do not report installed vendored skills in `.agents/skills/` and `.claude/skills/`, `bun.lock`, `skills-lock.json`, or anything `bun run check` catches.
