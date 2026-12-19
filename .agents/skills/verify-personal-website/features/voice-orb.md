# Voice orb

The header is Joan's photo with a silver halo that breathes (it never rotates) and his name. Under it, a button reads "Talk to me · in my voice" ("Hablá conmigo · con mi voz"). Clicking it starts the ElevenLabs agent over WebRTC, and the call shows in a dark bar fixed to the bottom of the screen: a small photo, the state (Connecting…, Listening, Joan is speaking) and a timer, a waveform of Joan's voice (it rests while he listens: over WebRTC the SDK has no microphone analyser), and End. Errors (microphone blocked, no microphone, busy, failed) show as one short line in the bar with Close.

## Sub-features

- `orb-idle` verifies the name, the button label, no bar, and that the halo's only animation is `soft`.
- `orb-click` verifies a click opens the bar on `document.body`, fixed, at z-index 45 (above the bottom blur), and that End or Close removes it.

## How to get to it (user POV)

- Click or tap "Talk to me" under the photo at the top of `/`.

## Driving it with orca browser

Preconditions:

- The intro has finished.

- **Idle.** Read `.orb-row .name`, `button.talk-btn` text, `.callbar` (absent), and `getComputedStyle(.orb .halo).animationName`, which is `soft`.
- **Click.** `orca click --page <id> --selector button.talk-btn`, wait 4s, read `.callbar .s1`. Without a granted microphone it stays on "Connecting…" or shows "Microphone blocked. Allow it to talk."
- **Proof.** `verify.mjs drive --state <state.json> --feature voice-orb` writes `voice-orb/{idle,after-click}.png`.

## Gotchas

- A real conversation needs a microphone and a person. Report "Listening" and "Joan is speaking" as not verified unless someone spoke to it. Chrome with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` reaches Listening with a synthetic microphone.
