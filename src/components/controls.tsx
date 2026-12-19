"use client";

import { useEffect, useSyncExternalStore } from "react";
import { type Lang, localePath, ui } from "@/lib/i18n";
import { play, setSound, soundOn, updateMusic } from "@/lib/sound";

// The top-right controls of every page: the sound toggle, the theme toggle and
// the EN/ES switch.
export function Controls({ lang, path }: { lang: Lang; path: string }) {
  const { other, theme, sound } = ui[lang];
  return (
    <div className="controls">
      <SoundToggle label={sound} />
      <ThemeToggle label={theme} />
      {/* A plain link, so it works without JavaScript; the cookie makes the
          plain URLs open in the picked language next time (next.config.ts). */}
      <a
        className="ctl lang"
        href={localePath(other.lang, path)}
        hrefLang={other.lang}
        lang={other.lang}
        aria-label={`${other.label}, ${other.name}`}
        title={other.name}
        onClick={() => {
          document.cookie = `lang=${other.lang}; path=/; max-age=31536000; samesite=lax`;
        }}
      >
        {other.label}
      </a>
    </div>
  );
}

// Flips between light and dark and remembers the pick. Until the reader picks
// dark, the page is light (see the theme script in the layout). The icon
// shown comes from CSS, so the server HTML is the same for every reader.
function ThemeToggle({ label }: { label: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage is blocked: the pick lasts until the page reloads.
    }
  }

  return (
    <button type="button" className="ctl theme" onClick={toggle} aria-label={label}>
      <svg className="moon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M13.5 9.9A5.75 5.75 0 0 1 6.1 2.5a5.75 5.75 0 1 0 7.4 7.4Z" fill="currentColor" />
      </svg>
      <svg className="sun" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="8" cy="8" r="3" fill="currentColor" />
        <path
          d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.05 3.05l1.13 1.13M11.82 11.82l1.13 1.13M3.05 12.95l1.13-1.13M11.82 4.18l1.13-1.13"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

const watchSound = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-sound"] });
  return () => observer.disconnect();
};

// Turns the UI sounds and the ambient pad on and off (src/lib/sound.ts). Off
// until the reader turns them on; turning them on plays one tap and fades the
// pad in. While on, any click on a link or button taps; the cards and the call
// have their own sounds and play them where they open and close. When the pick
// is remembered from an earlier visit, the pad starts on the first click or key
// press, since browsers only let audio start from one.
function SoundToggle({ label }: { label: string }) {
  const on = useSyncExternalStore(watchSound, soundOn, () => false);

  useEffect(() => {
    const wake = () => updateMusic(true);
    const pause = () => updateMusic();
    function onClick(e: MouseEvent) {
      wake();
      if (e.defaultPrevented || !(e.target instanceof Element)) return;
      const target = e.target.closest("a, button, [tabindex]");
      if (target && !target.closest(".ctl.sound, .orb-row, .callbar")) play("tap");
    }
    addEventListener("click", onClick);
    addEventListener("keydown", wake);
    document.addEventListener("visibilitychange", pause);
    return () => {
      removeEventListener("click", onClick);
      removeEventListener("keydown", wake);
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);

  return (
    <button
      type="button"
      className="ctl sound"
      aria-label={label}
      aria-pressed={on}
      onClick={() => {
        setSound(!on);
        play("tap");
        updateMusic(true);
      }}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 10V8a5.5 5.5 0 0 1 11 0v2" />
        <rect x="2" y="9.5" width="3" height="4.5" rx="1.2" fill="currentColor" stroke="none" />
        <rect x="11" y="9.5" width="3" height="4.5" rx="1.2" fill="currentColor" stroke="none" />
        <path className="off" d="M2 2l12 12" />
      </svg>
    </button>
  );
}
