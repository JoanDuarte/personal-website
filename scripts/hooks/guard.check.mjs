// Run with `node --test scripts/hooks/guard.check.mjs` (part of `bun run check`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide } from './guard.mjs';

const bash = (command, cwd = '/repo') => ({ tool_name: 'Bash', tool_input: { command }, cwd });

test('denied', () => {
  const cases = [
    'vercel --prod',
    'vercel deploy --prod --yes',
    'npx vercel --prod',
    'bunx vercel@latest deploy --prod',
    'vc deploy --target=production',
    'vercel deploy --target production',
    'vercel promote https://personal-website-abc.vercel.app',
    'vercel rollback',
    'vercel rollback dpl_123 --yes',
    'vc redeploy https://x.vercel.app',
    'vercel alias set x.vercel.app joanduarte.com',
    'vercel rm personal-website --yes',
    'vercel env add NEXT_PUBLIC_SITE_URL production',
    'vercel env rm ELEVENLABS_AGENT_ID production --yes',
    'vercel domains add joanduarte.com',
    'vercel dns rm rec_123',
    'vercel api /v9/projects/personal-website -X PATCH',
    'vercel api /v10/projects/x/env --data {}',
    'npm test && vercel --prod',
    'env VERCEL_ORG_ID=x vercel --prod',
    'bash -c "vercel --prod"',
    'vercel \\\n  --prod',
    '\\vercel --prod',
    'bun run kb:upload',
    'bun kb:upload',
    'npm run -s kb:upload',
    'npm run-script kb:upload',
    'yarn kb:upload',
    'node --run kb:upload',
    'npm --prefix . run kb:upload',
    './upload-kb.sh',
    'bash upload-kb.sh',
    'cd sub && ../upload-kb.sh',
    // Wrappers around the upload script (review of #36).
    'timeout 60 ./upload-kb.sh',
    'env ./upload-kb.sh',
    'nice -n 5 ./upload-kb.sh',
    'cat upload-kb.sh | bash',
    'cat upload-kb.sh | sh -s',
    'bash -c ./upload-kb.sh',
    'elevenlabs agents push',
    'npx @elevenlabs/cli agents push --env prod',
    'curl -X POST https://api.elevenlabs.io/v1/convai/knowledge-base -F file=@joan-kb.md',
    'curl -s -X PATCH -H "xi-api-key: $K" https://api.us.elevenlabs.io/v1/convai/agents/a -d {}',
    'curl -X DELETE https://api.vercel.com/v9/projects/x',
    'curl -sX POST https://api.elevenlabs.io/v1/convai/agents/a',
    'curl -XPOST https://api.elevenlabs.io/v1/convai/agents/a',
    'curl --json {} https://api.elevenlabs.io/v1/convai/agents/a',
    'curl -sd @body.json https://api.vercel.com/v10/projects/x/env',
    'http PATCH https://api.elevenlabs.io/v1/convai/agents/a name=x',
    'gh pr merge 36 --squash',
    'gh pr merge',
    'cd sub && gh pr merge 36',
    'gh -R JoanDuarte/personal-website pr merge 36',
    'gh --repo=JoanDuarte/personal-website pr merge 36',
    'gh pr --repo x merge 36',
    'gh pr -R x merge 36 --squash',
    'gh api -X PUT repos/JoanDuarte/personal-website/pulls/36/merge',
    'gh api --method=PUT /repos/JoanDuarte/personal-website/pulls/36/merge -f merge_method=squash',
    'gh api repos/{owner}/{repo}/pulls/36/merge -X PUT',
    'gh api graphql -f query="mutation { mergePullRequest(input: {pullRequestId: \\"x\\"}) { clientMutationId } }"',
    'gh api graphql -f query=@q.graphql -F x=enablePullRequestAutoMerge',
    'curl -X PUT -H "Authorization: token $T" https://api.github.com/repos/JoanDuarte/personal-website/pulls/36/merge',
  ];
  for (const command of cases) assert.ok(decide(bash(command)), `should deny: ${command}`);
  for (const name of ['mcp__elevenlabs__create_agent', 'mcp__elevenlabs__add_knowledge_base_to_agent', 'mcp__elevenlabs__update_agent',
    'mcp__elevenlabs__delete_knowledge_base_document', 'mcp__elevenlabs__make_outbound_call', 'mcp__claude_ai_Vercel__deploy_to_vercel',
    'mcp__plugin_vercel_vercel__promote_deployment'])
    assert.ok(decide({ tool_name: name, tool_input: {} }), `should deny: ${name}`);
  assert.match(decide(bash('vercel --prod')), /--body-file/, 'deny message carries the hint');
});

test('allowed', () => {
  const cases = [
    'git status',
    'git push -u origin minimal-kit',
    'vercel',
    'vercel deploy',
    'vercel env pull .env.local',
    'vercel ls',
    'vercel logs https://x.vercel.app',
    'vercel inspect https://x.vercel.app',
    'vercel whoami',
    'vercel api /v9/projects/personal-website',
    'bun run check',
    'bun run build',
    'bun run design:contrast',
    'cat upload-kb.sh',
    'git diff main -- upload-kb.sh',
    'grep -n XI_API_KEY upload-kb.sh',
    'curl -s -H xi-api-key:k https://api.elevenlabs.io/v1/convai/agents/a',
    'gh pr list --search merge',
    'curl -s https://api.elevenlabs.io/v1/convai/agents/a',
    'curl -sI https://joanduarte.com',
    'gh pr view 36 --json mergeable,mergeStateStatus',
    'gh pr list --state merged',
    'gh pr create --title "Fix the merge of rows" --body-file body.md',
    'gh api repos/JoanDuarte/personal-website/pulls/36',
  ];
  for (const command of cases) assert.equal(decide(bash(command)), null, `should allow: ${command}`);
  for (const name of ['mcp__elevenlabs__list_agents', 'mcp__elevenlabs__get_agent', 'mcp__elevenlabs__text_to_speech',
    'mcp__elevenlabs__search_voices', 'mcp__claude_ai_Vercel__list_deployments', 'mcp__claude_ai_Gmail__send_message', 'Read'])
    assert.equal(decide({ tool_name: name, tool_input: {} }), null, `should allow: ${name}`);
});

// The exact hook command from .claude/settings.json, from a checkout whose path has a space, directly and through a
// symlink; and it fails closed when the script is missing or broken.
test('the hook command denies, allows, and fails closed', () => {
  const root = mkdtempSync(join(tmpdir(), 'guard check '));
  const hook = JSON.parse(readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'))
    .hooks.PreToolUse[0].hooks[0].command;
  const run = (dir, command) => spawnSync('bash', ['-c', hook],
    { input: JSON.stringify(bash(command, dir)), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
  try {
    const repo = join(root, 'repo with space');
    cpSync(fileURLToPath(new URL('.', import.meta.url)), join(repo, 'scripts/hooks'), { recursive: true });
    symlinkSync(repo, join(root, 'link'));
    for (const dir of [repo, join(root, 'link')]) {
      const denied = run(dir, 'vercel --prod');
      assert.equal(denied.status, 2, `deny from ${dir}: ${denied.stderr}`);
      assert.match(denied.stderr, /Blocked by scripts\/hooks\/guard\.mjs/);
      assert.equal(run(dir, 'git status').status, 0, `allow from ${dir}`);
    }
    assert.equal(run(join(root, 'missing'), 'git status').status, 2, 'blocks when guard.mjs is missing');
    writeFileSync(join(repo, 'scripts/hooks/guard.mjs'), 'process.exit(1)');
    assert.equal(run(repo, 'git status').status, 2, 'blocks when guard.mjs is broken');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
