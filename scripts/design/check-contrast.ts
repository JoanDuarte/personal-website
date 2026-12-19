import { readFileSync } from "node:fs";
import { join } from "node:path";

// Measures every text/background pair on the page (WCAG 2 contrast, sRGB)
// from the tokens in globals.css :root, in the light and the dark theme
// (`light-dark(#light, #dark)`). Fails under 4.5.
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const root = css.slice(css.indexOf(":root {"), css.indexOf("\n}", css.indexOf(":root {")));
const themes = { light: new Map<string, string>(), dark: new Map<string, string>() };
for (const m of root.matchAll(/--([\w-]+):\s*(?:light-dark\(\s*(#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\s*\)|(#[0-9a-f]{6}))/gi)) {
  themes.light.set(m[1], m[2] ?? m[4]);
  themes.dark.set(m[1], m[3] ?? m[4]);
}
let tokens = themes.light;

function luminance(name: string): number {
  const hex = tokens.get(name);
  if (!hex) throw new Error(`token --${name} not found in :root`);
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const [lo, hi] = [luminance(fg), luminance(bg)].sort((a, b) => a - b);
  return (hi + 0.05) / (lo + 0.05);
}

const pairs: [fg: string, bg: string, use: string][] = [
  ["ink", "page", "pill names, headings, post titles, closing line of a post"],
  ["body", "page", "landing prose"],
  ["muted", "page", "orb hint, Writing subtitles and dates, post date, captions, back link"],
  ["muted", "pill-closed-bg", "closed project pills"],
  ["muted", "surface", "card meta and hint, map card"],
  ["prose", "surface", "card text"],
  ["prose", "page", "post prose"],
  ["ink", "surface", "card title"],
  ["chip-ink", "chip", "Closed and Private chips"],
  ["live", "live-bg", "Live chip"],
  ["client", "client-bg", "Client chip"],
  ["oss", "oss-bg", "Open source chip"],
  ["surface", "ink", "contribution tooltip"],
  ["muted", "surface", "· in my voice, on the call button"],
  ["call-ink", "call", "call bar state"],
  ["call-muted", "call", "call bar timer and hint"],
  ["call-ink", "end", "End button"],
];

let failed = false;
for (const [theme, map] of Object.entries(themes)) {
  tokens = map;
  console.log(`${theme}:`);
  for (const [fg, bg, use] of pairs) {
    const ratio = contrast(fg, bg);
    const ok = ratio >= 4.5;
    if (!ok) failed = true;
    console.log(`  ${`--${fg} on --${bg}`.padEnd(34)} ${ratio.toFixed(2).padStart(6)}  ${ok ? "PASS" : "FAIL"}  ${use}`);
  }
}
console.log(failed ? "\nFAIL: at least one pair is under 4.5" : "\nOK");
process.exit(failed ? 1 : 0);
