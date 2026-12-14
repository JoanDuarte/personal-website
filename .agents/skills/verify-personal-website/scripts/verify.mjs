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

function saveSnapshot(pageId, destPath, extraFlags = []) {
  const text = runOrca(["snapshot", "--page", pageId, ...extraFlags], { parseJson: false });
  writeFileSync(destPath, text, "utf8");
  return text;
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

function getNetworkEntries(pageId) {
  const res = runOrca(["network", "--page", pageId, "--limit", "100"]);
  const entries = res?.result?.requests ?? res?.result?.entries ?? res?.result ?? [];
  return Array.isArray(entries) ? entries : [];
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

const ORB_READY_FN = `(() => {
  const btn = document.querySelector('button[aria-label="Talk to Joan"]');
  if (!btn || getComputedStyle(btn).display === 'none') return false;
  const r = btn.getBoundingClientRect();
  const hasTexture = performance
    .getEntriesByType('resource')
    .some((e) => e.name.includes('/images/perlin-noise.png') && e.responseEnd > 0);
  return hasTexture && r.width >= 50 && r.height >= 50 && Boolean(btn.querySelector('canvas'));
})()`;

async function waitForOrbReady(pageId) {
  runOrca(["wait", "--page", pageId, "--load", "load"]);
  runOrca([
    "wait",
    "--page",
    pageId,
    "--fn",
    "document.fonts.status === 'loaded'",
    "--timeout",
    "10000",
  ]);
  runOrca([
    "wait",
    "--page",
    pageId,
    "--fn",
    ORB_READY_FN,
    "--timeout",
    "15000",
  ]);
  await sleep(700);
  runOrca([
    "wait",
    "--page",
    pageId,
    "--fn",
    ORB_READY_FN,
    "--timeout",
    "5000",
  ]);
}

async function driveHomeLayout(state) {
  const dir = join(state.evidenceDir, "home-layout");
  mkdirSync(dir, { recursive: true });
  const bio = JSON.parse(readFileSync(join(REPO_ROOT, "src/data/bio.json"), "utf8"));
  const viewports = [
    { name: "desktop", width: 1440, height: 900, mobile: false, expectStacked: false },
    { name: "laptop", width: 1280, height: 720, mobile: false, expectStacked: false },
    { name: "phone", width: 390, height: 844, scale: 3, mobile: true, expectStacked: true },
  ];

  const results = [];
  for (const vp of viewports) {
    const vpArgs = [
      "viewport",
      "--page",
      state.browserPageId,
      "--width",
      String(vp.width),
      "--height",
      String(vp.height),
    ];
    if (vp.scale) vpArgs.push("--scale", String(vp.scale));
    if (vp.mobile) vpArgs.push("--mobile");
    runOrca(vpArgs);
    runOrca(["reload", "--page", state.browserPageId]);
    await waitForOrbReady(state.browserPageId);

    const evalRes = runOrca([
      "eval",
      "--page",
      state.browserPageId,
      "--expression",
      `(() => {
        const doc = document.documentElement;
        const h1 = document.querySelector("h1");
        const positioning = h1?.nextElementSibling;
        const container = document.querySelector(".vignette");
        const rows = [...document.querySelectorAll("main ul li")];
        const firstDate = rows[0]?.querySelector("span");
        const dateDisplay = firstDate ? getComputedStyle(firstDate).display : null;
        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          scrollWidth: doc.scrollWidth,
          scrollHeight: doc.scrollHeight,
          fitsVertical: doc.scrollHeight <= window.innerHeight,
          fitsHorizontal: doc.scrollWidth <= window.innerWidth,
          columnWidth: container ? Math.round(container.getBoundingClientRect().width) : 0,
          h1Text: h1?.textContent?.trim() ?? "",
          positioningText: positioning?.textContent?.trim() ?? "",
          rowCount: rows.length,
          dateDisplay,
          hasEmDash: document.body.innerText.includes("\\u2014"),
          orbButtonVisible: Boolean(document.querySelector('button[aria-label="Talk to Joan"]')),
        };
      })()`,
    ]);
    const metrics = extractEvalValue(evalRes);
    const consoleErrors = getConsoleErrors(state.browserPageId);
    const failedLocal = getFailedLocalRequests(state.browserPageId, state.origin);
    const snapshotPath = join(dir, `${vp.name}.aria.txt`);
    const screenshotPath = join(dir, `${vp.name}.png`);
    saveSnapshot(state.browserPageId, snapshotPath);
    saveScreenshot(state.browserPageId, screenshotPath);

    const assertions = [
      { check: "fitsVertical", ok: metrics.fitsVertical === true, actual: `${metrics.scrollHeight} <= ${metrics.innerHeight}` },
      { check: "fitsHorizontal", ok: metrics.fitsHorizontal === true, actual: `${metrics.scrollWidth} <= ${metrics.innerWidth}` },
      { check: "columnMaxWidth", ok: metrics.columnWidth > 0 && metrics.columnWidth <= 560, actual: metrics.columnWidth },
      { check: "h1MatchesBio", ok: metrics.h1Text === bio.name, actual: metrics.h1Text },
      { check: "positioningMatchesBio", ok: metrics.positioningText === bio.positioning, actual: metrics.positioningText },
      { check: "fiveFactRows", ok: metrics.rowCount === 5, actual: metrics.rowCount },
      {
        check: "dateColumnLayout",
        ok: vp.expectStacked ? metrics.dateDisplay === "block" : metrics.dateDisplay === "inline-block",
        actual: metrics.dateDisplay,
      },
      { check: "noEmDash", ok: metrics.hasEmDash === false, actual: metrics.hasEmDash },
      { check: "orbMounted", ok: metrics.orbButtonVisible === true, actual: metrics.orbButtonVisible },
      { check: "zeroConsoleErrors", ok: consoleErrors.length === 0, actual: consoleErrors },
      { check: "zeroFailedLocalRequests", ok: failedLocal.length === 0, actual: failedLocal },
    ];

    results.push({
      viewport: vp.name,
      ok: assertions.every((a) => a.ok),
      metrics,
      assertions,
      artifacts: { snapshotPath, screenshotPath },
    });
  }

  runOrca(["viewport", "--page", state.browserPageId, "--reset"]);
  return {
    feature: "home-layout",
    ok: results.every((r) => r.ok),
    viewports: results,
  };
}

async function driveLinksAndFacts(state, opts) {
  const dir = join(state.evidenceDir, "links-and-facts");
  mkdirSync(dir, { recursive: true });
  const projects = JSON.parse(readFileSync(join(REPO_ROOT, "src/data/projects.json"), "utf8"));
  const expectedProjects = ["Catherby", "Verelyn", "Flare", "Privé", "Inception Crypto", "DL3ARN"];
  const expectedSocials = [
    { text: "GitHub", href: "https://github.com/JoanDuarte" },
    { text: "LinkedIn", href: "https://www.linkedin.com/in/joanduarte" },
    { text: "X", href: "https://x.com/jotyduarte" },
  ];

  runOrca(["viewport", "--page", state.browserPageId, "--width", "1440", "--height", "900"]);
  runOrca(["reload", "--page", state.browserPageId]);
  await waitForOrbReady(state.browserPageId);

  const evalRes = runOrca([
    "eval",
    "--page",
    state.browserPageId,
    "--expression",
    `(() => {
      const resolveToken = (name) => {
        const el = document.createElement("span");
        el.style.color = "var(" + name + ")";
        document.body.appendChild(el);
        const color = getComputedStyle(el).color;
        el.remove();
        return color;
      };
      const tokens = {
        foreground: resolveToken("--foreground"),
        secondary: resolveToken("--text-secondary"),
        tertiary: resolveToken("--text-tertiary"),
      };
      const links = [...document.querySelectorAll("main a")].map((a) => {
        const s = getComputedStyle(a);
        return {
          text: a.textContent?.trim() ?? "",
          href: a.getAttribute("href") ?? "",
          target: a.getAttribute("target") ?? "",
          rel: a.getAttribute("rel") ?? "",
          inNav: Boolean(a.closest("nav")),
          color: s.color,
          decorationColor: s.textDecorationColor,
        };
      });
      const bloorfySpan = [...document.querySelectorAll("main ul li span")].find(
        (el) => el.textContent?.trim() === "Bloorfy"
      );
      return { tokens, links, bloorfyIsPlainText: Boolean(bloorfySpan && !bloorfySpan.closest("a")) };
    })()`,
  ]);
  const data = extractEvalValue(evalRes);

  const byName = new Map(projects.map((p) => [p.name, p]));
  const checks = [];
  checks.push({
    check: "totalLinkCount",
    ok: data.links.length === expectedProjects.length + expectedSocials.length,
    actual: data.links.length,
  });
  checks.push({
    check: "bloorfyNotLinked",
    ok: data.bloorfyIsPlainText === true,
    actual: data.bloorfyIsPlainText,
  });

  for (const name of expectedProjects) {
    const expected = byName.get(name);
    const link = data.links.find((l) => l.text === name && !l.inNav);
    const expectedColor = expected.status === "active" ? data.tokens.foreground : data.tokens.secondary;
    checks.push({
      check: `projectLink:${name}`,
      ok: Boolean(
        link &&
          link.href === expected.link &&
          link.target === "_blank" &&
          link.rel === "noreferrer" &&
          link.color === expectedColor &&
          link.decorationColor === data.tokens.tertiary
      ),
      actual: link ?? "missing",
    });
  }

  for (const social of expectedSocials) {
    const link = data.links.find((l) => l.text === social.text && l.inNav);
    checks.push({
      check: `socialLink:${social.text}`,
      ok: Boolean(
        link &&
          link.href === social.href &&
          link.target === "_blank" &&
          link.rel === "noreferrer" &&
          link.color === data.tokens.tertiary &&
          link.decorationColor === data.tokens.tertiary
      ),
      actual: link ?? "missing",
    });
  }

  runOrca(["focus", "--page", state.browserPageId, "--selector", 'button[aria-label="Talk to Joan"]']);
  const orbFocus = extractEvalValue(
    runOrca([
      "eval",
      "--page",
      state.browserPageId,
      "--expression",
      `document.activeElement?.getAttribute("aria-label") ?? ""`,
    ])
  );
  runOrca(["focus", "--page", state.browserPageId, "--selector", 'nav a[href="https://github.com/JoanDuarte"]']);
  const navFocus = extractEvalValue(
    runOrca([
      "eval",
      "--page",
      state.browserPageId,
      "--expression",
      `document.activeElement?.textContent?.trim() ?? ""`,
    ])
  );
  checks.push({ check: "keyboardFocusOrb", ok: orbFocus === "Talk to Joan", actual: orbFocus });
  checks.push({ check: "keyboardFocusSocial", ok: navFocus === "GitHub", actual: navFocus });

  const snapshotPath = join(dir, "links.aria.txt");
  saveSnapshot(state.browserPageId, snapshotPath, ["--interactive", "--urls"]);

  let externalResults = null;
  if (opts["check-external-links"]) {
    externalResults = [];
    for (const link of data.links) {
      let status = 0;
      let err = null;
      try {
        const res = await fetch(link.href, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(15000),
          headers: { "user-agent": "Mozilla/5.0" },
        });
        status = res.status;
      } catch (e) {
        err = e instanceof Error ? e.message : String(e);
      }
      externalResults.push({ text: link.text, href: link.href, status, error: err });
    }
    writeFileSync(join(dir, "external-links.json"), JSON.stringify(externalResults, null, 2), "utf8");
  }

  const jsonPath = join(dir, "links.json");
  writeFileSync(jsonPath, JSON.stringify({ data, checks, externalResults }, null, 2), "utf8");
  runOrca(["viewport", "--page", state.browserPageId, "--reset"]);

  return {
    feature: "links-and-facts",
    ok: checks.every((c) => c.ok),
    checks,
    externalResults,
    artifacts: { snapshotPath, jsonPath },
  };
}

async function driveVoiceOrbAndGrid(state) {
  const dir = join(state.evidenceDir, "voice-orb-and-grid");
  mkdirSync(dir, { recursive: true });

  runOrca(["viewport", "--page", state.browserPageId, "--width", "1440", "--height", "900"]);
  runOrca(["reload", "--page", state.browserPageId]);
  await waitForOrbReady(state.browserPageId);

  const beforeState = extractEvalValue(
    runOrca([
      "eval",
      "--page",
      state.browserPageId,
      "--expression",
      `(() => {
        const btn = document.querySelector('button[aria-label="Talk to Joan"]');
        const orbCanvas = btn?.querySelector("canvas");
        const orbRect = btn?.getBoundingClientRect();
        const gridHost = document.querySelector('div[aria-hidden="true"].fixed.inset-0, div[aria-hidden].fixed.inset-0');
        const gridCanvas = gridHost?.querySelector("canvas");
        const gridRect = gridCanvas?.getBoundingClientRect();
        const liveLabel = document.querySelector('[aria-live="polite"]');
        return {
          crossOriginIsolated: window.crossOriginIsolated,
          hasOrbButton: Boolean(btn),
          ariaPressed: btn?.getAttribute("aria-pressed"),
          orbWidth: orbRect ? Math.round(orbRect.width) : 0,
          orbHeight: orbRect ? Math.round(orbRect.height) : 0,
          hasOrbCanvas: Boolean(orbCanvas),
          hasGridCanvas: Boolean(gridCanvas),
          gridWidth: gridRect ? Math.round(gridRect.width) : 0,
          gridHeight: gridRect ? Math.round(gridRect.height) : 0,
          labelText: liveLabel?.textContent?.trim() ?? "",
        };
      })()`,
    ])
  );

  const idleConsoleErrors = getConsoleErrors(state.browserPageId);
  const netEntries = getNetworkEntries(state.browserPageId);
  const perlinEntry = netEntries.find((e) => String(e?.url ?? "").includes("/images/perlin-noise.png"));
  const beforeSnapshotPath = join(dir, "before-click.aria.txt");
  const beforeScreenshotPath = join(dir, "before-click.png");
  saveSnapshot(state.browserPageId, beforeSnapshotPath);
  saveScreenshot(state.browserPageId, beforeScreenshotPath);

  runOrca(["hover", "--page", state.browserPageId, "--selector", 'button[aria-label="Talk to Joan"]']);
  runOrca(["click", "--page", state.browserPageId, "--selector", 'button[aria-label="Talk to Joan"]']);
  await sleep(1500);

  const afterState = extractEvalValue(
    runOrca([
      "eval",
      "--page",
      state.browserPageId,
      "--expression",
      `(() => {
        const liveLabel = document.querySelector('[aria-live="polite"]');
        const btn = document.querySelector('button[aria-label="Talk to Joan"], button[aria-label="End the conversation"]');
        const doc = document.documentElement;
        return {
          labelText: liveLabel?.textContent?.trim() ?? "",
          ariaLabel: btn?.getAttribute("aria-label") ?? "",
          ariaPressed: btn?.getAttribute("aria-pressed") ?? "",
          fitsVertical: doc.scrollHeight <= window.innerHeight,
        };
      })()`,
    ])
  );

  const afterSnapshotPath = join(dir, "after-click.aria.txt");
  const afterScreenshotPath = join(dir, "after-click.png");
  saveSnapshot(state.browserPageId, afterSnapshotPath);
  saveScreenshot(state.browserPageId, afterScreenshotPath);

  if (afterState.ariaLabel === "End the conversation") {
    runOrca(["click", "--page", state.browserPageId, "--selector", 'button[aria-label="End the conversation"]']);
    await sleep(500);
  }

  const validPostClickLabels = new Set([
    "Requesting microphone…",
    "Listening",
    "Joan is talking",
    "Voice unavailable",
  ]);

  const checks = [
    { check: "notCrossOriginIsolated", ok: beforeState.crossOriginIsolated === false, actual: beforeState.crossOriginIsolated },
    { check: "orbMounted56px", ok: beforeState.hasOrbButton && beforeState.orbWidth === 56 && beforeState.orbHeight === 56, actual: `${beforeState.orbWidth}x${beforeState.orbHeight}` },
    { check: "orbWebGLCanvasPresent", ok: beforeState.hasOrbCanvas === true, actual: beforeState.hasOrbCanvas },
    { check: "gridWebGLCanvasPresent", ok: beforeState.hasGridCanvas === true && beforeState.gridWidth > 0, actual: `${beforeState.gridWidth}x${beforeState.gridHeight}` },
    { check: "idleLabelTalkToMe", ok: beforeState.labelText === "Talk to me", actual: beforeState.labelText },
    { check: "perlinTexture200", ok: Boolean(perlinEntry && Number(perlinEntry.status ?? perlinEntry.statusCode) === 200), actual: perlinEntry ?? "not-seen" },
    { check: "zeroIdleConsoleErrors", ok: idleConsoleErrors.length === 0, actual: idleConsoleErrors },
    { check: "clickTransitionsState", ok: validPostClickLabels.has(afterState.labelText), actual: afterState.labelText },
    { check: "postClickFitsViewport", ok: afterState.fitsVertical === true, actual: afterState.fitsVertical },
  ];

  runOrca(["viewport", "--page", state.browserPageId, "--reset"]);
  return {
    feature: "voice-orb-and-grid",
    ok: checks.every((c) => c.ok),
    beforeState,
    afterState,
    checks,
    artifacts: { beforeSnapshotPath, beforeScreenshotPath, afterSnapshotPath, afterScreenshotPath },
  };
}

async function driveMetadataAndSsr(state) {
  const dir = join(state.evidenceDir, "metadata-and-ssr");
  mkdirSync(dir, { recursive: true });
  const bio = JSON.parse(readFileSync(join(REPO_ROOT, "src/data/bio.json"), "utf8"));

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
    { check: "ssrBioNameInH1", ok: html.includes(bio.name), actual: true },
    { check: "ssrPositioning", ok: html.includes("Co-founder of Stevay"), actual: true },
    { check: "ssrIdleLabelWithoutJs", ok: html.includes("Talk to me"), actual: true },
    { check: "ssrFactsPresent", ok: ["Catherby", "Verelyn", "Inception Crypto", "DL3ARN", "Argentine"].every((t) => html.includes(t)), actual: true },
    { check: "ssrOgImageMeta", ok: html.includes("opengraph-image"), actual: true },
    { check: "ssrTwitterImageMeta", ok: html.includes("twitter-image"), actual: true },
  ];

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

  const notFoundRes = await fetch(`${state.url}/verify-nonexistent-404`);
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
  const allFeatures = ["home-layout", "links-and-facts", "voice-orb-and-grid", "metadata-and-ssr"];
  const selected = requested === "all" ? allFeatures : [requested];
  const results = [];

  for (const feature of selected) {
    if (feature === "home-layout") results.push(await driveHomeLayout(state));
    else if (feature === "links-and-facts") results.push(await driveLinksAndFacts(state, opts));
    else if (feature === "voice-orb-and-grid") results.push(await driveVoiceOrbAndGrid(state));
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
        "  drive   --state <state.json> [--feature all|home-layout|links-and-facts|voice-orb-and-grid|metadata-and-ssr] [--check-external-links]",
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
