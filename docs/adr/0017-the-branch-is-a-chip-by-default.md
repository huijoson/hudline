# 17. The branch is a chip by default

Date: 2026-12-29

## Status

Accepted. Changes the title layout in
[ADR-0015](0015-stages-are-sixteen-pixels-tall.md).

## Context

The pixel title costs 6 columns a letter. `feat/masters-stage` took 114 columns
before the stage began, so the full masters party needed about 190. The longer the
branch name, the fewer slimes were left.

## Decision

- **The branch is a chip that opens the token row**, the shortest row, under the
  meter. A dirty worktree still adds the red `!`. The band keeps its 10 rows.
- **The stage starts at the left edge and is sized by the band alone**, so a
  branch name never costs a slime.
- **The pixel title stays as an option**, `branchTitle`, off by default. With it
  on, the 0015 layout and its fitting rules are unchanged.

## Alternatives

- **A smaller pixel font:** the old 3x5 font still takes 4 columns a letter.
- **The chip on the meter row:** that row is already about 80 columns wide and
  would wrap onto an eleventh row.
- **Remove the pixel title:** some users may have picked the mod for it.

## Consequences

Upgrading changes the look for everyone who has the mod. Where the title used to
fall back to the chip, the chip now sits on the token row too.
