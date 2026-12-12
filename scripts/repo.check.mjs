// Run with `node --test scripts/repo.check.mjs` (part of `bun run check`).
// Repo rules that used to live only in an agent's memory: AGENTS.md is the one
// instruction file, shared skills live once in .agents/skills (spec-kit renders
// its own speckit-* copy per agent, so those are the exception), and StrictMode
// stays off in next.config.ts for the reason written there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));

// Returns the broken rules under `root`, empty when all hold.
function problems(root) {
  const out = [];
  if (readFileSync(join(root, 'CLAUDE.md'), 'utf8').trim() !== '@AGENTS.md') {
    out.push('CLAUDE.md must be exactly @AGENTS.md; put instructions in AGENTS.md');
  }
  const shared = realpathSync(join(root, '.agents/skills')) + sep;
  // Dotfiles (Finder's .DS_Store) are not skills.
  for (const name of readdirSync(join(root, '.claude/skills')).filter((n) => !n.startsWith('.'))) {
    const entry = join(root, '.claude/skills', name);
    const linked = lstatSync(entry).isSymbolicLink() && realpathSync(entry).startsWith(shared);
    const specKitRender = name.startsWith('speckit-') && existsSync(join(root, '.agents/skills', name));
    if (!linked && !specKitRender) {
      out.push(`.claude/skills/${name} must be a symlink into .agents/skills (or a speckit-* render installed for both agents)`);
    }
  }
  const config = readFileSync(join(root, 'next.config.ts'), 'utf8');
  if (!/reactStrictMode:\s*false/.test(config) || !/@react-three\/fiber/.test(config)) {
    out.push('next.config.ts must keep reactStrictMode: false with its @react-three/fiber reason');
  }
  return out;
}

function fixture({ claude = '@AGENTS.md\n', link = true, strict = 'false', claudeOnlySpeckit = false, dsStore = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'repo-check-'));
  mkdirSync(join(root, '.agents/skills/demo'), { recursive: true });
  mkdirSync(join(root, '.claude/skills/speckit-plan'), { recursive: true });
  if (!claudeOnlySpeckit) mkdirSync(join(root, '.agents/skills/speckit-plan'));
  if (dsStore) writeFileSync(join(root, '.claude/skills/.DS_Store'), '');
  if (link) symlinkSync('../../.agents/skills/demo', join(root, '.claude/skills/demo'));
  else mkdirSync(join(root, '.claude/skills/demo'));
  writeFileSync(join(root, 'CLAUDE.md'), claude);
  writeFileSync(join(root, 'next.config.ts'), `// @react-three/fiber 9.5 loses the orb's context\nreactStrictMode: ${strict},\n`);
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
  ]) {
    const root = fixture(opts);
    try {
      const found = problems(root);
      assert.equal(found.length, 1, JSON.stringify(found));
      assert.match(found[0], expected);
    } finally { rmSync(root, { recursive: true }); }
  }
});

test('the repo follows the rules', () => {
  assert.deepEqual(problems(repo), []);
});
