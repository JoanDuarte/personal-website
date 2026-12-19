# Feature Specification: UI sounds

**Created**: 2026-12-19
**Status**: Implemented, stacked on the call bar (PR #57)
**Input**: Joan asked for subtle UI sounds with a headphones toggle in the
top-right controls, next to light/dark and EN/ES, like the one on a personal
site he saw.

## User scenarios

1. **A reader visits for the first time.** The headphones show with a slash
   and the page makes no sound.
2. **A reader turns sounds on.** One tick plays, the headphones lose the
   slash, and the choice is remembered on the next visit and on every page.
3. **A reader with sounds on uses the page.** Links and buttons tick; on a
   phone, opening and closing a card plays a short rising and falling pair;
   starting and ending a call plays a chime. Hover and scroll stay quiet.
4. **A reader is in a call.** Nothing plays until the call ends.

## Requirements

- FR-1: Off by default; nothing plays before the reader turns sounds on.
- FR-2: The pick is stored in `localStorage` under `sound` and applied before
  first paint, so the icon never flips after load.
- FR-3: Sounds are synthesized with the Web Audio API, quiet, under 150ms,
  with no new dependency and no audio files.
- FR-4: No sound on hover, focus or scroll, and none while a call is
  connecting or open.
- FR-5: The toggle matches the theme and language buttons in light and dark,
  and is labeled in English and Spanish.
- FR-6: Without JavaScript the toggle is hidden and the page works as before.

## Additions (same PR)

- FR-7: A very quiet ambient pad plays with the sounds, controlled by the same
  toggle. It is generated (no file, no seam), fades in and out over about
  1.5s, fades out while a call is connecting or open and while the tab is
  hidden, and never starts without a click or key press.
- FR-8: Posts and the 404 use the landing's moving halftone with the same fade
  under the text column, without the project tint.

## Out of scope

- The orb, its silver halo, the halftone and the bottom blur.
- Sounds on posts beyond links and the controls.

## Success criteria

- `bun run check` passes; the verify skill passes.
- Screenshots of the toggle off and on, light and dark, phone and desktop.
- A recording with audio of a few taps with sound on
  (`ui-sounds-phone.mp4`), and one of the pad fading in on the toggle and out
  at call start (`music-phone.mp4`).
- Screenshots of a post, phone and desktop, light and dark.
