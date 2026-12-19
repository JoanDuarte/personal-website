"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PaperShaderElement } from "@paper-design/shaders";
import { Dithering, FlutedGlass, GodRays, NeuroNoise, ShaderMount } from "@paper-design/shaders-react";

// Options for the preview, from Paper Shaders, picked with ?bg= (the layout's
// script sets data-bg on <html>). The dot grid and the orb stay as they are.
// One WebGL canvas at a time; the library pauses it offscreen and in a hidden
// tab. Under reduced motion it draws one still frame. Without WebGL the page
// is as it is today.
type Look = { bg?: string; dark: boolean; still: boolean };

function useLook(): Look {
  const [look, setLook] = useState<Look>({ dark: false, still: true });
  useEffect(() => {
    const d = document.documentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setLook({ bg: d.dataset.bg, dark: d.dataset.theme === "dark", still: motion.matches });
    read();
    const watch = new MutationObserver(read);
    watch.observe(d, { attributes: true, attributeFilter: ["data-theme", "data-bg"] });
    motion.addEventListener("change", read);
    return () => {
      watch.disconnect();
      motion.removeEventListener("change", read);
    };
  }, []);
  return look;
}

// Soft backgrounds need few pixels: a 1x render, capped, is enough.
const cheap = { minPixelRatio: 1, maxPixelCount: 1280 * 800, style: { width: "100%", height: "100%" } };

export function Backdrop() {
  const { bg, dark, still } = useLook();
  const speed = (s: number) => (still ? 0 : s);

  if (bg === "rays")
    return (
      <div className="shader rays" aria-hidden="true">
        <GodRays
          {...cheap}
          colorBack="#00000000"
          colors={dark ? ["#8fb8f566", "#ffffff40"] : ["#8aa6d899", "#b9cdf0b3"]}
          colorBloom={dark ? "#8fb8f5" : "#8aa6d8"}
          bloom={0.15}
          intensity={0.8}
          density={0.3}
          spotty={0.25}
          midSize={0}
          midIntensity={0}
          offsetY={-1}
          speed={speed(0.15)}
        />
      </div>
    );

  if (bg === "neuro")
    return (
      <div className="shader neuro" aria-hidden="true">
        <NeuroNoise
          {...cheap}
          colorBack="#00000000"
          colorMid={dark ? "#4d6faea6" : "#8aa6d8a6"}
          colorFront={dark ? "#cfe0fbcc" : "#3f7ee899"}
          brightness={0.05}
          contrast={0.3}
          scale={1.05}
          speed={speed(0.2)}
        />
      </div>
    );

  if (bg === "dither")
    return (
      <div className="shader dither" aria-hidden="true">
        <Dithering
          {...cheap}
          colorBack="#00000000"
          colorFront={dark ? "#4d6faea6" : "#8aa6d8d9"}
          shape="warp"
          type="4x4"
          size={2}
          scale={1.05}
          speed={speed(0.12)}
        />
      </div>
    );

  if (bg === "glass") return <CardGlass dark={dark} />;

  if (bg === "halftone") return <Halftone dark={dark} speed={speed(1)} />;

  return null;
}

// The open project card gets a banner of its logo behind fluted glass. One
// canvas, in whichever card shows: on hover, on focus, or on the first tap
// (src/components/card-taps.tsx adds the open class).
function CardGlass({ dark }: { dark: boolean }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let frame = 0;
    const find = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const tip = [...document.querySelectorAll<HTMLElement>(".pill .tip")].find((t) => t.offsetParent !== null);
        setSlot(tip?.querySelector<HTMLElement>(".art") ?? null);
      });
    };
    const events = ["pointerover", "pointerout", "focusin", "focusout", "click", "keydown"] as const;
    events.forEach((e) => document.addEventListener(e, find, true));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach((e) => document.removeEventListener(e, find, true));
    };
  }, []);
  const logo = slot?.dataset.logo;
  if (!slot || !logo) return null;
  return createPortal(
    <FlutedGlass
      key={logo}
      style={{ width: "100%", height: "100%" }}
      image={logo}
      colorBack={dark ? "#1c1c1e" : "#f5f5f7"}
      colorShadow={dark ? "#000000" : "#1d1d1f"}
      colorHighlight="#ffffff"
      shadows={0.2}
      size={0.3}
      shape="lines"
      distortionShape="prism"
      distortion={0.7}
      shift={0.15}
      blur={0.25}
      edges={0.3}
      fit="cover"
      scale={1.05}
    />,
    slot,
  );
}

// Halftone: a rotated grid of 5px dots whose size follows a slow, domain-warped
// noise field, so soft blobs drift across the page. Ported from the mockup Joan
// approved; Paper Shaders' own halftone needs an image, so this runs its own
// fragment shader on Paper's ShaderMount (same pausing and pixel cap).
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

function Halftone({ dark, speed }: { dark: boolean; speed: number }) {
  const ref = useRef<PaperShaderElement>(null);
  const ink = dark ? inkDark : inkLight;
  useEffect(() => {
    let tint = dark ? inkDark : inkLight, target = tint, amt = 0, goal = 0, frame = 0, last = 0;
    const step = (now: number) => {
      const k = last ? 1 - Math.exp(-((now - last) / 1000) * 3) : 0;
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
  }, [dark]);
  return (
    <div className="shader halftone" aria-hidden="true">
      <ShaderMount
        ref={ref}
        fragmentShader={halftoneShader}
        uniforms={{ u_ink: ink, u_tint: ink, u_amt: 0 }}
        speed={speed}
        minPixelRatio={1}
        maxPixelCount={1920 * 1200}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
