"use client";

import { useEffect, useState } from "react";
import { DotOrbit, LiquidMetal, MeshGradient } from "@paper-design/shaders-react";

// Background options for the preview, from Paper Shaders, picked with ?bg=
// (the layout's script sets data-bg on <html>). One WebGL canvas at a time;
// the library pauses it offscreen and in a hidden tab. Under reduced motion
// it draws one still frame. Without WebGL the CSS under it stays.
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
const cheap = { minPixelRatio: 1, maxPixelCount: 1280 * 800 };

export function Backdrop() {
  const { bg, dark, still } = useLook();
  const speed = (s: number) => (still ? 0 : s);

  if (bg === "mesh")
    return (
      <div className="shader mesh" aria-hidden="true">
        <MeshGradient
          {...cheap}
          style={{ width: "100%", height: "100%" }}
          colors={dark ? ["#111113", "#1a2a4a", "#1d1d23", "#221e3a"] : ["#fbfbfd", "#d3e0f7", "#ececf2", "#e0dbf4"]}
          distortion={0.75}
          swirl={0.12}
          grainOverlay={dark ? 0.06 : 0.035}
          speed={speed(0.12)}
        />
      </div>
    );

  if (bg === "orbit")
    return (
      <div className="shader orbit" aria-hidden="true">
        <DotOrbit
          {...cheap}
          style={{ width: "100%", height: "100%" }}
          colorBack={dark ? "#111113" : "#fbfbfd"}
          colors={dark ? ["#2e2e33", "#33405e", "#4d6fae"] : ["#d0d0d8", "#bccbe8", "#8aa6d8"]}
          stepsPerColor={2}
          size={0.3}
          sizeRange={0.1}
          spreading={0.5}
          scale={0.3}
          speed={speed(0.25)}
        />
      </div>
    );

  if (bg === "metal")
    return (
      <div className="shader metal" aria-hidden="true">
        <LiquidMetal
          style={{ width: "100%", height: "100%" }}
          colorBack="#00000000"
          colorTint={dark ? "#8fb8f5" : "#ffffff"}
          shape="circle"
          scale={0.98}
          repetition={1.6}
          softness={0.35}
          shiftRed={0.12}
          shiftBlue={0.12}
          distortion={0.06}
          contour={0.5}
          angle={70}
          speed={speed(0.35)}
        />
      </div>
    );

  return null;
}
