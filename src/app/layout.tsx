import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { ThemeToggle } from "@/components/theme-toggle";
import bio from "@/data/bio.json";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://joanduarte.com"),
  title: { default: bio.name, template: "%s · Joan Duarte" },
  description: bio.positioning,
  openGraph: {
    title: bio.name,
    description: bio.positioning,
    type: "website",
    locale: "en_US",
    siteName: "Joan Duarte",
  },
  twitter: {
    card: "summary_large_image",
    title: bio.name,
    description: bio.positioning,
  },
  robots: { index: true, follow: true },
};

// Plays the landing intro once per full page load: client-side navigation back
// to "/" does not run this again, and the class is gone by then.
// The reader's theme pick, applied before first paint so the page never shows
// the other theme first. Without a pick, CSS follows the system.
const theme = `var d=document.documentElement;d.classList.add("js");try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")d.dataset.theme=t}catch(e){}`;

const intro = `if(location.pathname==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement;d.classList.add("intro");setTimeout(function(){d.classList.remove("intro")},3600)}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <script dangerouslySetInnerHTML={{ __html: intro }} />
      </head>
      <body>
        <div className="controls">
          <ThemeToggle />
        </div>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
