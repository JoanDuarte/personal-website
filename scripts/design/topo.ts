// Writes public/images/topo.svg, the contour lines of the background: a
// smooth field made of a few periodic waves, so the tile repeats without a
// seam, traced with marching squares. Rerun with `bun run scripts/design/topo.ts`.
const T = 960; // tile size in px
const STEP = 6; // sampling step in px
const LEVELS = 14;
const N = T / STEP;

// A fixed seed, so a rerun writes the same file.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const waves = Array.from({ length: 9 }, () => {
  let kx = 0, ky = 0;
  while (kx === 0 && ky === 0) [kx, ky] = [Math.round(rand() * 6 - 3), Math.round(rand() * 6 - 3)];
  return { kx, ky, a: 1 / Math.hypot(kx, ky), p: rand() * Math.PI * 2 };
});
const f = (x: number, y: number) =>
  waves.reduce((s, w) => s + w.a * Math.sin((2 * Math.PI * (w.kx * x + w.ky * y)) / T + w.p), 0);

const v: number[][] = [];
for (let j = 0; j <= N; j++) {
  v.push([]);
  for (let i = 0; i <= N; i++) v[j].push(f(i * STEP, j * STEP));
}
const flat = v.flat();
const lo = Math.min(...flat), hi = Math.max(...flat);

const key = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const paths: string[] = [];

for (let l = 1; l <= LEVELS; l++) {
  const z = lo + ((hi - lo) * l) / (LEVELS + 1);
  const segs: [number, number][][] = [];
  const at = (i0: number, j0: number, i1: number, j1: number): [number, number] => {
    const a = v[j0][i0], b = v[j1][i1], t = (z - a) / (b - a);
    return [(i0 + (i1 - i0) * t) * STEP, (j0 + (j1 - j0) * t) * STEP];
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const c = (v[j][i] > z ? 8 : 0) | (v[j][i + 1] > z ? 4 : 0) | (v[j + 1][i + 1] > z ? 2 : 0) | (v[j + 1][i] > z ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const top = () => at(i, j, i + 1, j), right = () => at(i + 1, j, i + 1, j + 1);
      const bottom = () => at(i, j + 1, i + 1, j + 1), left = () => at(i, j, i, j + 1);
      const table: Record<number, (() => [number, number])[][]> = {
        1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]],
        5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]], 8: [[left, top]],
        9: [[top, bottom]], 10: [[left, bottom], [top, right]], 11: [[top, right]], 12: [[left, right]],
        13: [[bottom, right]], 14: [[left, bottom]],
      };
      for (const [a, b] of table[c]) segs.push([a(), b()]);
    }

  // Join the segments into polylines by their shared ends.
  const ends = new Map<string, number[]>();
  segs.forEach((s, n) => s.forEach((p) => ends.set(key(p), [...(ends.get(key(p)) ?? []), n])));
  const used = new Set<number>();
  for (let n = 0; n < segs.length; n++) {
    if (used.has(n)) continue;
    used.add(n);
    const line = [...segs[n]];
    for (const grow of [true, false]) {
      for (;;) {
        const tip = grow ? line[line.length - 1] : line[0];
        const next = (ends.get(key(tip)) ?? []).find((m) => !used.has(m));
        if (next === undefined) break;
        used.add(next);
        const [a, b] = segs[next];
        const p = key(a) === key(tip) ? b : a;
        if (grow) line.push(p);
        else line.unshift(p);
      }
    }
    paths.push("M" + line.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join("L"));
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}"><path d="${paths.join("")}" fill="none" stroke="#000" stroke-width="1"/></svg>\n`;
await Bun.write(new URL("../../public/images/topo.svg", import.meta.url), svg);
console.log(`topo.svg: ${paths.length} lines, ${svg.length} bytes`);
