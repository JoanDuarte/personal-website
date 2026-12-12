#!/usr/bin/env node
// PreToolUse(Bash|mcp__.*): what an agent must never do here. Denies with exit 2 and the reason on stderr.
// Reads the hook JSON on stdin. Unreadable input is denied too.
// Ported from grain-lineups (scripts/hooks/guard.mjs); its wrangler rules are replaced by this site's production:
// Vercel (main deploys, so merging is production too) and the live ElevenLabs voice agent.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const MAIN = /^(?:main|master)$/;
const MCP_DENY = /deploy|delete|apply|submit|buy|send|trash|merge/i;
// The Vercel and ElevenLabs MCP servers can change production through tools whose names avoid those words
// (create_agent, add_knowledge_base_to_agent, text_to_speech spends credits...). There only reads are allowed.
const PROD_SERVER = /vercel|elevenlabs/i;
const READ_WORDS = new Set(['list', 'get', 'search', 'read', 'describe', 'fetch', 'check']);
const WRITE_WORDS = /^(?:put|post|patch|update|create|add|set|write|upload|edit|execute|exec|run|delete|remove|purge|deploy|apply|migrate|rollback|promote|send|trash|submit|buy|merge|make|call|cancel|toggle|approve|invalidate|pause|resume|enable|disable|start|stop|transfer|assign|link|unlink|revoke|rename|move|clone|duplicate|share|publish)$/;
function prodReads(tool) {
  const words = tool.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return words.some((w) => READ_WORDS.has(w)) && !words.some((w) => WRITE_WORDS.test(w));
}
// git's global options, which come before the subcommand: -C dir, -c k=v, --git-dir x, -p, --no-pager...
const GIT = String.raw`(?:^|[\s/])git((?:\s+(?:-[Cc]\s+\S+|--(?:git-dir|work-tree|namespace|exec-path|config-env)(?:=\S+|\s+\S+)|-[a-zA-Z]+|--[\w-]+(?:=\S+)?))*)\s+`;
// git accepts any unambiguous prefix of a long option: `--no-veri`, `--al`, `--mirr`, `--bra`.
const prefixOf = (full, min) => (t) => t.length >= min && full.startsWith(t);
const SKIPS_HOOKS = prefixOf('--no-verify', 6);
const PUSHES_ALL = [prefixOf('--all', 4), prefixOf('--mirror', 3), prefixOf('--branches', 3)];
const HINT = ' If you only mention this text (a commit message, a PR body, a search), pass it through a file: `git commit -F`, `gh pr create --body-file`.';
// `bun run kb:upload` (or npm/pnpm/yarn/node --run), with runner flags anywhere before the script name.
const RUNNER = String.raw`(?:^|[\s/])(?:(?:npm|pnpm|yarn|bun)(?:\s+-\S+)*(?:\s+(?:run|run-script|rum|urn))?|node(?:\s+-\S+)*\s+--run(?==))(?:\s+-\S+)*[\s=]+kb:upload\b`;
const RUNNER_LATE = String.raw`(?:^|[\s/])(?:npm|pnpm|yarn|bun)\s(?:.*\s)?(?:run|run-script|rum|urn)\s+(?:.*\s)?kb:upload(?:\s|$)`;
const NODE_RUN = String.raw`(?:^|[\s/])node(?:\s+-\S+)*\s+--run\s+(?:-\S+\s+)*kb:upload\b`;
// The Vercel CLI (`vercel` or its alias `vc`): production deploys and anything that moves, removes or reconfigures it.
const VERCEL = String.raw`(?:^|[\s/])(?:vercel|vc)(?:@\S*)?\s+`;
const VERCEL_PROD = new RegExp(`${VERCEL}(?:.*\\s)?(?:--prod(?:uction)?\\b|--target[=\\s]+production\\b|promote|rollback|redeploy|alias|rm|remove|buy|rr|rolling-release|api\\s+(?:.*\\s)?(?:-X\\s*(?!GET\\b)\\S+|--method[=\\s]+(?!GET\\b)\\S+|-d|--data\\S*|-F|--field|--input)|(?:redirects|routes)\\s+(?!ls\\b|list\\b)\\S+|env\\s+(?:add|rm|remove|update)|(?:domains?|dns|certs?)\\s+(?:add|rm|remove|buy|move|transfer-in|import|issue)|project\\s+(?:rm|remove))(?:\\s|$)`);

// Split a shell line into simple commands; drop quotes, leading env assignments and `sudo`.
export function segments(command) {
  return command
    .replace(/["'`]/g, ' ')
    .split(/&&|\|\||[;|\n&()]/)
    .map((s) => s.trim().replace(/^(?:\w+=\S*\s+)*(?:sudo\s+|command\s+|exec\s+)*/, ''))
    .filter(Boolean);
}

// `git push` arguments: is it forced, and does it land on main/master?
function checkPush(args, branch) {
  const flags = args.filter((a) => a.startsWith('-'));
  const [, ...refspecs] = args.filter((a) => !a.startsWith('-'));
  const forced = refspecs.some((r) => r.startsWith('+')) ||
    flags.some((f) => f === '--force' || /^-[a-zA-Z]*f/.test(f));
  if (forced) return 'No force push from an agent (--force-with-lease is allowed on a non-main branch).';
  if (flags.some((f) => PUSHES_ALL.some((is) => is(f)))) return 'No `git push --all/--mirror/--branches`: it pushes main.';
  const targets = refspecs.length ? refspecs.map((r) => r.replace(/^\+/, '').split(':').pop().replace(/^(?:refs\/)?heads\//, ''))
    : [branch];
  if (targets.some((t) => MAIN.test(t) || ((t === 'HEAD' || t === '@') && MAIN.test(branch)))) {
    return 'Never push to main/master: open a pull request from a branch.';
  }
  return null;
}

function rule(raw, cwd, branchOf) {
  // A command split over lines with a trailing backslash is one command; `\git` runs git without aliases.
  const command = raw.replace(/\\\r?\n/g, ' ').replace(/(^|[\s;&|(])\\(?=[a-zA-Z])/g, '$1');
  if (command.replace(/["'`=]/g, ' ').split(/\s+/).some(SKIPS_HOOKS)) return 'Do not skip git hooks (--no-verify).';
  // `git -c core.hooksPath=...` or `git config core.hooksPath ...` points git at other hooks (or none).
  if (/\bcore\.hookspath\b/i.test(command)) return 'Do not skip git hooks (core.hooksPath).';
  let dir = cwd;
  for (const seg of segments(command)) {
    // Follow `cd <dir>` so a later push is judged in the repo it runs in.
    const cd = seg.match(/^cd\s+(\S+)/);
    if (cd) dir = resolve(dir, cd[1].replace(/^~(?=\/|$)/, process.env.HOME ?? '~'));
    // `git commit -n` is the short form of the flag above (on push, -n means dry run).
    if (new RegExp(`${GIT}(?:.*\\s)?commit\\s+(?:.*\\s)?-[a-zA-Z]*n[a-zA-Z]*(?:\\s|$)`).test(seg)) return 'Do not skip git hooks (git commit -n).';
    if (/(?:^|[\s/])gh\s+(?:.*\s)?pr\s+merge\b/.test(seg) || /pulls\/\S+\/merge\b|mergePullRequest/.test(seg)) {
      return 'Production: merging into main deploys the site on Vercel and needs a person\'s yes, every time.';
    }
    if (VERCEL_PROD.test(seg)) {
      return 'Production: a Vercel production deploy, promote, rollback, alias, removal, env var or domain change needs a person\'s yes, every time.';
    }
    if (new RegExp(RUNNER).test(seg) || new RegExp(RUNNER_LATE).test(seg) || new RegExp(NODE_RUN).test(seg) ||
        /(?:^|[\s/])upload-kb\.sh\b/.test(seg)) {
      return 'Production: `kb:upload` / `upload-kb.sh` changes the live voice agent\'s knowledge base and needs a person\'s yes, every time.';
    }
    if (/(?:^|[\s/@])elevenlabs(?:\/(?:cli|convai-cli))?(?:@\S*)?\s+(?:.*\s)?(?:push|delete|add|deploy)\b/.test(seg)) {
      return 'Production: `elevenlabs agents push/delete/add` changes the live voice agent and needs a person\'s yes, every time.';
    }
    if (/elevenlabs\.io/.test(seg) && /(?:^|\s)(?:-X\s*(?!GET\b)\S|--request\b|-d\b|--data|-F\b|--form)/.test(seg)) {
      return 'Production: a write to the ElevenLabs API changes the live voice agent and needs a person\'s yes, every time.';
    }
    if (/api\.vercel\.com/.test(seg) && /(?:^|\s)(?:-X\s*(?!GET\b)\S|--request\b|-d\b|--data|-F\b|--form)/.test(seg)) {
      return 'Production: a write to the Vercel API needs a person\'s yes, every time.';
    }
    const push = seg.match(new RegExp(`${GIT}push\\b(.*)$`));
    if (push) {
      const target = push[1].match(/-C\s+(\S+)/);
      const reason = checkPush(push[2].split(/\s+/).filter(Boolean), branchOf(target ? resolve(dir, target[1]) : dir));
      if (reason) return reason;
    }
  }
  return null;
}

// branchOf(dir) gives the branch checked out in dir (tests pass a fake one).
export function decide(input, branchOf = currentBranch) {
  const tool = input.tool_name ?? '';
  if (tool.startsWith('mcp__')) {
    const [, server = '', ...rest] = tool.split('__');
    const name = rest.join('__');
    if (PROD_SERVER.test(server)) {
      return prodReads(name) ? null : `MCP tool ${tool} is not a read (list, get, search, read, describe, fetch, check): changes to Vercel or ElevenLabs need a person's yes.`;
    }
    return MCP_DENY.test(name) ? `MCP tool ${tool} can deploy, delete, apply, submit, buy, send, trash or merge: that needs a person's yes.` : null;
  }
  if (tool !== 'Bash') return null;
  const reason = rule(input.tool_input?.command ?? '', input.cwd || process.cwd(), branchOf);
  return reason && reason + HINT;
}

function currentBranch(cwd) {
  try {
    return execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

// Run unless imported. `!== false`, not a path comparison: a path with a space or a symlink must never skip the check.
if (import.meta.main !== false) {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.stderr.write('guard.mjs: could not read the hook input, so the tool call is refused.\n');
    process.exit(2);
  }
  const reason = decide(input);
  if (reason) {
    process.stderr.write(`Blocked by scripts/hooks/guard.mjs: ${reason}\n`);
    process.exit(2);
  }
  process.exit(0);
}
