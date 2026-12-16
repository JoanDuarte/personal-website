# Voice orb

The orb row is one button: Joan's photo with a silver halo that breathes (it never rotates), "Talk to me" and "Tap to ask me anything, in my own voice". Clicking starts the ElevenLabs agent over WebRTC; clicking again ends it.

## Sub-features

- `orb-idle` verifies the idle labels and that the halo's only animation is `soft`.
- `orb-click` verifies a click moves the label to Connecting…, Listening, Joan is talking, or Voice unavailable.

## How to get to it (user POV)

- Click or tap the photo at the top of `/`.

## Driving it with orca browser

Preconditions:

- The intro has finished.

- **Idle.** Read `button.orb-row .t1` and `.t2`, and `getComputedStyle(button.orb-row .halo).animationName`, which is `soft`.
- **Click.** `orca click --page <id> --selector button.orb-row`, wait 4s, read `.t1`. Without a granted microphone it stays on "Connecting…" (permission prompt) or shows "Voice unavailable".
- **Proof.** `verify.mjs drive --state <state.json> --feature voice-orb` writes `voice-orb/{idle,after-click}.png`.

## Gotchas

- A real conversation needs a microphone and a person. Report "Listening" and "Joan is talking" as not verified unless someone spoke to it.
