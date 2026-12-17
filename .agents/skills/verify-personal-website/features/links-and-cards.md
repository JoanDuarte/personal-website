# Links and cards

Every project is a pill with its logo. Hovering a pill lifts it and shows a card with the status chip, a meta line, one sentence and a "Click to open…" hint; keyboard focus shows the same card. Hovering a day in the contribution graph shows "N contributions on Mon D". The Writing rows link to `/writing/<slug>`.

## Sub-features

- `links-match-design` verifies the 23 external hrefs, in order, against `landing.html`.
- `logos-load` verifies every pill logo decodes.
- `not-links` verifies Inception Crypto and Jdbrain render as spans (no public page).
- `hover-card` verifies the Catherby card shows Live and its hint, and the pill lifts 2px.
- `dotted-links` verifies the three dotted links in the prose and their hrefs.
- `map-card` verifies hovering "Rosario, Argentina" shows the 240px map card, on top of the next paragraph, with its four tiles, "Rosario, Santa Fe", "Open in Google Maps" and "© OpenStreetMap".
- `map-focus` verifies four Tabs (theme toggle, EN/ES switch, orb, Rosario) open the map card above the next paragraph.
- `focus-card` verifies Tab to Stevay shows its card.
- `contribution-tooltip` verifies the `::after` text of a graph cell on hover.
- `writing-links` verifies the five post links, newest first.

## How to get to it (user POV)

- Hover or Tab through the pills on `/`; hover a cell in Contributions; click a Writing row.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0` and the intro has finished.

- **Hover card.** `orca hover --page <id> --selector 'a.pill[href="https://catherby.app"]'`. The pill's `.tip` has `display: flex` and contains "Live" and "Click to open the site".
- **Map card.** `orca hover --page <id> --selector 'a.loc'`. `a.loc .map` has `display: block` and is 240px wide.
- **Tooltip.** `orca hover --page <id> --selector '.grid > span:last-child i[data-t]'`. `getComputedStyle(el, "::after").content` reads like `"3 contributions on Dec 13"`.
- **Keyboard.** Blur, then `orca keypress --page <id> --key Tab` four times (theme toggle, EN/ES switch, orb, Rosario): the map card shows. Four more (the crypto link, Inception, DL3ARN, Stevay): Stevay is focused and its card shows.
- **Proof.** `verify.mjs drive --state <state.json> --feature links-and-cards` writes `links-and-cards/{hover-card,map-card,contribution-tooltip}.png`. Add `--check-external-links` to fetch every external href (advisory: some sites refuse bots).

## Gotchas

- Cards, the map card included, only show on hover-capable pointers (`@media (hover: hover)`); phone emulation never shows them, by design.
- `:focus-visible` cannot match while the Orca window is in the background, so the focus check is advisory when `document.hasFocus()` is false.
