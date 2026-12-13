---
name: change-flow
description: >-
  The flow for one code change in this repo: write the intent, the spec and the plan,
  sized by kind of change, then open the PR with Intent, Spec, Plan and Proof, get the
  clean review and leave the merge to a person. Use it when starting a feature, a fix
  or a refactor ("let's build X", "fix this bug", "write the spec for this", "plan this
  change", "what goes in the PR description?", "who reviews this?"; in Spanish: "armá
  el intent", "escribí el spec", "planificá este cambio", "arreglá este bug"). Not for
  deciding where a rule or a repeated correction should live (where-it-goes), not for
  writing a skill, hook, subagent or AGENTS.md (write-agent-piece), and not for
  running the review itself (that is the built-in /code-review).
---

# Change flow

Every code change goes intent → spec → plan → PR, and the PR is reviewed against the
three. The size of the paperwork depends on the kind of change; the order does not.

## 1. Size the change first

| Kind of change | Where intent, spec and plan go |
|---|---|
| Bug | The intent is a failing test that reproduces it, committed before the fix. Confirm it fails for the expected reason. Then fix the code without touching that test. |
| Text, dependencies, tidy-up with no behavior change | One line in the PR description. |
| Normal | Three sections of the PR description: Intent, Spec, Plan. |
| Big: touches data, login, payments or a production prompt; or needs more than one PR; or two people must agree | Three files in `changes/<topic>/`: `intent.md`, `spec.md`, `plan.md`, committed in that order. |

## 2. Intent: what is wanted and why

Ask what an analyst would ask (scope, users, limits, what success looks like) before
writing. Then write:

- **Problem**: what is wrong or missing today.
- **Wanted result**: what is true when it is done.
- **Who and what it touches**: users, systems, data.
- **Limits**: what is not touched.
- **Open questions**.

No technical requirements and no file names. A person accepts it before the spec.

## 3. Spec: what it must meet

- Numbered requirements (R1, R2, ...). Each one says **how it is checked**: a test, a
  command, a screenshot.
- One requirement says which proof a person will look at before merging.
- Design decisions that touch users or data, with their reason.
- Concerns flagged: where two rules or two owners conflict, name both.

No guessed file names and no implementation steps. The same person accepts it.

## 4. Plan: how it will be done

Start in plan mode, with the intent and spec in front of you. The plan holds:

- Which files change, in what order.
- Which test proves each requirement (R1 → test name).
- The riskiest step, and what could break.
- What was ruled out, and why.

Interrogate the plan until an engineer who never saw the conversation could build it
from the plan alone. A person approves it only for a big change. No dates or durations.

While the change is open, when the code departs from the plan, update the plan in the
same commit. After merge, `changes/<topic>/` is history and is not edited again; what
must stay known moves to the area's own document in the same PR.

## 5. Build and prove

- Work in a branch or worktree, starting the session at the repo root.
- For a bug, the failing test comes first (step 1).
- Run the repo's checks until green. If a test fails, fix the code, not the test.
- Open the PR with the four sections of the PR template: **Intent, Spec, Plan, Proof**.
  Proof is the output, test names, screenshots or video that show each requirement met.

## 6. Clean review

- It runs in a **fresh session**, never the one that wrote the code: that session is
  not a good judge of its own work.
- It is launched by **whoever commissioned the work**, not by the author.
- The request is fixed, all in that one reviewer session. Nobody adds text: what review
  must know about this repo lives in `REVIEW.md` (read from the main branch).
  1. Read the PR's head sha.
  2. Run `/code-review <PR number> --comment`.
  3. If it found findings but did not post them, post them as one PR comment that names
     the sha from step 1.
  4. Only if it found none, post one PR comment `Clean review: no findings on <sha>`,
     with the sha from step 1.
  If the head moved during the review, run it again on the new head.
- The author does not review their own PR, and does not run the review for it.

## 7. Merge and close

- A PR is ready when its clean review is on the current head: the last review ran on
  the head sha, and it found nothing or every Important finding it reported is answered
  on the PR. Fix commits after a review move the head: run the review again on the new
  head (step 1 reads the new sha). After two review rounds, the person the agent works
  for decides what happens next.
- **Agents never merge.** The person the agent works for merges, in GitHub, when the
  checks are green, the proof is there, and the PR is ready. No other person has to
  review or approve; branch protection still applies, so its required checks must pass.
- Before closing: what must be remembered goes to the area's document in the same PR.
  If something cost time and will happen again, take it through where-it-goes so it
  ends as a check, not a note.

A two-line fix still does: build and prove, open the PR, a person merges.

## This repo

- Check: `bun run check` (lint, types, knip, the guard and repo tests); it is the `check` job in CI and the one required check on `main`. After touching a color in `src/app/globals.css`, also `bun run design:contrast`.
- AGENTS.md wins over the size table in step 1: every feature, and every big change (the voice agent's prompt or `joan-kb.md` too), goes through spec-kit, and spec-kit's `specs/<nnn-topic>/` (`spec.md`, `plan.md`, `tasks.md`) is its intent, spec and plan, in place of `changes/<topic>/`. The size table applies here only to bugs and to text, dependency or tidy-up changes with no behavior change.
- A bug in `src/` has no test runner (`bun run test` covers only the guard and repo rules): its intent is a browser repro in the PR (steps, and a screenshot before and after the fix).
- Proof a person looks at: for UI work, the real page driven in a browser (screenshots at phone and desktop width, the page fits one screen without scrolling); for anything else, the command output in the PR.
- Who runs the clean review: Joan, in a new session, also when an agent opened the PR from his account.
- Who merges: the person who opened the PR, in GitHub, never an agent. Nobody else has to review or approve. Merging `main` deploys the live site through Vercel.
