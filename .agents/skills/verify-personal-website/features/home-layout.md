# Home layout

The landing plays its intro once per visit, when the tab's session starts on it (splash, text rising in, the graph filling left to right), then shows a 600px column with the orb row, three paragraphs, Contributions, two paragraphs, Writing and the contact line, with no horizontal scroll on desktop or a phone.

## Sub-features

- `intro-once` verifies `html.intro` is set right after load and gone (splash hidden, every block at opacity 1) by 3.6s.
- `layout-desktop` verifies the column and the 13 blocks at `1440x900`, and the contact line on one line.
- `layout-phone` verifies no horizontal scroll at `390x844`, with the oldest weeks of the graph hidden so it fits.
- `layout-clean-logs` verifies zero console errors and zero failed same-origin requests.

## How to get to it (user POV)

- Visit `/` on a desktop browser or a phone.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.

- **Intro.** `orca eval --page <id> --expression 'sessionStorage.removeItem("seen")'`, `orca goto --page <id> --url <url>/`, then immediately `orca screenshot --page <id>`. The splash with the photo and "Joan Duarte" is on screen and `document.documentElement.classList.contains("intro")` is `true`.
- **After the intro.** `orca wait --page <id> --fn "!document.documentElement.classList.contains('intro')" --timeout 10000`. The splash has `display: none`, `main.wrap` has 12 children, the headings are "Contributions (N in the last year)" and "Writing (N posts)".
- **Phone.** `orca viewport --page <id> --width 390 --height 844 --scale 3 --mobile`, clear `sessionStorage.seen`, reload, wait for the intro. `document.documentElement.scrollWidth <= clientWidth` and `.graph` does not overflow.
- **Proof.** `verify.mjs drive --state <state.json> --feature home-layout` writes `home-layout/{desktop,phone}-{intro,after-intro}.png`.

## Gotchas

- Lighthouse and axe sample the page during the intro and flag the fading text as low contrast. Measure contrast after the intro, or with `--force-prefers-reduced-motion`.
- The first page load of a tab's session sets `sessionStorage.seen`, and the intro plays only when that load is `/` or `/es`. Coming back from a post, a reload, or the EN/ES switch in the same tab does not replay it, by design. Remove `seen` and reload, or open a new tab, to see it.
- On local `next start`, `/_vercel/insights/script.js` returns 404; `verify.mjs` exempts it on localhost only.
- Reset the viewport (`orca viewport --page <id> --reset`) after phone checks.
