// node --test scripts/rules.check.mjs (part of `bun run check`). Rules that used to be prose in AGENTS.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('agent text stays one short file', () => {
  assert.equal(read('CLAUDE.md').trim(), '@AGENTS.md', 'CLAUDE.md only imports AGENTS.md');
  assert.ok(statSync(new URL('../AGENTS.md', import.meta.url)).size < 2048, 'AGENTS.md is under 2 KB');
});

// Cross-origin isolation breaks the voice orb (README → Deploy).
test('no COOP/COEP headers', () => {
  for (const file of ['next.config.ts', 'vercel.json']) {
    assert.doesNotMatch(read(file), /Cross-Origin-(?:Opener|Embedder)-Policy/i, file);
  }
});

// The text is server HTML. three.js and the ElevenLabs client load behind lazy()/import(), never with the page:
// a static import of voice-orb.tsx once put 650 KB in front of the first paint.
test('the page ships no WebGL or voice code up front', () => {
  for (const file of ['src/app/page.tsx', 'src/components/home.tsx', 'src/components/facts.tsx']) {
    assert.doesNotMatch(read(file), /^\s*['"]use client['"]/m, `${file} stays a server component`);
  }
  const heavy = /^import\s+(?!type\b)[^;]*from\s+['"](?:three|@react-three\/[^'"]+|@elevenlabs\/[^'"]+|@\/components\/(?:voice-orb|grid-background))['"]/m;
  for (const file of ['src/components/home.tsx', 'src/components/facts.tsx', 'src/components/voice-stage.tsx']) {
    assert.doesNotMatch(read(file), heavy, `${file} imports three.js, the orb or the ElevenLabs client statically`);
  }
});
