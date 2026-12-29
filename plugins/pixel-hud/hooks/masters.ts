import { MASTERS, ONIGIRI, ONIGIRI_PALETTE, PROFILE, SHRIMP_TAIL } from './masters-cast'
import type { Master, ProfilePose } from './masters-cast'
import {
  DAMAGE_TICKS,
  FAMILY,
  halfBlockText,
  KING_DEFEAT_TICKS,
  KING_DROP,
  KING_POOF_TICKS,
  KING_POSE_TICKS,
  KING_REIGN_TICKS,
  KING_WIDTH,
  KINGS,
  MERGED,
  paint,
  pixelCells,
  POOF,
  TWINKLES,
} from './slime'
import type { Palette, Pixels } from './slime'
import type { Moment, Rest, Stage } from './stage'

const WHITE = 0xfcfcfc
const GOLD = 0xfcbc3c
const GROUND = 0x686878

export const MASTERS_ROWS = MASTERS.bianca.stand.length / 2
const STAGE_PIXELS = MASTERS_ROWS * 2
export const MASTER_WIDTH = MASTERS.bianca.stand[0]!.length
const PROFILE_WIDTH = PROFILE.stand[0]!.length
const SLIME_STEP = PROFILE_WIDTH + 1
const PARTY = 2
export const PARTY_SLIMES = 3
export const SLIMES_X = PARTY * MASTER_WIDTH + 1

type Hues = readonly [number, number]
type Aura = { caster: number; hues: Hues }
// The rear master, then the lead who stays when only one fits.
export type Pair = { masters: readonly [Master, Master]; aura: Record<'manual' | 'auto', Aura> }
const DEBORAS_AURA: Aura = { caster: 0, hues: [0xe85890, 0xfcb0d0] }
export const PAIRS: readonly Pair[] = [
  {
    masters: [MASTERS.flora, MASTERS.bianca],
    aura: { manual: { caster: 1, hues: [0xfc9838, 0xfcd048] }, auto: { caster: 0, hues: [0x4888fc, 0xa8d8fc] } },
  },
  { masters: [MASTERS.debora, MASTERS.watabou], aura: { manual: DEBORAS_AURA, auto: DEBORAS_AURA } },
]

// Room 1 is the lead alone, 2 the pair, and each one after that adds a slime.
function mastersIn(room: number): number {
  return Math.min(room, PARTY)
}
export function slimesIn(room: number): number {
  return Math.max(0, room - PARTY)
}

export function slimeX(i: number): number {
  return SLIMES_X + i * SLIME_STEP
}

type HopPose = { pose: ProfilePose; lift: number; dx: number }
type HopBeat = HopPose & { ticks: number }
// Crouch, arc up and forward, land, and settle back while the ground scrolls on.
export const SIDE_HOP: readonly HopPose[] = ([
  { pose: 'squash', lift: 0, dx: 0, ticks: 2 },
  { pose: 'air', lift: 2, dx: 1, ticks: 1 },
  { pose: 'air', lift: 4, dx: 1, ticks: 1 },
  { pose: 'air', lift: 6, dx: 2, ticks: 2 },
  { pose: 'air', lift: 4, dx: 2, ticks: 1 },
  { pose: 'air', lift: 2, dx: 1, ticks: 1 },
  { pose: 'squash', lift: 0, dx: 1, ticks: 2 },
  { pose: 'stand', lift: 0, dx: 0, ticks: 2 },
] satisfies HopBeat[]).flatMap(({ ticks, ...pose }) => Array<HopPose>(ticks).fill(pose))
const HOP_TAKEOFF = SIDE_HOP.findIndex(beat => beat.lift > 0)
const HOP_AIR_TICKS = SIDE_HOP.filter(beat => beat.lift > 0).length
// The farthest a hop drifts, kept free at the right edge.
const DRIFT = Math.max(...SIDE_HOP.map(beat => beat.dx))
const HOP_REST_TICKS = 6
export const HOP_PERIOD = SIDE_HOP.length + HOP_REST_TICKS
// The slime in front leaps first and each one behind follows.
const HOP_STAGGER_TICKS = 4
const BLINK_STEP = SIDE_HOP.length + HOP_REST_TICKS / 2
const STANDING: HopPose = { pose: 'stand', lift: 0, dx: 0 }

export const MASTER_WALK_TICKS = 4
const GROUND_STEP_TICKS = 2

export function mastersColumns(room: number): number {
  const slimes = slimesIn(room)
  return slimes > 0 ? slimeX(slimes - 1) + PROFILE_WIDTH + DRIFT : mastersIn(room) * MASTER_WIDTH
}

function hopClock(i: number, tick: number): { step: number; cycle: number } {
  const t = tick + HOP_PERIOD - (PARTY_SLIMES - 1 - i) * HOP_STAGGER_TICKS
  return { step: t % HOP_PERIOD, cycle: Math.floor(t / HOP_PERIOD) }
}

function marchPose(i: number, tick: number, rest: Rest): HopPose {
  if (rest === 'still') return STANDING
  const { step, cycle } = hopClock(i, tick)
  if (step < SIDE_HOP.length) return SIDE_HOP[step]!
  return step === BLINK_STEP && cycle % PARTY_SLIMES === i ? { ...STANDING, pose: 'blink' } : STANDING
}

// The first tick from `endpoint` on which slime i is resting or about to crouch.
function rejoinTick(i: number, endpoint: number, rest: Rest): number {
  if (rest === 'still') return endpoint
  const { step } = hopClock(i, endpoint)
  return step === 0 || step >= SIDE_HOP.length ? endpoint : endpoint + SIDE_HOP.length - step
}

function blank(width: number): Pixels {
  return Array.from({ length: STAGE_PIXELS }, () => Array<number | null>(width).fill(null))
}

function kinPalette(i: number): Palette {
  return FAMILY[i]!.palette
}

function paintSlime(pixels: Pixels, i: number, { pose, lift, dx }: HopPose, x = slimeX(i), palette = kinPalette(i)) {
  paint(pixels, PROFILE[pose], x + dx, lift, palette)
}

function paintSlimes(pixels: Pixels, room: number) {
  for (let i = 0; i < slimesIn(room); i += 1) paintSlime(pixels, i, STANDING)
}

type Figure = { index: number; x: number; master: Master }
function figures(pair: Pair, room: number): Figure[] {
  const count = mastersIn(room)
  return pair.masters.map((master, index) => ({ index, x: (index - PARTY + count) * MASTER_WIDTH, master })).filter(({ x }) => x >= 0)
}

function paintMasters(pixels: Pixels, pair: Pair, room: number, lift: (index: number) => number = () => 0) {
  for (const { index, x, master } of figures(pair, room)) paint(pixels, master.stand, x, lift(index), master.palette)
}

function walkingSprite(master: Master, index: number, tick: number, rest: Rest): readonly string[] {
  // The two walk half a cycle apart.
  return rest === 'still' ? master.stand : master.walk[(Math.floor(tick / MASTER_WALK_TICKS) + index) % master.walk.length]!
}

function paintGround(pixels: Pixels, offset: number) {
  const floor = pixels[STAGE_PIXELS - 1]!
  for (let col = offset; col < floor.length; col += 2) floor[col] ??= GROUND
}

// Lights every empty pixel that touches the figure.
function glow(figure: Pixels, hue: number): Pixels {
  const lit = (row: number, col: number) => (figure[row]?.[col] ?? null) !== null
  return figure.map((line, row) => line.map((pixel, col) =>
    pixel ?? (lit(row - 1, col) || lit(row + 1, col) || lit(row, col - 1) || lit(row, col + 1) ? hue : null)))
}

function overlay(pixels: Pixels, layer: Pixels) {
  layer.forEach((line, row) => line.forEach((pixel, col) => { if (pixel !== null) pixels[row]![col] = pixel }))
}

function timeline<T extends string>(phases: readonly (readonly [T, number])[]): { at: (frame: number) => { phase: T; f: number }; total: number } {
  return {
    total: phases.reduce((sum, [, ticks]) => sum + ticks, 0),
    at: frame => {
      let f = frame
      for (const [phase, ticks] of phases) {
        if (f < ticks) return { phase, f }
        f -= ticks
      }
      throw new RangeError(`frame ${frame} is past the last phase`)
    },
  }
}

// A slime dropping in from above, then landing.
const DROP_IN: readonly HopPose[] = ([
  { pose: 'air', lift: 14, dx: 0, ticks: 1 },
  { pose: 'air', lift: 9, dx: 0, ticks: 1 },
  { pose: 'air', lift: 4, dx: 0, ticks: 1 },
  { pose: 'squash', lift: 0, dx: 0, ticks: 2 },
] satisfies HopBeat[]).flatMap(({ ticks, ...pose }) => Array<HopPose>(ticks).fill(pose))
const DROP_IN_STAGGER_TICKS = 4
function dropInTicks(slimes: number): number {
  return slimes > 0 ? (slimes - 1) * DROP_IN_STAGGER_TICKS + DROP_IN.length : 0
}
function paintDropIn(pixels: Pixels, room: number, f: number) {
  for (let i = 0; i < slimesIn(room); i += 1) {
    const step = f - i * DROP_IN_STAGGER_TICKS
    if (step >= 0) paintSlime(pixels, i, DROP_IN[step] ?? STANDING)
  }
}

export const MASTERS_WALK_IN_TICKS = 12

export const AURA_CAST_TICKS = 14
const AURA_STAGGER_TICKS = 5
const AURA_GLOW_TICKS = 22
const AURA_PULSE_TICKS = 2
const AURA_MOTES = 5
function auraTicks(room: number): number {
  const slimes = slimesIn(room)
  return AURA_CAST_TICKS + (slimes > 0 ? (slimes - 1) * AURA_STAGGER_TICKS + AURA_GLOW_TICKS : 0)
}

const FLEE_STAGGER_TICKS = 5
const FLEE_SPEED = 2
const FLEE_LIFTS = [0, 2, 4, 4, 2, 0]
const FLEE_TICKS = (PARTY_SLIMES - 1) * FLEE_STAGGER_TICKS + Math.ceil((mastersColumns(PARTY + PARTY_SLIMES) - slimeX(0)) / FLEE_SPEED)
const TAIL_X = slimeX(PARTY_SLIMES - 1) + 3
const TAIL_DROP_TICK = 5
const TAIL_BLINK_TICKS = 6
export const ONIGIRI_POOF_TICKS = 3
export const ONIGIRI_CALM_TICKS = 8
const ONIGIRI_SHAKE_TICKS = 12
const ESCAPE = timeline([
  ['poof', ONIGIRI_POOF_TICKS],
  ['calm', ONIGIRI_CALM_TICKS],
  ['shake', ONIGIRI_SHAKE_TICKS],
  ['flee', FLEE_TICKS],
  ['tail', TAIL_BLINK_TICKS * 2],
  ['return', dropInTicks(PARTY_SLIMES)],
])
export const ONIGIRI_FLEE_END = ONIGIRI_POOF_TICKS + ONIGIRI_CALM_TICKS + ONIGIRI_SHAKE_TICKS + FLEE_TICKS

const KING_LEAPS = 2
const KING_CLOSING = 0.8
export const SPARKLE_ARMS = [1, 2, 3, 4, 5, 6, 6, 5, 6, 6, 5, 4, 3, 1]
const SPLAT_TICKS = 4
const CHEER_LIFTS = [0, 1, 2, 2, 1, 0, 0, 0]
const CHEER_TICKS = CHEER_LIFTS.length * 4
const SCATTER_LIFTS = [3, 5, 6, 5, 3]
const SCATTER_LAND_TICKS = 2
export const MASTERS_GATHER_TICKS = KING_LEAPS * SIDE_HOP.length
export const MASTERS_REIGN_START = MASTERS_GATHER_TICKS + SPLAT_TICKS + SPARKLE_ARMS.length + KING_DROP.length
const KING_SHOW = timeline([
  ['gather', MASTERS_GATHER_TICKS],
  ['splat', SPLAT_TICKS],
  ['sparkle', SPARKLE_ARMS.length],
  ['drop', KING_DROP.length],
  ['reign', KING_REIGN_TICKS],
  ['defeat', KING_DEFEAT_TICKS],
  ['poof', KING_POOF_TICKS],
  ['scatter', SCATTER_LIFTS.length + SCATTER_LAND_TICKS],
])

// A four-point star: white at the heart, gold at the tips.
function paintSparkle(pixels: Pixels, cx: number, cy: number, arm: number) {
  const dot = (x: number, y: number, color: number) => { if (pixels[y]?.[x] !== undefined) pixels[y]![x] = color }
  for (let d = -arm; d <= arm; d += 1) {
    const color = Math.abs(d) <= arm / 2 ? WHITE : GOLD
    dot(cx + d, cy, color)
    dot(cx, cy + d, color)
  }
  if (arm > 2) for (const dx of [-1, 1]) for (const dy of [-1, 1]) dot(cx + dx, cy + dy, WHITE)
}

function paintClosing(pixels: Pixels, room: number, progress: number, centre: number, hop: Omit<HopPose, 'dx'>) {
  const last = slimesIn(room) - 1
  // The ends first, so the middle slime shows in front as they press together.
  const order = Array.from({ length: last + 1 }, (_, i) => i).sort((a, b) => Math.abs(b - last / 2) - Math.abs(a - last / 2))
  for (const i of order) {
    const home = slimeX(i)
    paintSlime(pixels, i, { ...hop, dx: 0 }, Math.round(home + (centre - home) * progress))
  }
}

type Scene = { pixels: Pixels; pair: Pair; room: number; frame: number; tick: number; rest: Rest }
type MomentMotion<K extends Moment['kind']> = {
  priority: number
  // The least room the moment can be drawn in.
  minRoom: number
  // Ticks from the start to the first resting frame.
  ticks: (room: number) => number
  paint: (scene: Scene, moment: Extract<Moment, { kind: K }>) => void
}

const roomForKing = Array.from({ length: PARTY_SLIMES }, (_, i) => PARTY + i + 1).find(room => mastersColumns(room) - SLIMES_X >= KING_WIDTH)!

const MOMENT_MOTION: { [K in Moment['kind']]?: MomentMotion<K> } = {
  king: {
    priority: 5,
    minRoom: roomForKing,
    ticks: () => KING_SHOW.total,
    paint: ({ pixels, pair, room, frame }, { variant }) => {
      const { sprite, blink, squash, body, crown } = KINGS[variant]
      const palette = { ...body, ...crown }
      const centred = (width: number) => SLIMES_X + Math.floor((mastersColumns(room) - SLIMES_X - width) / 2)
      const kingX = centred(KING_WIDTH)
      const slimeCentre = centred(PROFILE_WIDTH)
      const { phase, f } = KING_SHOW.at(frame)
      paintMasters(pixels, pair, room, index => phase === 'reign' && f < CHEER_TICKS ? CHEER_LIFTS[(f + index * CHEER_LIFTS.length / PARTY) % CHEER_LIFTS.length]! : 0)
      if (phase === 'gather') {
        const step = f % SIDE_HOP.length
        const leaps = Math.floor(f / SIDE_HOP.length) + Math.min(1, Math.max(0, step - HOP_TAKEOFF + 1) / HOP_AIR_TICKS)
        paintClosing(pixels, room, leaps / KING_LEAPS * KING_CLOSING, slimeCentre, SIDE_HOP[step]!)
      } else if (phase === 'splat' || phase === 'sparkle') {
        paint(pixels, MERGED[0]!, centred(MERGED[0]![0]!.length), 0, body)
        if (phase === 'sparkle') paintSparkle(pixels, kingX + KING_WIDTH / 2, STAGE_PIXELS / 2 - 1, SPARKLE_ARMS[f]!)
      } else if (phase === 'drop') {
        const drop = KING_DROP[f]!
        const shape = drop.squash ? squash : sprite
        paint(pixels, shape, centred(shape[0]!.length), drop.lift, palette)
      } else if (phase === 'reign') {
        const beat = Math.floor(f / KING_POSE_TICKS)
        paint(pixels, beat % 8 === 5 ? blink : sprite, kingX, 0, palette)
        for (const [dx, row] of TWINKLES[Math.floor(beat / 3) % TWINKLES.length]!) {
          const line = pixels[row!]!
          const x = kingX + dx!
          if (x < line.length) line[x] ??= beat % 2 === 0 ? GOLD : WHITE
        }
      } else if (phase === 'defeat') {
        if (f % 2 === 1) paint(pixels, sprite, kingX, 0, palette)
      } else if (phase === 'poof') {
        paint(pixels, POOF, centred(POOF[0]!.length), 0, { W: WHITE })
      } else {
        const lift = SCATTER_LIFTS[f]
        const progress = KING_CLOSING * (1 - Math.min(1, (f + 1) / SCATTER_LIFTS.length))
        paintClosing(pixels, room, progress, slimeCentre, lift === undefined ? { pose: 'squash', lift: 0 } : { pose: 'air', lift })
      }
    },
  },
  // The master's aura: compaction lights the caster, then each slime in turn.
  'level-up': {
    priority: 4,
    minRoom: 1,
    ticks: auraTicks,
    paint: ({ pixels, pair, room, frame }, { trigger = 'auto' }) => {
      const { caster, hues } = pair.aura[trigger]
      const pulse = (f: number) => hues[Math.floor(f / AURA_PULSE_TICKS) % hues.length]!
      const width = pixels[0]!.length
      paintMasters(pixels, pair, room)
      paintSlimes(pixels, room)
      if (frame < AURA_CAST_TICKS) {
        // Alone on the stage, the lead casts for whoever is missing.
        const shown = figures(pair, room)
        const { x, master } = shown.find(({ index }) => index === caster) ?? shown[0]!
        const figure = blank(width)
        paint(figure, master.stand, x, 0, master.palette)
        overlay(pixels, glow(figure, pulse(frame)))
        for (let mote = 0; mote < AURA_MOTES; mote += 1) {
          const row = STAGE_PIXELS - 1 - (frame + mote * 3) % STAGE_PIXELS
          pixels[row]![x + (mote * 5 + 1) % MASTER_WIDTH] = hues[1]
        }
        return
      }
      for (let i = 0; i < slimesIn(room); i += 1) {
        const f = frame - AURA_CAST_TICKS - i * AURA_STAGGER_TICKS
        if (f < 0 || f >= AURA_GLOW_TICKS) continue
        for (const line of pixels) line.fill(null, slimeX(i), slimeX(i) + PROFILE_WIDTH)
        const hop = SIDE_HOP[f] ?? STANDING
        const palette = hop.lift > 2 ? { ...kinPalette(i), B: hues[0], L: hues[1], D: hues[0], H: WHITE } : kinPalette(i)
        const figure = blank(width)
        paintSlime(figure, i, hop, undefined, palette)
        overlay(pixels, glow(figure, pulse(f)))
      }
    },
  },
  // The slimes turn into onigiri slimes, take fright and flee.
  onigiri: {
    priority: 3,
    minRoom: PARTY + PARTY_SLIMES,
    ticks: () => ESCAPE.total,
    paint: ({ pixels, pair, room, frame }) => {
      const { phase, f } = ESCAPE.at(frame)
      paintMasters(pixels, pair, room)
      const drawOnigiri = (i: number, dx: number, lift: number) => paint(pixels, ONIGIRI[i]!, slimeX(i) + dx, lift, ONIGIRI_PALETTE)
      const drawTail = () => paint(pixels, SHRIMP_TAIL, TAIL_X, 0, ONIGIRI_PALETTE)
      if (phase === 'poof') {
        for (const x of [SLIMES_X, mastersColumns(room) - POOF[0]!.length]) paint(pixels, POOF, x, 2, { W: WHITE })
      } else if (phase === 'calm' || phase === 'shake') {
        for (let i = 0; i < ONIGIRI.length; i += 1) drawOnigiri(i, phase === 'shake' ? Math.floor(f / 2) % 2 : 0, 0)
      } else if (phase === 'flee') {
        if (f >= TAIL_DROP_TICK) drawTail()
        for (let i = 0; i < ONIGIRI.length; i += 1) {
          const step = Math.max(0, f - (ONIGIRI.length - 1 - i) * FLEE_STAGGER_TICKS)
          drawOnigiri(i, step * FLEE_SPEED, FLEE_LIFTS[step % FLEE_LIFTS.length]!)
        }
      } else if (phase === 'tail') {
        if (f < TAIL_BLINK_TICKS || f % 2 === 0) drawTail()
      } else {
        paintDropIn(pixels, room, f)
      }
    },
  },
  // The masters walk on and the slimes drop in ahead of them.
  encounter: {
    priority: 2,
    minRoom: 1,
    ticks: room => MASTERS_WALK_IN_TICKS + dropInTicks(slimesIn(room)),
    paint: ({ pixels, pair, room, frame, tick, rest }) => {
      const away = Math.ceil(mastersIn(room) * MASTER_WIDTH * Math.max(0, MASTERS_WALK_IN_TICKS - 1 - frame) / (MASTERS_WALK_IN_TICKS - 1))
      for (const { index, x, master } of figures(pair, room)) paint(pixels, walkingSprite(master, index, tick, rest), x - away, 0, master.palette)
      paintDropIn(pixels, room, frame - MASTERS_WALK_IN_TICKS)
    },
  },
  // One slime flickers; with no slimes on the stage, the masters do.
  damage: {
    priority: 1,
    minRoom: 1,
    ticks: () => DAMAGE_TICKS,
    paint: ({ pixels, pair, room, frame }, { target }) => {
      const isHidden = frame % 2 === 0
      const slimes = slimesIn(room)
      if (slimes > 0 || !isHidden) paintMasters(pixels, pair, room)
      for (let i = 0; i < slimes; i += 1) if (!isHidden || i !== target % slimes) paintSlime(pixels, i, STANDING)
    },
  },
}

function motionOf(kind: Moment['kind']): MomentMotion<Moment['kind']> | undefined {
  return MOMENT_MOTION[kind] as MomentMotion<Moment['kind']> | undefined
}

// Every slime is back in the march, on the floor or about to crouch.
function momentEndTick(moment: Moment, room: number, rest: Rest): number {
  const motion = motionOf(moment.kind)
  if (!motion) return moment.startTick
  const endpoint = moment.startTick + motion.ticks(room)
  return Math.max(endpoint, ...Array.from({ length: slimesIn(room) }, (_, i) => rejoinTick(i, endpoint, rest)))
}

function mastersPixels(pair: Pair, room: number, tick: number, moment: Moment | null, rest: Rest): Pixels {
  const pixels = blank(mastersColumns(room))
  const motion = moment && tick >= moment.startTick && tick < momentEndTick(moment, room, rest) ? motionOf(moment.kind) : undefined
  const endpoint = moment && motion ? moment.startTick + motion.ticks(room) : -Infinity
  if (moment && motion && tick < endpoint) {
    motion.paint({ pixels, pair, room, frame: tick - moment.startTick, tick, rest }, moment)
    paintGround(pixels, 0)
    return pixels
  }
  for (const { index, x, master } of figures(pair, room)) paint(pixels, walkingSprite(master, index, tick, rest), x, 0, master.palette)
  for (let i = 0; i < slimesIn(room); i += 1) {
    const isHeld = motion !== undefined && tick < rejoinTick(i, endpoint, rest)
    paintSlime(pixels, i, isHeld ? STANDING : marchPose(i, tick, rest))
  }
  paintGround(pixels, rest === 'still' ? 0 : Math.floor(tick / GROUND_STEP_TICKS) % 2)
  return pixels
}

export function mastersStage(pair: Pair): Stage {
  const stage: Stage = {
    rows: MASTERS_ROWS,
    // A session keeps the pair it opened with.
    forSession: random => mastersStage(PAIRS[Math.floor(random() * PAIRS.length)]!),
    taskMoment: () => null,
    maxRoom: PARTY + PARTY_SLIMES,
    rest: idle => idle ? 'breathe' : 'still',
    columns: mastersColumns,
    cells: (room, tick, moment, rest) => mastersColumns(room) > 0 ? pixelCells(mastersPixels(pair, room, tick, moment, rest)) : '',
    text: room => {
      if (mastersColumns(room) === 0) return []
      const pixels = mastersPixels(pair, room, 0, null, 'still')
      const parts = [
        ...figures(pair, room).map(({ x, master }) => ({ x, color: master.still })),
        ...Array.from({ length: slimesIn(room) }, (_, i) => ({ x: slimeX(i), color: `#${FAMILY[i]!.palette.B.toString(16).padStart(6, '0')}` })),
      ]
      return Array.from({ length: MASTERS_ROWS }, (_, row) =>
        parts.map(({ x, color }, i) => ({ text: halfBlockText(pixels, row, x, parts[i + 1]?.x), color })))
    },
    momentEndTick,
    accepts: (kind, room) => room >= (motionOf(kind)?.minRoom ?? Infinity),
    priority: kind => motionOf(kind)?.priority ?? 0,
  }
  return stage
}

export const MASTERS_STAGE = mastersStage(PAIRS[0]!)
