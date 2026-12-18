"use client";

import Link from "next/link";

// The Navigation API, where the browser has it; TypeScript's DOM types lack it.
type Nav = { currentEntry: { index: number } | null; entries(): { url: string | null }[] };

// "← Joan Duarte" on a post. When the entry before this one in the tab's
// history is the landing, a click goes back to it, so the landing returns at
// the scroll position the reader left, with the same cross-fade as a link
// (React swaps pages on back and forward without one). Otherwise it is a
// plain link.
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  function onClick(e: React.MouseEvent) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const nav = (window as Window & { navigation?: Nav }).navigation;
    const index = nav?.currentEntry?.index ?? 0;
    const prev = index > 0 ? nav?.entries()[index - 1]?.url : null;
    if (prev && new URL(prev).pathname === href) {
      e.preventDefault();
      if (!document.startViewTransition) return history.back();
      document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            addEventListener("popstate", () => setTimeout(resolve), { once: true });
            history.back();
          }),
      );
    }
  }
  return (
    <Link className="back" href={href} onClick={onClick}>
      {children}
    </Link>
  );
}
