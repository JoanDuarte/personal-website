"use client";

// Flips between light and dark and remembers the pick. Until the reader picks,
// the page follows the system (see the theme script in the layout). The icon
// shown comes from CSS, so the server HTML is the same for every reader.
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage is blocked: the pick lasts until the page reloads.
    }
  }

  return (
    <button type="button" className="ctl theme" onClick={toggle} aria-label="Switch between light and dark">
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
