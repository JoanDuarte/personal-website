#!/usr/bin/env node
import { execFileSync, spawn } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(fileURLToPath(new URL("../../../..", import.meta.url)));

function resolveOrcaBin() {
  if (process.env.ORCA_CLI_COMMAND) return process.env.ORCA_CLI_COMMAND;
  if (process.env.ORCA_DEV_REPO_ROOT) return "orca-dev";
  return "orca";
}

const ORCA = resolveOrcaBin();

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = rest[i + 1];
    if (next && !next.startsWith("--")) {
      opts[key] = next;
      i += 1;
    } else {
      opts[key] = true;
    }
  }
  return { command, opts };
}

function runOrca(args, { parseJson = true, allowFailure = false } = {}) {
  const fullArgs = parseJson && !args.includes("--json") ? [...args, "--json"] : args;
  try {
    const out = execFileSync(ORCA, fullArgs, {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    });
    if (!parseJson) return out;
    const trimmed = out.trim();
    return trimmed ? JSON.parse(trimmed) : {};
  } catch (error) {
    if (allowFailure) {
      return {
        ok: false,
        stderr: error.stderr ? String(error.stderr) : String(error.message),
        stdout: error.stdout ? String(error.stdout) : "",
      };
    }
    const detail = error.stderr ? String(error.stderr).trim() : String(error.message);
    throw new Error(`orca ${fullArgs.join(" ")} failed: ${detail}`);
  }
}

function getFreePort() {
  return new Promise((resolvePort, rejectPort) => {
    const server = createServer();
    server.unref();
    server.on("error", rejectPort);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolvePort(port));
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForHttpReady(url, expectedText, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = "no response";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status === 200) {
        const html = await res.text();
        if (html.includes(expectedText)) return;
        lastError = `HTTP 200 but missing expected text "${expectedText}"`;
      } else {
        lastError = `HTTP ${res.status}`;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${url} to become usable (${lastError})`);
}

function readPngDimensions(buffer) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(sig)) {
    throw new Error("Response is not a valid PNG image");
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function extractEvalValue(response) {
  const r = response?.result;
  let val = r;
  if (r && typeof r === "object") {
    if ("value" in r) val = r.value;
    else if ("result" in r) val = r.result;
  }
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

function extractScreenshotPath(response) {
  const r = response?.result ?? response;
  if (typeof r === "string") return r.trim();
  if (r && typeof r === "object") {
    for (const key of ["path", "filePath", "file", "screenshotPath"]) {
      if (typeof r[key] === "string" && r[key].length > 0) return r[key];
    }
  }
  throw new Error(`Could not locate screenshot path in Orca response: ${JSON.stringify(response)}`);
}

function extractPageId(response) {
  const r = response?.result ?? response;
  const id = r?.browserPageId ?? r?.tab?.browserPageId ?? r?.pageId;
  if (!id || typeof id !== "string") {
    throw new Error(`Could not locate browserPageId in Orca response: ${JSON.stringify(response)}`);
  }
  return id;
}

function saveScreenshot(pageId, destPath) {
  const res = runOrca(["screenshot", "--page", pageId]);
  const srcPath = extractScreenshotPath(res);
  copyFileSync(srcPath, destPath);
  return destPath;
}

function getConsoleErrors(pageId) {
  const res = runOrca(["console", "--page", pageId, "--limit", "100"]);
  const entries = res?.result?.entries ?? res?.result?.logs ?? res?.result ?? [];
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => {
    const level = String(entry?.level ?? entry?.type ?? "").toLowerCase();
    return level === "error" || level === "pageerror" || level === "assert";
  });
}

function getFailedLocalRequests(pageId, origin) {
  const isLocalHost = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
  const res = runOrca(["network", "--page", pageId, "--limit", "100"]);
  const entries = res?.result?.requests ?? res?.result?.entries ?? res?.result ?? [];
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry) => {
    const url = String(entry?.url ?? "");
    if (!url.startsWith(origin)) return false;
    if (isLocalHost && url.endsWith("/_vercel/insights/script.js")) return false;
    const status = Number(entry?.status ?? entry?.statusCode ?? 0);
    return status >= 400 || Boolean(entry?.failed) || Boolean(entry?.errorText);
  });
}

function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function cmdLaunch(opts) {
  const runId = typeof opts["run-id"] === "string" ? opts["run-id"] : `${Date.now()}-${process.pid}`;
  const mode = opts.mode === "dev" ? "dev" : "start";
  const runDir = join(tmpdir(), `verify-personal-website-${runId}`);
  const evidenceDir =
    typeof opts["evidence-dir"] === "string"
      ? resolve(opts["evidence-dir"])
      : join(tmpdir(), `verify-personal-website-evidence-${runId}`);

  mkdirSync(runDir, { recursive: true });
  mkdirSync(evidenceDir, { recursive: true });

  const bio = JSON.parse(readFileSync(join(REPO_ROOT, "src/data/bio.json"), "utf8"));
  let url = typeof opts.url === "string" ? opts.url.replace(/\/$/, "") : null;
  let pid = null;
  let logPath = null;

  if (!url) {
    if (mode === "start" && !opts["skip-build"]) {
      execFileSync("bun", ["run", "build"], {
        cwd: REPO_ROOT,
        stdio: "inherit",
      });
    }
    const port = opts.port ? Number(opts.port) : await getFreePort();
    url = `http://127.0.0.1:${port}`;
    logPath = join(runDir, "server.log");
    const logFd = openSync(logPath, "a");
    const nextArgs =
      mode === "dev"
        ? ["run", "dev", "--", "-H", "127.0.0.1", "-p", String(port)]
        : ["run", "start", "--", "-H", "127.0.0.1", "-p", String(port)];
    const child = spawn("bun", nextArgs, {
      cwd: REPO_ROOT,
      detached: true,
      stdio: ["ignore", logFd, logFd],
      env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: String(port) },
    });
    child.unref();
    pid = child.pid;
    try {
      await waitForHttpReady(url, bio.name);
    } catch (err) {
      if (pid && isProcessAlive(pid)) {
        try {
          process.kill(-pid, "SIGTERM");
        } catch {
          try {
            process.kill(pid, "SIGTERM");
          } catch {}
        }
      }
      throw err;
    }
  } else {
    await waitForHttpReady(url, bio.name);
  }

  const tabRes = runOrca(["tab", "create", "--url", url]);
  const browserPageId = extractPageId(tabRes);
  runOrca(["capture", "start", "--page", browserPageId]);
  runOrca(["wait", "--page", browserPageId, "--load", "load"]);

  const state = {
    runId,
    mode: opts.url ? "external" : mode,
    url,
    origin: new URL(url).origin,
    pid,
    logPath,
    browserPageId,
    runDir,
    evidenceDir,
    statePath: join(runDir, "state.json"),
    startedAt: new Date().toISOString(),
  };
  writeFileSync(state.statePath, JSON.stringify(state, null, 2), "utf8");
  return state;
}

async function cmdDoctor(state) {
  const checks = [];

  const statusRes = runOrca(["status"], { allowFailure: true });
  const orcaReachable = Boolean(statusRes?.ok && statusRes?.result?.runtime?.reachable);
  checks.push({
    name: "orca-runtime",
    ok: orcaReachable,
    detail: orcaReachable
      ? `reachable (appVersion=${statusRes.result.runtime.appVersion ?? "unknown"})`
      : "Orca runtime unreachable",
  });

  if (state.pid) {
    const alive = isProcessAlive(state.pid);
    checks.push({
      name: "server-process",
      ok: alive,
      detail: alive ? `pid ${state.pid} running` : `pid ${state.pid} not running`,
    });
  }

  let httpOk = false;
  let httpDetail = "";
  try {
    const res = await fetch(`${state.url}/`);
    const html = await res.text();
    const hasTitle = html.includes("<title>Joan Mateo Duarte Politi</title>");
    httpOk = res.status === 200 && hasTitle;
    httpDetail = `HTTP ${res.status}, titlePresent=${hasTitle}`;
  } catch (err) {
    httpDetail = err instanceof Error ? err.message : String(err);
  }
  checks.push({ name: "http-target", ok: httpOk, detail: httpDetail });

  const tabsRes = runOrca(["tab", "list"], { allowFailure: true });
  const tabs = tabsRes?.result?.tabs ?? tabsRes?.result ?? [];
  const tab = Array.isArray(tabs)
    ? tabs.find((t) => (t?.browserPageId ?? t?.id) === state.browserPageId)
    : null;
  const tabOk = Boolean(tab && String(tab.url ?? "").startsWith(state.origin));
  checks.push({
    name: "browser-tab",
    ok: tabOk,
    detail: tab
      ? `page=${state.browserPageId} url=${tab.url}`
      : `page ${state.browserPageId} not found in tab list`,
  });

  const ok = checks.every((c) => c.ok);
  return { ok, url: state.url, mode: state.mode, browserPageId: state.browserPageId, checks };
}

// The landing intro sets html.intro until about 3.6s after load.
const INTRO_DONE_FN = `document.readyState === 'complete' && !document.documentElement.classList.contains('intro') && Boolean(document.querySelector('button.orb-row'))`;

async function loadPage(pageId, url) {
  runOrca(["goto", "--page", pageId, "--url", url]);
  runOrca(["wait", "--page", pageId, "--load", "load"]);
  runOrca(["wait", "--page", pageId, "--fn", INTRO_DONE_FN.replace(" && Boolean(document.querySelector('button.orb-row'))", ""), "--timeout", "10000"]);
  await sleep(400);
}

function evalJson(pageId, expression) {
  return extractEvalValue(runOrca(["eval", "--page", pageId, "--expression", `JSON.stringify(${expression})`]));
}

function setViewport(pageId, vp) {
  const args = ["viewport", "--page", pageId, "--width", String(vp.width), "--height", String(vp.height)];
  if (vp.scale) args.push("--scale", String(vp.scale));
  if (vp.mobile) args.push("--mobile");
  runOrca(args);
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844, scale: 3, mobile: true },
];

const posts = () => JSON.parse(readFileSync(join(REPO_ROOT, "src/data/posts.json"), "utf8"));

async function driveHomeLayout(state) {
  const dir = join(state.evidenceDir, "home-layout");
  mkdirSync(dir, { recursive: true });
  const results = [];
  for (const vp of VIEWPORTS) {
    setViewport(state.browserPageId, vp);
    // The intro plays once per tab session; forget the visit so this load plays it.
    evalJson(state.browserPageId, `sessionStorage.removeItem("seen")`);
    runOrca(["goto", "--page", state.browserPageId, "--url", `${state.url}/`]);
    runOrca(["wait", "--page", state.browserPageId, "--load", "load"]);
    const during = evalJson(state.browserPageId, `{ intro: document.documentElement.classList.contains("intro"), reduced: matchMedia("(prefers-reduced-motion: reduce)").matches }`);
    const introPath = saveScreenshot(state.browserPageId, join(dir, `${vp.name}-intro.png`));
    runOrca(["wait", "--page", state.browserPageId, "--fn", INTRO_DONE_FN, "--timeout", "10000"]);
    await sleep(400);
    const m = evalJson(
      state.browserPageId,
      `(() => {
        const wrap = document.querySelector("main.wrap");
        const cols = [...document.querySelectorAll(".grid > span")];
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          wrapWidth: wrap?.getBoundingClientRect().width ?? 0,
          blocks: wrap?.children.length ?? 0,
          headings: [...document.querySelectorAll("main h2")].map((h) => h.textContent),
          cells: document.querySelectorAll(".grid i[data-t]").length,
          visibleColumns: cols.filter((c) => getComputedStyle(c).display !== "none").length,
          graphOverflows: (() => { const g = document.querySelector(".graph"); return g ? g.scrollWidth > g.clientWidth : true; })(),
          splashShown: getComputedStyle(document.querySelector(".splash")).display !== "none",
          lastBlockOpacity: Number(getComputedStyle(wrap.lastElementChild).opacity),
          contactLines: (() => { const p = wrap.lastElementChild; return Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)); })(),
        };
      })()`
    );
    const after = saveScreenshot(state.browserPageId, join(dir, `${vp.name}-after-intro.png`));
    const assertions = [
      { check: "introRunsOnFirstLoad", ok: during.intro || during.reduced, actual: during },
      { check: "noHorizontalScroll", ok: m.scrollWidth <= m.clientWidth, actual: [m.scrollWidth, m.clientWidth] },
      { check: "columnAtMost600", ok: m.wrapWidth > 0 && m.wrapWidth <= 600, actual: m.wrapWidth },
      { check: "twelveBlocks", ok: m.blocks === 12, actual: m.blocks },
      { check: "headings", ok: /^Contributions \([\d,]+ in the last year\)$/.test(m.headings[0] ?? "") && /^Writing \(\d+ posts\)$/.test(m.headings[1] ?? "") && m.headings.length === 2, actual: m.headings },
      { check: "graphHasAYear", ok: m.cells >= 365, actual: m.cells },
      { check: "graphFits", ok: !m.graphOverflows, actual: m.visibleColumns },
      { check: "splashGoneAfterIntro", ok: !m.splashShown, actual: m.splashShown },
      { check: "contentVisibleAfterIntro", ok: m.lastBlockOpacity === 1, actual: m.lastBlockOpacity },
      ...(vp.name === "desktop" ? [{ check: "contactOnOneLine", ok: m.contactLines === 1, actual: m.contactLines }] : []),
      { check: "noConsoleErrors", ok: getConsoleErrors(state.browserPageId).length === 0, actual: getConsoleErrors(state.browserPageId) },
      { check: "noFailedLocalRequests", ok: getFailedLocalRequests(state.browserPageId, state.origin).length === 0, actual: getFailedLocalRequests(state.browserPageId, state.origin) },
    ];
    results.push({ viewport: vp.name, ok: assertions.every((a) => a.ok), assertions, artifacts: { introPath, after } });
  }
  setViewport(state.browserPageId, VIEWPORTS[0]);
  return { feature: "home-layout", ok: results.every((r) => r.ok), results };
}

const EXPECTED_LINKS = [
  "https://dl3arn.vercel.app", "https://stevay.com/en", "https://catherby.app/en", "https://heyflare.app",
  "https://apps.apple.com/us/app/clikan-capture-your-real-life/id6754784652", "https://verelyn.com", "https://heyprive.com",
  "https://aequsy.vercel.app", "https://lacortineriadeco.com", "https://obraya-swart.vercel.app", "https://duamak.com.ar",
  "https://github.com/JoanDuarte/lc-checker", "https://github.com/JoanDuarte/grain-lineups",
  "https://github.com/stablyai/orca/pulls?q=is%3Apr+is%3Amerged+author%3AJoanDuarte",
  "https://github.com/BerriAI/litellm/pull/61027",
  "https://github.com/search?q=org%3Astrands-agents+is%3Apr+is%3Amerged+author%3AJoanDuarte&type=pullrequests",
  "https://github.com/nautechsystems/nautilus_trader/pulls?q=is%3Apr+is%3Amerged+author%3AJoanDuarte",
  "https://github.com/stablyai/orca/pulls?q=is%3Apr+is%3Amerged+author%3AJoanDuarte", "https://github.com/JoanDuarte/jdstack", "https://www.chess.com/member/joanduarte98",
  "https://www.goodreads.com/joanduarte", "https://github.com/JoanDuarte", "https://x.com/jotyduarte",
  "https://www.linkedin.com/in/joanduarte/",
];

const EXPECTED_DOTTED = [
  ["Rosario, Argentina", "https://www.google.com/maps/place/Rosario,+Santa+Fe,+Argentina"],
  ["I left university to mine crypto", "/writing/three-graphics-cards"],
  ["Physical commodity trading is what I'm most into right now", "/writing/vaca-muerta-build"],
];

async function driveLinksAndCards(state, opts) {
  const dir = join(state.evidenceDir, "links-and-cards");
  mkdirSync(dir, { recursive: true });
  await loadPage(state.browserPageId, `${state.url}/`);
  const data = evalJson(
    state.browserPageId,
    `({
      pills: [...document.querySelectorAll(".wrap .pill")].map((p) => ({ name: p.firstChild?.nextSibling?.textContent ?? "", href: p.getAttribute("href"), tag: p.tagName, card: Boolean(p.querySelector(".tip")), logo: p.querySelector("img")?.naturalWidth ?? 0 })),
      posts: [...document.querySelectorAll(".posts a.post")].map((a) => a.getAttribute("href")),
      mailto: [...document.querySelectorAll('a[href^="mailto:"]')].length,
    })`
  );
  const hrefs = data.pills.filter((p) => p.href?.startsWith("http")).map((p) => p.href);
  const checks = [
    { check: "externalLinksMatchDesign", ok: JSON.stringify(hrefs) === JSON.stringify(EXPECTED_LINKS), actual: hrefs },
    { check: "everyLogoLoads", ok: data.pills.every((p) => p.logo > 0), actual: data.pills.filter((p) => !p.logo).map((p) => p.name) },
    { check: "inceptionAndJdbrainAreNotLinks", ok: data.pills.filter((p) => p.tag === "SPAN").length === 2, actual: data.pills.filter((p) => p.tag === "SPAN").map((p) => p.name) },
    { check: "emailPill", ok: data.mailto === 1, actual: data.mailto },
    { check: "writingLinks", ok: JSON.stringify(data.posts) === JSON.stringify(posts().map((p) => `/writing/${p.slug}`)), actual: data.posts },
  ];

  runOrca(["hover", "--page", state.browserPageId, "--selector", 'a.pill[href^="https://catherby.app"]']);
  await sleep(400);
  const card = evalJson(
    state.browserPageId,
    `(() => { const t = document.querySelector('a.pill[href^="https://catherby.app"] .tip'); const s = getComputedStyle(t); return { display: s.display, text: t.innerText, lift: getComputedStyle(t.parentElement).transform }; })()`
  );
  const cardPath = saveScreenshot(state.browserPageId, join(dir, "hover-card.png"));
  checks.push({ check: "hoverCardShows", ok: card.display === "flex" && card.text.includes("Live") && card.text.includes("Click to open the site"), actual: card });
  checks.push({ check: "pillLiftsOnHover", ok: card.lift !== "none", actual: card.lift });

  runOrca(["hover", "--page", state.browserPageId, "--selector", ".grid > span:last-child i[data-t]"]);
  await sleep(300);
  const tip = evalJson(state.browserPageId, `getComputedStyle(document.querySelector(".grid > span:last-child i[data-t]"), "::after").content`);
  const tipPath = saveScreenshot(state.browserPageId, join(dir, "contribution-tooltip.png"));
  checks.push({ check: "contributionTooltip", ok: /^"(No contributions|\d+ contributions?) on [A-Z][a-z]{2} \d{1,2}"$/.test(tip), actual: tip });

  const dotted = evalJson(state.browserPageId, `[...document.querySelectorAll(".home a.ul")].map((a) => [a.firstChild.textContent.trim(), a.getAttribute("href")])`);
  checks.push({ check: "dottedLinks", ok: JSON.stringify(dotted) === JSON.stringify(EXPECTED_DOTTED), actual: dotted });

  runOrca(["hover", "--page", state.browserPageId, "--selector", "a.loc"]);
  await sleep(400);
  const map = evalJson(
    state.browserPageId,
    `(() => { const m = document.querySelector("a.loc .map"); const r = m.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.bottom - 10); return { display: getComputedStyle(m).display, width: r.width, text: m.innerText, onTop: m.contains(top), tiles: getComputedStyle(m.querySelector(".m")).backgroundImage.match(/map-6-\\d+-\\d+\\.png/g) }; })()`
  );
  const mapPath = saveScreenshot(state.browserPageId, join(dir, "map-card.png"));
  checks.push({
    check: "mapCardShows",
    ok: map.display === "block" && map.width === 240 && map.onTop && map.tiles?.length === 4 && ["Rosario, Santa Fe", "Open in Google Maps", "© OpenStreetMap"].every((t) => map.text.includes(t)),
    actual: map,
  });

  // Five real Tabs (the sound toggle, the theme toggle, the EN/ES switch, the orb, Rosario) open the map card by keyboard, above the next paragraph.
  runOrca(["eval", "--page", state.browserPageId, "--expression", "document.activeElement?.blur(); window.scrollTo(0, 0)"]);
  for (let i = 0; i < 5; i++) runOrca(["keypress", "--page", state.browserPageId, "--key", "Tab"]);
  await sleep(400);
  const mapFocus = evalJson(
    state.browserPageId,
    `(() => { const m = document.querySelector("a.loc .map"); const r = m.getBoundingClientRect(); const top = r.width ? document.elementFromPoint(r.left + r.width / 2, r.bottom - 10) : null; return { focused: document.activeElement?.classList.contains("loc"), documentFocused: document.hasFocus(), display: getComputedStyle(m).display, onTop: Boolean(top && m.contains(top)) }; })()`
  );
  checks.push({
    check: "mapCardOnKeyboardFocus",
    ok: mapFocus.focused && mapFocus.display === "block" && mapFocus.onTop,
    actual: mapFocus,
    advisory: !mapFocus.documentFocused,
  });

  // Four more Tabs from Rosario: the crypto link, Inception, DL3ARN, Stevay.
  for (let i = 0; i < 4; i++) runOrca(["keypress", "--page", state.browserPageId, "--key", "Tab"]);
  const focusCard = evalJson(state.browserPageId, `{ focused: document.activeElement?.getAttribute("href"), documentFocused: document.hasFocus(), card: getComputedStyle(document.querySelector('a.pill[href^="https://stevay.com"] .tip')).display }`);
  // When the Orca window is in the background the document has no focus and
  // :focus-visible cannot match; the check is then advisory.
  checks.push({
    check: "cardOnKeyboardFocus",
    ok: focusCard.focused === "https://stevay.com/en" && focusCard.card === "flex",
    actual: focusCard,
    advisory: !focusCard.documentFocused,
  });

  if (opts["check-external-links"]) {
    for (const href of EXPECTED_LINKS) {
      let status = 0;
      try {
        status = (await fetch(href, { redirect: "follow" })).status;
      } catch {}
      checks.push({ check: `external:${href}`, ok: status > 0 && status < 400, actual: status, advisory: true });
    }
  }

  return { feature: "links-and-cards", ok: checks.filter((c) => !c.advisory).every((c) => c.ok), checks, artifacts: { cardPath, mapPath, tipPath } };
}

async function driveVoiceOrb(state) {
  const dir = join(state.evidenceDir, "voice-orb");
  mkdirSync(dir, { recursive: true });
  await loadPage(state.browserPageId, `${state.url}/`);
  const read = () =>
    evalJson(
      state.browserPageId,
      `(() => { const b = document.querySelector("button.orb-row"); const bar = document.querySelector(".callbar"); return { label: b.querySelector(".t1").textContent, hint: b.querySelector(".t2").textContent, pressed: b.getAttribute("aria-pressed"), orb: document.querySelector(".orb").className, halo: getComputedStyle(document.querySelector(".orb .halo")).animationName, bar: bar ? { state: bar.querySelector(".s1").textContent, position: getComputedStyle(bar).position, z: getComputedStyle(bar).zIndex, inBody: bar.parentElement === document.body } : null }; })()`
    );
  const before = read();
  const beforePath = saveScreenshot(state.browserPageId, join(dir, "idle.png"));
  runOrca(["click", "--page", state.browserPageId, "--selector", "button.orb-row"]);
  await sleep(4000);
  const after = read();
  const afterPath = saveScreenshot(state.browserPageId, join(dir, "after-click.png"));
  runOrca(["eval", "--page", state.browserPageId, "--expression", `document.querySelector(".callbar button")?.click()`]);
  await sleep(500);
  const ended = read();
  const checks = [
    { check: "idleLabel", ok: before.label === "Talk to me" && before.hint === "Tap to ask me anything, in my own voice" && before.bar === null, actual: before },
    { check: "haloOnlyBreathes", ok: before.halo === "soft", actual: before.halo },
    // Without a granted microphone the call stays on Connecting or shows a short reason in the bar; either means the click reached ElevenLabs.
    { check: "clickOpensCallBar", ok: Boolean(after.bar?.inBody && after.bar.position === "fixed" && after.bar.z === "45" && after.bar.state), actual: after },
    { check: "endClosesBar", ok: ended.bar === null && ended.pressed === "false", actual: ended },
  ];
  return { feature: "voice-orb", ok: checks.every((c) => c.ok), checks, artifacts: { beforePath, afterPath } };
}

async function drivePosts(state) {
  const dir = join(state.evidenceDir, "posts");
  mkdirSync(dir, { recursive: true });
  const results = [];
  for (const vp of VIEWPORTS) {
    setViewport(state.browserPageId, vp);
    for (const post of posts()) {
      await loadPage(state.browserPageId, `${state.url}/writing/${post.slug}`);
      runOrca(["eval", "--page", state.browserPageId, "--expression", `document.querySelectorAll("main img").forEach((i) => (i.loading = "eager"))`]);
      runOrca(["wait", "--page", state.browserPageId, "--fn", `[...document.querySelectorAll("main img")].every((i) => i.complete)`, "--timeout", "15000"]);
      const m = evalJson(
        state.browserPageId,
        `(() => {
          const imgs = [...document.querySelectorAll("main img")];
          return {
            h1: document.querySelector("h1")?.textContent,
            back: document.querySelector("a.back")?.getAttribute("href"),
            images: imgs.length,
            broken: imgs.filter((i) => !i.naturalWidth).map((i) => i.src),
            ratioMismatch: imgs.filter((i) => i.getAttribute("width") && Math.abs(i.naturalWidth / i.naturalHeight - Number(i.getAttribute("width")) / Number(i.getAttribute("height"))) > 0.02).map((i) => i.src),
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            ogImage: document.querySelector('meta[property="og:image"]')?.content ?? null,
            halftone: Boolean(document.querySelector(".halftone canvas")),
            dots: Boolean(document.querySelector(".dots")),
          };
        })()`
      );
      const shot = saveScreenshot(state.browserPageId, join(dir, `${vp.name}-${post.slug}.png`));
      const assertions = [
        { check: "title", ok: m.h1 === post.title, actual: m.h1 },
        { check: "backToHome", ok: m.back === "/", actual: m.back },
        { check: "imagesLoad", ok: m.broken.length === 0, actual: m.broken },
        { check: "imageSizesMatchPixels", ok: m.ratioMismatch.length === 0, actual: m.ratioMismatch },
        { check: "noHorizontalScroll", ok: m.scrollWidth <= m.clientWidth, actual: [m.scrollWidth, m.clientWidth] },
        { check: "ogImage", ok: Boolean(m.ogImage), actual: m.ogImage },
        { check: "halftoneBackground", ok: m.halftone && !m.dots, actual: { halftone: m.halftone, dots: m.dots } },
        { check: "noPressPhoto", ok: !JSON.stringify(m).includes("messi-trophy-press"), actual: true },
      ];
      results.push({ viewport: vp.name, slug: post.slug, ok: assertions.every((a) => a.ok), assertions, screenshot: shot });
    }
  }
  setViewport(state.browserPageId, VIEWPORTS[0]);
  return { feature: "posts", ok: results.every((r) => r.ok), results };
}

async function driveMetadataAndSsr(state) {
  const dir = join(state.evidenceDir, "metadata-and-ssr");
  mkdirSync(dir, { recursive: true });
  const bio = JSON.parse(readFileSync(join(REPO_ROOT, "src/data/bio.json"), "utf8"));
  const escaped = (s) => s.replaceAll("'", "&#x27;");

  const homeRes = await fetch(`${state.url}/`);
  const html = await homeRes.text();
  const coop = homeRes.headers.get("cross-origin-opener-policy");
  const coep = homeRes.headers.get("cross-origin-embedder-policy");
  const htmlPath = join(dir, "home-ssr.html");
  writeFileSync(htmlPath, html, "utf8");

  const checks = [
    { check: "homeStatus200", ok: homeRes.status === 200, actual: homeRes.status },
    { check: "noCoopHeader", ok: !coop, actual: coop },
    { check: "noCoepHeader", ok: !coep, actual: coep },
    { check: "ssrTitle", ok: html.includes(`<title>${bio.name}</title>`), actual: bio.name },
    { check: "ssrDescription", ok: html.includes(escaped(bio.positioning)), actual: bio.positioning },
    { check: "ssrIdleLabelWithoutJs", ok: html.includes("Talk to me"), actual: true },
    { check: "ssrProse", ok: ["Inception Crypto", "Catherby", "nautilus_trader", "Jdbrain", "in the last year)"].every((t) => html.includes(t)), actual: true },
    { check: "ssrGraph", ok: (html.match(/data-t="/g) ?? []).length >= 365, actual: (html.match(/data-t="/g) ?? []).length },
    { check: "ssrOgImageMeta", ok: html.includes("opengraph-image"), actual: true },
    { check: "ssrTwitterImageMeta", ok: html.includes("twitter-image"), actual: true },
  ];

  for (const post of posts()) {
    const res = await fetch(`${state.url}/writing/${post.slug}`);
    const page = await res.text();
    const og = page.match(/<meta property="og:image" content="([^"]+)"/)?.[1] ?? null;
    checks.push({
      check: `post:${post.slug}`,
      ok: res.status === 200 && page.includes(`<title>${escaped(post.title)} · Joan Duarte</title>`) && page.includes('property="og:type" content="article"') && Boolean(og),
      actual: { status: res.status, og },
    });
  }

  const imageRoutes = [
    { path: "/opengraph-image", file: "opengraph-image.png", width: 1200, height: 630 },
    { path: "/twitter-image", file: "twitter-image.png", width: 1200, height: 630 },
    { path: "/apple-icon", file: "apple-icon.png", width: 180, height: 180 },
  ];
  const artifacts = { htmlPath };

  for (const route of imageRoutes) {
    const res = await fetch(`${state.url}${route.path}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const contentType = res.headers.get("content-type") ?? "";
    let dims = null;
    let dimOk = false;
    if (res.status === 200 && contentType.includes("image/png")) {
      dims = readPngDimensions(buf);
      dimOk = dims.width === route.width && dims.height === route.height;
      const outPath = join(dir, route.file);
      writeFileSync(outPath, buf);
      artifacts[route.file] = outPath;
    }
    checks.push({
      check: `route:${route.path}`,
      ok: res.status === 200 && contentType.includes("image/png") && dimOk,
      actual: { status: res.status, contentType, dims },
    });
  }

  const faviconRes = await fetch(`${state.url}/favicon.ico`);
  checks.push({ check: "route:/favicon.ico", ok: faviconRes.status === 200, actual: faviconRes.status });

  const notFoundRes = await fetch(`${state.url}/writing/verify-nonexistent-404`);
  checks.push({ check: "route:404", ok: notFoundRes.status === 404, actual: notFoundRes.status });

  return {
    feature: "metadata-and-ssr",
    ok: checks.every((c) => c.ok),
    checks,
    artifacts,
  };
}

async function cmdDrive(state, opts) {
  const requested = typeof opts.feature === "string" ? opts.feature : "all";
  const allFeatures = ["home-layout", "links-and-cards", "voice-orb", "posts", "metadata-and-ssr"];
  const selected = requested === "all" ? allFeatures : [requested];
  const results = [];

  for (const feature of selected) {
    if (feature === "home-layout") results.push(await driveHomeLayout(state));
    else if (feature === "links-and-cards") results.push(await driveLinksAndCards(state, opts));
    else if (feature === "voice-orb") results.push(await driveVoiceOrb(state));
    else if (feature === "posts") results.push(await drivePosts(state));
    else if (feature === "metadata-and-ssr") results.push(await driveMetadataAndSsr(state));
    else throw new Error(`Unknown feature: ${feature}`);
  }

  const report = {
    ok: results.every((r) => r.ok),
    url: state.url,
    mode: state.mode,
    evidenceDir: state.evidenceDir,
    completedAt: new Date().toISOString(),
    results,
  };
  const reportPath = join(state.evidenceDir, "report.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");
  return { ...report, reportPath };
}

async function cmdCleanup(state) {
  const closedTab = state.browserPageId
    ? runOrca(["tab", "close", "--page", state.browserPageId], { allowFailure: true })
    : null;

  let serverStopped = true;
  if (state.pid && isProcessAlive(state.pid)) {
    try {
      process.kill(-state.pid, "SIGTERM");
    } catch {
      try {
        process.kill(state.pid, "SIGTERM");
      } catch {}
    }
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline && isProcessAlive(state.pid)) {
      await sleep(100);
    }
    if (isProcessAlive(state.pid)) {
      try {
        process.kill(-state.pid, "SIGKILL");
      } catch {
        try {
          process.kill(state.pid, "SIGKILL");
        } catch {}
      }
      await sleep(200);
    }
    serverStopped = !isProcessAlive(state.pid);
  }

  if (state.runDir && existsSync(state.runDir)) {
    rmSync(state.runDir, { recursive: true, force: true });
  }

  const evidenceExists = Boolean(state.evidenceDir && existsSync(state.evidenceDir));
  const evidenceEntries = evidenceExists ? readdirSync(state.evidenceDir) : [];

  return {
    ok: serverStopped && evidenceExists,
    tabClosed: Boolean(closedTab?.ok ?? true),
    serverStopped,
    runDirRemoved: !existsSync(state.runDir),
    evidenceDir: state.evidenceDir,
    evidenceExists,
    evidenceEntries,
  };
}

function loadState(opts) {
  if (typeof opts.state !== "string") {
    throw new Error("Missing required --state <path-to-state.json>");
  }
  return JSON.parse(readFileSync(resolve(opts.state), "utf8"));
}

async function main() {
  const { command, opts } = parseArgs(process.argv.slice(2));
  if (!command || command === "--help" || command === "help") {
    console.log(
      [
        "Usage: node .agents/skills/verify-personal-website/scripts/verify.mjs <command> [options]",
        "",
        "Commands:",
        "  launch  [--mode start|dev] [--port <n>] [--url <url>] [--skip-build] [--evidence-dir <dir>]",
        "  doctor  --state <state.json>",
        "  drive   --state <state.json> [--feature all|home-layout|links-and-cards|voice-orb|posts|metadata-and-ssr] [--check-external-links]",
        "  cleanup --state <state.json>",
        "  all     [--mode start|dev] [--url <url>] [--skip-build] [--feature <name>] [--evidence-dir <dir>] [--check-external-links]",
      ].join("\n")
    );
    return;
  }

  if (command === "launch") {
    const state = await cmdLaunch(opts);
    console.log(JSON.stringify(state, null, 2));
    return;
  }
  if (command === "doctor") {
    const report = await cmdDoctor(loadState(opts));
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.ok ? 0 : 1);
  }
  if (command === "drive") {
    const report = await cmdDrive(loadState(opts), opts);
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.ok ? 0 : 1);
  }
  if (command === "cleanup") {
    const report = await cmdCleanup(loadState(opts));
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.ok ? 0 : 1);
  }
  if (command === "all") {
    const state = await cmdLaunch(opts);
    let doctorReport = null;
    let driveReport = null;
    let runError = null;
    try {
      doctorReport = await cmdDoctor(state);
      if (!doctorReport.ok) {
        throw new Error(`Doctor check failed: ${JSON.stringify(doctorReport.checks)}`);
      }
      driveReport = await cmdDrive(state, opts);
    } catch (err) {
      runError = err instanceof Error ? err.message : String(err);
    } finally {
      const cleanupReport = await cmdCleanup(state);
      const summary = {
        ok: !runError && Boolean(doctorReport?.ok) && Boolean(driveReport?.ok) && cleanupReport.ok,
        error: runError,
        doctor: doctorReport,
        drive: driveReport,
        cleanup: cleanupReport,
      };
      console.log(JSON.stringify(summary, null, 2));
      process.exit(summary.ok ? 0 : 1);
    }
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
