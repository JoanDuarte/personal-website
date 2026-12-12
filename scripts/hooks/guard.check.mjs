// node --test scripts/hooks/guard.check.mjs (part of `bun run check`). Ported from grain-lineups with this site's production rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decide } from './guard.mjs';

const bash = (command, cwd = '/repo') => ({ tool_name: 'Bash', tool_input: { command }, cwd });
const on = (branch) => () => branch;

test('denied', () => {
  const cases = [
    ['git push origin main', 'feature'],
    ['git push origin HEAD:main', 'feature'],
    ['git push origin feature:refs/heads/master', 'feature'],
    ['git push', 'main'],
    ['git push origin HEAD', 'main'],
    ['git -C . push origin main', 'feature'],
    ['git -p push origin main', 'feature'],
    ['git --no-pager push origin main', 'feature'],
    ['git --git-dir=.git push origin main', 'feature'],
    ['git --git-dir .git --work-tree . push origin main', 'feature'],
    ['git -c push.default=current push origin main', 'feature'],
    ['git push --force origin feature', 'feature'],
    ['git push -f origin feature', 'feature'],
    ['git push -uf origin feature', 'feature'],
    ['git push origin +feature', 'feature'],
    ['git push --force-with-lease origin main', 'feature'],
    ['git push --force-with-lease', 'main'],
    ['git push --mirror origin', 'feature'],
    ['git push --mirr origin', 'feature'],
    ['git push --mi origin', 'feature'],
    ['git push --al origin', 'feature'],
    ['git push --all origin', 'feature'],
    ['git push --bra origin', 'feature'],
    ['git push --branches origin', 'feature'],
    ['git commit --no-veri -m x', 'feature'],
    ['git commit --no-v -m x', 'feature'],
    ['git push --no-veri origin feature', 'feature'],
    ['git -c core.hooksPath=/dev/null commit -m x', 'feature'],
    ['git -c "core.hooksPath=/dev/null" commit -m x', 'feature'],
    ['git config core.hooksPath /dev/null', 'feature'],
    ['git commit --no-verify -m x', 'feature'],
    ['git push --no-verify origin feature', 'feature'],
    ['git commit -n -m x', 'feature'],
    ['git commit -anm x', 'feature'],
    ['git -C sub commit -n -m x', 'feature'],
    ['bash -c "git push origin main"', 'feature'],
    ['git push \\\n  origin main', 'feature'],
    ['git push \\\n  --force origin feature-x', 'feature'],
    ['git push origin @', 'main'],
    ['git push origin HEAD:heads/main', 'feature'],
    ['git push origin HEAD:refs/heads/main', 'feature'],
    ['\\git push origin main', 'feature'],
    ['gh pr merge 12 --squash', 'feature'],
    ['gh pr merge --admin', 'feature'],
    ['vercel --prod', 'feature'],
    ['npx vercel deploy --prod', 'feature'],
    ['vercel deploy --target=production', 'feature'],
    ['vercel deploy --target production', 'feature'],
    ['bunx vercel@latest --prod --yes', 'feature'],
    ['vc --prod', 'feature'],
    ['vercel promote https://x.vercel.app', 'feature'],
    ['vercel rollback', 'feature'],
    ['vercel redeploy https://x.vercel.app', 'feature'],
    ['vercel alias set x.vercel.app joanduarte.com', 'feature'],
    ['vercel rm personal-website --yes', 'feature'],
    ['vercel env add NEXT_PUBLIC_SITE_URL production', 'feature'],
    ['vercel env rm NEXT_PUBLIC_ELEVENLABS_AGENT_ID', 'feature'],
    ['vercel domains add joanduarte.com', 'feature'],
    ['vercel dns rm rec_1', 'feature'],
    ['vercel project rm personal-website', 'feature'],
    ['vercel \\\n  --prod', 'feature'],
    ['bun run kb:upload', 'feature'],
    ['bun kb:upload', 'feature'],
    ['npm run kb:upload', 'feature'],
    ['npm run -s kb:upload', 'feature'],
    ['npm -s run kb:upload', 'feature'],
    ['npm run-script kb:upload', 'feature'],
    ['npm --prefix . run kb:upload', 'feature'],
    ['bun run --silent kb:upload', 'feature'],
    ['yarn kb:upload', 'feature'],
    ['node --run kb:upload', 'feature'],
    ['node --run=kb:upload', 'feature'],
    ['./upload-kb.sh', 'feature'],
    ['bash upload-kb.sh', 'feature'],
    ['bash -c "./upload-kb.sh"', 'feature'],
    ['env X=1 bun run kb:upload', 'feature'],
    ['bun run check && ./upload-kb.sh', 'feature'],
    ['npx elevenlabs agents push', 'feature'],
    ['elevenlabs agents delete agent_1', 'feature'],
    ['curl -X PATCH https://api.elevenlabs.io/v1/convai/agents/x -d {}', 'feature'],
    ['curl -X DELETE https://api.elevenlabs.io/v1/convai/knowledge-base/x', 'feature'],
    ['curl https://api.elevenlabs.io/v1/convai/knowledge-base/text -d {}', 'feature'],
    ['gh api -X PUT repos/JoanDuarte/personal-website/pulls/35/merge', 'feature'],
    ['gh api graphql -f query=mutation{mergePullRequest(input:{pullRequestId:1}){clientMutationId}}', 'feature'],
    ['npx -y @elevenlabs/cli@latest agents push', 'feature'],
    ['npx @elevenlabs/cli agents delete agent_1', 'feature'],
    ['bunx @elevenlabs/convai-cli agents push', 'feature'],
    ['vercel api /v9/projects/p/env -X POST --input env.json', 'feature'],
    ['vercel api /v10/projects/p/promote/dpl_1 --method POST', 'feature'],
    ['vercel api /v9/projects/p -d {}', 'feature'],
    ['vercel rr start', 'feature'],
    ['vercel rolling-release approve', 'feature'],
    ['vercel buy domain x.com', 'feature'],
    ['vercel redirects add /a /b', 'feature'],
    ['vercel routes rm r1', 'feature'],
    ['curl -X PATCH https://api.vercel.com/v9/projects/p -d {}', 'feature'],
  ];
  for (const [command, branch] of cases) assert.ok(decide(bash(command), on(branch)), `should deny: ${command} on ${branch}`);
  for (const name of ['mcp__cf__workers_deploy', 'mcp__x__delete_artifact', 'mcp__plugin_y__apply_migration', 'mcp__z__submit_form',
    'mcp__s__buy', 'mcp__claude_ai_Gmail__send_message', 'mcp__claude_ai_Google_Drive__trash_file', 'mcp__plugin_x_y__workers_delete',
    'mcp__github__merge_pull_request', 'mcp__elevenlabs__text_to_speech', 'mcp__elevenlabs__create_agent',
    'mcp__elevenlabs__add_knowledge_base_to_agent', 'mcp__elevenlabs__make_outbound_call', 'mcp__elevenlabs__get_and_update_agent',
    'mcp__plugin_vercel_vercel__deploy_to_vercel', 'mcp__vercel__update_project', 'mcp__vercel__get_access_to_vercel_url_and_promote', 'mcp__vercel__get_and_cancel_deployment', 'mcp__vercel__get_and_toggle_protection'])
    assert.ok(decide({ tool_name: name, tool_input: {} }), `should deny: ${name}`);
  assert.match(decide(bash('bun run kb:upload'), on('feature')), /--body-file/, 'deny message carries the hint');
});

test('the branch comes from where the push runs', () => {
  const branches = { '/repo': 'feature', '/other': 'main', '/repo/sub': 'main' };
  const branchOf = (dir) => branches[dir] ?? '';
  assert.equal(decide(bash('git push'), branchOf), null);
  assert.ok(decide(bash('cd /other && git push'), branchOf), 'cd into a repo on main');
  assert.ok(decide(bash('git -C /other push'), branchOf), '-C a repo on main');
  assert.ok(decide(bash('git -C sub push origin HEAD'), branchOf), '-C relative to cwd');
});

test('allowed', () => {
  const cases = [
    'git status',
    'git push -u origin feature',
    'git push --force-with-lease origin feature',
    'git push --force-with-lease --force-if-includes origin feature',
    'git push -n origin feature',
    'git commit -m "fix: n"',
    'git push',
    'rm -f x && tail -f log',
    'npm run check',
    'npm run -s check',
    'node --run check',
    'git push --atomic origin feature',
    'git commit --verbose -m x',
    'git -c user.name=x commit -m x',
    'git push \\\n  origin feature',
    'bun run check',
    'npm --prefix . run check',
    'npm run check -- --reporter deployment',
    'vercel',
    'vercel deploy',
    'vercel env pull .env.local',
    'vercel env ls',
    'vercel ls',
    'vercel logs https://x.vercel.app',
    'gh pr view 12',
    'gh pr create --body-file body.md',
    'elevenlabs agents list',
    'curl https://api.elevenlabs.io/v1/convai/agents/x',
    'grep -n upload-kb README.md',
    'gh api repos/JoanDuarte/personal-website/pulls/35',
    'npx @elevenlabs/cli agents list',
    'vercel api /v9/projects/p',
    'vercel redirects ls',
    'curl https://api.vercel.com/v9/projects/p',
  ];
  for (const command of cases) assert.equal(decide(bash(command), on('feature')), null, `should allow: ${command}`);
  assert.equal(decide({ tool_name: 'mcp__x__list_artifacts', tool_input: {} }), null);
  // Vercel and ElevenLabs: reads only.
  for (const name of ['mcp__plugin_vercel_vercel__list_projects', 'mcp__plugin_vercel_vercel__get_deployment_build_logs',
    'mcp__plugin_vercel_vercel__search_vercel_documentation', 'mcp__plugin_vercel_vercel__web_fetch_vercel_url',
    'mcp__elevenlabs__list_agents', 'mcp__elevenlabs__get_agent', 'mcp__elevenlabs__search_voices', 'mcp__elevenlabs__check_subscription'])
    assert.equal(decide({ tool_name: name, tool_input: {} }), null, `should allow: ${name}`);
  // The server name does not count: only the tool part after it.
  assert.equal(decide({ tool_name: 'mcp__sendgrid_apply__list_lists', tool_input: {} }), null);
  assert.equal(decide({ tool_name: 'Read', tool_input: {} }), null);
});

// The guard as Claude Code runs it, from a checkout whose path has a space, directly and through a symlink.
test('runs and denies from a path with a space and behind a symlink', () => {
  const root = mkdtempSync(join(tmpdir(), 'guard check '));
  try {
    const repo = join(root, 'repo with space');
    cpSync(new URL('.', import.meta.url).pathname, join(repo, 'scripts/hooks'), { recursive: true });
    symlinkSync(repo, join(root, 'link'));
    const hook = JSON.parse(readFileSync(new URL('../../.claude/settings.json', import.meta.url), 'utf8'))
      .hooks.PreToolUse[0].hooks[0].command;
    for (const dir of [repo, join(root, 'link')]) {
      const run = (command, viaHook) => spawnSync(viaHook ? 'bash' : process.execPath,
        viaHook ? ['-c', hook] : [join(dir, 'scripts/hooks/guard.mjs')],
        { input: JSON.stringify(bash(command, dir)), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
      for (const viaHook of [false, true]) {
        const denied = run('git push origin main', viaHook);
        assert.equal(denied.status, 2, `deny from ${dir} (hook: ${viaHook}): ${denied.stderr}`);
        assert.match(denied.stderr, /Blocked by scripts\/hooks\/guard\.mjs/);
        assert.equal(run('git status', viaHook).status, 0, `allow from ${dir} (hook: ${viaHook})`);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
