"use client";

import type { PaperShaderElement } from "@paper-design/shaders";
import { ShaderMount } from "@paper-design/shaders-react";
import { useEffect, useRef, useState } from "react";

// The background of every page: a rotated grid of 5px dots whose size follows a
// slow, domain-warped noise field, so soft blobs drift across the page. Ported
// from the mockup Joan approved; Paper Shaders' own halftone needs an image,
// so this runs its own fragment shader on Paper's ShaderMount, which pauses it
// offscreen and in a hidden tab. Under reduced motion it draws one still
// frame; without WebGL the page keeps its plain color.
const halftoneShader = `#version 300 es
precision highp float;
uniform mediump vec2 u_resolution;
uniform mediump float u_pixelRatio;
uniform float u_time;
uniform vec3 u_ink;
uniform vec3 u_tint;
uniform float u_amt;
out vec4 fragColor;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * n(p); p = p * 2.02 + vec2(1.7, 9.2); a *= .5; }
  return v;
}
void main() {
  float cell = 5. * u_pixelRatio;
  mat2 R = mat2(.966, -.259, .259, .966);
  vec2 g = R * gl_FragCoord.xy / cell;
  vec2 lc = fract(g) - .5;
  vec2 uv = (transpose(R) * (floor(g) + .5)) * cell / u_resolution.y;
  float s = u_time * .04;
  vec2 q = vec2(fbm(uv * 1.4 + s), fbm(uv * 1.4 - s + 5.2));
  float f = smoothstep(.42, .92, fbm(uv * 1.6 + 2.2 * q + vec2(s * .7, -s * .4)));
  float rad = .46 * sqrt(f);
  float d = 1. - smoothstep(rad - .08, rad + .02, length(lc));
  float a = 1. - (1. - .175 * f) * (1. - .75 * d);
  fragColor = vec4(mix(u_ink, u_tint, u_amt) * a, a);
}`;

// Hover, focus or first tap on a project tints the dots with its color. Keyed
// by the logo file in public/logos; projects not listed keep the grey ink.
const tints: Record<string, string> = {
  "catherby.png": "#2f9e6e",
  "heyflare.png": "#fb8002",
  "stevay.svg": "#6b74ff",
  "duamak-mark.png": "#c9a46b",
  "inception.png": "#4b79ed",
  "dl3arn.png": "#cca054",
  "verelyn.png": "#3550ee",
  "heyprive.png": "#2f8f80",
  "aequsy.png": "#f0b400",
  "lacortineriadeco.png": "#b07ad6",
  "obraya.svg": "#f5ab00",
  "obsidian.png": "#7e55d3",
  "gh-electricitymaps.png": "#3fae6a",
  "gh-strands-agents.png": "#01cb60",
};
const inkLight = [0.7, 0.72, 0.76];
const inkDark = [0.36, 0.37, 0.4];
const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);

// On the landing (tint), pointing at a project tints the dots; posts and the
// 404 keep the grey ink.
export function Backdrop({ tint: tinted = false }: { tint?: boolean }) {
  const [dark, setDark] = useState(false);
  const [still, setStill] = useState(true);
  const ref = useRef<PaperShaderElement>(null);
  const ink = dark ? inkDark : inkLight;
  useEffect(() => {
    const d = document.documentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => {
      setDark(d.dataset.theme === "dark");
      setStill(motion.matches);
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(d, { attributes: true, attributeFilter: ["data-theme"] });
    motion.addEventListener("change", read);
    return () => {
      watch.disconnect();
      motion.removeEventListener("change", read);
    };
  }, []);
  useEffect(() => {
    if (!tinted) return;
    let tint = dark ? inkDark : inkLight, target = tint, amt = 0, goal = 0, frame = 0, last = 0;
    const step = (now: number) => {
      const k = still ? 1 : last ? 1 - Math.exp(-((now - last) / 1000) * 3) : 0;
      last = now;
      amt += (goal - amt) * k;
      tint = tint.map((c, i) => c + (target[i] - c) * k);
      ref.current?.paperShaderMount?.setUniforms({ u_tint: tint, u_amt: amt });
      frame = Math.abs(goal - amt) > 0.002 ? requestAnimationFrame(step) : 0;
      if (!frame) last = 0;
    };
    const pick = (e: Event) => {
      const logo = (e.target as Element).closest?.(".pill")?.querySelector("img")?.getAttribute("src")?.split("/").pop();
      const hex = logo ? tints[logo] : undefined;
      if (hex) target = rgb(hex);
      goal = hex ? (dark ? 0.75 : 0.85) : 0;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const events = ["pointerover", "focusin"] as const;
    events.forEach((e) => document.addEventListener(e, pick, true));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((e) => document.removeEventListener(e, pick, true));
    };
  }, [dark, still, tinted]);
  return (
    <div className="halftone" aria-hidden="true">
      <ShaderMount
        ref={ref}
        fragmentShader={halftoneShader}
        uniforms={{ u_ink: ink, u_tint: ink, u_amt: 0 }}
        speed={still ? 0 : 1}
        minPixelRatio={1}
        maxPixelCount={1920 * 1200}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
