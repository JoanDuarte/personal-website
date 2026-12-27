# Changelog

All notable changes to this project will be documented in this file.

## [2.11.1] - 2026-12-27

### Fixed
- On `/familytree` and `/es/familytree`, the card of an opened person appears
  above every other element. The next pill used to cover it.
- Both pages show the correct year for one wedding.

## [2.11.0] - 2026-12-27

### Added
- Two unlisted static pages, `/familytree` in English and `/es/familytree` in
  Spanish. They follow the EN/ES switch and ask search engines not to index
  them.

## [2.10.3] - 2026-12-24

### Changed
- The sentence about open source names Orca, LiteLLM, Strands Agents and
  nautilus_trader. Electricity Maps and the sentence about fixes in review
  at Strands Agents are gone.
- Those four cards say what the project is, with its Y Combinator batch if it
  has one, and link to Joan's merged pull requests. The LiteLLM card links to
  the pull request he co-authored. They no longer describe each fix or show
  star counts.
- Orca has one card, shown in both places that name it. It also says Joan
  runs his agents there, and it opens his merged pull requests instead of
  orca.dev.
- The paragraph about the agents and the jdstack card say jdstack is pstack
  adapted to how Joan works.

## [2.10.2] - 2026-12-22

### Changed
- The Strands Agents card says its six fixes are in review and none is
  merged yet, and counts five bugs in its shell where it said three. Its
  link opens a GitHub search across the whole strands-agents organization,
  because the old one listed only one of the six pull requests.
- The paragraph about open source lists nautilus_trader and Electricity Maps
  as the projects where Joan fixes bugs, and says apart that he has fixes in
  review at Strands Agents.
- The jdstack card and the paragraph about the agents say jdstack is a fork
  of pstack.
- The Verelyn and Privé cards say Joan closed them and left the sites up only
  as demos.
- `joan-kb.md` says Verelyn and Privé closed in 2026 and Aequsy in 2025, with
  no price or paying subscribers, and that Joan left university at 22, as the
  site says. The live voice agent keeps the old text until someone uploads
  the file.

## [2.10.1] - 2026-12-19

### Changed
- Project links and links in posts open the linked site in the page's
  language when the site has that version. From English, Stevay and Catherby open /en
  and YPF opens english.ypf.com. From Spanish, Flare opens /es, Clikan opens
  the Argentine App Store, Chess.com and Amazon open in Spanish, and GPT-4,
  Globant and the Merge open their Spanish pages. Sites with one language
  keep their link.

## [2.10.0] - 2026-12-19

### Added
- Headphones at the top right of every page, next to the theme and EN/ES
  buttons, turn on soft UI sounds: a tick on links and buttons, a rising and
  falling pair when a card opens and closes on a phone, and a chime when a
  call starts and ends, over a very quiet ambient pad. They are off until the
  reader turns them on, the choice is remembered, and the pad fades out
  during a call and while the tab is hidden.

### Changed
- Posts and the 404 have the landing's moving halftone, in grey, in place of
  the still dot grid.

## [2.9.0] - 2026-12-19

### Changed
- A call with Joan's voice shows in a dark bar fixed to the bottom of the
  screen, with a small photo, Listening or Joan is speaking, a timer, a
  waveform of his voice, and End, so the page can be read during the call.
  The photo and "Talk to me" at the top still start it, and tapping them
  again ends it. A blocked microphone, a missing one, a busy agent, a failed
  start or a dropped call shows as one line in the bar.

## [2.8.0] - 2026-12-19

### Changed
- The landing's background is a halftone of grey dots whose soft blobs drift
  slowly across the page, in place of the panning dot grid and its wandering
  light. Pointing at a project, or the first tap on a phone, turns the dots
  that project's color. It is drawn with WebGL through Paper Shaders, fades
  under the text column, and holds still under reduced motion. Posts keep the
  still dot grid.

### Added
- A progressive blur along the bottom of the screen, like the one on
  catherby.app. It hides near the end of the page and while a card is open.

## [2.7.0] - 2026-12-18

### Fixed
- On joanduarte.com, every link back to the English landing loaded the whole
  page again and replayed the intro. Vercel answered the router's request for
  `/` with HTML, because of where the `/` to `/en` rewrite in `next.config.ts`
  sat in its routing. The rewrite now runs before the filesystem check, and
  those links change pages in place like the others.

### Changed
- The intro plays once per visit: only when the visit starts on the landing,
  and not again after a post, a reload, or the EN/ES switch in the same tab.
- Pages cross-fade over 0.2s when you move between them, with the View
  Transitions API. "← Joan Duarte" on a post goes back to the landing where
  you left it when you came from there. Under reduced motion, pages change
  without the fade.

## [2.6.2] - 2026-12-18

### Fixed
- On phones, tapping a pill opened its link straight away and its card never
  showed. Now the first tap shows the card and a second tap, on the pill or
  the card, opens the link; a tap elsewhere or Escape closes it. The Rosario
  map card on the landing and the posts works the same way. Cards near the
  right edge slide left to stay on screen. On phones the card's hint reads
  "Tap again to open" ("Tocá de nuevo para abrir" in Spanish) instead of
  "Click to open…".

## [2.6.1] - 2026-12-18

### Changed
- The voice agent's Spanish dropped two calques from English: it said
  "corriendo Stevay" for running the company and "incrustados" for working
  embedded with clients. The prompt now names the Rioplatense phrasing.

## [2.6.0] - 2026-12-18

### Added
- The voice orb speaks Spanish. Started from `/es`, it greets in Rioplatense
  Spanish and answers in it; anywhere, it switches to Spanish when the visitor
  speaks Spanish, through ElevenLabs' language detection. Same voice and
  knowledge base in both languages.

## [2.5.0] - 2026-12-18

### Changed
- The voice orb talks to a new agent in the Flare ElevenLabs workspace, in
  Joan's cloned voice (v3) instead of a stock voice. It runs on Eleven
  Realtime v1 Mini, which handles listening, turn-taking, the reply and the
  voice as one model, with the `turn_v3` turn detector. The prompt, first
  message, knowledge base, guardrails and call limits are the same as the
  old agent's. The old agent in Joan's personal workspace is still there.
- The knowledge-base upload script reads the Flare key from the keychain. Its
  list of orphaned documents only names documents called "Joan" or "Flare
  Product" that this agent no longer links, and warns that one of those may
  belong to another agent, since the Flare workspace also holds the Flare
  app's agents.

## [2.4.1] - 2026-12-18

### Changed
- Clikan is closed. Its pill and card show it as Closed, from 2025, like
  Verelyn, Privé and Aequsy, in English and Spanish.

## [2.4.0] - 2026-12-17

### Added
- The whole site in Spanish under `/es`: the landing, the cards, and the five
  posts, in Rioplatense Spanish. An EN/ES switch next to the theme toggle
  opens the same page in the other language and remembers the pick. Each page
  names its other-language version with `hreflang`.

## [2.3.0] - 2026-12-17

### Added
- A light/dark toggle at the top right of every page. The site starts light,
  whatever the system's setting, until you pick dark; it remembers the pick
  and loads in it without flashing the other theme first.

## [2.2.0] - 2026-12-17

### Added
- The posts link what they name, with the landing's dotted underline: the
  Vaca Muerta Build page, The World for Sale on Amazon, and the companies,
  products, events and people with a public page, each the first time a post
  names it in its body text. Captions and everyday names stay plain text.
- Places in the posts (Rosario, Buenos Aires, Neuquén, Vaca Muerta, the
  Monumento a la Bandera) show the same map card as
  "Rosario, Argentina" on the landing, centered on each place.

## [2.1.2] - 2026-12-16

### Changed
- The contribution graph and its yearly total come from GitHub's public
  contribution page, the same calendar the GitHub profile shows, private
  contributions included. The site reads it once a day and no longer uses a
  GitHub token. When GitHub fails, the graph shows the committed snapshot.

## [2.1.1] - 2026-12-16

### Changed
- The Contributions heading reads "Contributions (6,359 in the last year)",
  with the year's total from the graph in lighter grey, and the caption under
  the graph is gone
- The Writing heading reads "Writing (5 posts)", counted from the posts list
- The Stevay pill uses the new Stevay logo from stevay.com
- The Aequsy pill links to its public archive at aequsy.vercel.app

## [2.1.0] - 2026-12-16

Three changes Joan made to `landing.html` after 2.0.0, ported as they are, and
the landing's background on the post pages.

### Added
- "Rosario, Argentina" in the first line, a link to Google Maps with a small
  map card on hover or focus, from four OpenStreetMap tiles served by the site
- Dotted-underline links from "I left university to mine crypto" to Three
  graphics cards and a phone call, and from "Physical commodity trading is
  what I'm most into right now" to The oldest business in the world

### Changed
- The last line reads "Find me on GitHub, X, LinkedIn, or Email." and fits on
  one line
- Post pages have the landing's dot grid and wash on the page color, held
  still and without the wandering light, instead of plain white

## [2.0.0] - 2026-12-16

Joan replaced the dark, one-screen page with a design he built as a static HTML
file in jdbrain (`career/website-v7/landing.html`) and approved, plus one HTML
draft per post. The site is now a port of those files: a light page in the
Apple system font where each project is a pill with a hover card, a GitHub
contribution graph, the voice orb as his photo with a silver halo, and a
Writing section with five posts.

### Added
- Project pills with hover cards (status, meta, one line, a "Click to open…"
  hint), also shown on keyboard focus
- The contribution graph, read from GitHub GraphQL every 6 hours when
  `GITHUB_TOKEN` is set, and from a committed snapshot until then. Each cell
  shows "N contributions on Mon D" on hover
- `/writing/<slug>` for the five posts, with the layouts from the drafts, and
  `bun run posts:import` to rebuild them from jdbrain
- An intro on the first load of `/`: a splash with the photo, the text rising
  in, and the graph filling left to right. Skipped under reduced motion
- A dot-grid background with a slow pan and a light that wanders
- Open Graph and Twitter metadata for every post, with its first photo

### Changed
- The voice orb keeps the same ElevenLabs agent and voice; only its look and
  labels changed
- The link-preview card is light, with the photo
- Text greys from the design that were under 4.5:1 were darkened to
  `#707074`, and the Live and Client chip colors slightly (see `DESIGN.md`)

### Removed
- three.js, react-three-fiber, the WebGL orb and the wireframe grid
- Tailwind CSS and Geist Mono
- `projects.json` and the facts rows

## [1.1.2] - 2026-12-11

The page put Stevay in the row of projects that didn't make it, next to Clikan
and Aequsy. That stopped being true: Stevay is the studio Joan runs with Franco, and
Catherby, Verelyn, Privé and Flare are its products. Clikan became Flare and
Aequsy was its first product, so they leave that row too. The voice orb's
knowledge base said the same wrong thing and is rewritten to match.

### Changed
- The last project row now lists only DL3ARN and Bloorfy
- Stevay's entry in `projects.json` is active, from 2025, and describes the studio
- `joan-kb.md` tells Stevay as the studio, with Catherby as its main product
  (one paying farm, two more trying it) and the client work for La Cortinería,
  ObraYa and Duamak. Inception Crypto ends in June 2026, here and in `projects.json`
- The LinkedIn link points to `/in/joanduarte`, the handle used everywhere else
- The line under the name says co-founder of Stevay, with Catherby as its main
  product, instead of co-founder of Catherby
- The voice orb's prompt treats Stevay as the current company and no longer lists
  it among the earlier projects. Inception Crypto ends in June 2026 there too

## [1.1.1] - 2026-12-02

Joan looked at the page after the speed work and two things read wrong to him.
Catherby looked underlined and Flare did not: both were, but past projects and
the social links had their underline in `--border`, which is nearly the
background color. And the rows had an em-dash after each name, which he reads
as AI writing. Both were tried in a standalone mockup first and ported once he
approved it.

### Changed
- Every link has the same underline, `--text-tertiary`. Active and past
  projects differ only in the color of the text
- The three rows that used an em-dash are rewritten with commas and periods
- An open-ended project shows `2026` in the date column, not `2026–`

## [1.1.0] - 2026-12-02

Joan said the page felt slow and asked for the repo to be cleaned up. This
release is both.

The text was in the HTML but invisible until all the JavaScript had run.
`motion` writes the entrance's starting state, `opacity: 0`, into the server
markup, so the name and the fact rows waited on hydration, and hydration waited
on about 650 KB of gzipped script. Most of that was not needed to show text:
`home.tsx` imported the orb's placeholder disc from `voice-orb.tsx`, which
statically imports the orb, so three.js, react-three-fiber and the ElevenLabs
client with its WebRTC stack all landed in the page's own bundle.

Measured with Lighthouse (mobile profile: slow 4G, 4x CPU) against
`bun run start` on the same machine. Before is a single run; after is three
runs of the final build, which agreed with each other.

| | Before | After |
|---|---|---|
| Performance score | 42 | 96 |
| First contentful paint | 3.9s | 0.8s |
| Largest contentful paint | 5.3s | 2.7s |
| Total blocking time | 2,900ms | 30 to 80ms |
| First paint, unthrottled | 887ms | about 90ms |
| Script in the HTML, gzipped | about 650 KB | 189 KB |

An intermediate build mounted the orb and the grid at the first idle moment,
which fell in the middle of the entrance. It scored between 66 and 84 with a
largest contentful paint of 4.2s, because three.js was parsing while the text
was still fading in. Waiting for the entrance to finish first is what took it
to 96. The cost is that the orb and the grid appear about a second after the
text rather than with it.

### Changed
- The entrance is a CSS keyframe (`.reveal`, ordered by `--i`) with the same
  timing and curve. `home.tsx` and `facts.tsx` are server components now
- The orb and the grid mount once the entrance has finished and the browser
  is idle, from the new
  `voice-stage.tsx`, behind `React.lazy`. `next/dynamic` was tried first and
  still put the chunks in the HTML as scripts
- `@elevenlabs/client` is fetched on hover, focus or click of the orb, not on
  load
- The orb's noise texture is served from `public/images/perlin-noise.png`
  instead of ElevenLabs' storage bucket, loaded with fiber's `useLoader`
- The grid skips the ripple term while no session is open, about half of its
  per-frame arithmetic, and reads `prefers-reduced-motion` with `matchMedia`

### Removed
- `motion` and `@react-three/drei` (drei was there for one `useTexture` call),
  `motion-provider.tsx`, the `data-reveal` attribute and the `<noscript>` rule
  that existed to undo `opacity: 0` for readers without JavaScript

- `/chess`, at Joan's request: the trainer, `src/lib/chess/`,
  `src/components/chess/`, the chess.com proxy route, the six scripts under
  `scripts/chess/`, the vendored Stockfish build (7 MB in `public/engine/`),
  `chess.js`, the `--chess-*` and `/chess`-only color tokens, the chess step in
  CI and the lint and knip exceptions that existed for the engine. A branch
  removed it in September and was never merged; this is that removal landing.
  Chess as something Joan does is still on the page and in `joan-kb.md`
- `/blog` and its one post, `mdx-components.tsx`, the four MDX packages and the
  MDX wrapper in `next.config.ts`. Nothing on the page linked to it
- `specs/001-premium-home-redesign/`, the spec for the September design that
  002 replaced. It is in git history
- The chess items in `TODOS.md`, and the chess sections of `README.md` and
  `AGENTS.md`

### Verified
- Driven in Chrome against the production build and against `bun dev`: no
  scroll at 1440×900, 1280×720 and 390×844, the orb renders amber in both, the
  grid draws, a click opens a session ("Listening") and a second click ends it. The
  entrance runs as nine staggered animations; under reduced motion there are
  none and the grid is one still frame; with JavaScript off the text, the disc
  and "Talk to me" all show

## [1.0.0] - 2026-11-05

The home page is one screen now. Joan looked at the September design two months
on and said it read like an AI-made portfolio template; he wanted the bareness of
danielgross.com and ben.bolte.cc/about, and worried that the same bareness with
his credentials would read to an investor as "this person can't code". The page
that came out of that conversation keeps three things and nothing else: one
typographic decision (Geist Mono for everything), facts with nouns and links, and
one built thing that works, the voice orb, now 56px above the name with a label
that follows the session. Behind the text, a faint wireframe grid slides and
undulates, and ripples while the orb talks. The reasoning, the throwaway mockup
Joan iterated on in a browser, and what was rejected (a point field, floating
glyphs, a serif, a pill button under the tagline) are in
`specs/002-one-screen-home/`.

### Removed
- Every section of the previous page: hero with the 320px orb and the amber
  aurora, story, the bento of project cards with counting figures, the timeline,
  "How I think", the stack marquee, "Beyond code" with the Messi photo, writing,
  footer. `src/components/sections/` is gone, and with it the motion helpers
  (`aurora`, `kinetic-text`, `magnetic`, `reveal`, `scroll-progress`,
  `spotlight-card`, `stagger`, `timeline-frame`), `src/lib/kb.ts`, the copy-email
  button, `project-link.tsx`, the project logos under `public/logos/`, the two
  Messi images, and the Simple Icons `remotePatterns` entry in `next.config.ts`
- The shadcn components that lost their last caller (`accordion`, `badge`,
  `button`, `card`, `separator`), `src/lib/utils.ts`, `components.json`, and seven
  dependencies knip reported unused: `@base-ui/react`, `class-variance-authority`,
  `clsx`, `lucide-react`, `shadcn`, `tailwind-merge`, `tw-animate-css`. No knip
  exception was added
- Geist Sans and Space Grotesk. `SpaceGrotesk-SemiBold.ttf` is replaced by
  `GeistMono-Regular.ttf` in `src/app/fonts/`, which the Open Graph card reads
  off disk
- The tokens nothing uses any more (`--surface`, `--muted*`, `--spot`,
  `--orb-glow*`, `--border-hover`, `--input`, the shadcn aliases) and the
  keyframes that went with the old sections. `--surface`, `--border-hover`,
  `--muted-foreground`, `--destructive` and the `--chess-*` block stay under a
  comment because `/chess` still uses them; `/chess` leaves in its own pull
  request and nothing on the home page may touch them
- The email address. The orb and the three social links are the contact
- `bio.json`'s `story`, `chess` and `reading` fields; the file is `name` and
  `positioning` now. `joan-kb.md` is where that content lives and the orb reads it

### Added
- `src/components/home.tsx`, `facts.tsx`, `grid-background.tsx`: the page, the
  five dated rows, the grid. Dates derive from `projects.json` (`2026–present`
  → `2026–`, `2020–2026` → `2020–26`, a row with several projects spans them)
- The staggered entrance with `motion`, the package's first use here: opacity
  and an 8px rise, top to bottom, about a second, instant under
  `prefers-reduced-motion` and visible without JavaScript
- `specs/002-one-screen-home/screenshots/` with the three viewports

### Changed
- `voice-orb.tsx` is a 56px `<button>` that reports its status to the page and
  feeds the session's output volume to the grid. The pill, the avatar, the helper
  copy and the shadcn button are gone; the label moved to the page
- The grid is plain three.js rather than react-three-fiber, and React StrictMode
  is off in `next.config.ts`. Under StrictMode's simulated remount, fiber 9.5
  marks the orb's root inactive and force-loses its WebGL context 500ms later
  while the remount reuses that root, so the orb rendered black in `bun dev`.
  Production was never affected. The reason is in a comment next to the setting
- `DESIGN.md` rewritten from scratch; the constitution amended to 1.3.0 (the
  640px/960px measure, the "Not quiet" and "Not centered-everything" items, and
  the Space Grotesk and aurora mentions no longer described the page); README and
  AGENTS updated to the new file layout
- The Open Graph and Twitter cards are the page: name and line in Geist Mono on
  the background color, no photo. Title and description come from `bio.json`

- `/chess`, at Joan's request: the trainer, `src/lib/chess/`,
  `src/components/chess/`, the chess.com proxy route, the six scripts under
  `scripts/chess/`, the vendored Stockfish build (7 MB in `public/engine/`),
  `chess.js`, the `--chess-*` and `/chess`-only color tokens, the chess step in
  CI and the lint and knip exceptions that existed for the engine. A branch
  removed it in September and was never merged; this is that removal landing.
  Chess as something Joan does is still on the page and in `joan-kb.md`
- `/blog` and its one post, `mdx-components.tsx`, the four MDX packages and the
  MDX wrapper in `next.config.ts`. Nothing on the page linked to it
- `specs/001-premium-home-redesign/`, the spec for the September design that
  002 replaced. It is in git history
- The chess items in `TODOS.md`, and the chess sections of `README.md` and
  `AGENTS.md`

### Verified
- `bun run check` and `bun run build` clean. `bun run design:contrast`: foreground
  16.11, text-secondary 7.41, text-tertiary 5.02, primary 11.62, all over 4.5
- No document scroll at 1440×900, 1280×720 and 390×844 in Orca's browser
  (`scrollHeight <= innerHeight` at each), screenshots in the spec folder
- With `prefers-reduced-motion`, the grid region of two screenshots one second
  apart is byte-identical; with motion allowed it is not. With WebGL disabled
  the page renders the same layout with no canvas and the orb falls back to its
  disc
- The orb's label goes idle → "Requesting microphone…" → "Voice unavailable"
  with "Permission denied" in a browser without a microphone. The listening and
  talking states need a real microphone and are Joan's check on the preview
- Links: ten of the eleven return 200 (LinkedIn answers 999 to anything that is
  not a browser). `dl3arn.vercel.app` answered 200 at first and 500 on the
  rebuild of the same day; it is linked because the data says so

## [0.4.3.0] - 2026-11-02

### Changed
- Put Catherby first in the introduction, work and link previews, with its real
  logo and the story of meeting a farmer through client software work.
- Moved Flare and Inception Crypto to past work. The page had still described
  both as active, and mining as the source of funding for current projects.
  Verelyn and Privé remain visible as live products; Catherby is the current focus.
- Updated the voice knowledge and agent prompt to the same account. The prompt
  had still identified Flare as the current company even when its knowledge
  documents said otherwise. Kept the existing voice and conversation settings.
- Corrected the LinkedIn link and set the metadata URL fallback to joanduarte.com.

## [0.4.2.0] - 2026-09-03

### Fixed
- **The book could walk you into checkmate.** Reproduced exactly:
  `1.e4 e5 2.Nf3 Bc5 3.Nxe5 Qh4 4.Bc4?? Qxf2#`. The repertoire's safety net is
  static exchange evaluation, and SEE is blind to mate by construction: it
  prices `...Qxf2#` as "wins a pawn, loses the queen to the recapture", which
  nets zero and reads as perfectly safe. So the book answered a mate threat
  with the developing move that happened to be next in the setup. `consultBook`
  now (a) never recommends a move that allows mate in one, in any of its
  branches — setup step, exception, "free material" capture, getting out of
  check, or rescuing a hanging piece — and (b) treats a mate threat as the
  highest-priority branch after check itself, above free material, above the
  recapture rule and above a hanging piece, because it is the only thing on
  that list that ends the game. Detecting it costs one move generation
  (~0.08ms): chess.js already marks mate in the SAN it generates, so no search
  of its own is needed
- When several moves stop the mate, the one that is also a step of the setup
  wins the tie. Against `4.Ng5` threatening `Qxf7#` that turns "put the rook on
  f8" into "castle" — same defence, and it's the move the plan wanted anyway
- **The recapture rule was never safety-checked.** "They took, take back with
  your least valuable piece" ran on `moveNetValue`, which resolves the exchange
  on the captured square and is blind to what the recapturing piece leaves
  behind. The audit caught it recommending `Nxd4` with the knight pinned to the
  queen by a bishop on g4: -629cp, and a queen. Recaptures now go through
  `moveRisk` like every other candidate
- **The recapture rule never ran in the page at all.** The panel rebuilds the
  position from a FEN, which carries no history, so `consultBook` could not see
  that the opponent had just captured — the whole "te capturó en X, tomá de
  vuelta" branch has been dead in the UI since it was written, and only ever
  fired in the verification scripts, which pass a live game object. The trainer
  already tracked the last move for the board highlight; it now hands it over
- **"Free material" outranked "your queen is hanging".** By design `moveRisk`
  subtracts the threat that already existed, so a move is never blamed for a
  problem it did not create — the right rule for ordering the setup, the wrong
  one for deciding to grab material. The book took a pawn with `Bxe5` while the
  queen hung to `fxg4`, and the safety check passed it, correctly, because the
  queen was already hanging before. New `captureBalance` asks the question that
  actually matters — what does this capture net once they answer, anywhere on
  the board — and both greedy branches (free material, recapture) now fall
  through to the rescue when the answer is negative. **Measured across 2268
  recommendations in played-out games, recommendations that leave material
  hanging went from 29 to 0**

### Changed
- **The engine is the authority now, not the book.** This was the open follow-up
  the post-Italian audit left in `TODOS.md`, taken further than it asked.
  Stockfish runs from move one and names the move in every position; it
  evaluates two per move — the one on the board and the one the setup's move
  would produce — and the difference is what following the plan costs, shown to
  him rather than acted on
- **The plan does not get a vote.** A middle version let the engine take over
  only once the *plan's* move had also been searched, so its cost could be
  compared against a threshold — which handed the panel to the book almost
  always, because the second search lands well after the first and until it does
  there is no cost to compare. The engine's answer was sitting right there,
  unused. Its move is now the recommendation the moment its own search resolves.
  The plan's cost is an annotation that fills in a beat later: it names what the
  setup wanted and how far off it was, so staying inside the repertoire is a
  choice he makes with a number in front of him — `1...e5` over `1...d6` is 30cp
  and also his worst-scoring move in his own 94-game sample, and that is his
  call to make, not the page's
- **The explanation described a different move than the one on screen.** Found
  by driving the actual page: it said "jugá d4" and, underneath, "ésta lo para
  y es la que menos material entrega" — which was about `Cg4`, the move the book
  wanted. Right move, wrong reason under it, which is worse than no reason.
  New `explainMove` derives a short reason for *whatever* move is being shown,
  from the position and nothing else: what it takes, what mate it stops, what it
  threatens, what it saves, whether it develops or castles. Capped at two
  clauses. It returns nothing rather than inventing strategy — Stockfish gives a
  number and no words, and a made-up plan is the failure being fixed
- A related contradiction went with it: `c3` is a step of the Italian and can
  come up long before its turn, so "y es la que pedía el esquema" printed
  directly above "el esquema pedía d3". It now says the honest version — in the
  setup, but further down the order
- Once the setup is finished, its closing paragraph moved out of the per-move
  explanation and under the plan, where it belongs. It was reprinting the same
  eight lines on every move of the middlegame
- **Correct/incorrect is gone.** Nothing is blocked and nothing is called wrong
  on the spot; the move he plays is graded a beat later by the engine in
  win-probability terms (`moveQuality`, already used for the badge next to the
  board). A binary right/wrong against a 3000-elo search marks almost everything
  wrong, which is both false and useless as coaching
- The "Mostrarme la jugada" reveal is gone with it. The recommendation and its
  squares are always visible: this is a coach you consult before playing, not a
  quiz — the fair test is the real game, with the page closed
- `useEngine` takes a list of positions instead of one, which is what makes the
  above possible. It lost its `current` accessor: reading `.current` off a
  memoised object made the React Compiler treat it as a ref and skip optimising
  the whole component, so every caller now uses `get(fen)`
- The tactic branch stopped claiming "material gratis … sin compensación". SEE
  guarantees the capture holds *on that square* and nothing else, and stating it
  with more certainty than that is exactly the error behind `3.Nxe5`
- `useEngine` takes a list of positions instead of one, which is what makes the
  above possible. It lost its `current` accessor: reading `.current` off a
  memoised object made the React Compiler treat it as a ref and skip optimising
  the whole component, so every caller now uses `get(fen)`
- The tactic branch stopped claiming "material gratis … sin compensación". SEE
  guarantees the capture holds *on that square* and nothing else, and stating it
  with more certainty than that is exactly the error behind `3.Nxe5`

### Added
- `scripts/chess/verify-no-forced-mate.ts` — the book is a deterministic
  policy, so "can anyone force mate against someone who follows it?" needs no
  engine and no sampling: try every opponent move, let the book answer, recurse.
  This is the script that found the mate above
- **The audit was grading a move the book never recommended.** `audit-book.ts`
  replayed a `tactic` answer as "the least valuable attacker on that square",
  a proxy from before the answer carried its own `from`/`to`. On the position
  `r1bqk2r/ppp3pp/7n/3QnP2/8/P4N2/P1P2PPP/RNB1KB1R w` the book says `Qxe5+`,
  which hangs nothing; the audit played `Nxe5`, which hangs 600, and then scored
  the book -1148cp for it — the worst finding of the previous run, and not a
  finding at all. It replays `bookMoveOf` now
- `scripts/chess/verify-no-hanging.ts` — the hanging-material figure is the one
  that matters on any book change, and it is a static-exchange number, not an
  engine one. Same playouts the audit uses, seconds instead of an hour, no
  Stockfish binary needed. This is what turned the fix above into a number
- Three mate cases in `verify-book-safety.ts`, including the original line

### Notes
- Full Stockfish audit re-run on the fixed book — 2268 recommendations, 1934 in
  still-open positions, depth 16: median cost **14cp** (was 16), inaccuracy
  **6.2%** (6.5), blunder **1.0%** (1.4), allows mate **0%**, misses a mate
  **0**, leaves material hanging **0.0%** (0.9). Note the old column came from
  the audit *before* the replay bug above was fixed, so the blunder comparison
  is indicative rather than exact; the hanging figure is the solid one, measured
  twice by independent means (0.0% here, 0 of 2268 under `verify-no-hanging.ts`,
  which uses no engine at all)
- The worst survivors are all one of two shapes: a fallback developing move
  (`c3`, `Bd3`, `Bf4`) that misses a pawn break or an `Ng5` shot, or the new
  mate-parry picking the least material-losing defence where Stockfish had a
  much better one. Both are SEE's structural blind spot, both are now caught by
  the engine layer before he sees them, and neither is worth growing the book
  into a variation tree over

## [0.4.1.0] - 2026-08-26

### Fixed
- The trainer showed a prominent "Empezar de nuevo" button the moment the book
  ran out, even mid-game with nothing stopping play from continuing. It read as
  a dead end — "se acabó, reiniciá" — when the actual message right above it was
  "podés seguir moviendo desde acá". That button now only appears once the game
  has genuinely ended (checkmate, stalemate, draw); the small link next to the
  board still resets on purpose any time

## [0.4.0.0] - 2026-08-26

### Added
- A live Stockfish engine (`stockfish-18-lite-single`, ~7MB, no COOP/COEP
  headers needed) running in the browser via a Web Worker, layered on top of the
  existing SEE safety net. It picks up exactly where the fixed book used to say
  "pensá vos" and stop — once the book is exhausted or the opponent deviates, the
  trainer now shows the engine's own best move and evaluation, continuously,
  through the middlegame and endgame instead of going silent. It's a strict
  progressive enhancement: if it fails to load, the trainer works exactly as it
  did before this existed
- A phase indicator (Apertura / Medio juego / Final) on the trainer, independent
  of book status — apertura by move count, final once both queens are off the
  board — so the transition Joan asked to see is visible
- `src/lib/chess/phase.ts`: `gamePhase()`, plus `moveQuality()`/`winPercent()`/
  `accuracy()` implementing Lichess's public win%-based accuracy formula, so a
  move's cost is graded by the change in win probability rather than raw
  centipawns lost — losing 300cp in an equal position and losing 300cp in a
  position already won by a rook aren't the same mistake

### Changed
- White's primary repertoire is now the Italian Game (Giuoco Pianissimo) instead
  of the London System. Unlike the London, it isn't a universal "system" — it only
  applies once Black actually plays `1...e5` — so when they don't, the book falls
  back to the London setup automatically, kept around internally exactly for that:
  a generic, already-audited "develop with sense" plan, not a dedicated answer to
  the Sicilian or French
- The trainer dropped the Practicar/Explorar toggle. It's a single free-play
  sandbox now — both sides always yours, nothing blocked — since the scripted
  opponent mode wasn't adding anything and the toggle machinery it needed is gone
  with it
- Move quality/phase grading aside, the repertoire's own safety mechanics are
  unchanged: `moveRisk`, the "something is already hanging" rescue, the recapture
  rule. One exception was removed as genuinely dead code once written for the
  Italian (`b5` attacking the c4 bishop) — the generic rescue always fires first
  and already finds a safe retreat, so the hand-written one never ran
- Being in check now overrides every other branch in `consultBook`, checked
  immediately rather than as a late fallback. A check that's also resolved by a
  capture used to get framed as "hay material gratis" instead of "te dan jaque" —
  true, but not the point, and worse coaching than naming the actual situation

### Notes
- Re-running the full Stockfish audit after the swap: blunder rate moved from
  0.8% to 1.4% (still ~5× cleaner than his own 7.4%). This is a real, measured,
  and understood trade-off, not a regression to chase down — an open e4/e5
  structure produces sharper middlegame branches than a closed one, even from a
  "plausible" opponent, and SEE's blind spot to forks and deeper tactics shows up
  more often as a result. Full numbers and the follow-up this points to
  (extending live engine commentary to `tactic`/`move` recommendations, not just
  `done`/`out`) are in README.md and TODOS.md

## [0.3.7.0] - 2026-08-22

### Fixed
- Explore mode wouldn't let you pick White's first move against the Indian setup.
  Playing Black means the opponent opens, and that move was auto-played from the
  bot's plan at mount regardless of mode — so exploring started from a position
  with a move on it you never chose, and always the same one. The bot only opens
  in practice mode now, and switching modes before playing anything starts the
  round fresh so Explore hands over the whole board from move one. Switching
  mid-position still keeps the position, which is the reason the toggle exists

## [0.3.5.0] - 2026-08-21

### Fixed
- Being in check ended the round. The book had nothing to say, the trainer turned
  that into the "round over" panel and locked the board, and it read as
  checkmate-start-again. `...Qa4+` against the Indian setup — one of the most
  common checks at this level — hit it every time. The board now only locks when
  the game is genuinely over; the book running out ends the guidance, not the
  position
- The book now answers checks instead of shrugging at them. When no setup move
  resolves the check it plays the reply that loses least, preferring to block
  rather than move the king so castling survives

### Added
- Six check positions in `verify-book-safety.ts`, asserting the book always
  returns a move when in check

### Changed
- The repertoire-adherence metric only counts departures from the *setup*. The
  reactive rules — answering a check, rescuing a piece, recapturing, taking free
  material — are situational, and blocking a check with the bishop instead of the
  knight is not "leaving the repertoire". It was marking a game where he followed
  the scheme perfectly as a deviation

## [0.3.4.0] - 2026-08-21

### Added
- `scripts/chess/audit-book.ts` — plays hundreds of games with the book on one
  side and grades every recommendation against Stockfish. Excludes already-decided
  positions and clamps evals at ±1000, so a position that was mate-in-4 does not
  score the book at -9500 for developing instead of mating

### Fixed
- The book ignored material that was *already* hanging. The safety check only
  stopped it from creating new threats, so against `...g5` attacking the f4 bishop
  it happily answered `c3` — Stockfish put that at -600cp. Rescuing is now its own
  rule, and it searches for the move that leaves the least on the table
- "Take the free material" was never safety-checked. 8.2% of those recommendations
  left something hanging two plies later; now 0.4%, and 0.0% on setup moves
- Ties in exchange evaluation were broken arbitrarily. Two free pawns look
  identical to SEE, so the central one now wins the tie

### Notes
- Measured over 1941 recommendations in still-open positions at depth 16: median
  cost 18cp, blunders 0.8%, allows-mate 0%, hangs material 0.4%. The residual is
  missed opportunities rather than losses — SEE cannot see forks, pins or mate
  without an engine, so the book is sometimes unambitious rather than unsafe

## [0.3.3.0] - 2026-08-21

### Fixed
- The opening book recommended moves that hang pieces. It walked its setup order
  without ever asking whether the move survives the position in front of it, so
  after `1.d4 d6 2.Nf3 e5` it still said `Bf4` — a bishop to a pawn. Every
  candidate move now runs through a safety check, unsafe steps are skipped, and
  the book explains the reordering instead of doing it silently
- A real hole in the Slav line, found by that check: after `...Bf5`, `Nbd2`
  interposes on the queen's defence of d3 and drops the bishop. Added the
  standard answer, `Bxf5`, as an exception
- The `e3` step's text asserted the c1 bishop was already on f4, which stopped
  being true once the safety check could reorder the setup

### Added
- `scripts/chess/verify-book-safety.ts` — five positions where the naive setup
  order hangs material, asserting the book refuses each one

## [0.3.2.0] - 2026-08-21

### Fixed
- The board's squares were not square. The grid declared `gridTemplateColumns`
  but not `gridTemplateRows`, so rows sized to their content and ranks with no
  pieces collapsed to the height of their coordinate label. `aspect-square` on
  the container hid it by keeping the outer box square while the inside was
  uneven, and the legal-move dots rendered as ovals
- Black pieces disappeared into the dark squares. The lightness gap was 0.18,
  which held up zoomed in and failed at the ~50px squares the board actually
  renders at. Every piece-on-square pair now clears 0.25, and the palette moved
  from grey-taupe to warm sand and walnut

## [0.3.1.0] - 2026-08-21

### Added
- Explore mode in the repertoire trainer. Both sides of the board are movable, so
  a question like "what does the book do against ...Qb6?" gets answered by playing
  it rather than waiting for the drill to deal that plan
- Undo, and a move counter showing whose turn it is

### Changed
- Explore mode doesn't block wrong moves, it comments on them. Being stopped from
  playing `e3` before `Bf4` only asserts that the bishop gets stuck behind it;
  playing it and seeing the bishop stuck teaches the same thing better. Practice
  mode still takes wrong moves back
- Switching modes keeps the current position rather than resetting, since
  switching to explore mid-drill is the reason to have it
- Notation inside the book's prose is Spanish now (`Dc1`, `Ag3`, `Ce5`), matching
  the notation the rest of the page and chess.com already show him

## [0.3.0.0] - 2026-08-21

### Added
- `/chess`, a training page built on the public chess.com API, structured as the
  loop it serves: drill the repertoire before playing, sync and review after, then
  work the puzzles those games produce
- Static exchange evaluation in `src/lib/chess/see.ts`, which finds hanging material
  without an engine. It reproduces the Stockfish-derived clock and conversion figures
  exactly (426s median in losses, 88% of losses with half the clock unused, over the
  same 311 rapid games) at ~0.15s per game
- Opening book for the London System and the Indian setup, modelled as an ordered
  setup plus exceptions rather than a variation tree, with recapture and
  tactics-outrank-the-book rules
- Puzzle generation from his own blunders. Two drills — what the opponent could have
  played, and what he could have taken — mixed with positions where nothing is
  hanging, so the answer can't be guessed from the fact that a puzzle was posed
- Rolling scorecard against the 2026 baseline: unused clock in losses, share of won
  positions thrown away, hangs per game, repertoire adherence
- Hand-drawn SVG piece set and a board using the site's own tokens
  (`src/components/chess/pieces.tsx`, `board.tsx`)
- Verification scripts under `scripts/chess/` covering SEE against hand-checked
  positions, both systems against all ten opponent plans, and the full pipeline
  against live data
- Incremental sync. The client holds its last result and sends the newest game it
  has as `?since=`, so only games played since then are analyzed and the merged
  window is scored client-side. A repeat sync with nothing new went from 15-20s on
  the preview deployment to milliseconds; archive months are also fetched in
  parallel rather than one serial round trip each

### Notes
- The repertoire trainer is deliberately a pre-game drill, not a live reference.
  chess.com's fair play policy allows opening books in Daily chess only, not in
  live play, and these are ten-minute games

## [0.2.0.0] - 2026-07-28

### Added
- Stevay and Privé to the work list, the hero bio and the voice agent's knowledge base
- Present-tense paragraph in the hero, so it says what Joan is building now
- `joan-context-v1.md` to the knowledge base upload; it was maintained but never shipped to the agent
- `src/app/og-card.tsx`, shared by `opengraph-image` and `twitter-image`, which were byte-identical files
- Space Grotesk committed to the repo, replacing a version-pinned Google Fonts URL

### Fixed
- Link previews returned 500. The font URL 404'd and the `catch` around it could not
  recover, because Satori requires at least one font
- `NEXT_PUBLIC_SITE_URL` was set in no environment and fell back to a dead preview
  deployment, so `metadataBase` resolved to a URL that returned 307
- The dark overlay behind the name never painted. It positioned with the `inset`
  shorthand, which Satori does not support, collapsing the div to zero size
- Explicit `openGraph.images` overrode the generated card, so shared links previewed a
  bare photo instead
- Collapsed sections kept their links in the tab order while invisible
- Flare's architecture numbers, which disagreed across two knowledge base docs and were
  wrong in both (now 29 tables, 23 Edge Functions, counted against `flare-ios`)
- `upload-kb.sh` could not run. It shelled out to an `elevenlabs` CLI that is not
  installed, and its first step would have pushed local config over the live agent

### Changed
- Metadata image routes dropped `runtime = "edge"` and now prerender as static
- Active badge moved from a hardcoded `emerald-400` to the `primary` token
- Project logos resized from 2000×2000 to 256px: 9.8 MB → 268 KB across six files

## [0.1.0.0] - 2026-04-05

### Added
- Scroll-reveal animations on all content sections using IntersectionObserver
- Copy-to-clipboard email button with mailto: fallback
- Footer component with dynamic copyright year
- DESIGN.md codifying the full design system (oklch palette, typography, spacing, motion)
- Background grain texture and warm gradient animation
- Staggered fade-in-up entrance animations on hero elements
- Scroll-down chevron that fades on scroll
- TODOS.md for tracking deferred work
- ElevenLabs voice agent configuration with hardened security defaults

### Changed
- Migrated entire color system from hex/rgba to oklch color space
- Moved `bg-background` from body to html element to fix CSS stacking context
- Unified voice orb to single instance (was duplicated for mobile/desktop)
- Enlarged voice orb from 48/120px to 80/160px with amber oklch glow
- Replaced JS hover handlers with CSS-only Tailwind hover classes in selected work cards
- Tightened section padding from py-24 to py-16 across all content sections
- Narrowed content max-width from 768px to 640px for better readability
- Rewrote connect section with inline SVG social icons and consistent token usage
- Added border-t dividers between all content sections
- Reduced hero height from 100dvh to 60dvh

### Fixed
- Register `--color-border-hover` in Tailwind @theme inline (hover states were silently broken)
- Fix timezone-dependent date rendering in writing section (off-by-one for UTC- users)
- Remove unused Next.js boilerplate SVGs from public/
