import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import bio from "@/data/bio.json";

export const size = { width: 1200, height: 630 };

// Satori cannot read CSS custom properties or oklch(); these mirror globals.css tokens.
const BACKGROUND = "#141416";
const FOREGROUND = "#ececef";
const SECONDARY = "#a5a5aa";

// Satori throws if no font is passed, so the font is read from disk instead of fetched.
export async function renderOgCard() {
  const font = await readFile(
    join(process.cwd(), "src/app/fonts/GeistMono-Regular.ttf")
  );

  return new ImageResponse(
    (
      <div
        style={{
          background: BACKGROUND,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          fontFamily: "Geist Mono",
        }}
      >
        <div
          style={{
            fontSize: 56,
            color: FOREGROUND,
            letterSpacing: "-0.01em",
            display: "flex",
          }}
        >
          {bio.name}
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 28,
            lineHeight: 1.5,
            color: SECONDARY,
            maxWidth: 900,
            display: "flex",
          }}
        >
          {bio.positioning}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist Mono", data: font, style: "normal" as const, weight: 400 },
      ],
    }
  );
}
