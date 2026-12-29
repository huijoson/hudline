# AGENTS.md

hudline ships two things: the npm status line (`bin/`, `src/`, `test/`) and the pixel-hud Claude Code mod (`plugins/pixel-hud/`).

## Checks

- `npm test` covers the status line, and is all CI runs. A change to the mod is verified by `claude plugin validate plugins/pixel-hud`, `claude plugin test plugins/pixel-hud` (over a minute) and `npm run typecheck`, so run those locally and report their results in the PR.
- `npm run typecheck`, and so `npm run check`, needs a POSIX shell. On Windows pass `--script-shell=<path to Git Bash's bash.exe>`.
- The typecheck reads gitignored types that the engine generates, so a fresh worktree lacks them. Its error message says how to get them.

## Changing code

- Before writing or reviewing code or tests, read `CODING_STANDARDS.md`: deriving numbers, Moment kinds, assertions that can fail.
- A change to `plugins/pixel-hud/` bumps the mod's version in the same PR: see "Versions" in `docs/RELEASING.md`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues for huijoson/hudline, via the `gh` CLI. Before creating, linking or closing issues, see `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. Before naming a domain concept, read the glossary, `CONTEXT.md`; before changing a behaviour, read the ADRs in `docs/adr/` that touch it. See `docs/agents/domain.md`.

## Releasing

Before bumping a version, tagging, or creating a GitHub Release, read `docs/RELEASING.md`. The user runs `npm publish`.
