// Run with `node --test scripts/repo.check.mjs` (part of `bun run check`).
// Repo rules that used to live only in an agent's memory: AGENTS.md is the one
// instruction file, shared skills live once in .agents/skills (spec-kit renders
// its own speckit-* copy per agent, so those are the exception), and StrictMode
// stays off in next.config.ts for the reason written there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
}

function walkFiles(dir, predicate, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

function checkTokensAndUnderlines(root, out) {
  const cssPath = join(root, 'src/app/globals.css');
  if (existsSync(cssPath)) {
    const css = stripComments(readFileSync(cssPath, 'utf8'));
    if (/\brgba\s*\(/i.test(css)) {
      out.push('src/app/globals.css uses hardcoded rgba(); use oklch tokens or oklch(from var(--...) l c h / a)');
    }
  }
  const srcRoot = join(root, 'src');
  for (const full of walkFiles(srcRoot, (f) => /\.(?:ts|tsx)$/.test(f))) {
    const rel = relative(root, full).replaceAll('\\', '/');
    const cleaned = stripComments(readFileSync(full, 'utf8'));
    const isSatori = /from\s+["']next\/og["']/.test(cleaned);
    if (!isSatori && /\brgba\s*\(/i.test(cleaned)) {
      out.push(`${rel} uses hardcoded rgba(); use oklch tokens from src/app/globals.css or oklch(from var(--...) l c h / a)`);
    }
    if (/\bdecoration-border\b/.test(cleaned)) {
      out.push(`${rel} uses decoration-border (low contrast); use decoration-text-tertiary instead`);
    }
  }
}

function globMatches(pattern, relPath) {
  const normalizedPattern = pattern.replace(/^\.\//, '');
  const normalizedPath = relPath.replace(/^\.\//, '');
  if (normalizedPattern === normalizedPath) return true;
  const escaped = normalizedPattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*');
  return new RegExp(`^${escaped}$`).test(normalizedPath);
}

function parseTracingIncludes(configSrc) {
  const cleaned = stripComments(configSrc);
  const blockMatch = cleaned.match(/outputFileTracingIncludes\s*:\s*\{([\s\S]*?)\}/);
  const map = new Map();
  if (!blockMatch) return map;
  const entryRe = /["']([^"']+)["']\s*:\s*\[([^\]]*)\]/g;
  for (const m of blockMatch[1].matchAll(entryRe)) {
    const patterns = [...m[2].matchAll(/["']([^"']+)["']/g)].map((p) => p[1]);
    map.set(m[1], patterns);
  }
  return map;
}

function checkMetadataRoutes(root, configSrc, out) {
  const appDir = join(root, 'src/app');
  if (!existsSync(appDir)) return;
  const files = readdirSync(appDir).filter((f) => f.endsWith('.tsx'));
  const contents = new Map(files.map((f) => [f, readFileSync(join(appDir, f), 'utf8')]));
  const tracing = parseTracingIncludes(configSrc);
  const routeFiles = new Set(['opengraph-image.tsx', 'twitter-image.tsx', 'apple-icon.tsx', 'icon.tsx']);

  for (const [file, src] of contents) {
    const cleaned = stripComments(src);
    if (!/from\s+["']next\/og["']/.test(cleaned)) continue;

    if (/\binset\s*:/.test(cleaned)) {
      out.push(`src/app/${file} uses Satori-unsupported \`inset\`; use explicit top/left/width/height instead`);
    }

    const diskPaths = [...cleaned.matchAll(/join\(\s*process\.cwd\(\)\s*,\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
    if (diskPaths.length === 0) continue;

    let routes = [];
    if (routeFiles.has(file)) {
      routes = [`/${file.replace(/\.tsx$/, '')}`];
    } else {
      const stem = file.replace(/\.tsx$/, '');
      const importRe = new RegExp(`from\\s+["']\\./${stem}(?:\\.tsx)?["']`);
      routes = files
        .filter((f) => routeFiles.has(f) && importRe.test(stripComments(contents.get(f))))
        .map((f) => `/${f.replace(/\.tsx$/, '')}`);
    }

    for (const rel of diskPaths) {
      if (!existsSync(join(root, rel))) {
        out.push(`src/app/${file} reads missing disk asset ${rel}`);
      }
      for (const route of routes) {
        const patterns = tracing.get(route) ?? [];
        if (!patterns.some((p) => globMatches(p, rel))) {
          out.push(
            `next.config.ts outputFileTracingIncludes["${route}"] must cover ${rel} (read by src/app/${file})`
          );
        }
      }
    }
  }
}

function checkSkillsAndSpecify(root, out) {
  const agentsDir = join(root, '.agents/skills');
  const claudeDir = join(root, '.claude/skills');
  const shared = realpathSync(agentsDir) + sep;
  const claudeEntries = new Set(readdirSync(claudeDir).filter((n) => !n.startsWith('.')));

  for (const name of claudeEntries) {
    const entry = join(claudeDir, name);
    const isLink = lstatSync(entry).isSymbolicLink();
    if (isLink && !existsSync(entry)) {
      out.push(`.claude/skills/${name} is a dangling symlink; remove it or restore .agents/skills/${name}`);
      continue;
    }
    const linked = isLink && realpathSync(entry).startsWith(shared);
    const specKitRender = name.startsWith('speckit-') && existsSync(join(agentsDir, name));
    if (!linked && !specKitRender) {
      out.push(`.claude/skills/${name} must be a symlink into .agents/skills (or a speckit-* render installed for both agents)`);
    }
  }

  for (const name of readdirSync(agentsDir).filter((n) => !n.startsWith('.'))) {
    if (claudeEntries.has(name)) continue;
    if (name.startsWith('speckit-')) {
      out.push(`.agents/skills/${name} is missing its .claude/skills/${name} render; run \`specify integration use claude\``);
    } else {
      out.push(`.agents/skills/${name} is missing its Claude symlink; run \`ln -s ../../.agents/skills/${name} .claude/skills/${name}\``);
    }
  }

  const specifyBash = join(root, '.specify/scripts/bash');
  if (existsSync(specifyBash)) {
    for (const file of readdirSync(specifyBash).filter((f) => f.endsWith('.sh'))) {
      const mode = statSync(join(specifyBash, file)).mode;
      if ((mode & 0o111) === 0) {
        out.push(`.specify/scripts/bash/${file} is not executable; run \`chmod +x .specify/scripts/bash/*.sh\``);
      }
    }
  }
}

function problems(root) {
  const out = [];
  if (readFileSync(join(root, 'CLAUDE.md'), 'utf8').trim() !== '@AGENTS.md') {
    out.push('CLAUDE.md must be exactly @AGENTS.md; put instructions in AGENTS.md');
  }
  checkSkillsAndSpecify(root, out);
  const config = readFileSync(join(root, 'next.config.ts'), 'utf8');
  if (!/reactStrictMode:\s*false/.test(config) || !/@react-three\/fiber/.test(config)) {
    out.push('next.config.ts must keep reactStrictMode: false with its @react-three/fiber reason');
  }
  checkMetadataRoutes(root, config, out);
  checkTokensAndUnderlines(root, out);
  return out;
}

function writeNested(root, rel, content) {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

function fixture({
  claude = '@AGENTS.md\n',
  link = true,
  strict = 'false',
  claudeOnlySpeckit = false,
  agentsOnlySkill = false,
  danglingLink = false,
  nonExecSpecifyScript = false,
  dsStore = false,
  satoriInset = false,
  omitTracingRoute = false,
  missingAsset = false,
  cssRgba = false,
  componentRgba = false,
  decorationBorder = false,
} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'repo-check-'));
  mkdirSync(join(root, '.agents/skills/demo'), { recursive: true });
  mkdirSync(join(root, '.claude/skills/speckit-plan'), { recursive: true });
  if (!claudeOnlySpeckit) mkdirSync(join(root, '.agents/skills/speckit-plan'));
  if (agentsOnlySkill) mkdirSync(join(root, '.agents/skills/unlinked'), { recursive: true });
  if (danglingLink) symlinkSync('../../.agents/skills/ghost', join(root, '.claude/skills/ghost'));
  if (dsStore) writeFileSync(join(root, '.claude/skills/.DS_Store'), '');
  if (link) symlinkSync('../../.agents/skills/demo', join(root, '.claude/skills/demo'));
  else mkdirSync(join(root, '.claude/skills/demo'));
  writeNested(root, '.specify/scripts/bash/common.sh', '#!/usr/bin/env bash\n');
  chmodSync(join(root, '.specify/scripts/bash/common.sh'), nonExecSpecifyScript ? 0o644 : 0o755);
  writeFileSync(join(root, 'CLAUDE.md'), claude);

  const tracingBlock = omitTracingRoute
    ? `outputFileTracingIncludes: {\n    "/opengraph-image": ["./src/app/fonts/**"],\n  },`
    : `outputFileTracingIncludes: {\n    "/opengraph-image": ["./src/app/fonts/**"],\n    "/apple-icon": ["./public/images/joan-avatar.jpg"],\n  },`;
  writeFileSync(
    join(root, 'next.config.ts'),
    `// @react-three/fiber 9.5 loses the orb's context\nconst c = {\n  reactStrictMode: ${strict},\n  ${tracingBlock}\n};\n`
  );

  if (!missingAsset) {
    writeNested(root, 'src/app/fonts/GeistMono-Regular.ttf', 'font');
    writeNested(root, 'public/images/joan-avatar.jpg', 'jpg');
  }
  writeNested(
    root,
    'src/app/og-card.tsx',
    `import { ImageResponse } from "next/og";\nimport { join } from "node:path";\nconst f = readFile(join(process.cwd(), "src/app/fonts/GeistMono-Regular.ttf"));\n`
  );
  writeNested(
    root,
    'src/app/opengraph-image.tsx',
    `import { renderOgCard } from "./og-card";\nexport default function Image() { return renderOgCard(); }\n`
  );
  writeNested(
    root,
    'src/app/globals.css',
    cssRgba
      ? ':root { --border: rgba(255, 255, 255, 0.1); }\n'
      : ':root { --background: oklch(0.145 0.004 260); }\n'
  );
  writeNested(
    root,
    'src/components/home.tsx',
    `export function Home() { return <a className="${decorationBorder ? 'underline decoration-border' : 'underline decoration-text-tertiary'}" style={${componentRgba ? '{ color: "rgba(255,255,255,0.5)" }' : '{}'}}>x</a>; }\n`
  );
  writeNested(
    root,
    'src/app/apple-icon.tsx',
    `import { ImageResponse } from "next/og";\nimport { join } from "node:path";\nconst a = readFile(join(process.cwd(), "public/images/joan-avatar.jpg"));\nconst s = { position: "absolute", ${satoriInset ? 'inset: 0,' : 'top: 0, left: 0,'} background: "rgba(0,0,0,0.4)" };\n`
  );
  return root;
}

test('a good fixture passes', () => {
  const root = fixture();
  try { assert.deepEqual(problems(root), []); } finally { rmSync(root, { recursive: true }); }
});

test('a .DS_Store that Finder leaves in .claude/skills is ignored', () => {
  const root = fixture({ dsStore: true });
  try { assert.deepEqual(problems(root), []); } finally { rmSync(root, { recursive: true }); }
});

test('bad fixtures fail', () => {
  for (const [opts, expected] of [
    [{ claude: '@AGENTS.md\n\nUse gstack.\n' }, /CLAUDE\.md/],
    [{ link: false }, /\.claude\/skills\/demo/],
    [{ strict: 'true' }, /reactStrictMode/],
    [{ claudeOnlySpeckit: true }, /speckit-plan/],
    [{ agentsOnlySkill: true }, /\.agents\/skills\/unlinked is missing its Claude symlink/],
    [{ danglingLink: true }, /dangling symlink/],
    [{ nonExecSpecifyScript: true }, /common\.sh is not executable/],
    [{ satoriInset: true }, /Satori-unsupported `inset`/],
    [{ omitTracingRoute: true }, /outputFileTracingIncludes\["\/apple-icon"\]/],
    [{ cssRgba: true }, /globals\.css uses hardcoded rgba/],
    [{ componentRgba: true }, /home\.tsx uses hardcoded rgba/],
    [{ decorationBorder: true }, /decoration-text-tertiary/],
  ]) {
    const root = fixture(opts);
    try {
      const found = problems(root);
      assert.equal(found.length, 1, JSON.stringify(found));
      assert.match(found[0], expected);
    } finally { rmSync(root, { recursive: true }); }
  }
});

test('missing metadata asset on disk fails', () => {
  const root = fixture({ missingAsset: true });
  try {
    const found = problems(root);
    assert.ok(found.some((m) => /missing disk asset src\/app\/fonts\/GeistMono-Regular\.ttf/.test(m)), JSON.stringify(found));
    assert.ok(found.some((m) => /missing disk asset public\/images\/joan-avatar\.jpg/.test(m)), JSON.stringify(found));
  } finally { rmSync(root, { recursive: true }); }
});

test('the repo follows the rules', () => {
  assert.deepEqual(problems(repo), []);
});
