import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import bio from "@/data/bio.json";

export const size = { width: 1200, height: 630 };

// Satori cannot read CSS custom properties; these mirror globals.css. With no
// fonts option it renders in its bundled Noto Sans.
export async function renderOgCard() {
  const avatar = await readFile(join(process.cwd(), "public/images/joan-avatar.jpg"));

  return new ImageResponse(
    (
      <div
        style={{
          background: "#fbfbfd",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "0 96px",
          gap: 56,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 232,
            height: 232,
            borderRadius: 116,
            padding: 8,
            background: "linear-gradient(135deg, #c7c7cc, #f5f5f7, #8e8e93, #e5e5ea)",
          }}
        >
          <img
            src={`data:image/jpeg;base64,${avatar.toString("base64")}`}
            alt=""
            width={216}
            height={216}
            style={{ borderRadius: 108, objectFit: "cover" }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ fontSize: 60, color: "#1d1d1f", letterSpacing: "-0.02em", display: "flex" }}>Joan Duarte</div>
          <div style={{ marginTop: 20, fontSize: 30, lineHeight: 1.45, color: "#6e6e73", display: "flex" }}>
            {bio.positioning}
          </div>
        </div>
      </div>
    ),
    size
  );
}
