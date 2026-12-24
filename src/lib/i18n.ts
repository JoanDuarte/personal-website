import bio from "@/data/bio.json";

// English is the default and lives at the plain URLs; Spanish lives under /es.
// next.config.ts rewrites the plain URLs to /en internally.
export const langs = ["en", "es"] as const;
export type Lang = (typeof langs)[number];

export const isLang = (s: string): s is Lang => (langs as readonly string[]).includes(s);

/** The public URL of a path ("/" or "/writing/<slug>") in a language. */
export const localePath = (lang: Lang, path: string) => (lang === "en" ? path : `/es${path === "/" ? "" : path}`);

/** hreflang alternates for a path, English as x-default. */
export const alternates = (lang: Lang, path: string) => ({
  canonical: localePath(lang, path),
  languages: { en: localePath("en", path), es: localePath("es", path), "x-default": localePath("en", path) },
});

export const ui = {
  en: {
    locale: "en-US",
    ogLocale: "en_US",
    description: bio.positioning,
    status: { live: "Live", closed: "Closed", client: "Client", oss: "Open source", priv: "Private" },
    site: "Click to open the site ↗",
    prs: "Click to see my merged PRs ↗",
    prsTap: "Tap again to see my merged PRs",
    coauthored: (pr: number) => `Click to see PR #${pr}, co-authored ↗`,
    coauthoredTap: (pr: number) => `Tap again to see PR #${pr}, co-authored`,
    onGitHub: "Click to open on GitHub ↗",
    appStore: "Click to open the App Store ↗",
    tapAgain: "Tap again to open",
    contributionsTitle: "Contributions",
    contributions: (n: string) => `${n} in the last year`,
    writing: "Writing",
    posts: (n: number) => `${n} posts`,
    back: "← Joan Duarte",
    openMaps: "Open in Google Maps ↗",
    theme: "Switch between light and dark",
    sound: "Sounds",
    other: { lang: "es" as Lang, label: "ES", name: "Leer en español" },
    day: (count: number, when: string) => (count === 0 ? `No contributions on ${when}` : `${count} contribution${count === 1 ? "" : "s"} on ${when}`),
  },
  es: {
    locale: "es-AR",
    ogLocale: "es_AR",
    description: "Soy Joan, de Argentina. Llevo adelante Stevay, un estudio de software, y hago Catherby: agentes que manejan la administración de un campo.",
    status: { live: "Activo", closed: "Cerrado", client: "Cliente", oss: "Open source", priv: "Privado" },
    site: "Hacé click para abrir el sitio ↗",
    prs: "Hacé click para ver mis PRs mergeados\u00a0↗",
    prsTap: "Tocá de nuevo para ver mis PRs mergeados",
    coauthored: (pr: number) => `Hacé click para ver el PR #${pr}, en coautoría\u00a0↗`,
    coauthoredTap: (pr: number) => `Tocá de nuevo para ver el PR #${pr}, en coautoría`,
    onGitHub: "Hacé click para abrir en GitHub ↗",
    appStore: "Hacé click para abrir la App Store ↗",
    tapAgain: "Tocá de nuevo para abrir",
    contributionsTitle: "Contribuciones",
    contributions: (n: string) => `${n} en el último año`,
    writing: "Escritos",
    posts: (n: number) => `${n} posts`,
    back: "← Joan Duarte",
    openMaps: "Abrir en Google Maps ↗",
    theme: "Cambiar entre claro y oscuro",
    sound: "Sonidos",
    other: { lang: "en" as Lang, label: "EN", name: "Read in English" },
    day: (count: number, when: string) => (count === 0 ? `Sin contribuciones el ${when}` : `${count} contribuci${count === 1 ? "ón" : "ones"} el ${when}`),
  },
} satisfies Record<Lang, unknown>;
