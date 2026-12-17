import posts from "@/data/posts.json";
import { altsEs, postsEs } from "@/data/posts-es";
import type { Lang } from "@/lib/i18n";
import { annotate, mentions } from "@/lib/mentions";

type Post = (typeof posts)[number];

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, "&quot;");

// The English HTML with each <p>'s text and each photo's alt swapped for Spanish.
export function toSpanish(post: Post): Post {
  const es = postsEs[post.slug];
  if (!es) throw new Error(`${post.slug}: no Spanish version in src/data/posts-es.ts`);
  let i = 0;
  const html = post.html
    .replace(/(<p(?: class="\w+")?>)[\s\S]*?(<\/p>)/g, (_, open: string, close: string) => {
      const text = es.paragraphs[i++];
      if (text === undefined) throw new Error(`${post.slug}: fewer Spanish paragraphs than <p> in the post`);
      return open + escapeText(text) + close;
    })
    .replace(/<img([^>]*?) src="([^"]+)"([^>]*?) alt="[^"]*"/g, (_, a: string, src: string, b: string) => {
      const alt = altsEs[src.split("/").pop() ?? ""];
      if (!alt) throw new Error(`${post.slug}: no Spanish alt for ${src}`);
      return `<img${a} src="${src}"${b} alt="${escapeAttr(alt)}"`;
    });
  if (i !== es.paragraphs.length) throw new Error(`${post.slug}: ${es.paragraphs.length} Spanish paragraphs for ${i} <p>`);
  return { ...post, title: es.title, subtitle: es.subtitle, summary: es.summary, dateLabel: es.dateLabel, html };
}

export function getPosts(lang: Lang): Post[] {
  return lang === "en" ? posts : posts.map(toSpanish);
}

/** A post in a language, with its links and places in. */
export function getPost(slug: string, lang: Lang): Post | undefined {
  const post = getPosts(lang).find((p) => p.slug === slug);
  return post && { ...post, html: annotate(post.html, mentions[post.slug] ?? [], lang) };
}
