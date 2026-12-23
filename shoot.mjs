// node shoot.mjs <baseUrl> <outDir>: the four cards, EN and ES, desktop (hover) and phone (first tap).
import { mkdirSync } from "node:fs";
const { chromium, devices } = await import("/tmp/pw/node_modules/playwright/index.mjs");
const [base, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const cards = { strands: 'a.pill[href*="strands-agents"]', jdstack: 'a.pill[href$="/jdstack"]', verelyn: 'a.pill[href="https://verelyn.com"]', prive: 'a.pill[href="https://heyprive.com"]' };
const b = await chromium.launch();
const jobs = [];
for (const [dev, opts] of [["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }], ["phone", devices["iPhone 15 Pro"]]])
  for (const lang of ["en", "es"]) jobs.push((async () => {
    const ctx = await b.newContext({ ...opts, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(base + (lang === "en" ? "/" : "/es"), { waitUntil: "load" });
    await page.waitForFunction(() => !document.documentElement.classList.contains("intro"));
    for (const [name, sel] of Object.entries(cards)) {
      const pill = page.locator(sel), tip = pill.locator(".tip");
      await pill.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(300);
      if (name === "jdstack") { await page.locator("p", { has: page.locator(sel) }).screenshot({ path: `${out}/jdstack-text-${dev}-${lang}.png` }); }
      if (dev === "desktop") await pill.hover(); else await pill.tap();
      await tip.waitFor({ state: "visible" });
      await page.waitForTimeout(700);
      const r = await tip.evaluate((e) => { const t = e.getBoundingClientRect(); return { inView: t.left >= 0 && t.right <= innerWidth && t.bottom <= innerHeight, clipped: e.scrollWidth > e.clientWidth, sideScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth, p: e.closest("p").getBoundingClientRect().toJSON(), bottom: t.bottom, right: t.right }; });
      const w = page.viewportSize().width, y = Math.max(0, r.p.top - 16);
      await page.screenshot({ path: `${out}/${name}-${dev}-${lang}.png`, clip: dev === "desktop" ? { x: r.p.left - 60, y, width: Math.max(r.p.right, r.right) + 60 - (r.p.left - 60), height: Math.max(r.p.bottom, r.bottom) + 20 - y } : { x: 0, y, width: w, height: Math.max(r.p.bottom, r.bottom) + 20 - y } });
      console.log(name, dev, lang, JSON.stringify({ inView: r.inView, clipped: r.clipped, sideScroll: r.sideScroll }), "|", (await tip.innerText()).replace(/\n+/g, " / "), "|", await pill.getAttribute("href"));
      await page.mouse.move(2, 2);
      if (dev === "phone") await page.keyboard.press("Escape");
    }
    await ctx.close();
  })());
await Promise.all(jobs);
await b.close();
