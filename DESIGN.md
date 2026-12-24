# Design System — joanduarte.com

A light page in the Apple system font: a few paragraphs in Joan's voice where
every project is a small pill with its logo, a GitHub contribution graph, a
list of posts, and the voice orb at the top as Joan's photo with a silver halo.
Behind it, a halftone of grey dots whose soft blobs drift across the page and
take a project's color when you point at it.

## Where it comes from

In December 2026 Joan replaced the dark, monospace, one-screen page with a
design he built and approved as a static HTML file:
`jdbrain/career/website-v7/landing.html` (the landing) and
`jdbrain/career/website-v7/post-drafts/*.html` (one per post). Those files are
the spec. The site ports them as they are; the only intended differences are
listed under **Deviations**. The "Play" bar at the top of `landing.html` is a
demo control and is not ported: the intro plays once on load instead. Of the
three backgrounds in that file, Joan first picked `bb` (dots with the
wandering light); in December 2026 he replaced it on the landing with the
halftone under **Background**.

## Color

The palette is the design's hex values. Every text color sits in `:root` in
`src/app/globals.css` as a token, and `bun run design:contrast` measures each
text/background pair the page uses against 4.5:1. Decorative colors
(borders, cell levels, the dots, shadows) are written inline as hex, with
`#rrggbbaa` where the design had `rgba()`.

| Token | Value | Job |
|---|---|---|
| `--page` | `#fbfbfd` | landing and post background, pill background |
| `--surface` | `#ffffff` | hover cards, the map card |
| `--graph` | `#f5f5f7` | contribution graph card |
| `--ink` | `#1d1d1f` | pill names, headings, post titles, closing line of a post |
| `--body` | `#6e6e73` | landing prose |
| `--prose` | `#424245` | post prose, card text |
| `--muted` | `#707074` | orb hint, post subtitles and dates, captions, card meta and hint, closed pills |
| `--call`, `--call-ink`, `--call-muted`, `--end` | `#1d1d1f`, white, `#a1a1a6`, `#d70015` | the call bar (dark: `#2c2c2e` and `#aeaeb2`) |
| chips | see `:root` | Live (green), Closed and Private (grey), Client (blue), Open source (purple) |

### Dark

The page has a dark theme, from a toggle at the top right of every page
(a moon in light, a sun in dark). The page always starts light, whatever the
system's setting; it is dark only when the reader picks dark. The pick is stored in `localStorage` under `theme` and an inline
script in the layout sets `data-theme` on `<html>` before first paint, so the
page never shows the other theme first. Without JavaScript the toggle is
hidden and the page is light. Every token is
`light-dark(<light>, <dark>)`; light keeps the design's values. Dark is
Apple's dark greys, with the same blues for the contribution levels in
reverse order (busiest day brightest). The map tiles and the photos are
shown as they are. `bun run design:contrast` measures every pair in both
themes.

| Token | Dark |
|---|---|
| `--page` | `#111113` |
| `--surface` | `#1c1c1e` |
| `--graph` | `#1a1a1c` |
| `--ink` | `#f5f5f7` |
| `--body` | `#a1a1a6` |
| `--prose` | `#d2d2d7` |
| `--muted` | `#8e8e93` |

### Deviations

The design's lightest greys fail WCAG AA on the light surfaces they sit on, so
they were darkened to the least that passes:

- `#86868b`, `#a1a1a6` and `#8e8e93` (orb hint, Writing subtitles and dates,
  the contribution count, closed pills, card meta and hint, post dates and
  captions, the Closed chip) became `--muted` `#707074`, which passes on
  `#f7f7f8`, the closed pill background and the darkest of those surfaces.
- The Live chip text went from `#1f8a4c` to `#1c8046`, and the Client chip text
  from `#3d6fd6` to `#3b6bcf`.

One deviation is not about color: `landing.html` shows the pill and map cards
only on hover, and the site also shows them on the first tap on touch screens
(see **Landing**).

## Typography

`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display",
"Helvetica Neue", sans-serif`, letter-spacing `-0.01em`. No web font is
downloaded. Landing prose is 17px with line-height 1.85; post prose 17px with
1.75. Section headings 15px semibold. Pills 15.5px.

## Landing

One column, 600px wide, padding `56px 48px 64px` (`40px 20px 48px` under
680px). Top to bottom: the orb row, three paragraphs, Contributions, two
paragraphs, Writing, and the contact paragraph.

- **Pills** (`src/components/pill.tsx`): logo, name, and a green dot when the
  project is live. Closed projects are grey with a desaturated logo. Hovering
  lifts the pill 2px and shows its card: name, a status chip, a meta line, one
  sentence, and a "Click to open…" hint. Cards also open on keyboard focus.
  On touch screens the first tap shows the card and a second tap, on the pill
  or the card, opens the link; a tap elsewhere or Escape closes it. There the
  hint reads "Tap again to open" ("Tocá de nuevo para abrir"). The cards of
  the open source projects Joan contributes to say only what the project is,
  with its Y Combinator batch if it has one, and link to his merged pull
  requests. Their hint says so, on touch screens too. Orca's card also says
  Joan runs his agents there, and both mentions of Orca show it. The card
  slides sideways to stay 12px inside the screen
  (`src/components/card-taps.tsx`). Inception Crypto and Jdbrain have no
  public page, so they are not links.
- **Dotted links**: three phrases in the prose are links with a dotted grey
  underline that turns ink on hover: "Rosario, Argentina" (Google Maps, new
  tab), "I left university to mine crypto" (`/writing/three-graphics-cards`)
  and "Physical commodity trading is what I'm most into right now"
  (`/writing/vaca-muerta-build`). Hovering or focusing "Rosario, Argentina"
  shows a 240px card: a static map of the area made of four self-hosted
  OpenStreetMap zoom-6 tiles (`public/images/map-6-*.png`, placed by
  `src/lib/places.ts`) with a red dot on Rosario, "Rosario, Santa Fe", "Open in Google Maps ↗" and "© OpenStreetMap".
  The card's greys use `--muted`, like the pill cards. On touch screens it
  opens like a pill card: the first tap shows the map, a second opens Maps.
- **Contributions**: the last year from GitHub, one cell per day, colored by
  GitHub's own contribution level. The heading carries the year's total in
  parentheses, "Contributions (6,359 in the last year)", the count in regular
  weight and `--muted`. Hovering a cell shows "N contributions on
  Mon D". Under 680px the oldest 13 weeks are hidden, under 480px the oldest
  27, so the graph never scrolls sideways.
- **Writing**: the heading carries the post count the same way, "Writing (5
  posts)". One row per post, newest first, with the title, the subtitle
  from the design, and the month. Hovering indents the row 6px and underlines
  the title.

## The orb

`src/components/voice-orb.tsx`. A 76px circle with Joan's photo, a silver
halo behind it, and two lines of text, all one button: "Talk to me" and "Tap
to ask me anything, in my own voice". The halo does not rotate; it only
breathes (`soft`, 5s). It runs the existing ElevenLabs agent (Joan's cloned
voice) over WebRTC, and the client library is fetched on hover or focus.
During a call the second line reads "Tap to end the conversation", and a tap
on the row ends it. In December 2026 Joan tried a separate "Talk to me · in
my voice" pill under the photo and went back to the row.

The call lives in a bar fixed to the bottom of the screen, like a call on an
iPhone: dark glass (`--call` at 90% with a 16px backdrop blur) in both
themes, 420px wide at most, above the bottom blur and under the intro splash.
It slides up when the call starts and the page keeps scrolling behind it,
with 120px more room at the end so the last line is never under it. In it: a
40px photo, the state and the time since the agent answered, a waveform of
14 bars, and End in `--end`. While Joan speaks the bars follow his voice,
from the SDK's frequency data; while he listens they rest, because over
WebRTC the SDK has no analyser for the microphone. Under reduced motion they
hold still.

| State | Bar first line | Bar second line | Orb |
|---|---|---|---|
| idle | (no bar) | | halo breathing |
| connecting | Connecting… | Allow the microphone | |
| listening | Listening | 0:12 | two rings ripple out |
| talking | Joan is speaking | 0:12 | brighter halo, photo pulses |
| error | Microphone blocked. Allow it to talk. / This browser has no microphone access. / Joan's voice is busy. Try again soon. / The call could not start. / The call dropped. | | |

In the error state End becomes Close.

## Background

Every page's background is a halftone, from a standalone WebGL mockup Joan
approved after seeing a personal site built with Paper Shaders: a grid of
dots every 5px, turned 15°, whose size follows a slow, domain-warped noise
field, so soft blobs drift and change shape and the light areas have almost
no dots. The fragment shader is the mockup's, run on Paper Shaders'
`ShaderMount` (`@paper-design/shaders` and `@paper-design/shaders-react`,
pinned at 0.0.84) in `src/components/backdrop.tsx`; Paper's own halftone
shader works on an image and has no moving field. The canvas is fixed behind
the page, renders at most 1920×1200 pixels, and pauses offscreen and in a
hidden tab.

- **Paper and ink**: the page color shows through. The ink is a cool grey,
  `rgb(70%, 72%, 76%)` in light and `rgb(36%, 37%, 40%)` in dark, with a
  light wash of the same color where the dots are biggest.
- **Readability**: under the 600px text column the layer fades to about 45%,
  with 120px ramps on each side; the margins are at full strength. Under
  680px wide, where the text is the whole width, the layer is at 80%.
- **Project tint**: pointing at a project's pill, focusing it, or the first
  tap on a phone eases the ink to that project's color over about a second,
  and back to grey when the pointer leaves. The colors come from each logo
  and sit in a list keyed by logo file in `backdrop.tsx`: Catherby `#2f9e6e`,
  Flare `#fb8002`, Stevay `#6b74ff`, Duamak `#c9a46b`, Inception Crypto
  `#4b79ed`, DL3ARN `#cca054`, Verelyn `#3550ee`, Privé `#2f8f80`, Aequsy
  `#f0b400`, La Cortinería `#b07ad6`, ObraYa `#f5ab00`, jdbrain `#7e55d3`,
  Strands Agents `#01cb60`. Pills without a brand
  color keep the grey.
  The tint is the landing's only: post pages and the 404 have the same
  halftone, with the same fade under the text column, in grey.
- Without WebGL the page is on its plain page color.

Until December 2026, post pages and the 404 had the earlier grey dots every
22px, held still; Joan asked for the landing's halftone there too.

## Bottom blur

A progressive blur along the bottom of the screen, built like catherby.app's
(`src/components/bottom-blur.tsx`): four stacked `backdrop-filter` layers of
1, 3, 6 and 10px, each masked lower, the last one tinted with 35% of the page
color. It is 96px tall, 140px under 760px wide, and takes no pointer. It
shows from the top of the page and fades out within 120px of the end, so the
last line is never under it, and while a project card or the map card is
open. Where `backdrop-filter` is missing, the last layer becomes an 80% fade
of the page color.

## Sound

Soft UI sounds and a quiet ambient pad, off until the reader turns them on with the headphones at the
top right of every page, left of the theme toggle (`src/lib/sound.ts`). The
icon is headphones with a slash while off and plain headphones while on;
`aria-label` is "Sounds" or "Sonidos" with `aria-pressed`. The pick is stored
in `localStorage` under `sound`, and the layout's script sets `data-sound` on
`<html>` before first paint, as with the theme. Without JavaScript the toggle
is hidden and the page is quiet.

Every sound is one or two short sine notes made with the Web Audio API, with
peaks near -27 dBFS, and no files are loaded. A click on a link or button is
one 1760 Hz tick of 50ms. On a phone, the first tap on a pill or place
opens its card with a rising 880 to 1320 Hz pair, and a tap elsewhere or
Escape closes it with the same pair falling; a touch that starts a scroll
closes the card without a sound. Starting a call plays a rising C6 to G6, and
ending it plays the same falling once the session is closed. While a call is
connecting or open, the page plays nothing else, so no sound reaches the
microphone or plays over Joan's voice. Hover, focus and scroll never make a
sound.

The pad is made in the browser too, so it has no file and no seam: five
voices, each a sine and a triangle detuned 5 cents apart, gliding every 14s
between Dmaj9 and Bm9 under a lowpass whose cutoff drifts around 900 Hz on a
20s cycle, at about -40 dBFS. It fades in over about 1.5s when sounds are
turned on and fades out the same way when they are turned off, while a call is
connecting or open, and while the tab is hidden; once faded out the
AudioContext is suspended. When sounds were left on from an earlier visit,
the pad starts on the first click or key press, since browsers only let audio
start from one.

## Motion

- **The intro**, once per visit, when the visit starts on `/` or `/es`: a
  white splash with the photo in a silver ring and "Joan Duarte" under it,
  which shrinks and fades by 1.8s. Then each block of the landing rises 14px
  out of a 6px blur, 90ms apart from 1.45s, and the contribution cells pop in
  column by column from left to right, 18ms apart from 2.1s. An inline script
  in the layout adds the `intro` class to `<html>` before first paint and
  removes it at 3.6s. The first page load of a tab's session marks the visit
  in `sessionStorage`, so coming back from a post, a reload, or the EN/ES
  switch does not replay it; a new tab or a new browser session does. Without
  JavaScript the page is simply there.
- **Between pages**, a 0.2s cross-fade through the View Transitions API:
  React's `<ViewTransition>` in the layout for links inside the site,
  `@view-transition` for full loads such as the EN/ES switch. "← Joan Duarte"
  on a post goes back in history when the tab came from the landing, so the
  landing returns where the reader left it, with the same cross-fade. The
  browser's back and forward swap pages at once and restore the scroll.
  Browsers without the API change pages without one.
- Pills lift on hover, cards fade in over 0.22s, Writing rows slide 6px.
- The halftone drifts; the orb halo breathes.
- Under `prefers-reduced-motion` nothing animates, there is no splash, the
  halftone is one still frame and a project tints it at once, and pages change
  without a cross-fade.

## Posts

`/writing/<slug>`, one per file in `jdbrain/writing/*.md`. The layouts come
from the drafts and are imported, not retyped: `bun run posts:import` reads
the frontmatter (title, date, summary), the draft's body and date line, and
the subtitle from the Writing list in `landing.html`, resizes each photo with
`sips` to at most 1200px into `public/writing/<slug>/`, and writes
`src/data/posts.json`. Photo layouts: `.big` (one photo, centered, at most
340px tall), `.g2` (two columns), `.row3` (three portrait cells), `.mosaic`
(three columns with tall and wide cells). Captions are centered. The last
paragraph of a post can be a `.quote`. `messi-trophy-press.jpg` is a press
photo and is never imported.

The posts link what they name, in the landing's dotted style. The first
mention in the body text of a product, company, event, book or person with a
public page opens it in a new tab, and the first mention of a place (Rosario,
Buenos Aires, Neuquén, Vaca Muerta, the Monumento a la Bandera) is the
landing's map card, centered on that place. Photo captions are never linked,
and everyday or household names (YouTube, ChatGPT, Mercado Libre, Ethereum,
Bitcoin, Messi, FC Barcelona, Formula 1) stay plain text. The list lives in
`src/lib/mentions.ts` and is applied when the page renders, so `posts:import`
does not undo it, and the words of the post stay as they are. Each map card
is four OpenStreetMap zoom-6 tiles served by the site, placed by
`src/lib/places.ts`.

## Spanish

English is the default and keeps its URLs. Every page also exists in
Spanish under `/es` (`/es`, `/es/writing/<slug>`), with `<html lang="es">`,
a canonical of its own and `hreflang` alternates for `en`, `es` and
`x-default` (English). Next to the theme toggle, a plain link reads "ES" on
English pages and "EN" on Spanish ones and opens the same page in the other
language. Clicking it sets a `lang` cookie for a year; with `lang=es` the plain URLs
redirect to Spanish, so the pick
sticks. A `/es` link always opens in Spanish. Without the cookie nothing
redirects, and the browser's language is never read.

The Spanish is Joan's voice: Rioplatense, with vos, short and plain, written
as he would say it rather than translated word for word. The landing text
and pill cards are in `src/app/[lang]/page.tsx`, the UI strings in
`src/lib/i18n.ts`, and the posts in `src/data/posts-es.ts`, which swaps the
text of each paragraph and the alt text of each photo of the English HTML,
so the layout and photos are the same. The links and places use the same
table as English. The voice agent keeps speaking as it does in English, and
the Open Graph card stays in English.

## Metadata

Title "Joan Mateo Duarte Politi" on the landing, "<post> · Joan Duarte" on
posts. The Open Graph and Twitter card (`src/app/og-card.tsx`) is the photo
in its silver ring, "Joan Duarte" and the line from `bio.json`, in Satori's
bundled Noto Sans. A post shares its first photo, or the card when it has
none.

## What this site is not

- Not monospace. Dark is the reader's choice, not the default look.
- Not a place for em-dashes. En dashes stay in year ranges.
- Not hiding anything behind JavaScript: the text, links and graph are in
  the server HTML.
