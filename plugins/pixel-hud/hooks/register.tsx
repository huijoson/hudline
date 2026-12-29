import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit, SessionUsage, Timer } from 'claude-code'

import type { Branch, Flow, Tally, Usage } from '../types'
import {
  bar,
  fullnessRole,
  modelName,
  NO_FLOW,
  pct,
  PHRASES,
  ratio,
  remainingRole,
  resetClock,
  resetDate,
  say,
  sent,
  sumTranscript,
  tokens,
  usd,
} from './format'
import type { Role } from './format'
import { BRANCH_SPRITE, GLYPH_ADVANCE, pack, pixelText, pixelWidth } from './pixel'
import { DAMAGE_COOLDOWN_TICKS, FRAME_MS, nextMoment } from './stage'
import type { Moment, Rest, Stage } from './stage'
import { KINGS, pickKing } from './slime'
import type { KingVariant } from './slime'
import { selectStage } from './stages'
import { MONSTERS, SKILLS } from './quest-foes'
import type { Monster, Skill } from './quest-foes'

const branch = atom({ plugin: 'pixel-hud', key: 'branch' } as const, null)
const usage = atom({ plugin: 'pixel-hud', key: 'usage' } as const, null)
const EMPTY: Tally = { effort: null, transcript: null, base: null, since: NO_FLOW, isThinkingKnown: false }
const tally = atom({ plugin: 'pixel-hud', key: 'tally' } as const, EMPTY)

// Branch: NES-style palette, a vertical title gradient, green sprite, red alert.
const ROW_COLORS = ['#58f898', '#58d8d0', '#3cbcfc', '#6888fc']
const SPRITE_COLOR = '#00b800'
const DIRTY_COLOR = '#f83800'
const SPRITE = pack(BRANCH_SPRITE)
export const GAP = '  '
// Meter: hudline's neon theme.
const ROLE_COLORS: Record<Role, string> = { ok: '#4ade80', warn: '#fbbf24', danger: '#f2555a' }
const LABEL = '#ff49a4'
const PUNCT = '#4a454e'
const CHIP = '#ff1f8f'
const CHIP_INK = '#0b0a0d'
const SEP = ' ★ '
export const METER_ROWS = 2
export const TITLE_ROWS = SPRITE.length
const FULL_ROWS = TITLE_ROWS + METER_ROWS
// /clear empties $.state, and a branch switched outside Claude Code raises no
// event: poll to catch both.
export const POLL_MS = 3000
const SLIMES_KEY = 'slimes'
// A task long enough to earn the King Slime: the slimes merge, reign, and split.
const KING_AFTER_MS = 20_000
const KING_COMMAND = 'slime-king'
const BATTLE_COMMAND = 'quest-battle'
// $.fs.read refuses files over 4 MiB.
const READ_LIMIT = 4 * 1024 * 1024

async function loadBranch($: EngineInterface) {
  const head = await $.process.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'])
  if (head.exitCode !== 0) {
    await update($, branch, () => null)
    return
  }
  const status = await $.process.run(['git', 'status', '--porcelain'])
  const next: Branch = { name: head.stdout.trim(), isDirty: status.stdout.trim() !== '' }
  await update($, branch, prev =>
    prev?.name === next.name && prev.isDirty === next.isDirty ? prev : next,
  )
}

function windowLeft(limits: readonly SessionRateLimit[], kind: string): Usage['fiveHourLeft'] {
  const w = limits.find(l => l.kind === kind)
  return w ? { percent: 100 - w.percentUsed, resetsAt: w.resetsAt } : null
}

function toUsage(model: string, u: Pick<SessionUsage, 'context' | 'rateLimits' | 'cost'>): Usage {
  return {
    model,
    ctxPercent: u.context.percent ?? null,
    fiveHourLeft: windowLeft(u.rateLimits, 'five_hour'),
    sevenDayLeft: windowLeft(u.rateLimits, 'seven_day'),
    usd: u.cost?.usd ?? null,
  }
}

async function loadUsage($: EngineInterface) {
  const [model, u] = await Promise.all([$.session.model(), $.session.usage()])
  await update($, usage, () => toUsage(model, u))
}

async function refresh($: EngineInterface) {
  await Promise.all([
    loadBranch($).catch(() => update($, branch, () => null)),
    // Keep the last reading; the next poll or measure tries again.
    loadUsage($).catch(() => undefined),
  ])
}

// The transcript is the Conversation's ledger, as hudline reads it: null when
// it is too large to read, zeros when it does not exist yet.
async function readFlow($: EngineInterface, path: string): Promise<Flow | null> {
  if (!(await $.fs.exists(path))) return NO_FLOW
  if ((await $.fs.stat(path)).size > READ_LIMIT) return null
  return sumTranscript(await $.fs.read(path))
}

async function reflow($: EngineInterface, path: string) {
  const flow = await readFlow($, path).catch(() => null)
  await update($, tally, prev => {
    const t = prev ?? EMPTY
    // Past the read limit the totals carry on from the main loop's own counts,
    // but thinking is only in the transcript, so its share goes Missing.
    return flow
      ? { ...t, transcript: path, base: flow, since: NO_FLOW, isThinkingKnown: true }
      : { ...t, transcript: path, isThinkingKnown: false }
  })
}

function add(a: Flow, b: Flow): Flow {
  return {
    input: a.input + b.input,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
    out: a.out + b.out,
    thinking: a.thinking + b.thinking,
  }
}

// How many glyphs of the name fit beside the sprite, the dirty mark and the
// slimes. The whole name comes first: slimes leave, one by one, to make room.
function fitBranch(theme: Stage, name: string, isDirty: boolean, columns: number): { name: string; slimes: number } | null {
  const fixed = (BRANCH_SPRITE[0] ?? '').length + GAP.length + (isDirty ? GAP.length + pixelWidth(1) : 0)
  const roomFor = (slimes: number) => {
    const width = theme.columns(slimes)
    const used = fixed + (width > 0 ? GAP.length + width : 0)
    return Math.floor((columns - used + 1) / GLYPH_ADVANCE)
  }
  for (let slimes = theme.maxRoom; slimes > 0; slimes -= 1) {
    if (name.length <= roomFor(slimes)) {
      return { name, slimes }
    }
  }
  const room = roomFor(0)
  if (room < 4) {
    return null
  }
  return { name: name.length <= room ? name : `${name.slice(0, room - 2)}..`, slimes: 0 }
}

// Without the pixel title the stage has the band's whole width to itself.
function fitStage(theme: Stage, columns: number): number {
  for (let room = theme.maxRoom; room > 0; room -= 1) {
    if (theme.columns(room) <= columns) return room
  }
  return 0
}

function paddedRow(rows: readonly string[], row: number, width: number): string {
  return rows[row] ?? ' '.repeat(width)
}

type DrawnStage = { requestId: string; slimes: number; cells: string }

// Repaint changed cells; return the denied stage so only that stage is unseated.
async function repaint(theme: Stage, $: EngineInterface, drawn: DrawnStage | null, tick: number, moment: Moment | null, rest: Rest): Promise<DrawnStage | null> {
  if (!drawn) return null
  const cells = theme.cells(drawn.slimes, tick, moment, rest)
  if (cells === drawn.cells) return null
  drawn.cells = cells
  try {
    const result = await $.ui.blit({ requestId: drawn.requestId, key: SLIMES_KEY, cells })
    // Gone (band hidden, redrawn without them): rest until a render seats them again.
    return 'deny' in result ? drawn : null
  } catch {
    return null
  }
}

type Battle = Extract<Moment, { kind: 'battle' }>
type BattlePick = Partial<Pick<Battle, 'monster' | 'skill'>>

type BattleResult =
  | { kind: 'started'; moment: Battle }
  | { kind: 'no-hero' }
  | { kind: 'no-room' }
  | { kind: 'fighting' }
  | { kind: 'busy' }

// The battle, King and cast pickers are injectable.
export const register = (on: Parameters<Register>[0], options: Parameters<Register>[1], random: () => number = Math.random) => {
  let theme = selectStage(options.stage)
  const hasTitle = options.branchTitle === true
  const rest = theme.rest(options.slimesIdle !== false, options.slimesHop === true)
  let poll: Timer | undefined
  let hop: Timer | undefined
  let tick = 0
  // The band the slimes were last drawn in, and how many: what a blit repaints.
  let stage: DrawnStage | null = null
  // Keep one active moment so competing triggers cannot fight over the stage.
  let moment: Moment | null = null
  // Armed once per session; consumed by the first eligible Raster stage.
  let encounterPending = false
  // Only admitted damage spends the cooldown.
  let lastDamageTick = -Infinity
  // The last context reading, to catch it climbing into danger. Null until a
  // reading arrives, so a session resumed nearly full does not count as a climb.
  let lastContext: number | null = null
  // Next kin in the rotation, wrapped to the currently visible family on admission.
  let damageTarget = 0
  // Rendering and expiry share the same endpoint and grounded rejoin rule.
  const currentMoment = () => {
    if (moment && tick >= theme.momentEndTick(moment, stage?.slimes ?? theme.maxRoom, rest)) moment = null
    return moment
  }
  const unseat = (denied: DrawnStage | null) => {
    if (denied && stage === denied) stage = null
  }
  // Starts the show unless one is playing or there is no room for the king.
  const crown = (): { isNew: boolean; variant: KingVariant } | 'no-room' => {
    const active = currentMoment()
    if (active?.kind === 'king') return { isNew: false, variant: active.variant }
    if (!stage || !theme.accepts('king', stage.slimes)) return 'no-room'
    const variant = pickKing(random)
    moment = nextMoment(theme, moment, { kind: 'king', startTick: tick, variant }, stage.slimes)
    return { isNew: true, variant }
  }

  // The context window becoming nearly full sets the onigiri slimes running.
  const escapeOnClimb = (percent: number | null): boolean => {
    const isClimb = lastContext !== null && fullnessRole(lastContext) !== 'danger' && percent !== null && fullnessRole(percent) === 'danger'
    lastContext = percent
    if (!isClimb || !stage) return false
    const incoming: Moment = { kind: 'onigiri', startTick: tick }
    moment = nextMoment(theme, currentMoment(), incoming, stage.slimes)
    return moment === incoming
  }

  const battle = (fixed: BattlePick = {}): BattleResult => {
    if (!theme.accepts('battle', theme.maxRoom)) return { kind: 'no-hero' }
    if (!stage) return { kind: 'no-room' }
    const incoming = theme.taskMoment(tick, random)
    if (!incoming) return { kind: 'no-hero' }
    const picked = { ...incoming, ...fixed }
    const admitted = nextMoment(theme, currentMoment(), picked, stage.slimes)
    if (admitted === picked) return { kind: 'started', moment: picked }
    if (!theme.accepts('battle', stage.slimes)) return { kind: 'no-room' }
    return { kind: admitted && theme.priority(admitted.kind) === theme.priority(picked.kind) ? 'fighting' : 'busy' }
  }

  on('session.start', async ($, e, next) => {
    encounterPending = true
    lastDamageTick = -Infinity
    damageTarget = 0
    lastContext = null
    theme = theme.forSession(random)
    // Discard the previous session: session.start never fires on /clear,
    // so neither this reset nor the pending encounter can replay there.
    moment = null
    stage = null
    await refresh($)
    poll?.cancel()
    poll = $.clock.every(POLL_MS, () => void refresh($))
    hop?.cancel()
    hop = $.clock.every(FRAME_MS, () => {
      tick += 1
      void repaint(theme, $, stage, tick, currentMoment(), rest).then(unseat)
    })
    // Last, so a refused command never keeps the slimes from hopping.
    await $.command
      .register({
        name: KING_COMMAND,
        description: 'Call the slimes together to form a King Slime',
      })
      .catch(() => undefined)
    await $.command
      .register({
        name: BATTLE_COMMAND,
        description: 'Summon a monster for the hero to fight',
        argumentHint: '[monster] [skill]',
      })
      .catch(() => undefined)
    return next(e)
  })

  on('command.run', { command: KING_COMMAND }, async () => {
    if (!theme.accepts('king', theme.maxRoom)) return { text: 'But there are no slimes here. The hero walks on.' }
    const crowning = crown()
    if (crowning === 'no-room') return { text: 'But there was no room for a King Slime! Widen the terminal.' }
    const { name } = KINGS[crowning.variant]
    return { text: crowning.isNew ? `The slimes band together... A ${name} appears!` : `The ${name} is already here!` }
  })

  on('command.run', { command: BATTLE_COMMAND }, async ($, e) => {
    const monsters = Object.keys(MONSTERS) as Monster[]
    const skills = Object.keys(SKILLS) as Skill[]
    const normalize = (word: string) => word.toLowerCase().replace(/[\s-]/g, '')
    const args = (e.args ?? '').trim()
    const words = args ? args.split(/\s+/) : []
    const fixed: BattlePick = {}
    const help = { text: `But that battle is unknown! Monsters: ${monsters.join(', ')}. Skills: ${skills.join(', ')}. Choose one of each, or leave either to fate.` }
    const firstSkill = skills.find(key => key === words[0]?.toLowerCase())
    const lastSkill = skills.find(key => key === words.at(-1)?.toLowerCase())
    if (firstSkill) {
      fixed.skill = firstSkill
      words.shift()
    } else if (lastSkill) {
      fixed.skill = lastSkill
      words.pop()
    }
    if (words.length > 0) {
      const name = normalize(words.join(' '))
      const monster = monsters.find(key => normalize(key) === name || normalize(MONSTERS[key].name) === name)
      if (!monster) return help
      fixed.monster = monster
    }
    const summoned = battle(fixed)
    if (summoned.kind === 'no-hero') return { text: 'But there is no hero here. The slimes carry on.' }
    if (summoned.kind === 'no-room') return { text: 'But there was no room for a battle! Widen the terminal.' }
    if (summoned.kind === 'fighting') return { text: 'But the hero is already fighting!' }
    if (summoned.kind === 'busy') return { text: 'But the hero is busy! Try again in a moment.' }
    moment = summoned.moment
    void repaint(theme, $, stage, tick, moment, rest).then(unseat)
    return { text: `A ${MONSTERS[moment.monster].name} draws near! The hero uses ${SKILLS[moment.skill].name}!` }
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (!e.agentId && e.reason === 'answer') {
      const started = battle()
      if (started.kind === 'started') {
        moment = started.moment
        void repaint(theme, $, stage, tick, moment, rest).then(unseat)
      }
      if (e.durationMs >= KING_AFTER_MS) crown()
    }
    return result
  }).catch(($, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    const result = await next(e)
    if (e.reason === 'clear') {
      $.clock.after(200, () => void refresh($))
    }
    return result
  })

  // The classic events carry the transcript's path; each rereads the ledger at
  // a moment no model request is in flight. SessionStart also fires on /clear.
  // Never awaited, never thrown: a slow or failed read must not hold a prompt.
  on('classic.SessionStart', async ($, e, next) => {
    void reflow($, e.transcript_path).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.UserPromptSubmit', async ($, e, next) => {
    void reflow($, e.transcript_path).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.Stop', async ($, e, next) => {
    void reflow($, e.transcript_path).catch(() => undefined)
    return next(e)
  }).catch(($, e, next) => next(e))

  on('session.measure', async ($, e, next) => {
    const model = await $.session.model()
    await update($, usage, () => toUsage(model, e))
    if (escapeOnClimb(e.context.percent ?? null)) void repaint(theme, $, stage, tick, moment, rest).then(unseat)
    return next(e)
  })

  // Non-interrupt failures flicker one kin when a seated stage and priority allow.
  on('classic.PostToolUseFailure', async ($, e, next) => {
    const active = currentMoment()
    if (stage && e.is_interrupt !== true && tick - lastDamageTick >= DAMAGE_COOLDOWN_TICKS) {
      const incoming: Moment = { kind: 'damage', startTick: tick, target: damageTarget % stage.slimes }
      const admitted = nextMoment(theme, active, incoming, stage.slimes)
      if (admitted === incoming) {
        moment = admitted
        lastDamageTick = tick
        damageTarget = (incoming.target + 1) % stage.slimes
        void repaint(theme, $, stage, tick, currentMoment(), rest).then(unseat)
      }
    }
    return next(e)
  })

  // Compaction levels up a seated family unless the King reigns; the masters
  // stage tells a manual one from an automatic one.
  // A compaction during a level-up is ignored (equal priority), not restarted.
  on('classic.PostCompact', async ($, e, next) => {
    if (stage) {
      const incoming: Moment = { kind: 'level-up', startTick: tick, trigger: e.trigger }
      moment = nextMoment(theme, currentMoment(), incoming, stage.slimes)
      if (moment === incoming) void repaint(theme, $, stage, tick, moment, rest).then(unseat)
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    if (e.tool === 'Bash' || e.tool === 'Edit' || e.tool === 'Write') {
      await loadBranch($).catch(() => update($, branch, () => null))
    }
    return result
  }).catch(($, e, next) => next(e))

  // Between transcript readings the main loop's responses keep the totals live.
  // A subagent's turns are in its own transcript, so they are left out here too.
  on('turn.step', async function* ($, e, next) {
    const stream = next(e)
    for await (const chunk of stream) {
      yield chunk
    }
    const result = await stream.result
    const u = result.usage
    if (e.agentId) {
      return result
    }
    await update($, tally, prev => {
      const t = prev ?? EMPTY
      const step: Flow = u
        ? {
            input: u.input_tokens,
            cacheRead: u.cache_read_input_tokens,
            cacheWrite: u.cache_creation_input_tokens,
            out: u.output_tokens,
            thinking: 0,
          }
        : NO_FLOW
      return {
        ...t,
        effort: e.effort === undefined ? t.effort : String(e.effort),
        since: add(t.since, step),
      }
    })
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const git = await read($, branch)
    const now = await read($, usage)
    if (e.props.hasSurvey || (git === null && now === null)) {
      return next(e)
    }
    const t = (await read($, tally)) ?? EMPTY
    const { Box, Text } = $.ui.resolve(e)

    // Branch: a chip beside the token flow, or big glyphs when asked for and there is room.
    const hasRows = e.props.maxRows >= Math.max(FULL_ROWS, theme.rows + METER_ROWS)
    const fit = git && hasTitle && hasRows ? fitBranch(theme, git.name, git.isDirty, e.props.bodyColumns) : null
    const glyphs = fit === null ? null : pixelText(fit.name)
    const room = fit ? fit.slimes : git && !hasTitle && hasRows ? fitStage(theme, e.props.bodyColumns) : 0
    const slimes = theme.columns(room) > 0 ? room : 0
    // The terminal paints them in full color and can make them hop; elsewhere they rest.
    const Raster = e.surface === 'terminal' && slimes > 0 ? $.ui.resolve(e).Raster : null
    if (Raster && encounterPending) {
      moment = nextMoment(theme, currentMoment(), { kind: 'encounter', startTick: tick }, slimes)
      encounterPending = false
    }
    const cells = Raster ? theme.cells(slimes, tick, currentMoment(), rest) : ''
    stage = Raster ? { requestId: e.requestId, slimes, cells } : null
    const still = Raster === null && slimes > 0 ? theme.text(slimes) : null
    // The title block is centred against a taller stage.
    const branchRows = Math.max(glyphs ? TITLE_ROWS : 0, slimes > 0 ? theme.rows : 0)
    const titleTop = Math.floor((branchRows - TITLE_ROWS) / 2)
    const dirty = pixelText('*')
    const chip =
      git && glyphs === null
        ? [
            <Text key="chip" color="#fcfcfc" backgroundColor="#0058f8" bold>
              {` ▶ ${git.name.toUpperCase()} `}
            </Text>,
            git.isDirty ? (
              <Text key="chip-dirty" color="#fcfcfc" backgroundColor={DIRTY_COLOR} bold>
                {' ! '}
              </Text>
            ) : null,
            <Text key="chip-gap"> </Text>,
          ]
        : null

    const label = (key: string, text: string) => (
      <Text key={key} color={LABEL}>
        {text}
      </Text>
    )
    const meter = (key: string, percent: number, role: Role) => (
      <Text key={key} color={ROLE_COLORS[role]}>
        {` ${bar(percent)} ${pct(percent)}`}
      </Text>
    )
    const when = (key: string, text: string | null) => (text ? <Text key={key}>{` (${text})`}</Text> : null)
    // Segments are joined by the separator; a Missing one takes its separator with it.
    const joined = (row: string, segments: (JSX.Element | JSX.Element[] | null)[]) =>
      segments
        .filter(s => s !== null)
        .flatMap((s, i) => [
          ...(i > 0
            ? [
                <Text key={`${row}-sep-${i}`} color={PUNCT}>
                  {SEP}
                </Text>,
              ]
            : []),
          ...(Array.isArray(s) ? s : [s]),
        ])

    const flow = add(t.base ?? NO_FLOW, t.since)
    const total = sent(flow)
    const cacheRate = ratio(flow.cacheRead, total)
    const base = t.base
    const thinkRate = t.isThinkingKnown && base ? ratio(base.thinking, base.out) : null
    const alarm = now
      ? say(now.ctxPercent, now.fiveHourLeft?.percent ?? null, now.sevenDayLeft?.percent ?? null)
      : null

    const meterRow = now
      ? joined('top', [
          [
            <Text key="model" color={CHIP_INK} backgroundColor={CHIP}>
              {` ${modelName(now.model)} `}
            </Text>,
            ...(t.effort ? [<Text key="effort">{`:${t.effort}`}</Text>] : []),
          ],
          now.ctxPercent !== null
            ? [label('ctx', 'CTX'), meter('ctx-m', now.ctxPercent, fullnessRole(now.ctxPercent))]
            : null,
          now.fiveHourLeft
            ? [
                label('5h', '5H'),
                meter('5h-m', now.fiveHourLeft.percent, remainingRole(now.fiveHourLeft.percent)),
                ...[when('5h-w', resetClock(now.fiveHourLeft.resetsAt))].filter(x => x !== null),
              ]
            : null,
          now.sevenDayLeft
            ? [
                label('7d', '7D'),
                meter('7d-m', now.sevenDayLeft.percent, remainingRole(now.sevenDayLeft.percent)),
                ...[when('7d-w', resetDate(now.sevenDayLeft.resetsAt))].filter(x => x !== null),
              ]
            : null,
          now.usd !== null ? <Text key="usd">{usd(now.usd)}</Text> : null,
          alarm ? (
            <Text key="say" color={ROLE_COLORS.danger}>
              {PHRASES[alarm]}
            </Text>
          ) : null,
        ])
      : null

    // SENT and OUT are counts, so they are always there once a reading exists;
    // their shares are Missing until there is something to divide.
    const flowRow =
      now && (t.base !== null || total > 0)
        ? joined('flow', [
            [
              label('sent', 'SENT'),
              <Text key="sent-v">{` ${tokens(total)}`}</Text>,
              ...(cacheRate !== null
                ? [<Text key="cr-gap"> </Text>, label('cr', 'CR'), <Text key="cr-v">{` ${pct(cacheRate)}`}</Text>]
                : []),
            ],
            [
              label('out', 'OUT'),
              <Text key="out-v">{` ${tokens(flow.out)}`}</Text>,
              ...(thinkRate !== null
                ? [<Text key="th-gap"> </Text>, label('th', 'TH'), <Text key="th-v">{` ${pct(thinkRate)}`}</Text>]
                : []),
            ],
          ])
        : null

    return (
      <Box flexDirection="column">
        {git && branchRows > 0 ? (
          <Box key="branch">
            <Box flexDirection="column">
              {Array.from({ length: branchRows }, (_, row) => {
                const titleRow = row - titleTop
                return (
                  <Box key={`row-${row}`}>
                    {glyphs ? <Text color={SPRITE_COLOR}>{paddedRow(SPRITE, titleRow, BRANCH_SPRITE[0]!.length)}</Text> : null}
                    {glyphs ? <Text>{GAP}</Text> : null}
                    {glyphs ? (
                      <Text color={ROW_COLORS[titleRow]} bold>
                        {paddedRow(glyphs, titleRow, glyphs[0]!.length)}
                      </Text>
                    ) : null}
                    {glyphs && git.isDirty ? <Text color={DIRTY_COLOR}>{GAP + paddedRow(dirty, titleRow, pixelWidth(1))}</Text> : null}
                    {glyphs && still ? <Text>{GAP}</Text> : null}
                    {still?.[row]?.map((s, i) => (
                      <Text key={`slime-${i}`} color={s.color}>
                        {s.text}
                      </Text>
                    ))}
                  </Box>
                )
              })}
            </Box>
            {glyphs && Raster ? <Text>{GAP}</Text> : null}
            {Raster ? (
              <Raster key={SLIMES_KEY} columns={theme.columns(slimes)} rows={theme.rows} cells={cells} />
            ) : null}
          </Box>
        ) : null}
        {meterRow ? (
          <Box key="meter" flexWrap="wrap">
            {meterRow}
          </Box>
        ) : null}
        {chip || flowRow ? (
          <Box key="flow" flexWrap="wrap">
            {chip}
            {flowRow}
          </Box>
        ) : null}
      </Box>
    )
  })
}
