# KIT

Which base version each flow skill was copied from, and every change made on purpose to its base text (the text above `## This repo`). No session loads this file; the comparison script in the base repo reads it.

- Base: column holds the base version and the hash that `node scripts/compare.mjs --kit` prints in the base repo at copy time. Update it when you take a new base.
- Each skill's `evals/` is the base's copy, kept so the folder matches the base. Its graders name `agent-kit:<skill>`, so the evals run only in the base repo, not here.
- Variant reason: empty while the text above `## This repo` equals the base. When you change that text on purpose, say why in one line.

| Skill | Base | Variant reason |
|---|---|---|
| change-flow | 0.1.0 cd3af2216f86 | Big changes go to spec-kit's `specs/<nnn-topic>/`, not `changes/<topic>/`; the clean review is done by its inline comments or a "Clean review: no findings on <sha>" comment the reviewer posts, since `/code-review --comment` posts nothing on a clean PR. |
| where-it-goes | 0.1.0 5cffa1e8aba9 | |
| write-agent-piece | 0.1.0 30a13fd2e17d | |
| agent-text-audit | 0.1.0 befa0a715fe5 | |
