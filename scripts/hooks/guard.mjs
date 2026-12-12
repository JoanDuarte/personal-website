#!/usr/bin/env node
// PreToolUse(Bash|mcp__.*): local commands that reach production, and merging a PR. The Vercel CLI is logged in on the
// machine and ~/.elevenlabs/api_key holds a key, so these would change the live site or the live voice agent, and they
// have too many spellings for a deny rule. Denies with exit 2 and the reason on stderr.
// Reads the hook JSON on stdin. Unreadable input is denied too.

// MCP servers for the services that hold production (the elevenlabs server in .mcp.json, any Vercel connector). Tools
// whose name has a write word are denied; text_to_speech, list_agents, get_agent and the like pass.
// ponytail: a write tool whose name has none of these words gets through; deny it by exact name once it is known.
const PRODUCTION_SERVER = /elevenlabs|vercel/i;
const WRITE_WORDS = /^(?:put|post|patch|update|create|add|set|write|upload|edit|delete|remove|deploy|promote|rollback|redeploy|publish|push|clone|call|merge)$/;
const HINT = ' If you only mention this text (a commit message, a PR body, a search), pass it through a file: `git commit -F`, `gh pr create --body-file`.';

// Split a shell line into simple commands; drop quotes, leading env assignments and `sudo`.
export function segments(command) {
  return command
    .replace(/["'`]/g, ' ')
    .split(/&&|\|\||[;|\n&()]/)
    .map((s) => s.trim().replace(/^(?:\w+=\S*\s+)*(?:sudo\s+|command\s+|exec\s+)*/, ''))
    .filter(Boolean);
}

const READERS = /^(?:cat|less|more|head|tail|grep|rg|wc|ls|diff|file|stat|bat|git|code|vi|vim|nano)\b/;
const VERCEL = String.raw`(?:^|[\s/])(?:vercel|vc)(?:@\S*)?\s+`;

function rule(raw) {
  // A command split over lines with a trailing backslash is one command; a leading backslash skips aliases.
  const command = raw.replace(/\\\r?\n/g, ' ').replace(/(^|[\s;&|(])\\(?=[a-zA-Z])/g, '$1');
  for (const seg of segments(command)) {
    // `vercel` alone and `vercel deploy` make a preview; env pull, ls, logs, inspect only read.
    if (new RegExp(VERCEL + String.raw`(?:.*\s)?(?:--prod\b|--target[\s=]+production\b|(?:promote|rollback|redeploy|alias|rm|remove|rolling-release|rr)\b)`).test(seg) ||
        new RegExp(VERCEL + String.raw`(?:.*\s)?(?:env|domains|dns|certs|project|projects|redirects)\s+(?:add|rm|remove|update|set|buy|move|transfer-in|issue)\b`).test(seg) ||
        new RegExp(VERCEL + String.raw`(?:.*\s)?api\b.*(?:\s(?:-X|--method)[\s=]*(?:POST|PUT|PATCH|DELETE)\b|\s(?:-d|--data|-F|--field|--input)\b)`, 'i').test(seg)) {
      return 'Production: a Vercel production deploy, promote, rollback, alias, removal, env var or domain change needs a person\'s yes, every time.';
    }
    if (/(?:^|[\s/])(?:(?:npm|pnpm|yarn|bun)(?:\s+-\S+)*(?:\s+(?:run|run-script|rum|urn))?|node(?:\s+-\S+)*\s+--run(?==))(?:\s+-\S+)*[\s=]+kb:upload\b/.test(seg) ||
        /(?:^|[\s/])(?:npm|pnpm|yarn|bun)\s(?:.*\s)?(?:run|run-script|rum|urn)\s+(?:.*\s)?kb:upload(?:\s|$)/.test(seg) ||
        /(?:^|[\s/])node(?:\s+-\S+)*\s+--run\s+(?:-\S+\s+)*kb:upload\b/.test(seg) ||
        // Named anywhere it runs (timeout, env, nice, bash -c...), unless the command only reads the file.
        /upload-kb\.sh\b/.test(seg) && !READERS.test(seg) ||
        /upload-kb\.sh\b/.test(command) && /^(?:\S*\/)?(?:ba|z|da|k)?sh(?:\s+-\S+)*$/.test(seg)) {
      return 'Production: `kb:upload` / `upload-kb.sh` changes the live voice agent\'s knowledge base and needs a person\'s yes, every time.';
    }
    if (/(?:^|[\s/])(?:elevenlabs|@elevenlabs\/cli)(?:@\S*)?\s+(?:.*\s)?(?:push|delete|add|deploy)\b/.test(seg) ||
        /(?:^|[\s/])(?:curl|wget|http|xh)\b.*(?:api\.(?:us\.)?elevenlabs\.io|api\.vercel\.com)/.test(seg) &&
          (/\s-[a-zA-Z]*X\s*(?!GET\b|HEAD\b)[a-zA-Z]|--(?:request|method)[\s=]+(?!GET\b|HEAD\b)[a-zA-Z]/i.test(seg) ||
           /\s-[a-zA-Z]*[dFT](?:\s|$)|--(?:data|form|json|upload-file|post)/.test(seg) || /\b(?:POST|PUT|PATCH|DELETE)\b/.test(seg))) {
      return 'Production: this writes to the live ElevenLabs agent or the Vercel project and needs a person\'s yes, every time.';
    }
    // Merging: `gh pr merge`, or the API (REST pulls/<n>/merge, GraphQL mergePullRequest / enablePullRequestAutoMerge).
    if (/(?:^|[\s/])gh\s+(?:-\S+(?:\s+[^-\s]\S*)?\s+)*pr\s+(?:-\S+(?:\s+[^-\s]\S*)?\s+)*merge\b/.test(seg) ||
        /(?:^|[\s/])gh\s+(?:.*\s)?api\b.*(?:pulls\/[^/\s]+\/merge\b|mergePullRequest|enablePullRequestAutoMerge)/i.test(seg) ||
        /(?:^|[\s/])curl\b.*api\.github\.com\/repos\/.*\/pulls\/[^/\s]+\/merge\b/.test(seg)) {
      return 'Agents never merge: a person merges in GitHub.';
    }
  }
  return null;
}

export function decide(input) {
  const tool = input.tool_name ?? '';
  if (tool.startsWith('mcp__')) {
    const [, server = '', ...rest] = tool.split('__');
    if (!PRODUCTION_SERVER.test(server)) return null;
    const words = rest.join('__').toLowerCase().split(/[^a-z0-9]+/);
    return words.some((w) => WRITE_WORDS.test(w)) ? `MCP tool ${tool} writes to production (ElevenLabs or Vercel) and needs a person's yes.` : null;
  }
  if (tool !== 'Bash') return null;
  const reason = rule(input.tool_input?.command ?? '');
  return reason && reason + HINT;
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
