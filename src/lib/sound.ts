// Soft UI sounds and a quiet ambient pad, synthesized with the Web Audio API.
// Off until the reader turns them on with the headphones at the top right; the
// pick is stored in localStorage under "sound" and the layout's script sets
// data-sound="on" on <html> before first paint. The AudioContext is only made
// inside a click or key press, so the browser lets it play.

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
let music: GainNode | null = null;
let rest = 0;

// The pad: five voices that glide between Dmaj9 and Bm9 every 14s, each a sine
// and a slightly detuned triangle, under a lowpass whose cutoff drifts on a
// 20s cycle. It is made, not looped, so it has no seam.
const chords = [
  [146.83, 220, 329.63, 369.99, 554.37],
  [123.47, 185, 293.66, 440, 554.37],
];
const MUSIC = 0.05;

function pad(c: AudioContext) {
  const out = c.createGain();
  out.gain.value = 0;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.Q.value = 0.3;
  const lfo = c.createOscillator();
  const depth = c.createGain();
  lfo.frequency.value = 0.05;
  depth.gain.value = 350;
  lfo.connect(depth).connect(filter.frequency);
  lfo.start();
  filter.connect(out).connect(c.destination);
  const oscs = chords[0].flatMap((freq) =>
    (["sine", "triangle"] as const).map((type, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      osc.detune.value = i ? 5 : -5;
      gain.gain.value = i ? 0.05 : 0.1;
      osc.connect(gain).connect(filter);
      osc.start();
      return osc;
    }),
  );
  let at = 0;
  setInterval(() => {
    at ^= 1;
    oscs.forEach((osc, i) => osc.frequency.setTargetAtTime(chords[at][i >> 1], c.currentTime, 2.5));
  }, 14000);
  return out;
}

// Brings the pad to where it should be: up while sounds are on, down while a
// call is open, the tab is hidden, or sounds are off. Fades take about 1.5s;
// once faded out, the context is suspended until the next sound. From a click
// or key press (gesture), it may make the AudioContext; otherwise it only
// changes one that exists.
export function updateMusic(gesture = false) {
  const want = soundOn() && !call && !document.hidden;
  if (!ctx && !(want && gesture)) return;
  ctx ??= new AudioContext();
  music ??= pad(ctx);
  clearTimeout(rest);
  if (want) void ctx.resume();
  else rest = window.setTimeout(() => void ctx?.suspend(), 2500);
  music.gain.setTargetAtTime(want ? MUSIC : 0, ctx.currentTime, 0.4);
}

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

// While a call is open the page stays quiet and the pad fades out, so nothing
// reaches the microphone or plays over Joan's voice.
export function setCall(live: boolean) {
  call = live;
  updateMusic();
}

export function play(kind: Kind) {
  if (!soundOn() || call) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  updateMusic();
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
