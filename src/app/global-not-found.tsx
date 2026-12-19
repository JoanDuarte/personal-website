import type { Metadata } from "next";
import Link from "next/link";
import { Backdrop } from "@/components/backdrop";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://joanduarte.com"),
  title: "Not found · Joan Duarte",
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <div className="site article-page">
          <Backdrop />
          <main className="wrap article">
            <Link className="back" href="/">
              ← Joan Duarte
            </Link>
            <h1>This page does not exist.</h1>
          </main>
        </div>
      </body>
    </html>
  );
}
