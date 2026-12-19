import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Backdrop } from "@/components/backdrop";
import { Controls } from "@/components/controls";
import posts from "@/data/posts.json";
import { alternates, isLang, langs, localePath, ui } from "@/lib/i18n";
import { getPost } from "@/lib/posts";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.flatMap((lang) => posts.map((p) => ({ lang, slug: p.slug })));
}

type Props = { params: Promise<{ lang: string; slug: string }> };

async function load({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang)) return null;
  const post = getPost(slug, lang);
  return post ? { lang, post } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await load(props);
  if (!found) return {};
  const { lang, post } = found;
  const path = `/writing/${post.slug}`;
  const images = post.cover ? [post.cover] : ["/opengraph-image"];
  return {
    title: post.title,
    description: post.summary,
    alternates: alternates(lang, path),
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      locale: ui[lang].ogLocale,
      publishedTime: post.date,
      authors: ["Joan Duarte"],
      url: localePath(lang, path),
      images,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.summary, images },
  };
}

export default async function Post(props: Props) {
  const found = await load(props);
  if (!found) notFound();
  const { lang, post } = found;
  return (
    <div className="site article-page">
      <Controls lang={lang} path={`/writing/${post.slug}`} />
      <Backdrop />
      <main className={`wrap article ${post.slug}`}>
        <BackLink href={localePath(lang, "/")}>{ui[lang].back}</BackLink>
        <h1>{post.title}</h1>
        <div className="date">{post.dateLabel}</div>
        {/* Trusted HTML from scripts/import-posts.ts (the approved drafts), in Spanish
            from src/data/posts-es.ts, with links from src/lib/mentions.ts. */}
        <div dangerouslySetInnerHTML={{ __html: post.html }} />
      </main>
    </div>
  );
}
