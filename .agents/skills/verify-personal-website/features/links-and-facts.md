# Links and facts

Every linked project and social profile on `/` points to its expected external URL with safe link attributes, active and past project links follow the token color contract, every link shares the `--text-tertiary` underline, unlinked projects render as plain text, and interactive controls accept keyboard focus.

## Sub-features

- `links-inventory` verifies all 6 linked projects from `projects.json` plus GitHub, LinkedIn, and X (9 links total), and confirms `Bloorfy` is plain text with no `<a>`.
- `links-attributes` verifies `target="_blank"` and `rel="noreferrer"` on every external link.
- `links-color-tokens` verifies active projects use `--foreground`, past projects use `--text-secondary`, socials use `--text-tertiary`, and every underline uses `--text-tertiary`.
- `links-focus` verifies keyboard focus lands on the voice orb button and social links.
- `links-external-http` optionally probes all 9 external URLs with `--check-external-links`.

## How to get to it (user POV)

- Read the five fact rows and click any underlined project name (`Catherby`, `Verelyn`, `Flare`, `Privé`, `Inception Crypto`, `DL3ARN`).
- Click `GitHub`, `LinkedIn`, or `X` in the centered social nav.
- Navigate interactive controls using the keyboard (`Tab` / focus).

## Driving it with orca browser

Preconditions:

- `verify.mjs doctor --state <state.json>` exits `0`.
- The pinned tab is loaded at `1440x900` with the orb button mounted.

- **Inspect links and colors.** Run `node .agents/skills/verify-personal-website/scripts/verify.mjs drive --state <state.json> --feature links-and-facts`. The script reads every `main a`, resolves `--foreground`, `--text-secondary`, and `--text-tertiary` in the page, and asserts exact `href`, `target`, `rel`, `color`, and `textDecorationColor` matches.
- **Verify keyboard focus.** Focus the orb button with `orca focus --page <id> --selector 'button[aria-label="Talk to Joan"]' --json` and the first social link with `orca focus --page <id> --selector 'nav a[href="https://github.com/JoanDuarte"]' --json`. `document.activeElement` matches each focused element.
- **Interactive ARIA snapshot.** Run `orca snapshot --page <id> --interactive --urls`. The tree lists the `Talk to Joan` button and all 9 links with their exact external URLs.
- **Proof.** Inspect `links-and-facts/links.aria.txt` and `links-and-facts/links.json` in the evidence directory. Every check reports `ok: true`.

## Gotchas

- `LinkedIn` returns HTTP `999` to automated HTTP clients even when the profile loads normally in a browser. Treat external HTTP probes (`--check-external-links`) as diagnostic data rather than a hard CI blocker for LinkedIn.
- `Stevay`, `Clikan`, and `Aequsy` remain in `src/data/projects.json` for historical data, but only the 6 linked projects in `src/components/facts.tsx` render as `<a>` elements on `/`.
