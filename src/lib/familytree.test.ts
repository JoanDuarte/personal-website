import { expect, test } from "bun:test";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import nextConfig from "../../next.config";

const get = (path: string, cookies?: Record<string, string>) =>
  unstable_getResponseFromNextConfig({ url: `https://joanduarte.com${path}`, nextConfig, cookies });

test.each(["/familytree", "/es/familytree", "/familytree.html", "/es/familytree.html"])("%s is noindex", async (path) => {
  expect((await get(path)).headers.get("x-robots-tag")).toBe("noindex, nofollow");
});

test.each(["/", "/es", "/writing/messi-and-me"])("%s stays indexable", async (path) => {
  expect((await get(path)).headers.get("x-robots-tag")).toBeNull();
});

test("lang=es opens the plain URL in Spanish and leaves the Spanish one alone", async () => {
  const plain = await get("/familytree", { lang: "es" });
  expect(plain.status).toBe(307);
  expect(plain.headers.get("location")).toBe("https://joanduarte.com/es/familytree");
  expect((await get("/es/familytree", { lang: "es" })).headers.get("location")).toBeNull();
});

test.each(["familytree.html", "es/familytree.html"])("public/%s has the robots noindex meta", async (file) => {
  const html = await Bun.file(new URL(`../../public/${file}`, import.meta.url)).text();
  expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
});
