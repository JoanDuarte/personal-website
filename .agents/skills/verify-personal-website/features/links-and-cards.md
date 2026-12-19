# Links and cards

Every project is a pill with its logo. Hovering a pill lifts it and shows a card with the status chip, a meta line, one sentence and a "Click to open…" hint; keyboard focus shows the same card. Hovering a day in the contribution graph shows "N contributions on Mon D". The Writing rows link to `/writing/<slug>`.

## Sub-features

- `links-match-design` verifies the 23 external hrefs, in order, against `landing.html`.
- `logos-load` verifies every pill logo decodes.
- `not-links` verifies Inception Crypto and Jdbrain render as spans (no public page).
- `hover-card` verifies the Catherby card shows Live and its hint, and the pill lifts 2px.
- `dotted-links` verifies the three dotted links in the prose and their hrefs.
- `map-card` verifies hovering "Rosario, Argentina" shows the 240px map card, on top of the next paragraph, with its four tiles, "Rosario, Santa Fe", "Open in Google Maps" and "© OpenStreetMap".
- `map-focus` verifies five Tabs (sound toggle, theme toggle, EN/ES switch, orb, Rosario) open the map card above the next paragraph.
- `focus-card` verifies Tab to Stevay shows its card.
- `contribution-tooltip` verifies the `::after` text of a graph cell on hover.
- `writing-links` verifies the five post links, newest first.

## How to get to it (user POV)

- Hover or Tab through the pills on `/`; hover a cell in Contributions; click a Writing row.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0` and the intro has finished.

- **Hover card.** `orca hover --page <id> --selector 'a.pill[href^="https://catherby.app"]'`. The pill's `.tip` has `display: flex` and contains "Live" and "Click to open the site".
- **Map card.** `orca hover --page <id> --selector 'a.loc'`. `a.loc .map` has `display: block` and is 240px wide.
- **Tooltip.** `orca hover --page <id> --selector '.grid > span:last-child i[data-t]'`. `getComputedStyle(el, "::after").content` reads like `"3 contributions on Dec 13"`.
- **Keyboard.** Blur, then `orca keypress --page <id> --key Tab` five times (sound toggle, theme toggle, EN/ES switch, orb, Rosario): the map card shows. Four more (the crypto link, Inception, DL3ARN, Stevay): Stevay is focused and its card shows.
- **Taps on phones.** `scripts/touch-cards.mjs <baseUrl> <outDir>` (Playwright, Chromium and WebKit, iPhone SE and iPhone 15 Pro Max) taps a pill (card opens, no navigation), another pill (cards switch), the page margin (card closes), Escape, the pill again and the open card (one navigation each), a pill without a card, the Inception span, every card on the landing (inside the viewport, no sideways scroll), and the map card on a post in English and Spanish. It also hovers and clicks a pill on desktop. Setup is in the script's header.
- **Proof.** `verify.mjs drive --state <state.json> --feature links-and-cards` writes `links-and-cards/{hover-card,map-card,contribution-tooltip}.png`. Add `--check-external-links` to fetch every external href (advisory: some sites refuse bots).

## Gotchas

- Hover shows cards only on hover-capable pointers (`@media (hover: hover)`). On touch screens `src/components/card-taps.tsx` adds `.open` on the first tap; `orca click` sends a mouse click, so it navigates and never shows a card. Use `touch-cards.mjs` (above) for taps.
- `:focus-visible` cannot match while the Orca window is in the background, so the focus check is advisory when `document.hasFocus()` is false.
