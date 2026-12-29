# hudline

See context usage and remaining quota beneath your Claude Code prompt.
Track cumulative input and output tokens, with cache-read and thinking shares.

![hudline default neon status line: context 42% used, 5-hour quota 61% remaining, weekly quota 83% remaining, 1.2M input tokens with 98% cache reads, and 21.1k output tokens with 24% thinking.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/hudline.png)

*Sample values, rendered by hudline with its default format and neon theme;
wrapped at 84 columns. Reset times in this image use UTC.*
5-hour and weekly quotas require Claude Pro/Max quota data from the host.
Fields without data disappear automatically. [Reproduce this image](docs/showcase/README.md).

In Claude Code, the same line can also be drawn **above** the prompt as a mod,
under a pixel-art stage: a slime family, a questing hero, or two monster masters
marching with their slimes. **When a long task finishes, the slimes merge into a
King Slime.** See [Claude Code: as a mod](#claude-code-as-a-mod).

![pixel-hud's masters stage after a long task: three slimes hopping in profile leap together, a sparkle opens over them, and a crowned King Slime drops in while two monster masters cheer.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/pixel-hud-masters.gif)

| What to watch | How to read it |
|---|---|
| **Context & quota** — `CTX`, `5H`, `7D` | `CTX 42%` is context **used now**. `5H 61%` and `7D 83%` are quota **remaining**, followed by their reset time or date. The meters measure different things: full context is bad; full remaining quota is good. |
| **Token usage** — `SENT`, `CR`, `OUT`, `TH` | `SENT 1.2M` is cumulative input, including cache reads and writes; `CR 98%` is the cache-read share of that input. `OUT 21.1k` is cumulative output; `TH 24%` is the thinking share of that output. These shares are breakdowns, not additional tokens. |

**Context occupancy is not cumulative token usage.** Compaction can lower `CTX`
while `SENT` and `OUT` continue counting over the conversation. Model, effort
and the host-reported conversation cost (`$1.23` in the example) also appear when available.

## Quick start

```sh
npx -y hudline init     # pick a starting line, edit it, install it
```

Choose **Claude Code** and the **default** starting line for the full view above.
The menu lets you remove fields if you prefer a shorter line. Requires Node.js 18+.

Run it in a **plain shell**, not inside the CLI you are configuring — a
full-screen editor inside another full-screen editor does not work. If you do,
it detects that and switches to a plain typed flow instead.

Or install by hand:

```json
{
  "statusLine": {
    "type": "command",
    "command": "npx -y hudline"
  }
}
```

Want to change the layout? One [Format string](#the-format) controls what appears;
[themes](#themes) control its look. Also supports
[GitHub Copilot CLI, Antigravity CLI and Qwen Code](#supported-clis), with fields
depending on what each host supplies. Zero npm dependencies.

During rendering, hudline reads the host payload and, for conversation token
totals, its transcript. No network calls, hooks or persistent state files.

> Renamed from `cc-token-statusline`. Existing `--show` / `--hide` commands keep
> working unchanged.

## Claude Code: as a mod

Claude Code can also run hudline as a **mod**: a plugin that draws the line
**above** the prompt, in the same neon look, with a pixel-art stage on top and the
git branch in a small chip. It needs no Node.js and no `statusLine` setting.

Install it from a terminal session of Claude Code 2.1.294 or newer:

```
/plugin install pixel-hud --marketplace huijoson/hudline
```

Answer `y` to add the marketplace and pick the **user** scope. It is active at
once, and a desktop app Code tab on the same machine loads it too.

### Pick a stage

Choose **Stage theme** (`stage`) for pixel-hud in `/config`:

| Stage | Who is on it | Full size | Try it now |
|---|---|---|---|
| **slimes** (default) | five Dragon Quest slimes | 63 columns | `/slime-king` |
| **masters** | two monster masters and three slimes in profile | 66 columns | `/slime-king` |
| **quest** | a horned hero and 16 monsters | 46 columns | `/quest-battle` |

Each stage answers the same events in its own way:

| When | slimes | masters | quest |
|---|---|---|---|
| A session starts | the slimes drop in | the masters walk on, the slimes drop in | the hero walks in |
| A main-agent reply completes | – | – | a battle with a random monster |
| That task took 20 seconds or more | a King Slime | a King Slime, with the masters cheering | – |
| The conversation compacts | a level-up hop in gold | a master's aura | a level-up hop in gold |
| The context climbs past 82% | – | the onigiri slimes flee | – |
| A tool fails | one slime flickers | one slime flickers | the hero flickers |

One show plays at a time, and a more important one takes over. A tool you
interrupt does not count as a failure, and flickers are at least two seconds apart.

#### slimes

![pixel-hud: five pixel-art slimes above hudline's neon line, with the branch main in a blue chip beside the token counts.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/pixel-hud.png)

A slime, a she-slime, a metal slime, a bubble slime and a liquid metal slime
breathe and blink. After a long task they leap together and collide, and a **King
Slime** or a **Metal King Slime**, picked at random, drops in, reigns for a few
seconds and bursts back into the family. Turn on **Slimes hop** (`slimesHop`) to
make them hop at rest.

![pixel-hud after a long task: the slimes leap together, merge into a crowned King Slime, then burst apart and arc home.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/pixel-hud-king.gif)

#### masters

![pixel-hud's masters stage at rest: Flora and Bianca walk behind a slime, a she-slime and a metal slime hopping in profile.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/pixel-hud-masters.png)

A party after *Dragon Quest Monsters 4*. The slimes are drawn from the side and
leap forward one after another. Each session picks its masters at random: Bianca
and Flora, or Debora and Watabou.

- **King Slime:** a breeding sparkle opens over the merged slimes before the King
  drops in.
- **Aura:** a master glows, then lifts each slime in turn. Bianca's is orange, for
  `/compact`. Flora's is blue, for an automatic compaction. Debora's is pink, for both.
- **Onigiri slimes:** when the context meter turns red, the slimes turn into three
  rice balls and flee, leaving a shrimp tail behind. A session resumed above 82%
  does not set it off.

#### quest

![pixel-hud's quest stage: a blue-armoured hero walks, a monster scrolls in, the hero strikes it with a skill, and it bursts.](https://raw.githubusercontent.com/huijoson/hudline/main/docs/showcase/pixel-hud-quest.gif)

After each reply, one of 16 monsters scrolls in and the hero beats it with slash,
fireball or thunder. `/quest-battle [monster] [skill]` summons a battle. Leave out
either pick for a random one, or give both in either order, as in
`/quest-battle dracky thunder`.

### Options and size

- **Slimes breathe** (`slimesIdle`, on by default) is the resting motion on every
  stage. Off, everyone stands still between shows.
- **Pixel branch title** (`branchTitle`, off by default) draws the branch in big
  pixel letters beside the stage instead of the chip. It takes 6 columns a letter,
  and the stage gives up that room.
- **Narrow bands** lose the slimes one by one, then a master. A King needs two
  slimes, the onigiri slimes need all three, and the hero needs all 46 columns.
- **Height:** the stage is 8 rows, so the mod needs a band of 10. In a shorter one
  only the chip and the meters are left.
- **Colour:** a terminal shows the stage in full colour. The desktop app's Code tab
  shows it at rest, one colour a figure.
- **Outside a git repository** the chip and the stage are hidden. A dirty worktree
  adds a red `!` to the chip.

*The images are the mod's own drawing with sample values;
[reproduce them](docs/showcase/README.md#the-mod-image).*

### Next to the status line

Every field means what it means on the status line: `5H` and `7D` are quota
**remaining**, `SENT`/`CR`/`OUT`/`TH` are read from the same transcript, and the
colours follow the same ramps. What the mod does not have:

- **No Format or Theme.** It draws the neon default line. Use the status line
  when you want to choose the fields.
- **Transcripts over 4 MiB.** A mod may not read a larger file. `SENT`, `CR`
  and `OUT` keep counting from the responses themselves, but thinking is only in
  the transcript, so `TH` disappears. If the transcript is already too large
  when the mod loads, earlier token totals cannot be recovered.
- **Cost** comes directly from Claude Code. The mod does not check for a
  substituted model rate before showing it.
- **Effort** appears after the first reply, and the narration has no
  `agent_running` line.

Run the mod *or* the status line: with both,
everything but the branch is shown twice. To update, run these, then restart
Claude Code:

```sh
claude plugin marketplace update hudline
claude plugin update pixel-hud@hudline
```

Uninstall with `/plugin uninstall pixel-hud`. Its source is
[`plugins/pixel-hud/`](plugins/pixel-hud);
[ADR-0011](docs/adr/0011-claude-code-also-ships-as-a-mod.md) records why it exists.

## Reading the default line

That is one line; here it is in pieces.

The line shows **how much context is occupied, how much quota remains, and how
many tokens have moved over the conversation**. Token totals are cumulative;
they do not measure a spending rate or predict when quota will run out.

| piece | exact meaning |
|---|---|
| ` Opus ` | the model, drawn as a filled **chip**. |
| `:high` | reasoning effort, when the model has one. Higher effort buys more thinking tokens, which are billed as output. |
| `CTX ▰▰▱▱▱ 42%` | how full the context window is **right now**. **Full is bad.** Occupancy can drop when the conversation compacts. |
| `5H ▰▰▰▱▱ 61% (18:30)` | 5-hour quota **remaining** (not used), and its reset time. Full is good. |
| `7D ▰▰▰▰▱ 83% (09/13)` | weekly quota remaining, and its reset **date** (`MM/DD`). Full is good. |
| `$1.23` | what this conversation has cost so far, as the CLI reckons it: the tokens it moved, priced at list rates. A price, not a bill — on a subscription this number is not money you paid. The default theme writes it exactly as the CLI does, so it matches `/cost`; at or below fifty cents that means four decimals. A model the CLI has no price for is billed at a rate belonging to some other model, and then the number is not shown at all. |
| `SENT 1.2M` | every token sent to the model, summed over the whole conversation. Each turn resends the conversation, so this climbs far past the context window — see below. |
| `CR 98%` | of that `SENT`, the share served from **cache read**. The remainder consists of cache writes and uncached input. A higher share means more of the input came from cache. |
| `OUT 21.1k` | tokens the model produced. Per token these are the most expensive on the line. |
| `TH 24%` | of that `OUT`, the share that was **thinking**. Thinking is billed as output, so a high share on an expensive model is where money goes quietly. Lower `--effort` to cut it. |

Two things that look like contradictions and are not:

- **`SENT` is far larger than `CTX`.** `CTX` is occupancy *now*; `SENT` is a
  running total since the conversation began. Every turn resends the whole
  conversation, so a 30-turn session on a 200k window will have sent millions.
- **Compaction empties `CTX` but not `SENT`.** A token total covers one
  conversation, and a conversation is one transcript. `/clear` starts a fresh
  count; compacting does not.

The meters read in opposite directions on purpose: a meter answers *how much of
this is there*, and whether that is good news is the colour's job, not the
bar's. Green is fine, amber is close, red is not.

`{cwd}` is deliberately **not** on the default line — every CLI supplies it, so
it costs width everywhere, and it does not answer the question the line is for.
Add it back with `--format` if you want it.

Two things appear only when they apply:

```
 Opus 5 :high ★ CTX ▰▰▰▰▱ 88% ★ 5H ▱▱▱▱▱ 6% (14:30) ★ 7D ▰▱▱▱▱ 12% (08/27) ★ $1.23 ★ Thy context runneth over!
 Opus 5 :high ★ CTX ▰▰▱▱▱ 30% ★ 5H ▰▰▰▰▰ 90% (14:30) ★ 7D ▰▰▰▰▰ 95% (08/27) ★ $1.23 ★ Explore draws near!
```

That last segment is `{say}`. See [Narration](#narration).

**The default line is wide** — around 118 columns once there is a transcript to
count. It wraps on an 80-column terminal. That is a starting point, not a
recommendation: trimming it is what `--format` is for.

```sh
# ceilings and money only, no volume
hudline --format="{model}[:{effort}]|CTX {ctx}|5H {5h}[ ({5h_reset})]|7D {7d}|{cost}|{say}"

# add the directory back
hudline --format="{model}[:{effort}]|CTX {ctx}|5H {5h}|7D {7d}|{cost}|{cwd}|[SENT {sent}] [CR {cr}]|[OUT {out}] [TH {th}]|{say}"
```

## The Format

A Format describes the line. Four rules:

| | |
|---|---|
| `{field}` | a field's **value** — the label is yours to write |
| `\|` | splits segments; a segment is the unit that disappears |
| `[...]` | an optional group; a narrower unit that disappears; nestable |
| `\\|` `\\[` `\\{` | a literal `\|` `[` `{` |

**A field with no data never prints a placeholder** — it takes the text around
it with it. A missing field removes its innermost enclosing `[...]`; with no
enclosing group, it removes its whole segment. Surviving segments collapse
their internal whitespace and are joined by the separator.

```sh
hudline --format="{model}[:{effort}]|ctx {ctx}|7d {7d} left[ (resets {7d_reset})]|{cwd}"
```

- no effort level on this model → `Opus 5`, not `Opus 5:`
- API-key auth, so no weekly quota → the whole `7d` segment vanishes
- reset time unavailable but quota known → `7d 83% left`

That rule is also what lets one Format survive a change of CLI. The same string,
unedited, on four of them:

```
claude-code   Opus 5:high ★ ctx ▱▱▱▱▱ 8% ★ 7d ▰▰▰▰▱ 83% left (resets 08/27) ★ doitservers
qwen-code     Qwen3-Coder ★ ctx ▰▱▱▱▱ 12% ★ qwen-project
copilot-cli   Claude Sonnet 4.5 ★ ctx ▰▱▱▱▱ 22% ★ doitservers
antigravity   Gemini 3 Pro ★ ctx ▰▱▱▱▱ 15% ★ doitservers
```

No holes, no `n/a`, no `undefined` — the fields those CLIs cannot supply take
their own text with them and nothing else moves.

## Fields

`hudline --list-fields` prints this table with sample values and marks what
your CLI cannot supply. Add `--host=qwen-code` to see it for another CLI.

| field | means |
|---|---|
| `{model}` | current model, as the CLI names it |
| `{effort}` | reasoning effort level — only on models that have one |
| `{model_id}` | full model identifier |
| `{ctx}` | how full the context window is |
| `{ctx_left}` | how much context window is left |
| `{ctx_size}` | total size of the context window |
| `{7d}` `{5h}` | weekly / 5-hour quota **remaining** — Claude Pro/Max plans |
| `{7d_reset}` `{5h_reset}` | when that quota resets |
| `{quota}` `{quota_reset}` | single model quota remaining / when it resets — Antigravity |
| `{branch}` | current git branch |
| `{cwd}` | shell directory you are in, follows `/add-dir` |
| `{dir}` | host-reported project directory; Copilot uses the current directory |
| `{added}` | how many extra directories are in scope |
| `{cost}` | what this conversation has cost so far |
| `{lines_add}` `{lines_del}` | lines added / removed this session |
| `{agent}` | name of the subagent running now |
| `{style}` | active output style |
| `{session}` | session name, or session identifier on Qwen Code |
| `{ver}` | CLI version |
| `{vim}` | vim mode, `INSERT` or `NORMAL` |
| `{pr}` | pull request number, inside a PR worktree |
| `{fast}` `{think}` | the words `fast` / `think`, when those modes are on |
| `{say}` | one line about the most alarming thing right now |
| `{sent}` | everything sent to the model, whole conversation |
| `{cr}` `{cw}` | **share of `{sent}`** read from / written to cache |
| `{out}` | output tokens, whole conversation |
| `{th}` | **share of `{out}`** that was thinking |
| `{tot}` | `sent + out` |

Three things a field can be, and they are not the same:

- **a value** — it has data right now
- **`—`** — this CLI supplies it, but not in this state (`{agent}` needs a
  subagent running, `{vim}` needs vim mode on). It will appear when it applies.
- **`n/a`** — this CLI cannot supply it at all. Nothing you do will make it show.

Other notes worth knowing:

- Quota fields are what is **left**, not what is used.
- **Token fields count two layers, not five.** `{tot}` is `sent + out`. `{cr}`
  and `{cw}` are a breakdown *of* `{sent}`; `{th}` is a breakdown *of* `{out}`.
  A breakdown never joins the sum, which is why they are shown as shares — a
  cache read is not a number to add to anything, it is a fraction of what you
  already sent.
- **They measure volume, not money.** `{sent}` can be mostly cache reads,
  which are cheaper than uncached input. For cost, use `{cost}`; for headroom,
  `{5h}` and `{7d}`.
- **Compaction does not reset them.** A token total covers one conversation,
  and a conversation is one transcript: `/clear` starts a fresh count,
  `--resume` continues one. Claude Code totals cover the supplied transcript;
  they do not include separate subagent transcripts. Compacting empties the
  context window without ending the conversation, so `{ctx}` drops to near zero
  while `{tot}` keeps climbing.
  Both are right; they answer different questions.
- Token totals mean the same thing everywhere but arrive differently: Claude
  Code needs the transcript read (its payload's `context_window` is current
  occupancy, not a running total), while Copilot CLI puts conversation totals in
  the payload. The transcript is read when your Format mentions a token field or
  `{cost}`, and never on a CLI that does not need it. On a 1.5MB transcript that
  read costs about 7ms.
- `0` is a value, but a share of nothing is not: a conversation that has really
  sent 0 tokens shows `sent 0`, while `{cr}` has no denominator yet and
  disappears until the first response. A payload with no transcript to read
  shows nothing at all — those are three different facts. The money runs the
  other way: with no transcript to read, `{cost}` is shown rather than
  withdrawn, because a file that cannot be read says nothing about whether the
  model could be priced.
- `wk` and `wk_reset` still work as aliases for `7d` and `7d_reset`.

## Themes

A Format says **what** to show. A theme says **how**: the palette, the colour of
the labels and punctuation you wrote, which representation of a field is drawn,
the separator, and the wording of the narration. A Format never names a colour,
so the same Format survives a change of theme the same way it survives a change
of CLI.

```sh
hudline --list-themes
```

| | |
|---|---|
| **`neon`** *(default)* | sherly.dev's palette, with meters and a narrator |
| **`plain`** | the line, uncoloured except where a number is alarming |

`neon` takes its palette from [sherly.dev](https://sherly.dev): hot pink labels,
graphite punctuation, and the model name as a filled chip. Percentages are drawn
as meters and the line grows a narrator when something is wrong.

It also writes `{cost}` the way the CLI writes it — four decimals at or below
fifty cents, two above — so the money on the line matches `/cost` to the
character. `plain` keeps two decimals, because width is expensive and because
that is what it printed before.

`plain` is the escape hatch, byte-identical to what shipped before themes
existed. Point a terminal without 256 colours or Unicode at it:

```sh
hudline --theme=plain
```
```
Opus 5:high | ctx 8% | 5h 61% left (resets 10:30) | 7d 83% left (resets 08/27) | doitservers
```

### Colour

Colours are **threshold** colours and belong to the field, not to you and not to
the theme: `ctx` turns amber at 75% and red at 82%; quota fields turn amber below
50% and red below 20%. A theme supplies the palette that "danger" is drawn from
and never the decision that this number is dangerous. You never write a colour
into a Format.

The literal text you write is coloured too, in two kinds: the **words** are
content, and the **brackets, parens and separator** around them are the skeleton
holding it up. They are deliberately not the same colour.

Colour depth follows `COLORTERM` and `TERM`: 24-bit where the terminal says so,
256 where it does not, the basic eight otherwise. `--no-color` and `NO_COLOR`
turn colour off — the meters and separators stay, because they are not colour.

### Narration

`{say}` is one sentence about the most alarming thing that is true right now,
and nothing at all when nothing is. Saying nothing is the normal case, and a
silent narration takes its whole segment with it.

- It **reports state, never events.** It cannot tell you what just happened,
  because nothing here remembers a previous render.
- It says **one** thing, and picks whichever will stop you soonest rather than
  whichever number is worst. A context window three messages from full outranks
  a weekly quota you can do nothing about until Tuesday.
- It cannot contradict the line beside it: it asks the threshold colours what
  counts as alarming rather than keeping cut-offs of its own, so a red number
  and a sentence saying all is well cannot end up side by side.
- The theme supplies the wording. `plain` says `context window nearly full`;
  `neon` says `Thy context runneth over!`

## Options

| | |
|---|---|
| `--format=…` | the Format. Quote it — an unquoted `\|` is a shell pipe |
| `HUDLINE_FORMAT` | same thing via the environment, for awkward quoting |
| `--theme=…` | `neon` (default) or `plain` |
| `HUDLINE_THEME` | same thing via the environment |
| `--sep=…` | separator; beats the theme's |
| `--host=…` | `claude-code` (default), `qwen-code`, `copilot-cli`, `antigravity` |
| `--show=` / `--hide=` | shorthand that compiles to a Format |
| `--no-color`, `NO_COLOR` | drop colour |
| `--print-format` | print the Format actually in effect |
| `--list-fields` | print the field catalogue |
| `--list-themes` | print the themes |
| `--no-tui` | skip the full-screen editor in `init` / `edit` |

Precedence: `--format` › `--show`/`--hide` › `HUDLINE_FORMAT` › the theme's own
Format › the built-in default.

A theme only supplies a Format when nobody else did. Give `--format` and the
theme still paints it — it just stops choosing which fields appear.

## Supported CLIs

| CLI | Settings file | Key |
|---|---|---|
| **Claude Code** | `~/.claude/settings.json` | `statusLine` |
| **GitHub Copilot CLI** | `~/.copilot/settings.json` | `statusLine` |
| **Antigravity CLI** | `~/.gemini/antigravity-cli/settings.json` | `statusLine` |
| **Qwen Code** | `~/.qwen/settings.json` | `ui.statusLine` |

`init` writes the right file and the right key for whichever you pick, and adds
`--host=` when it is not Claude Code.

Two per-CLI notes it will also tell you at install time:

- **Copilot CLI** may keep the status line behind a feature flag in older
  versions. If the line does not appear, run `copilot --experimental`, or add
  `{"feature_flags":{"enabled":["STATUS_LINE"]}}` to the same file.
- **Antigravity** ignores the key unless it is spelled `statusLine` in camelCase.

### Not supported yet

| CLI | What is missing |
|---|---|
| **OpenAI Codex CLI** | Custom status lines come from an MCP provider, not a command ([openai/codex#17827](https://github.com/openai/codex/issues/17827)). hudline has no provider yet. |
| **opencode** | It has no status line command. A TUI plugin can add to the prompt footer; hudline has no such plugin yet. |
| **Cursor CLI** | Has the mechanism; its payload has not been sampled yet. A custom line also replaces Cursor's own footer rows. |
| **Factory Droid** | Has the mechanism and [documents its payload](https://docs.factory.com/droid-cli/settings.md); hudline has no adapter for it yet. |

All four appear in `init` marked as not yet supported, so the gap is visible
rather than silent.

## Editing an existing line

```sh
npx -y hudline edit
```

Reads the Format back out of your CLI's settings and drops you into the editor
on your current line.

```
  Opus 5:high │ ctx 8% │ 5h 61% left (resets 14:30) │ 7d 83% left (resets 08/26) │ doitservers
                        ‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
  segment 3/5 · {5h} {5h_reset}

  ← → move   < > reorder   d delete   a add field   e edit text
```

You are editing the real line, not a list of checkboxes — what you see is what
your CLI will print, in the theme it will print it in.

Before writing it shows you a diff and asks. After confirmation it backs up an
existing file, then changes only the `statusLine` key. If your settings file
contains comments it will not rewrite it at all — it prints the snippet for
you to paste.

## Troubleshooting

**The line is blank.** The CLI sent nothing on stdin, which is normal before a
session starts. Check it directly:

```sh
echo '{"model":{"display_name":"Opus 5"},"context_window":{"used_percentage":8}}' | npx -y hudline
```

**The line says `hudline: …`.** That is the error, printed where you can see it —
a status line has no other output channel. `payload is not valid JSON` means the
CLI sent something unexpected; `unknown theme x` and format errors name the
problem and the column.

**A field prints as `{ctz}` instead of a value.** That key does not exist. A
typo is passed through literally so it is visible rather than silently dropped.
`--list-fields` has the spellings.

**Boxes or double-width gaps instead of meters.** Your terminal font lacks
`▰`/`▱`. Use `--theme=plain`.

**Everything is one colour.** The terminal is reporting 8-colour support.
`COLORTERM=truecolor` if you know better, or `--theme=plain` if you do not.

**It got slow.** On Claude Code, token fields and `{cost}` read the transcript.
Drop `{sent}` `{cr}` `{cw}` `{out}` `{th}` `{tot}` and `{cost}` from your Format
to avoid that read.

**My line says `{in}` after upgrading from 0.4.x.** `{in}` is gone. It counted
only the input that missed the cache both ways — a couple of tokens per request
once caching warms up, which is not what anyone reads "input" to mean. `{sent}`
replaces it and counts everything sent to the model. The old key was removed
rather than quietly redefined so that a stale Format says so on the line
instead of reporting a number three orders of magnitude off. `{cr}` `{cw}`
`{th}` are now shares rather than counts.

**It is painted and I want it plain.** `neon` is the default theme. A Format
says what to show and a theme says how, so `--theme=plain` changes only the
appearance: same fields, no meters, basic threshold colours and plain narration.
Add `--no-color` to remove colour too.

## Full manual

[docs/INSTALL.md](docs/INSTALL.md) — per-CLI settings paths for WSL, macOS and
Windows, manual installation, verification, troubleshooting, and migrating from
`cc-token-statusline`.

## Develop

```sh
npm run check      # tests, mod validate + tests, mod typecheck
echo '{"model":{"display_name":"Opus 5"}}' | node bin/hudline.js --no-color
```

The typecheck needs `plugins/pixel-hud/.claude-plugin/types/`, which Claude
Code generates when it loads the mod: run `claude --plugin-dir plugins/pixel-hud`
once.

`CONTEXT.md` is the glossary; `docs/adr/` records the decisions that are hard to
reverse and would otherwise look arbitrary.

## License

MIT
