import { type Lang, ui } from "@/lib/i18n";
import { mapBackground, places, type PlaceId } from "@/lib/places";

// What the posts name, and where each name points: an outbound link, or a
// place with its map card. Only the first mention in a post's body text is
// linked, never one in a photo caption. Everyday and household names
// (YouTube, ChatGPT, Mercado Libre, Ethereum, Bitcoin, Messi, FC Barcelona,
// Formula 1) are left as text. Every
// URL here was opened and answered 200 with the page it names; see the PR
// that added this file for the list, and for the mentions left unlinked.
// `es` is the name as the Spanish post writes it, when it differs, and
// `esHref` the page in Spanish, when the site has one and `href` is not it.
type Mention = { text: string; es?: string } & ({ href: string; esHref?: string } | { place: PlaceId });

const links = {
  amazonWorldForSale: "https://www.amazon.com/World-Sale-Money-Traders-Resources/dp/0190078952",
  dl3arn: "https://dl3arn.vercel.app",
} as const;

export const mentions: Record<string, Mention[]> = {
  "vaca-muerta-build": [
    { text: "YPF", href: "https://english.ypf.com/", esHref: "https://ypf.com/" },
    { text: "Vaca Muerta Build", href: "https://vacamuertabuild.com.ar/" },
    { text: "Vaca Muerta", place: "vaca-muerta" },
    { text: "Rosario", place: "rosario" },
    { text: "Neuquén", place: "neuquen" },
    { text: "The World for Sale", href: links.amazonWorldForSale, esHref: "https://www.amazon.com/-/es/dp/0190078952" },
    { text: "Javier Blas", href: "https://www.penguin.co.uk/authors/243797/javier-blas" },
    { text: "Jack Farchy", href: "https://www.penguin.co.uk/authors/243798/jack-farchy" },
    { text: "Catherby", href: "https://catherby.app/en", esHref: "https://catherby.app" },
    { text: "Glencore", href: "https://www.glencore.com/" },
    { text: "Vitol", href: "https://www.vitol.com/" },
    { text: "Lucas Corsino", href: "https://x.com/LuccasCorsino" },
  ],
  "the-tool-i-was-missing": [
    { text: "DL3ARN", href: links.dl3arn },
    { text: "GPT-4", href: "https://openai.com/index/gpt-4/", esHref: "https://openai.com/es-419/index/gpt-4/" },
    { text: "VS Code", href: "https://code.visualstudio.com/" },
    { text: "Supabase", href: "https://supabase.com/" },
    { text: "OpenAI API", href: "https://platform.openai.com/" },
  ],
  "experiencia-endeavor": [
    { text: "Rosario", place: "rosario" },
    { text: "Buenos Aires", place: "buenos-aires" },
    { text: "Experiencia Endeavor", href: "https://www.endeavor.org.ar/" },
    { text: "DL3ARN", href: links.dl3arn },
    { text: "Globant", href: "https://www.globant.com/", esHref: "https://www.globant.com/es" },
    { text: "9z", href: "https://9z.gg/" },
  ],
  "messi-and-me": [
    { text: "Rosario", place: "rosario" },
    { text: "Monumento a la Bandera", place: "monumento" },
  ],
  "three-graphics-cards": [
    { text: "the Merge", es: "el Merge", href: "https://ethereum.org/roadmap/merge/", esHref: "https://ethereum.org/es/roadmap/merge/" },
    { text: "Buenos Aires", place: "buenos-aires" },
    { text: "Vitalik", href: "https://vitalik.eth.limo/" },
    { text: "LABITCONF", href: "https://www.labitconf.com/" },
    { text: "DL3ARN", href: links.dl3arn },
  ],
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

export function placeHtml(id: PlaceId, text: string, lang: Lang) {
  const p = places[id];
  return (
    `<a class="ul loc" href="${esc(p.maps)}" target="_blank" rel="noreferrer">${text}` +
    `<span class="map" aria-hidden="true"><span class="m" style="background:${esc(mapBackground(id))}"></span>` +
    `<span class="c">${p.label}<em>${ui[lang].openMaps}</em><small>© OpenStreetMap</small></span></span></a>`
  );
}

function linkHtml(href: string, text: string) {
  return `<a class="ul" href="${esc(href)}" target="_blank" rel="noreferrer">${text}</a>`;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Links the first mention of each entry in the post's body text. Only text
// between tags is touched (alt text stays as it is), captions (p.cap) are
// skipped, names are matched as whole
// words, longest first, so "Vaca Muerta Build" wins over "Vaca Muerta", and
// one pass over the text means a link is never put inside another.
export function annotate(html: string, list: Mention[], lang: Lang): string {
  const byText = new Map(list.map((m) => [(lang === "es" && m.es) || m.text, m]));
  const names = [...byText.keys()].sort((a, b) => b.length - a.length).map(escapeRe);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join("|")})(?![\\p{L}\\p{N}])`, "gu");
  const done = new Set<string>();
  let caption = false;
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => {
      if (i % 2 === 1) {
        if (part.startsWith("<p")) caption = part.includes('class="cap"');
        return part;
      }
      if (caption) return part;
      return part.replace(re, (text) => {
        if (done.has(text)) return text;
        done.add(text);
        const m = byText.get(text)!;
        return "place" in m ? placeHtml(m.place, text, lang) : linkHtml((lang === "es" && m.esHref) || m.href, text);
      });
    })
    .join("");
}
