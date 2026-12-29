# 16. The masters stage draws a cast per session

Date: 2026-12-29

## Status

Accepted. Extends [ADR-0014](0014-the-stage-is-a-theme.md).

## Context

The masters stage (`docs/specs/masters-stage.md`) brings characters and an
event that no other theme has. Two pairs share the role, and the user wants one
picked at random for each session. `register` used to pick a theme once, at load,
and a `Stage` held no state. The onigiri escape answers a reading, the context
window becoming nearly full, where every earlier Moment answered an event.

## Decision

- **A theme, not a replacement.** `masters` is a third value of the `stage`
  option. `slimes` stays the default, and both older themes are unchanged.
- **`forSession` picks the cast.** `Stage` gains `forSession(random)`, called on
  `session.start`. It returns the stage that session plays on. The masters stage
  returns itself bound to a Pair. The other themes return themselves and leave
  `random` alone. A `Stage` stays a pure value; only `register` holds the choice.
- **The March hops by default.** ADR 0012 made hopping opt-in on the slime stage
  because it repaints more. As with the quest walk, picking this theme is asking
  for the busier stage. `slimesIdle: false` stops it, and `slimesHop` has no effect.
- **The onigiri escape marks a crossing.** `register` compares each context
  reading with the one before and starts the Moment only when it climbs into the
  same `danger` role that turns the meter red. The first reading of a session,
  and the first after a compaction, has nothing to climb from. ADR 0013 still
  holds: a crossing that lands during a higher Moment is dropped.

## Alternatives

- **Replace the slime family:** everyone who upgrades would lose the five Kin.
- **Pass the Pair to every `Stage` call:** each theme would carry an argument
  that only one of them reads.
- **A `cast` option:** a second picker for one theme. It can be added later
  without changing `forSession`.
- **Fire whenever the context is above 82%:** it would replay on every resume,
  and on every reading once the Moment ended.

## Consequences

Adding a Pair is adding a row to `PAIRS`. The characters are recognisably Square
Enix's, though every sprite is original; whether to publish them is the owner's
decision at release time.
