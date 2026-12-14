# Voice orb and grid

After the CSS entrance finishes and the browser is idle, the page lazy-mounts the 56px ElevenLabs WebGL voice orb and the fixed wireframe grid behind the text, loads the self-hosted noise texture locally, keeps cross-origin isolation disabled, and transitions the orb label cleanly on click without breaking the layout.

## Sub-features

- `orb-lazy-mount` verifies the 56x56 orb button (`aria-label="Talk to Joan"`) mounts with an inner WebGL `<canvas>` and idle label `Talk to me`.
- `grid-mount` verifies the fixed `aria-hidden` wireframe grid container renders a full-viewport WebGL `<canvas>`.
- `orb-assets-and-isolation` verifies `/images/perlin-noise.png` returns HTTP `200` and `window.crossOriginIsolated === false`.
- `orb-interaction` verifies real pointer hover and click transition the `[aria-live="polite"]` label cleanly out of idle while keeping `scrollHeight <= innerHeight`.

## How to get to it (user POV)

- Load `/` and wait ~1.2 seconds for the entrance animation to finish; the static placeholder disc upgrades into the animated amber orb and the faint wireframe grid appears behind the text.
- Hover or focus the orb button to prefetch `@elevenlabs/client`.
- Click the orb button to start a voice session (or see `Voice unavailable` with a single-line detail when microphone access is unavailable); click again while open to end the session.

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.
- The pinned tab is loaded at `1440x900` in a WebGL-capable browser.

- **Wait for lazy mount.** Reload `/` and wait for the interactive orb button: `orca wait --page <id> --selector 'button[aria-label="Talk to Joan"]' --timeout 10000 --json`. The button measures `56x56`, contains a `<canvas>`, the grid container contains a viewport-sized `<canvas>`, `[aria-live="polite"]` reads `Talk to me`, and `window.crossOriginIsolated` is `false`.
- **Verify local texture and idle console.** Run `orca network --page <id> --limit 100 --json` and `orca console --page <id> --limit 100 --json`. `/images/perlin-noise.png` returns HTTP `200` and console errors are `0`.
- **Hover and click the orb.** Run `orca hover --page <id> --selector 'button[aria-label="Talk to Joan"]' --json` followed by `orca click --page <id> --selector 'button[aria-label="Talk to Joan"]' --json`. The `[aria-live="polite"]` label transitions from `Talk to me` to `Requesting microphone…`, `Listening`, `Joan is talking`, or `Voice unavailable`, and `scrollHeight <= innerHeight` remains `true`.
- **End open session.** If the button label becomes `End the conversation`, click it once more to return the orb cleanly to `Talk to me`.
- **Proof.** Run `node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state <state.json> --feature voice-orb-and-grid`. `voice-orb-and-grid/{before-click,after-click}.{png,aria.txt}` capture both pre-click and post-click states.

## Gotchas

- While `useLoader` fetches `/images/perlin-noise.png`, React Suspense keeps `button[aria-label="Talk to Joan"]` hidden (`display: none`, bounding box `0x0`) and renders `OrbSkeleton` instead. Wait until the button's `getBoundingClientRect()` reaches `56x56` plus ~700ms for the shader's `uOpacity` fade-in before asserting geometry or taking screenshots.
- In an automated browser without a granted microphone, clicking the orb transitions through `Requesting microphone…` to `Voice unavailable` (permission denied). That proves the error state and layout budget, not a live ElevenLabs audio conversation. Verify live microphone audio manually on a preview URL when changing ElevenLabs session code or agent config.
- Never add COOP/COEP headers (`Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy`): they break the ElevenLabs WebRTC voice orb.
- In `bun run dev`, React StrictMode must stay `false` in `next.config.ts` or `@react-three/fiber` 9.5 loses the orb's WebGL context and renders a black circle. Run with `--mode dev` and visually inspect `before-click.png` after any Next.js or fiber upgrade.
