import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import posts from "@/data/posts.json";
import { annotate, mentions } from "@/lib/mentions";

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => posts.find((p) => p.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = find((await params).slug);
  if (!post) return {};
  const images = post.cover ? [post.cover] : ["/opengraph-image"];
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/writing/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.date,
      authors: ["Joan Duarte"],
      url: `/writing/${post.slug}`,
      images,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.summary, images },
  };
}

export default async function Post({ params }: Props) {
  const post = find((await params).slug);
  if (!post) notFound();
  return (
    <div className="site backdrop article-page">
      <div className="dots" />
      <main className={`wrap article ${post.slug}`}>
        <Link className="back" href="/">
          ← Joan Duarte
        </Link>
        <h1>{post.title}</h1>
        <div className="date">{post.dateLabel}</div>
        {/* Trusted HTML from scripts/import-posts.ts (the approved drafts), with links from src/lib/mentions.ts. */}
        <div dangerouslySetInnerHTML={{ __html: annotate(post.html, mentions[post.slug] ?? []) }} />
      </main>
    </div>
  );
}
