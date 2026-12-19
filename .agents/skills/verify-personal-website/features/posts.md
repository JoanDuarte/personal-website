# Posts

Each post in `src/data/posts.json` has a page at `/writing/<slug>`: "← Joan Duarte" back to `/`, the title, the date line from its draft, and the body with its photos laid out as in the draft, over the landing's moving halftone, without the project tint.

## Sub-features

- `post-render` verifies the title and the back link on all five posts.
- `post-photos` verifies every photo loads, and its `width`/`height` attributes match the decoded pixels (no EXIF rotation left).
- `post-responsive` verifies no horizontal scroll at `1440x900` and `390x844`.
- `post-background` verifies the halftone canvas (`.halftone canvas`) is there and the old `.dots` grid is gone.
- Post links and places (manual): `main.article a.ul` are the links from `src/lib/mentions.ts`, `main.article a.loc` the places; hovering one shows `a.loc .map` with its map, as on the landing. `bun test src` checks every mention is linked once and the text is unchanged.
- Back and page changes (manual): from `/`, scroll, click a Writing row, then `a.back`. The landing returns at the same `scrollY` without `html.intro` (the link goes back in history when the previous entry is the landing). Links inside the site cross-fade over 0.2s: right after a click, `document.getAnimations()` has `::view-transition-old(root)` and `::view-transition-new(root)`, and none under reduced motion.
- `post-og` verifies an `og:image` on every post, and that `messi-trophy-press.jpg` never appears.

## How to get to it (user POV)

- Click a row in Writing on `/`, or open `/writing/<slug>` directly.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.

- **Each post.** `orca goto --page <id> --url <url>/writing/<slug>`. Set every `main img` to `loading = "eager"`, wait until all are `complete`, then check `naturalWidth > 0` and the aspect ratio against the attributes.
- **Proof.** `verify.mjs drive --state <state.json> --feature posts` writes `posts/{desktop,phone}-<slug>.png`.

## Gotchas

- Photos are lazy; scroll or force `loading = "eager"` before checking them.
