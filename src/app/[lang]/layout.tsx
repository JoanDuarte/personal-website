import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Analytics } from "@vercel/analytics/next";
import { BottomBlur } from "@/components/bottom-blur";
import { CardTaps } from "@/components/card-taps";
import bio from "@/data/bio.json";
import { isLang, langs, ui } from "@/lib/i18n";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

type Params = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { description, ogLocale } = ui[lang];
  // app/opengraph-image.tsx and twitter-image.tsx sit above this layout, and its
  // openGraph and twitter objects would drop them, so they are named here.
  const card = (url: string) => ({ url, width: 1200, height: 630, alt: bio.name, type: "image/png" });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://joanduarte.com"),
    title: { default: bio.name, template: "%s · Joan Duarte" },
    description,
    openGraph: { title: bio.name, description, type: "website", locale: ogLocale, siteName: "Joan Duarte", images: [card("/opengraph-image")] },
    twitter: { card: "summary_large_image", title: bio.name, description, images: [card("/twitter-image")] },
    robots: { index: true, follow: true },
  };
}

// The reader's theme and sound picks, applied before first paint so the page
// never shows the other theme or the wrong headphones first. Without a pick,
// the page is light and quiet.
const theme = `var d=document.documentElement;d.classList.add("js");try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")d.dataset.theme=t;if(localStorage.getItem("sound")==="on")d.dataset.sound="on"}catch(e){}`;

// Plays the landing intro once per visit: only when the first page of the tab's
// session is the landing. Any first load marks the session, so a reload, the
// EN/ES switch, or coming back from a post does not replay it. With storage
// blocked, it plays on every full load of the landing.
const intro = `var v=1;try{v=!sessionStorage.getItem("seen");sessionStorage.setItem("seen","1")}catch(e){}if(v&&(location.pathname==="/"||location.pathname==="/es")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement;d.classList.add("intro");setTimeout(function(){d.classList.remove("intro")},3600)}`;

export default async function RootLayout({ children, params }: Params & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <script dangerouslySetInnerHTML={{ __html: intro }} />
      </head>
      <body>
        {/* Cross-fades the page on links inside the site (globals.css). */}
        <ViewTransition>{children}</ViewTransition>
        <BottomBlur />
        <CardTaps />
        <Analytics />
      </body>
    </html>
  );
}
