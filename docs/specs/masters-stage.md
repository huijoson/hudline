# Spec: Masters stage theme for pixel-hud

Status: implemented · 2026-12-29 · shaped with `/grilling`

## Problem Statement

The slime family faces the viewer and hops on the spot. The user wants slimes
that jump sideways, and elements of *Dragon Quest Monsters 4* (The Withered
World, December 2026): its masters, the onigiri slimes, the master's aura and
breeding.

## Solution

A third stage theme, **masters**. Two Masters walk in place behind three Kin in
Profile that leap forward one after another. The existing triggers get DQM4
versions, and one new trigger is added.

## Decisions

### Layout

Sixteen pixels tall, as ADR 0015 sets. Masters are 14 wide, Kin 11 with a
1-column gap, plus 2 columns on the right for the hop's drift.

| Room | On stage | Columns |
|---|---|---|
| 5 | two Masters, three Kin | 66 |
| 4 | two Masters, two Kin | 54 |
| 3 | two Masters, one Kin | 42 |
| 2 | two Masters | 28 |
| 1 | the lead Master | 14 |

By default the branch is a chip below the stage (ADR 0017). With the pixel title
on, the branch name takes its columns first.

### Pairs

| Rear | Lead | Aura on a manual compaction | Aura on an automatic one |
|---|---|---|---|
| Flora | Bianca | Bianca, orange | Flora, blue |
| Debora | Watabou | Debora, pink | Debora, pink |

In DQM4 Bianca's aura heals HP or raises attack, and Flora's restores MP or
raises defence. The hues are this project's own.

### Moments, highest priority first

| Moment | Trigger | What happens | Needs |
|---|---|---|---|
| King Slime show | a task of 20 s or more, `/slime-king` | two leaps together, splat, breeding sparkle, a King drops in, the Masters cheer, the Kin scatter home | two Kin |
| Aura (`level-up`) | compaction | the caster glows, then each Kin leaps in the aura's hue | one Master |
| Onigiri escape | the context climbs into `danger` (82%) | the Kin turn into plum, mixed-rice and shrimp onigiri slimes, shake, flee right and leave the shrimp tail; the Kin drop back in | three Kin |
| Encounter | session start | the Masters walk on, the Kin drop in | one Master |
| Damage | a tool fails | one Kin flickers three times; with no Kin seated, the Masters do | one Master |

Every Moment hands back Kin that are standing or about to crouch (ADR 0013).

### Art

Original pixel art. Do not copy Square Enix pixels. The Kin reuse the slime
stage's palettes, and the Kings are that stage's own sprites, facing the viewer
as the show's payoff.

## Out of Scope

- Changes to the `slimes` and `quest` themes.
- Eda, Warubou and Agapippi.
- An option that fixes the Pair.
- Releasing.
