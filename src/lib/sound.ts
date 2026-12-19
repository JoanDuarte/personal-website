// Soft UI sounds, synthesized with the Web Audio API. Off until the reader
// turns them on with the headphones at the top right; the pick is stored in
// localStorage under "sound" and the layout's script sets data-sound="on" on
// <html> before first paint. The AudioContext is made on the first sound, which
// always comes from a click, so the browser lets it play.

type Kind = "tap" | "open" | "close" | "start" | "end";

// Each sound is a few short sine notes: [frequency in Hz, start in s].
const notes: Record<Kind, [number, number][]> = {
  tap: [[1760, 0]],
  open: [[880, 0], [1320, 0.045]],
  close: [[1320, 0], [880, 0.045]],
  start: [[1047, 0], [1568, 0.08]],
  end: [[1568, 0], [1047, 0.08]],
};

let ctx: AudioContext | null = null;
let call = false;

export const soundOn = () => document.documentElement.dataset.sound === "on";

export function setSound(on: boolean) {
  const root = document.documentElement;
  if (on) root.dataset.sound = "on";
  else delete root.dataset.sound;
  try {
    localStorage.setItem("sound", on ? "on" : "off");
  } catch {
    // Storage is blocked: the pick lasts until the page reloads.
  }
}

// While a call is open the page stays quiet, so no click reaches the
// microphone or plays over Joan's voice.
export const setCall = (live: boolean) => void (call = live);

export function play(kind: Kind) {
  if (!soundOn() || call) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const t0 = ctx.currentTime + 0.01;
  for (const [freq, at] of notes[kind]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = t0 + at;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(kind === "tap" ? 0.035 : 0.045, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "tap" ? 0.05 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }
}
