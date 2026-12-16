// Imports the Writing posts from jdbrain into the site. Run on Joan's machine:
//   bun run posts:import [path-to-jdbrain]
// Text and metadata come from writing/*.md, layout from the approved HTML drafts
// in career/website-v7/post-drafts, photos from writing/photos (resized with sips).
// Writes src/data/posts.json and public/writing/<slug>/*.jpg.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const brain = process.argv[2] ?? join(process.env.HOME ?? "", "orca/jdbrain");
const writing = join(brain, "writing");
const drafts = join(brain, "career/website-v7/post-drafts");
const landing = readFileSync(join(brain, "career/website-v7/landing.html"), "utf8");
const MAX_EDGE = 1200;
// A smaller copy for slots up to 320px wide at 2x: the grids, and phones.
const SMALL_WIDTH = 640;
const ALTS: Record<string, string> = JSON.parse(readFileSync("scripts/photo-alts.json", "utf8"));
// Slot widths from globals.css: a 600px column, 20px phone padding, 8px gaps.
const SIZES: Record<string, string> = {
  big: "(max-width: 680px) calc(100vw - 40px), 600px",
  g2: "(max-width: 680px) calc(50vw - 24px), 296px",
  row3: "(max-width: 680px) calc(33vw - 19px), 195px",
  mosaic: "(max-width: 680px) calc(33vw - 19px), 195px",
  wide: "(max-width: 680px) calc(67vw - 29px), 398px",
};
const EXCLUDED = ["messi-trophy-press.jpg"];

function frontmatter(md: string) {
  const block = md.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
  if (!block) throw new Error("missing frontmatter");
  const field = (k: string) => block.match(new RegExp(`^${k}:\\s*"?(.*?)"?$`, "m"))?.[1] ?? "";
  const photos = [...block.matchAll(/^\s+-\s+(\S+)$/gm)].map((m) => m[1]);
  return { title: field("title"), date: field("date"), summary: field("summary"), photos };
}

// Byte offset of the EXIF orientation value (tag 0x0112) in a JPEG, with its
// byte order, or null when the file has none.
function orientationAt(jpeg: Buffer): { offset: number; le: boolean } | null {
  let i = 2;
  while (i + 4 < jpeg.length && jpeg[i] === 0xff) {
    const len = jpeg.readUInt16BE(i + 2);
    if (jpeg[i + 1] === 0xe1 && jpeg.toString("latin1", i + 4, i + 8) === "Exif") {
      const tiff = i + 10;
      const le = jpeg.toString("latin1", tiff, tiff + 2) === "II";
      const u16 = (o: number) => (le ? jpeg.readUInt16LE(o) : jpeg.readUInt16BE(o));
      const ifd = tiff + (le ? jpeg.readUInt32LE(tiff + 4) : jpeg.readUInt32BE(tiff + 4));
      for (let k = 0; k < u16(ifd); k++) {
        const entry = ifd + 2 + k * 12;
        if (u16(entry) === 0x0112) return { offset: entry + 8, le };
      }
      return null;
    }
    i += 2 + len;
  }
  return null;
}

function orientation(jpeg: Buffer): number {
  const at = orientationAt(jpeg);
  if (!at) return 1;
  return at.le ? jpeg.readUInt16LE(at.offset) : jpeg.readUInt16BE(at.offset);
}

// Phone photos store pixels sideways plus an EXIF tag that browsers honor and
// some link-preview crawlers do not. Rotate the pixels, then set the tag to 1.
const ROTATION: Record<number, string> = { 3: "180", 6: "90", 8: "270" };

function exportPhoto(source: string, out: string) {
  const before = orientation(readFileSync(source));
  if (before !== 1 && !ROTATION[before]) throw new Error(`${source}: mirrored EXIF orientation ${before}`);
  const rotate = ROTATION[before] ? ["-r", ROTATION[before]] : [];
  const { width, height } = dims(source);
  const resize = Math.max(width, height) > MAX_EDGE ? ["-Z", String(MAX_EDGE)] : [];
  execFileSync("sips", [...rotate, ...resize, "-s", "formatOptions", "72", source, "--out", out], { stdio: "ignore" });
  const jpeg = readFileSync(out);
  const at = orientationAt(jpeg);
  if (at) {
    if (at.le) jpeg.writeUInt16LE(1, at.offset);
    else jpeg.writeUInt16BE(1, at.offset);
    writeFileSync(out, jpeg);
  }
  if (orientation(readFileSync(out)) !== 1) throw new Error(`${out}: orientation is not 1`);
  return dims(out);
}

// The layout a photo sits in: its own class (big, wide), or the grid it is in.
function slot(kind: string, before: string) {
  if (kind === "big" || kind === "wide") return kind;
  return before.match(/<div class="(g2|row3|mosaic)">(?![\s\S]*<\/div>)/)?.[1] ?? "big";
}

// Writes <name>-640.jpg next to the photo and returns its URL.
function smallCopy(out: string) {
  const small = out.replace(/\.jpg$/, `-${SMALL_WIDTH}.jpg`);
  execFileSync("sips", ["--resampleWidth", String(SMALL_WIDTH), "-s", "formatOptions", "72", out, "--out", small], { stdio: "ignore" });
  return "/" + small.replace(/^public\//, "");
}

function dims(file: string) {
  const out = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", file], { encoding: "utf8" });
  const n = (k: string) => Number(out.match(new RegExp(`${k}: (\\d+)`))?.[1]);
  return { width: n("pixelWidth"), height: n("pixelHeight") };
}

const unescape = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');

rmSync("public/writing", { recursive: true, force: true });
const posts = readdirSync(writing)
  .filter((f) => f.endsWith(".md"))
  .map((file) => {
    const stem = file.replace(/\.md$/, "");
    const slug = stem.replace(/^\d{4}-/, "");
    const meta = frontmatter(readFileSync(join(writing, file), "utf8"));
    const draft = readFileSync(join(drafts, `${stem}.html`), "utf8");

    const dateLabel = draft.match(/<div class="date">(.*?)<\/div>/)?.[1];
    if (!dateLabel) throw new Error(`${stem}: draft has no date`);
    const body = draft
      .slice(draft.indexOf("</h1>"), draft.lastIndexOf("</div></div></body>"))
      .replace(/^<\/h1><div class="date">.*?<\/div>/, "")
      .replace(/\n{2,}/g, "\n")
      .trim();

    const pt = new RegExp(`<span class="pt">${meta.title}</span><span class="ps">(.*?)</span>`);
    const subtitle = landing.match(pt)?.[1];
    if (!subtitle) throw new Error(`${stem}: no Writing row in landing.html titled "${meta.title}"`);

    const images: string[] = [];
    const html = body.replace(/<img( class="(\w+)")? src="([^"]+)">/g, (_, cls = "", kind = "", src: string, at: number) => {
      const name = basename(src);
      const matches = meta.photos.filter((p) => basename(p).endsWith(name));
      if (matches.length !== 1) throw new Error(`${stem}: ${src} matches ${matches.length} frontmatter photos`);
      const source = join(writing, matches[0]);
      if (EXCLUDED.includes(basename(source))) throw new Error(`${stem}: ${basename(source)} is excluded`);
      mkdirSync(join("public/writing", slug), { recursive: true });
      const out = join("public/writing", slug, basename(source));
      const { width, height } = exportPhoto(source, out);
      const url = `/writing/${slug}/${basename(source)}`;
      images.push(url);
      // A big photo that opens the post is its LCP element (Messi and me), so it is not lazy.
      const lazy = images.length === 1 && kind === "big" ? "" : ' loading="lazy"';
      const alt = ALTS[basename(source)];
      if (!alt) throw new Error(`${stem}: no alt text for ${basename(source)} in scripts/photo-alts.json`);
      const responsive = width > SMALL_WIDTH ? ` srcset="${smallCopy(out)} ${SMALL_WIDTH}w, ${url} ${width}w" sizes="${SIZES[slot(kind, body.slice(0, at))]}"` : "";
      return `<img${cls} src="${url}"${responsive} alt="${alt.replace(/"/g, "&quot;")}" width="${width}" height="${height}"${lazy} decoding="async">`;
    });

    return { slug, title: meta.title, date: meta.date, dateLabel, summary: meta.summary, subtitle: unescape(subtitle), cover: images[0] ?? null, html };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

writeFileSync("src/data/posts.json", JSON.stringify(posts, null, 2) + "\n");
console.log(posts.map((p) => `${p.slug}: ${p.html.match(/<img/g)?.length ?? 0} photos`).join("\n"));
