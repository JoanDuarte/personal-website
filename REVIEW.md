# Review instructions

If the PR links or contains a spec, answer for each numbered requirement: met / not met / could not see.

Review the PR's diff, kit skill files in `.agents/skills/` included, and anything the diff can break outside it: callers, docs, and numbers quoted elsewhere. A kit base update (`KIT.md` moves a skill to a newer base version with no Variant reason, and the skill's text changes to match) is not a finding.

## This repo

What `bun run check` does not look at here:

- The home page fits one screen without scrolling, at phone and desktop width. A UI change needs browser screenshots in the PR.
- three.js and the ElevenLabs client stay behind `lazy` or `import()`. A static import of `voice-orb.tsx` or anything under it puts them in front of the first paint.
- The orb and the grid degrade to a static disc and the plain background when WebGL or the voice agent is missing. No COOP/COEP headers in `next.config.ts` or `vercel.json`.
- Colors come from the tokens in `src/app/globals.css` and follow `DESIGN.md`: tokens only, no hardcoded `rgba`. Not a finding: hex and `rgba` in the metadata image routes (`og-card.tsx`, `apple-icon.tsx`), which mirror the tokens because Satori cannot read CSS variables, and the hex passed to the three.js orb (`voice-orb.tsx`, `ui/orb.tsx`).
- A file a metadata image route reads off disk is listed in `outputFileTracingIncludes` in `next.config.ts`.
- `joan-kb.md` and `flare-product-kb.md` stay one document per subject; no second KB file. Changing them does not change the live agent until someone uploads them with `bun run kb:upload`, which needs a person's yes.
- A user-visible change bumps `VERSION` and adds a `CHANGELOG.md` entry.

Do not report: generated `speckit-*` skill text, `bun.lock`, `skills-lock.json`, or anything lint, types, knip or the tests already catch.
