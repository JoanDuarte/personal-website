"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Dithering, FlutedGlass, GodRays, NeuroNoise } from "@paper-design/shaders-react";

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
          colorFront={dark ? "#4d6fae80" : "#8aa6d880"}
          shape="warp"
          type="4x4"
          size={2}
          scale={1.05}
          speed={speed(0.12)}
        />
      </div>
    );

  if (bg === "glass") return <CardGlass dark={dark} />;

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
