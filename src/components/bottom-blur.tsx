"use client";

import { useEffect, useRef } from "react";

// A progressive blur along the bottom of the screen, as on catherby.app: four
// stacked backdrop blurs, each stronger and masked lower. It shows while the
// page is scrolled and hides at the top and near the end, so the last line is
// never under it.
export function BottomBlur() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => el.classList.toggle("on", scrollY > 0 && innerHeight + scrollY < document.documentElement.scrollHeight - 120);
    set();
    addEventListener("scroll", set, { passive: true });
    addEventListener("resize", set);
    return () => {
      removeEventListener("scroll", set);
      removeEventListener("resize", set);
    };
  }, []);
  return (
    <div ref={ref} className="pblur" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
