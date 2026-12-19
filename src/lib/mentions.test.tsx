import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Place } from "@/components/place";
import posts from "@/data/posts.json";
import { annotate, mentions, placeHtml } from "./mentions";
import { toSpanish } from "./posts";
import { mapBackground, places } from "./places";

const unlink = (html: string) =>
  html.replace(/<span class="map" aria-hidden="true">.*?<\/small><\/span><\/span>/g, "").replace(/<a class="ul[^"]*"[^>]*>(.*?)<\/a>/g, "$1");

for (const post of posts) {
  const list = mentions[post.slug];

  test(`${post.slug}: the Spanish post links the same pages and places as the English one, in Spanish when it can`, () => {
    const hrefs = (html: string) => [...html.matchAll(/<a class="ul[^"]*" href="([^"]+)"/g)].map((m) => m[1]).sort();
    const toEs = (href: string) => list.flatMap((m) => ("href" in m && m.href === href && m.esHref ? [m.esHref] : []))[0] ?? href;
    expect(hrefs(annotate(toSpanish(post).html, list, "es"))).toEqual(hrefs(annotate(post.html, list, "en")).map(toEs).sort());
  });

  test(`${post.slug}: the Spanish post keeps the layout and photos`, () => {
    const shape = (html: string) => html.replace(/>[^<]*</g, "><").replace(/ alt="[^"]*"/g, "");
    expect(shape(toSpanish(post).html)).toBe(shape(post.html));
  });

  test(`${post.slug}: links each mention once and leaves the text as it was`, () => {
    expect(list).toBeDefined();
    const html = annotate(post.html, list, "en");
    expect(unlink(html)).toBe(post.html);
    for (const m of list) {
      const href = "place" in m ? null : m.href;
      const linked = html.split(`>${m.text}<`).length - 1;
      expect({ text: m.text, linked: linked >= 1 }).toEqual({ text: m.text, linked: true });
      if (href) expect(html.split(`href="${href.replace(/&/g, "&amp;")}"`).length - 1).toBeGreaterThanOrEqual(1);
    }
    expect(html).not.toMatch(/<a [^>]*>[^<]*<a /);
  });
}

test("the longer name wins: Vaca Muerta Build is the hackathon, not the place", () => {
  const html = annotate("<p>Vaca Muerta Build in Vaca Muerta</p>", mentions["vaca-muerta-build"], "en");
  expect(html).toContain('href="https://vacamuertabuild.com.ar/" target="_blank" rel="noreferrer">Vaca Muerta Build</a>');
  expect(html).toContain(`<a class="ul loc" href="https://www.google.com/maps/@?api=1&amp;map_action=map&amp;center=-38.35,-68.79`);
});

test("alt text is never touched", () => {
  const html = '<img alt="Flying into Neuquén"><p>Neuquén</p>';
  expect(annotate(html, mentions["vaca-muerta-build"], "en")).toStartWith('<img alt="Flying into Neuquén"><p><a ');
});

test("the map card in posts is the landing's Place markup", () => {
  for (const lang of ["en", "es"] as const) {
    expect(placeHtml("rosario", "Rosario", lang)).toBe(renderToStaticMarkup(<Place id="rosario" lang={lang}>Rosario</Place>));
  }
});

test("Rosario's tiles sit where the hand-placed landing card had them", () => {
  expect(mapBackground("rosario")).toBe(
    'url("/images/map-6-20-37.png") -192px -240px / 256px no-repeat, url("/images/map-6-21-37.png") 64px -240px / 256px no-repeat, ' +
      'url("/images/map-6-20-38.png") -192px 16px / 256px no-repeat, url("/images/map-6-21-38.png") 64px 16px / 256px no-repeat',
  );
});

test("every place's tiles are served by the site", async () => {
  for (const id of Object.keys(places) as (keyof typeof places)[]) {
    for (const [, file] of mapBackground(id).matchAll(/url\("\/images\/(.*?)"\)/g)) {
      expect({ id, file, exists: await Bun.file(`public/images/${file}`).exists() }).toEqual({ id, file, exists: true });
    }
  }
});

test("nothing is linked inside a photo caption", () => {
  for (const post of posts) {
    for (const [lang, html] of [["en", post.html], ["es", toSpanish(post).html]] as const) {
      const captions = annotate(html, mentions[post.slug], lang).match(/<p class="cap">.*?<\/p>/g) ?? [];
      expect({ slug: post.slug, lang, linked: captions.filter((c) => c.includes("<a ")) }).toEqual({ slug: post.slug, lang, linked: [] });
    }
  }
});
