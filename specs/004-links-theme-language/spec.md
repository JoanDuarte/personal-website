# Feature Specification: Post links, theme and language

**Created**: 2026-12-17
**Status**: Implemented in three stacked PRs: links and places, theme, Spanish
**Input**: Three changes Joan asked for on joanduarte.com: map cards on the
places named in the posts, links on what the posts name, and two controls at
the top right of every page, light/dark and EN/ES.

## User scenarios

1. **A reader hovers a place in a post.** "Neuquén", "Vaca Muerta" and the
   other places show the landing's Rosario map card, centered on that place.
   Clicking opens Google Maps in a new tab. On touch screens a tap opens Maps.
2. **A reader wants to open what a post names.** The first mention of the
   hackathon, the book, a company, a product, an event or a person with a
   public page is a dotted link that opens it in a new tab.
3. **A reader switches to dark.** The toggle at the top right flips the theme
   on every page and the choice is remembered. Until they choose dark, the
   site is light, even when the system is dark. The page never paints in the
   wrong theme first.
4. **A reader switches to Spanish.** EN/ES at the top right opens the same
   page in Spanish under `/es`, in Joan's Rioplatense voice, and the choice is
   remembered.

## Requirements

- FR-1: Places and links are applied when the page renders, from a table in
  the repo, so `posts:import` does not undo them. Only text is touched, never
  attributes, and the words of a post stay as they are.
- FR-2: Every linked URL was opened and answered 200 with the page it names.
  A mention without such a page stays unlinked and the PR says why.
- FR-3: The map cards use self-hosted OpenStreetMap zoom-6 tiles, as on the
  landing.
- FR-4: The site starts light, ignoring `prefers-color-scheme`; dark only when
  the reader picks it. The pick is stored in `localStorage` and applied before first paint. Text pairs
  in dark reach 4.5:1 as in light.
- FR-5: English stays at the current URLs and is the default. Spanish lives
  at `/es` and `/es/writing/<slug>`, with `hreflang` alternates on both.
- FR-6: Without JavaScript every page still has its text, links and graph.
- FR-7: Lighthouse accessibility stays at 100 on the landing and the posts.

## Out of scope

- The ElevenLabs voice agent: it keeps speaking as it does now.
- Rewording the English posts.

## Success criteria

- `bun run check` passes; the verify skill passes.
- Screenshots of the landing and two posts, light and dark, EN and ES, desktop
  and phone, and of a place card in a post.
