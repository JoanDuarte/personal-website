#!/usr/bin/env node
// Taps the pill and map cards on phone viewports with touch emulation, in
// Chromium and WebKit, and hovers them on desktop. Playwright is not a repo
// dependency: install it anywhere and pass its path.
//
//   npm i --prefix /tmp/pw playwright && npx --prefix /tmp/pw playwright install chromium webkit
//   PLAYWRIGHT=/tmp/pw/node_modules/playwright/index.mjs \
//     node .agents/skills/verify-personal-website/scripts/touch-cards.mjs <baseUrl> <outDir>
//
// Exits 0 only when every check passes. Writes screenshots and one video per
// phone run to <outDir>.
import { mkdirSync } from "node:fs";

const { chromium, webkit, devices } = await import(process.env.PLAYWRIGHT ?? "playwright");
const [base = "http://127.0.0.1:3000", out = "/tmp/touch-cards"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
};

async function open(ctx, path) {
  // Outbound links open as a stub page, so a navigation is counted without leaving the machine.
  await ctx.route(/^(?!http:\/\/(127\.0\.0\.1|localhost))/, (r) =>
    r.request().resourceType() === "document" ? r.fulfill({ body: "opened" }) : r.abort(),
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(3000);
  await page.goto(base + path);
  await page.waitForFunction(() => !document.documentElement.classList.contains("intro"), null, { timeout: 10000 });
  return page;
}

async function phone(engine, label, device) {
  const ctx = await engine.newContext({ ...device, recordVideo: { dir: `${out}/${label}-video`, size: device.viewport } });
  const page = await open(ctx, "/");
  const popups = [];
  ctx.on("page", (p) => popups.push(p));
  const opened = async (fn) => {
    // A new tab can take a few seconds to show up on a busy machine, so wait
    // for one before counting, then a little longer to catch a second.
    const before = popups.length;
    const popup = ctx.waitForEvent("page", { timeout: 3000 }).catch(() => null);
    try {
      await fn();
    } catch {
      return -1;
    }
    await popup;
    await page.waitForTimeout(500);
    return popups.length - before;
  };
  const shot = (name) => page.screenshot({ path: `${out}/${label}-${name}.png` });
  const noScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  // The page's left margin: cards keep 12px from the edge, so nothing sits at x=4.
  const outside = { tap: () => page.touchscreen.tap(4, 200) };
  const pill = (href) => page.locator(`a.pill[href^="${href}"]`);
  const catherby = pill("https://catherby.app");
  const stevay = pill("https://stevay.com");

  await catherby.scrollIntoViewIfNeeded();
  let n = await opened(() => catherby.tap());
  check(`${label}: first tap opens the card`, (await catherby.locator(".tip").isVisible()) && n === 0, `navigations=${n}`);
  await shot("1-tap-open");
  const hint = (await catherby.locator(".tip .cta").innerText()).trim();
  check(`${label}: the hint says to tap again`, hint === "Tap again to open", hint);

  n = await opened(() => stevay.tap());
  check(
    `${label}: tapping another pill switches cards`,
    (await stevay.locator(".tip").isVisible()) && !(await catherby.locator(".tip").isVisible()) && n === 0,
  );
  await shot("2-tap-other");

  n = await opened(() => outside.tap());
  check(`${label}: tapping outside closes the card`, !(await stevay.locator(".tip").isVisible()) && n === 0);
  await shot("3-tap-outside");

  await catherby.tap();
  await page.keyboard.press("Escape");
  check(`${label}: Escape closes the card`, !(await catherby.locator(".tip").isVisible()));

  await catherby.tap();
  await shot("4-open-again");
  n = await opened(() => catherby.tap());
  check(`${label}: second tap on the pill opens the link`, n === 1, `navigations=${n}`);
  await outside.tap();

  await catherby.tap();
  n = await opened(() => catherby.locator(".tip .td").tap());
  check(`${label}: tap on the open card opens the link`, n === 1, `navigations=${n}`);
  await outside.tap();

  const bare = page.locator("a.pill:not(:has(.tip))").first();
  await bare.scrollIntoViewIfNeeded();
  n = await opened(() => bare.tap());
  check(`${label}: a pill without a card opens on the first tap`, n === 1, `navigations=${n}`);

  const span = page.locator("span.pill:has(.tip)").first();
  await span.scrollIntoViewIfNeeded();
  n = await opened(() => span.tap());
  check(`${label}: a pill that is not a link opens its card`, (await span.locator(".tip").isVisible()) && n === 0);
  await outside.tap();

  // Every card on the landing, one at a time: inside the viewport, no sideways scroll.
  const { width: vw, height: vh } = device.viewport;
  const owners = await page.locator(".pill:has(.tip), a.loc").all();
  const misfits = [];
  for (const [i, el] of owners.entries()) {
    await outside.tap();
    await el.scrollIntoViewIfNeeded();
    await el.tap().catch(() => {});
    await page.waitForTimeout(300);
    const box = await el.locator(".tip, .map").boundingBox();
    const fits = box && box.x >= 0 && box.x + box.width <= vw && box.y >= 0 && box.y + box.height <= vh && (await noScroll());
    if (!fits) {
      misfits.push(`#${i} ${box ? [box.x, box.y, box.width, box.height].map(Math.round).join(",") : "hidden"}`);
      await shot(`misfit-${i}`);
    }
  }
  check(`${label}: all ${owners.length} landing cards fit ${vw}x${vh}`, misfits.length === 0, misfits.join("; "));
  await shot("5-last-card");

  const loc = page.locator("a.loc").first();
  await outside.tap();
  await loc.scrollIntoViewIfNeeded();
  n = await opened(() => loc.tap());
  check(`${label}: first tap on Rosario opens the map card`, (await loc.locator(".map").isVisible()) && n === 0);
  await shot("6-map");
  await ctx.close();

  {
    const c = await engine.newContext(device);
    const p = await open(c, "/es");
    const pill = p.locator('a.pill[href^="https://catherby.app"]');
    await pill.scrollIntoViewIfNeeded();
    await pill.tap();
    await p.waitForTimeout(300);
    const hint = (await pill.locator(".tip .cta").innerText()).trim();
    check(`${label}: the Spanish hint says to tap again`, hint === "Tocá de nuevo para abrir", hint);
    await p.screenshot({ path: `${out}/${label}-es-hint.png` });
    await c.close();
  }

  for (const path of ["/writing/vaca-muerta-build", "/es/writing/vaca-muerta-build"]) {
    const c = await engine.newContext(device);
    const p = await open(c, path);
    const l = p.locator("a.loc").first();
    await l.scrollIntoViewIfNeeded();
    await l.tap();
    await p.waitForTimeout(300);
    const box = await l.locator(".map").boundingBox();
    check(`${label}: map card on ${path} opens and fits`, !!box && box.x >= 0 && box.x + box.width <= vw);
    await p.screenshot({ path: `${out}/${label}-post-${path.replaceAll("/", "_")}.png` });
    await c.close();
  }
}

async function desktop(engine, label) {
  const ctx = await engine.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await open(ctx, "/");
  const p = page.locator('a.pill[href^="https://catherby.app"]');
  await p.hover();
  await page.waitForTimeout(400);
  check(`${label}: hover shows the card`, await p.locator(".tip").isVisible());
  const hint = (await p.locator(".tip .cta").innerText()).trim();
  check(`${label}: the hint says click`, hint === "Click to open the site ↗", hint);
  await page.screenshot({ path: `${out}/${label}-hover.png` });
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  check(`${label}: moving away hides the card`, !(await p.locator(".tip").isVisible()));
  let popup = ctx.waitForEvent("page", { timeout: 3000 }).catch(() => null);
  await p.click();
  check(`${label}: first click opens the link`, !!(await popup));

  // Keyboard: focus shows the card, Enter opens the link on the first press.
  await page.bringToFront();
  // WebKit skips links on Tab by default, so focus the pill and press a key
  // to make it :focus-visible.
  await p.focus();
  await page.keyboard.press("Shift");
  await page.waitForTimeout(400);
  check(`${label}: keyboard focus shows the card`, await p.locator(".tip").isVisible());
  await page.screenshot({ path: `${out}/${label}-focus.png` });
  const pages = ctx.pages().length;
  popup = ctx.waitForEvent("page", { timeout: 3000 }).catch(() => null);
  await page.keyboard.press("Enter");
  await popup;
  await page.waitForTimeout(300);
  check(`${label}: Enter opens the link on the first press`, ctx.pages().length === pages + 1);
  await ctx.close();
}

for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch();
  await phone(browser, `${name}-iphone-se`, devices["iPhone SE (3rd gen)"]);
  await phone(browser, `${name}-iphone-15-pro-max`, devices["iPhone 15 Pro Max"]);
  await desktop(browser, `${name}-desktop`);
  await browser.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
