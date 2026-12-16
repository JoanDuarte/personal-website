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
const EXCLUDED = ["messi-trophy-press.jpg"];

function frontmatter(md: string) {
  const block = md.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
  if (!block) throw new Error("missing frontmatter");
  const field = (k: string) => block.match(new RegExp(`^${k}:\\s*"?(.*?)"?$`, "m"))?.[1] ?? "";
  const photos = [...block.matchAll(/^\s+-\s+(\S+)$/gm)].map((m) => m[1]);
  return { title: field("title"), date: field("date"), summary: field("summary"), photos };
}

// EXIF orientation (tag 0x0112) from a JPEG's APP1 segment; 1 when absent.
// sips reports stored pixels, browsers display rotated ones.
function orientation(jpeg: Buffer): number {
  let i = 2;
  while (i + 4 < jpeg.length && jpeg[i] === 0xff) {
    const marker = jpeg[i + 1];
    const len = jpeg.readUInt16BE(i + 2);
    if (marker === 0xe1 && jpeg.toString("latin1", i + 4, i + 8) === "Exif") {
      const tiff = i + 10;
      const le = jpeg.toString("latin1", tiff, tiff + 2) === "II";
      const u16 = (o: number) => (le ? jpeg.readUInt16LE(o) : jpeg.readUInt16BE(o));
      const u32 = (o: number) => (le ? jpeg.readUInt32LE(o) : jpeg.readUInt32BE(o));
      const ifd = tiff + u32(tiff + 4);
      for (let k = 0; k < u16(ifd); k++) {
        const entry = ifd + 2 + k * 12;
        if (u16(entry) === 0x0112) return u16(entry + 8);
      }
      return 1;
    }
    i += 2 + len;
  }
  return 1;
}

function dims(file: string) {
  const out = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", file], { encoding: "utf8" });
  const n = (k: string) => Number(out.match(new RegExp(`${k}: (\\d+)`))?.[1]);
  const [width, height] = [n("pixelWidth"), n("pixelHeight")];
  return orientation(readFileSync(file)) >= 5 ? { width: height, height: width } : { width, height };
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
    const html = body.replace(/<img( class="\w+")? src="([^"]+)">/g, (_, cls = "", src: string) => {
      const name = basename(src);
      const matches = meta.photos.filter((p) => basename(p).endsWith(name));
      if (matches.length !== 1) throw new Error(`${stem}: ${src} matches ${matches.length} frontmatter photos`);
      const source = join(writing, matches[0]);
      if (EXCLUDED.includes(basename(source))) throw new Error(`${stem}: ${basename(source)} is excluded`);
      mkdirSync(join("public/writing", slug), { recursive: true });
      const out = join("public/writing", slug, basename(source));
      const orig = dims(source);
      const resize = Math.max(orig.width, orig.height) > MAX_EDGE ? ["-Z", String(MAX_EDGE)] : [];
      execFileSync("sips", [...resize, "-s", "formatOptions", "72", source, "--out", out], { stdio: "ignore" });
      const { width, height } = dims(out);
      const url = `/writing/${slug}/${basename(source)}`;
      images.push(url);
      return `<img${cls} src="${url}" alt="" width="${width}" height="${height}" loading="lazy" decoding="async">`;
    });

    return { slug, title: meta.title, date: meta.date, dateLabel, summary: meta.summary, subtitle: unescape(subtitle), cover: images[0] ?? null, html };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

writeFileSync("src/data/posts.json", JSON.stringify(posts, null, 2) + "\n");
console.log(posts.map((p) => `${p.slug}: ${p.html.match(/<img/g)?.length ?? 0} photos`).join("\n"));
