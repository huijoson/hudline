import { expect, mock, test } from 'claude-code/testing'

import {
  AURA_CAST_TICKS,
  HOP_PERIOD,
  MASTER_WALK_TICKS,
  MASTERS_GATHER_TICKS,
  MASTERS_REIGN_START,
  MASTERS_ROWS,
  MASTERS_STAGE,
  MASTERS_WALK_IN_TICKS,
  mastersStage,
  ONIGIRI_CALM_TICKS,
  ONIGIRI_FLEE_END,
  ONIGIRI_POOF_TICKS,
  PAIRS,
  PARTY_SLIMES,
  SIDE_HOP,
  SLIMES_X,
  slimesIn,
  slimeX,
} from './masters'
import { MASTERS, ONIGIRI, PROFILE, SHRIMP_TAIL } from './masters-cast'
import { DAMAGE_TICKS, FAMILY, KING_REIGN_TICKS, KING_WIDTH, KINGS } from './slime'
import { FRAME_MS, nextMoment } from './stage'
import type { Moment, Rest } from './stage'
import { selectStage } from './stages'

const FULL = MASTERS_STAGE.maxRoom
const FLOOR = MASTERS_ROWS * 2 - 1
const PROFILE_WIDTH = PROFILE.stand[0].length
const [FIRST, SECOND] = PAIRS as [typeof PAIRS[0], typeof PAIRS[0]]
const BIANCA_DRESS = 0xfcac18
const FLORA_HAIR = 0x4c80c8
const ROSE = 0xe82838
const MOMENTS: Moment[] = [
  { kind: 'king', startTick: 0, variant: 'king' },
  { kind: 'king', startTick: 0, variant: 'metal' },
  { kind: 'level-up', startTick: 0, trigger: 'manual' },
  { kind: 'level-up', startTick: 0, trigger: 'auto' },
  { kind: 'onigiri', startTick: 0 },
  { kind: 'encounter', startTick: 0 },
  { kind: 'damage', startTick: 0, target: 1 },
]

function pixels(cells: string) {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const width = words.length / (MASTERS_ROWS * 3)
  return Array.from({ length: MASTERS_ROWS * 2 }, (_, row) =>
    Array.from({ length: width }, (_, col) => {
      const offset = (Math.floor(row / 2) * width + col) * 3
      const glyph = words[offset]
      if (row % 2 === 0) return glyph === 0x2580 ? words[offset + 1]! : null
      if (glyph === 0x2584) return words[offset + 1]!
      return glyph === 0x2580 && words[offset + 2] !== 0x01000000 ? words[offset + 2]! : null
    }),
  )
}
const frame = (tick: number, moment: Moment | null = null, rest: Rest = 'breathe', room = FULL, stage = MASTERS_STAGE) =>
  pixels(stage.cells(room, tick, moment, rest))
// Rows above the ground, from slime i's home to the end of its body.
const slimeArea = (picture: (number | null)[][], i: number) => picture.slice(0, FLOOR).map(row => row.slice(slimeX(i), slimeX(i) + PROFILE_WIDTH))
const isAirborne = (picture: (number | null)[][], i: number) => slimeArea(picture, i).at(-1)!.every(pixel => pixel === null)

test('the masters option selects the masters stage and leaves the default alone', () => {
  expect(selectStage('masters')).toBe(MASTERS_STAGE)
  expect(selectStage(undefined)).toBe(selectStage('slimes'))
})

test('every sprite is rectangular and fits its slot in the sixteen-pixel stage', () => {
  for (const { stand, walk } of Object.values(MASTERS)) {
    for (const sprite of [stand, ...walk]) {
      expect(sprite.length).toBe(16)
      expect(sprite.every(row => row.length === 14)).toBe(true)
    }
  }
  for (const sprite of [...Object.values(PROFILE), ...ONIGIRI]) expect(sprite.every(row => row.length === 11)).toBe(true)
  for (const { pose, lift } of SIDE_HOP) expect(PROFILE[pose].length + lift).toBeLessThanOrEqual(16)
})

test('every letter a sprite uses has a colour', () => {
  for (const { name, stand, walk, palette } of Object.values(MASTERS)) {
    for (const ch of new Set([stand, ...walk].flat().join('').replaceAll('.', ''))) expect(`${name} ${ch} ${typeof palette[ch]}`).toBe(`${name} ${ch} number`)
  }
  for (const { palette } of FAMILY.slice(0, PARTY_SLIMES)) {
    for (const ch of new Set(Object.values(PROFILE).flat().join('').replaceAll('.', ''))) expect(typeof (palette as Record<string, number>)[ch]).toBe('number')
  }
})

test('narrow bands lose the slimes one by one, then a master, then the stage', () => {
  expect(Array.from({ length: FULL + 1 }, (_, room) => MASTERS_STAGE.columns(room))).toEqual([0, 14, 28, 42, 54, 66])
  expect(MASTERS_STAGE.cells(0, 0, null, 'breathe')).toBe('')
  expect(MASTERS_STAGE.text(0)).toEqual([])
  // The lead stays when only one fits.
  expect(frame(0, null, 'still', 1).flat()).toContain(BIANCA_DRESS)
  expect(frame(0, null, 'still', 1).flat()).not.toContain(FLORA_HAIR)
})

test('the slimes leap one after another, front first, and drift forward in the air', () => {
  const takeoffs = [2, 1, 0].map(i => Array.from({ length: HOP_PERIOD }, (_, tick) => tick).find(tick => isAirborne(frame(tick), i)))
  expect(takeoffs).toEqual([2, 6, 10])
  const highest = Math.max(...SIDE_HOP.map(beat => beat.lift))
  expect(highest).toBe(6)
  // At the top the front slime's tip touches the ceiling, two columns ahead of home.
  const top = frame(4)[0]!
  expect(top.findIndex((pixel, col) => col >= SLIMES_X && pixel !== null)).toBe(slimeX(2) + 2)
})

test('the masters stride while the ground scrolls, and stand still with idle off', () => {
  const legs = (tick: number, rest: Rest) => frame(tick, null, rest)[FLOOR]!.slice(0, 28)
  expect(legs(0, 'breathe')).not.toEqual(legs(MASTER_WALK_TICKS, 'breathe'))
  const still = MASTERS_STAGE.cells(FULL, 0, null, 'still')
  for (let tick = 1; tick <= HOP_PERIOD; tick += 1) expect(MASTERS_STAGE.cells(FULL, tick, null, 'still')).toBe(still)
  expect([MASTERS_STAGE.rest(true, false), MASTERS_STAGE.rest(false, true)]).toEqual(['breathe', 'still'])
})

test('a session draws its pair and keeps it', () => {
  expect(MASTERS_STAGE.forSession(() => 0).cells(FULL, 0, null, 'still')).toBe(mastersStage(FIRST).cells(FULL, 0, null, 'still'))
  const other = MASTERS_STAGE.forSession(() => 0.99)
  expect(other.cells(FULL, 0, null, 'still')).toBe(mastersStage(SECOND).cells(FULL, 0, null, 'still'))
  expect(pixels(other.cells(FULL, 0, null, 'still')).flat()).toContain(ROSE)
  const never = () => { throw new Error('no cast to draw') }
  for (const option of ['slimes', 'quest']) expect(selectStage(option).forSession(never)).toBe(selectStage(option))
})

test('the text fallback spans one resting frame, one colour per figure', () => {
  const text = MASTERS_STAGE.text(FULL)
  expect(text.length).toBe(MASTERS_ROWS)
  expect(text[0]!.map(span => span.color)).toEqual(['#4c80c8', '#f8d868', '#3880a8', '#f88820', '#a8b0c0'])
  for (const row of text) expect(row.map(span => span.text).join('').length).toBe(MASTERS_STAGE.columns(FULL))
  // The leaning tip: two pixel rows, '...BB......' over '...BLB.....', and the gap after each slime.
  expect(text[3]!.slice(2).map(span => span.text)).toEqual(['   ██▄      ', '   ██▄      ', '   ██▄       '])
})

for (const rest of ['breathe', 'still'] as const) {
  test(`every moment hands back grounded slimes and the plain ${rest} frame at any start`, () => {
    for (let room = 1; room <= FULL; room += 1) {
      for (const base of MOMENTS) {
        if (!MASTERS_STAGE.accepts(base.kind, room)) continue
        for (let startTick = 0; startTick < HOP_PERIOD; startTick += 5) {
          const moment = { ...base, startTick }
          const end = MASTERS_STAGE.momentEndTick(moment, room, rest)
          for (const tick of [end - 1, end]) {
            const picture = frame(tick, moment, rest, room)
            for (let i = 0; i < slimesIn(room); i += 1) {
              // Mid-air is allowed only once the slime has crouched in the march.
              if (isAirborne(picture, i)) expect(slimeArea(picture, i)).toEqual(slimeArea(frame(tick, null, rest, room), i))
            }
          }
          expect(MASTERS_STAGE.cells(room, end, moment, rest)).toBe(MASTERS_STAGE.cells(room, end, null, rest))
        }
      }
    }
  })
}

test('no slime jumps into mid-air when a moment ends', () => {
  for (let startTick = 0; startTick < HOP_PERIOD; startTick += 1) {
    const moment: Moment = { kind: 'damage', startTick, target: 0 }
    const end = MASTERS_STAGE.momentEndTick(moment, FULL, 'breathe')
    for (let i = 0; i < PARTY_SLIMES; i += 1) {
      for (let tick = startTick + DAMAGE_TICKS; tick <= end; tick += 1) {
        // Two crouched ticks come before every takeoff.
        if (!isAirborne(frame(tick, moment), i) || isAirborne(frame(tick - 1, moment), i)) continue
        const crouch = slimeArea(frame(tick - 1, moment), i)
        expect(crouch[FLOOR - PROFILE.squash.length]!.every(pixel => pixel === null)).toBe(true)
      }
    }
  }
})

test('the aura takes the caster and hue of the compaction', () => {
  const at = (trigger: 'manual' | 'auto', stage = MASTERS_STAGE) => frame(AURA_CAST_TICKS - 1, { kind: 'level-up', startTick: 0, trigger }, 'still', FULL, stage)
  const has = (picture: (number | null)[][], from: number, hue: number) => picture.some(row => row.slice(from, from + 14).includes(hue))
  expect(has(at('manual'), 14, 0xfcd048)).toBe(true)
  expect(has(at('manual'), 0, 0xfcd048)).toBe(false)
  expect(has(at('auto'), 0, 0xa8d8fc)).toBe(true)
  expect(at('manual', mastersStage(SECOND))).toEqual(at('auto', mastersStage(SECOND)))
  expect(has(at('auto', mastersStage(SECOND)), 0, 0xfcb0d0)).toBe(true)
})

test('the aura then lifts each slime in turn', () => {
  const moment: Moment = { kind: 'level-up', startTick: 0, trigger: 'manual' }
  const end = MASTERS_STAGE.momentEndTick(moment, FULL, 'still')
  const lifted = [0, 1, 2].map(i => Array.from({ length: end }, (_, tick) => tick).find(tick => frame(tick, moment, 'still')[0]!.slice(slimeX(i) + 2, slimeX(i) + 4).some(pixel => pixel !== null)))
  expect(lifted[0]! >= AURA_CAST_TICKS).toBe(true)
  expect(lifted[0]! < lifted[1]! && lifted[1]! < lifted[2]!).toBe(true)
})

test('the onigiri slimes appear, flee to the right and leave the shrimp tail', () => {
  const moment: Moment = { kind: 'onigiri', startTick: 0 }
  const NORI = 0x345c40
  const calm = frame(ONIGIRI_POOF_TICKS + ONIGIRI_CALM_TICKS - 1, moment, 'still')
  expect(slimeArea(calm, 2).flat()).toContain(NORI)
  expect(slimeArea(calm, 0).flat()).not.toContain(FAMILY[0]!.palette.B)
  const left = frame(ONIGIRI_FLEE_END, moment, 'still').slice(0, FLOOR).flatMap(row => row.slice(SLIMES_X)).filter(pixel => pixel !== null)
  // The tail's bottom row stands on the ground row, outside this picture.
  expect(left.length).toBe(SHRIMP_TAIL.slice(0, -1).join('').replaceAll('.', '').length)
  for (let room = 1; room < FULL; room += 1) expect(MASTERS_STAGE.accepts('onigiri', room)).toBe(false)
  for (const option of ['slimes', 'quest']) expect(selectStage(option).accepts('onigiri', selectStage(option).maxRoom)).toBe(false)
})

test('the King needs two slimes, follows a sparkle, and is cheered by both masters', () => {
  expect(Array.from({ length: FULL }, (_, i) => MASTERS_STAGE.accepts('king', i + 1))).toEqual([false, false, false, true, true])
  for (const room of [FULL - 1, FULL]) {
    const moment: Moment = { kind: 'king', startTick: 0, variant: 'metal' }
    const gathered = frame(MASTERS_GATHER_TICKS, moment, 'still', room)
    expect(gathered.flat()).toContain(KINGS.metal.body.B!)
    const sparkle = Array.from({ length: MASTERS_REIGN_START - MASTERS_GATHER_TICKS }, (_, i) => frame(MASTERS_GATHER_TICKS + i, moment, 'still', room).flat().filter(pixel => pixel === 0xfcbc3c).length)
    expect(sparkle[0]).toBe(0)
    expect(sparkle.some(count => count > 0)).toBe(true)
    const reign = Array.from({ length: KING_REIGN_TICKS }, (_, i) => frame(MASTERS_REIGN_START + i, moment, 'still', room))
    // The crown's bottom band is unbroken gold across its ten columns.
    expect(reign[0]![2]!.slice(SLIMES_X).filter(pixel => pixel === 0xfcbc3c).length).toBe(10)
    expect(reign[0]![FLOOR]!.slice(SLIMES_X).filter(pixel => pixel === KINGS.metal.body.D).length).toBe(KING_WIDTH - 2)
    // Both leave the floor at some point, but not together at every tick.
    const jumps = [0, 14].map(from => reign.map(picture => picture[FLOOR - 1]!.slice(from, from + 14).every(pixel => pixel === null)))
    expect(jumps.every(jump => jump.includes(true))).toBe(true)
    expect(jumps[0]).not.toEqual(jumps[1])
  }
})

test('the encounter walks the masters on, then drops the slimes in', () => {
  const moment: Moment = { kind: 'encounter', startTick: 0 }
  expect(frame(0, moment).slice(0, FLOOR).flat().every(pixel => pixel === null)).toBe(true)
  const arrived = frame(MASTERS_WALK_IN_TICKS - 1, moment)
  expect(arrived.flat()).toContain(BIANCA_DRESS)
  expect([0, 1, 2].every(i => slimeArea(arrived, i).flat().every(pixel => pixel === null))).toBe(true)
})

test('damage flickers its slime alone, or the masters when no slime is seated', () => {
  const shown = (room: number, target: number, seen: (picture: (number | null)[][]) => boolean) =>
    Array.from({ length: DAMAGE_TICKS }, (_, tick) => seen(frame(tick, { kind: 'damage', startTick: 0, target }, 'still', room)))
  const blinking = Array.from({ length: DAMAGE_TICKS }, (_, i) => i % 2 === 1)
  const steady = blinking.map(() => true)
  const slime = (i: number) => (picture: (number | null)[][]) => slimeArea(picture, i).flat().some(pixel => pixel !== null)
  expect([0, 1, 2].map(i => shown(FULL, 1, slime(i)))).toEqual([steady, blinking, steady])
  // A target past the visible slimes wraps.
  expect(shown(FULL, 4, slime(1))).toEqual(blinking)
  expect(shown(2, 0, picture => picture.flat().includes(BIANCA_DRESS))).toEqual(blinking)
})

test('moments outrank one another: King, aura, onigiri, encounter, damage', () => {
  const ranked = [MOMENTS[0]!, MOMENTS[2]!, MOMENTS[4]!, MOMENTS[5]!, MOMENTS[6]!]
  ranked.forEach((high, rank) => {
    for (const low of ranked.slice(rank + 1)) {
      expect(nextMoment(MASTERS_STAGE, low, high, FULL)).toBe(high)
      expect(nextMoment(MASTERS_STAGE, high, low, FULL)).toBe(high)
    }
  })
  expect(MASTERS_STAGE.accepts('battle', FULL)).toBe(false)
})

type Host = Parameters<Parameters<typeof test>[2]>
// Seats the masters in a real band with idle motion off, past the encounter.
async function seat($: Host[0], on: Host[1]) {
  const clock = mock.clock(on)
  const blits: string[] = []
  on('ui.blit', async (_$, e) => {
    if ('cells' in e) blits.push(e.cells)
    return { value: {} }
  })
  on('process.run', async (_$, e) => ({ value: { exitCode: 0, stdout: e.argv.includes('rev-parse') ? 'main\n' : '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('session.model', async () => ({ value: 'claude-opus-5-5' }))
  on('session.usage', async () => ({ value: { startedAt: 0, context: { window: 200_000 }, rateLimits: [] } }))
  on('command.register', async () => ({ value: undefined }) as never)
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('session.measure', async () => ({ changed: [] }) as never)
  on('classic.PostCompact', async () => ({}) as never)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ plugin: 'pixel-hud', surface: 'terminal', component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120 } as never })
  const tick = MASTERS_STAGE.momentEndTick({ kind: 'encounter', startTick: 0 }, FULL, 'still')
  await clock.advance(FRAME_MS * tick)
  // The host draws the pair at random; the resting frame tells which.
  const theme = PAIRS.map(mastersStage).find(stage => stage.cells(FULL, tick, null, 'still') === blits.at(-1))!
  expect(theme === undefined).toBe(false)
  const measure = (percent?: number) => $.session.measure({ context: { window: 200_000, percent }, rateLimits: [] } as never)
  return { clock, blits, ui, tick, theme, measure }
}
const OPTIONS = { options: { stage: 'masters', slimesIdle: false } }

test('the context climbing past 82% sets the onigiri slimes running, once per climb', OPTIONS, async ($, on) => {
  const { clock, blits, ui, theme, measure, ...seated } = await seat($, on)
  let { tick } = seated
  await measure(60)
  await measure(81)
  const before = blits.length
  await measure(82)
  const escape = (startTick: number): Moment => ({ kind: 'onigiri', startTick })
  expect(blits.length).toBe(before + 1)
  expect(blits.at(-1)).toBe(theme.cells(FULL, tick, escape(tick), 'still'))
  const ticks = theme.momentEndTick(escape(tick), FULL, 'still') - tick
  await clock.advance(FRAME_MS * ticks)
  tick += ticks
  const after = blits.length
  await measure(90)
  expect(blits.length).toBe(after)
  await measure(40)
  await measure(85)
  expect(blits.at(-1)).toBe(theme.cells(FULL, tick, escape(tick), 'still'))
  await ui.unmount()
})

test('a first reading already past 82%, or one after compaction, is not a climb', OPTIONS, async ($, on) => {
  const { blits, ui, measure } = await seat($, on)
  const before = blits.length
  await measure(90)
  await measure(undefined)
  await measure(88)
  expect(blits.length).toBe(before)
  await ui.unmount()
})

for (const trigger of ['manual', 'auto'] as const) {
  test(`a ${trigger} compaction casts its own aura`, OPTIONS, async ($, on) => {
    const { blits, clock, ui, theme, tick } = await seat($, on)
    await $.classic.PostCompact({ compact_summary: 'The conversation so far.', trigger } as never)
    await clock.advance(FRAME_MS)
    expect(blits.at(-1)).toBe(theme.cells(FULL, tick + 1, { kind: 'level-up', startTick: tick, trigger }, 'still'))
    await ui.unmount()
  })
}

test('/slime-king crowns a King beside the masters', OPTIONS, async ($, on) => {
  const { ui } = await seat($, on)
  expect((await $.command.run({ command: 'slime-king' })).text).toMatch(/^The slimes band together\.\.\. A (Metal )?King Slime appears!$/)
  await ui.unmount()
})
