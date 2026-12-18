"use client";

import { useEffect } from "react";

// On touch screens, the first tap on a pill or a place shows its card and a
// second tap, on the pill or on the card, opens the link. A tap anywhere else,
// Escape, or turning the phone closes it. Mouse and keyboard are left alone:
// hover and focus show the cards there (globals.css).
export function CardTaps() {
  useEffect(() => {
    let touch = false;
    let open: HTMLElement | null = null;
    let width = innerWidth;

    const close = () => {
      open?.classList.remove("open");
      open?.querySelector<HTMLElement>(".tip, .map")?.style.removeProperty("translate");
      open = null;
    };

    function onPointerDown(e: PointerEvent) {
      touch = e.pointerType === "touch";
      if (open && !open.contains(e.target as Node)) close();
    }

    function onClick(e: MouseEvent) {
      if (!touch || e.detail === 0 || !(e.target instanceof Element)) return;
      const owner = e.target.closest<HTMLElement>(".pill:has(> .tip), .loc:has(> .map)");
      if (!owner || owner === open) return;
      e.preventDefault();
      close();
      const card = owner.querySelector<HTMLElement>(".tip, .map")!;
      shift(owner, card);
      owner.classList.add("open");
      open = owner;
      card.scrollIntoView({ block: "nearest" });
    }

    // The tapped link keeps focus, and a key press makes it :focus-visible,
    // which shows the card again; so Escape also lets go of that focus.
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || !open) return;
      if (open.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      close();
    }

    function onResize() {
      if (innerWidth === width) return;
      width = innerWidth;
      close();
    }

    addEventListener("pointerdown", onPointerDown, true);
    addEventListener("click", onClick, true);
    addEventListener("keydown", onKeyDown);
    addEventListener("resize", onResize);
    return () => {
      removeEventListener("pointerdown", onPointerDown, true);
      removeEventListener("click", onClick, true);
      removeEventListener("keydown", onKeyDown);
      removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}

// Slides the card sideways so it opens 12px inside the screen. It is placed
// while still hidden: a card that overflows for even one layout makes mobile
// Chrome widen the page, and the page stays wide after the card moves back.
// So the card's place comes from the CSS, not from measuring it.
function shift(owner: Element, card: HTMLElement) {
  const margin = 12;
  const css = getComputedStyle(card);
  const room = document.documentElement.clientWidth;
  const width = Math.min(parseFloat(css.width), parseFloat(css.maxWidth) || Infinity);
  const left = owner.getClientRects()[0].left + parseFloat(css.left);
  const dx = Math.max(margin - left, Math.min(0, room - margin - width - left));
  if (dx) card.style.translate = `${dx}px 0`;
}
