# Installing hudline

A status line for agent CLIs. This is the full manual — for the short version,
see the [README](../README.md).

## Before you start

- **Node.js 18 or newer.** `node --version` to check. That is the only
  prerequisite; hudline has no npm dependencies.
- **The CLI you are configuring must run in the same environment as hudline.**
  On WSL this matters: a native Linux Claude Code cannot run a Windows `node.exe`,
  and vice versa. Whichever shell your CLI launches from is the one that must
  find `node`.

## Two ways to get it

### Without installing (recommended)

Nothing to install. The command in your CLI's settings does the work:

```
npx -y hudline
```

`npx` downloads and caches the package. Later runs may still need network
access to resolve the package version.

### Installed globally

Slightly faster to start, and works offline after installation:

```sh
npm install -g hudline
```

Then use `hudline` on its own wherever this manual says `npx -y hudline`.

## The quick path

```sh
npx -y hudline init
```

Pick your CLI and theme, pick a starting line, edit it, confirm the diff. Done.

**Run this in a plain terminal, not inside the CLI you are configuring.** A
full-screen editor inside another full-screen editor cannot work; hudline
detects that and falls back to a plain typed flow, but you lose the arrow-key
editor.

What `init` does, in order:

1. asks which CLI, showing which ones it does not support yet and why
2. asks which theme to use in the full-screen flow
3. shows the starting lines, each rendered with sample data
4. opens the editor on the one you pick
5. shows you a diff of the settings file
6. asks before writing, backs up an existing file, then writes only the `statusLine` key

If your settings file contains comments it will not rewrite it at all — it
prints the snippet for you to paste, because silently deleting your comments to
save you one paste is a bad trade.

## Installing by hand

Everything `init` does you can do yourself. Add the block below to your CLI's
settings file.

### Claude Code

| | |
|---|---|
| WSL / Linux / macOS | `~/.claude/settings.json` |
| Windows | `%USERPROFILE%\.claude\settings.json` |
| Per project | `.claude/settings.json` in the repo |

```json
{
  "statusLine": {
    "type": "command",
    "command": "npx -y hudline"
  }
}
```

#### Or as a mod

Claude Code 2.1.294 and newer can run hudline as a mod instead: no Node.js, no
settings file, drawn above the prompt with a pixel-art stage on top.
From a terminal session:

```
/plugin install pixel-hud --marketplace huijoson/hudline
```

Answer `y`, pick the user scope. Use the mod or the `statusLine` block, not
both. What the mod cannot do is listed in the
[README](../README.md#claude-code-as-a-mod).

### GitHub Copilot CLI

| | |
|---|---|
| WSL / Linux / macOS | `~/.copilot/settings.json` |
| Windows | `%USERPROFILE%\.copilot\settings.json` |

```json
{
  "statusLine": {
    "type": "command",
    "command": "npx -y hudline --host=copilot-cli"
  }
}
```

Copilot ignores user settings left in `config.json`. If an earlier hudline wrote
`statusLine` there, run `init` again.

**Older versions may keep the status line behind a feature flag.** If the line
does not appear, turn it on with one of:

```sh
copilot --experimental
```

```json
{ "feature_flags": { "enabled": ["STATUS_LINE"] } }
```

### Antigravity CLI

| | |
|---|---|
| WSL / Linux / macOS | `~/.gemini/antigravity-cli/settings.json` |
| Windows | `%USERPROFILE%\.gemini\antigravity-cli\settings.json` |

```json
{
  "statusLine": {
    "type": "command",
    "command": "npx -y hudline --host=antigravity"
  }
}
```

**The key must be camelCase `statusLine`.** Spelled `statusline`, it is silently
ignored.

### Qwen Code

| | |
|---|---|
| WSL / Linux / macOS | `~/.qwen/settings.json` |
| Windows | `%USERPROFILE%\.qwen\settings.json` |

Note the extra nesting under `ui`:

```json
{
  "ui": {
    "statusLine": {
      "type": "command",
      "command": "npx -y hudline --host=qwen-code"
    }
  }
}
```

### CLIs that are not supported yet

**Codex CLI and opencode** can show custom content, but not by running a command
as hudline needs. Codex takes an MCP status line provider
([openai/codex#17827](https://github.com/openai/codex/issues/17827)); opencode
takes a TUI plugin. hudline has neither yet.

**Factory Droid** runs a command and
[documents its payload](https://docs.factory.com/droid-cli/settings.md), but
hudline has no adapter for it yet.

**Cursor CLI** has the mechanism, but its payload has not been sampled yet, so
hudline cannot read its data correctly.

All four appear in `init` marked as not yet supported.

Restart your CLI after editing its settings.

## Choosing what the line shows

```sh
npx -y hudline --list-fields
```

prints every field with a sample value, what it means, and what your CLI
cannot supply. Add `--host=…` to see it for a different CLI.

To change the line, either run `npx -y hudline edit`, or write a Format
yourself:

```json
{
  "statusLine": {
    "type": "command",
    "command": "npx -y hudline --format=\"{model}[:{effort}]|ctx {ctx}|{branch}|{cwd}\""
  }
}
```

**Quote the Format.** An unquoted `|` is a shell pipe and your status line will
come out blank. Inside JSON that means `\"…\"`, as above.

If the quoting fights you — most likely on Windows — use the environment
instead:

```
HUDLINE_FORMAT={model}|ctx {ctx}|{cwd}
```

Precedence is `--format` › `--show`/`--hide` › `HUDLINE_FORMAT` › the theme's
own Format › the built-in default.

## Choosing how the line looks

A Format says *what* to show; a theme says *how*. They are separate, so a theme
never changes which fields you get.

```sh
npx -y hudline --list-themes
```

`neon` is the default: coloured labels, meters, and a sentence when something
is wrong. `--theme=plain` is the escape hatch for a terminal without 256
colours or Unicode.

## Checking it works

Before wiring it into a CLI, feed it a payload by hand:

```sh
echo '{"model":{"display_name":"Opus 5"},"context_window":{"used_percentage":8},"cwd":"/tmp/demo"}' \
  | npx -y hudline --no-color
```

Expected — the quota, cost and token segments disappear because this hand-made
payload carries none of them:

```
Opus 5 ★ CTX ▱▱▱▱▱ 8%
```

That is the `neon` theme, which is what you get by default. If the meters come
out as boxes your font lacks `▰`/`▱`; `--theme=plain` gives you
`Opus 5 | ctx 8%` instead and works in any terminal.

And to see what your CLI is actually running:

```sh
npx -y hudline --print-format
```

## Troubleshooting

**The status line is blank.**
Usually shell quoting: an unquoted `|` in `--format` splits the command into a
pipeline. Check with `--print-format`, or move the Format into
`HUDLINE_FORMAT`.

**It says `hudline: unclosed [ at column 23`.**
That is the intended behaviour, not a crash. Errors are printed into the status
line because nothing else you write to stderr is ever displayed. Fix the column
it names.

**A field shows nothing.**
Three different states, and `--list-fields` tells you which:

- a value — it has data
- `—` — your CLI supplies it, but not right now (`{agent}` needs a subagent
  running, `{vim}` needs vim mode on). It will appear when it applies.
- `n/a` — your CLI cannot supply it at all. Nothing you do will make it show.

A field with nothing to show takes the text around it with it, by design — that
is why the same Format works across different CLIs.

**Nothing happens after editing settings.**
Restart the CLI. For Copilot CLI, also check the feature flag; for Antigravity,
check the key is camelCase.

**`init` opens a plain typed list instead of the editor.**
hudline detected an agent CLI or could not use raw terminal input. Run it in a
plain terminal for the full-screen editor. Without a TTY, it prints examples
and a settings snippet instead. `--no-tui` forces the typed flow deliberately.

**Colours look wrong, or you are piping the output somewhere.**
`--no-color`, or set `NO_COLOR=1`.

**WSL: `npx` resolves to the Windows one.**
Make sure the native Linux Node comes first on `PATH` in the shell your CLI
launches from. A Windows `node.exe` cannot be executed from a Linux process.

## Upgrading

With `npx -y hudline`, the package version is unpinned. Your Format
is stored expanded in your settings file, so **which fields you see never
changes under you** when the package updates.

How they *look* can: the default theme decides colour, meters and the wording
of the narration. `--theme=plain` uses basic threshold colours, percentages
without meters, and plain narration without changing which fields you see.
Add `--no-color` to remove colour too.

What a field *means* can change too, but only in a major release and never
silently — a field whose meaning changes is removed and replaced under a new
name, so an out-of-date Format prints the dead key literally on the line rather
than reporting a different number under the old one. Pinning a version
(`npx -y hudline@0.5.0`) freezes everything.

Installed globally: `npm update -g hudline`.

The Claude Code mod updates through its marketplace:

```
claude plugin marketplace update hudline
claude plugin update pixel-hud@hudline
```

then restart Claude Code.

## Uninstalling

Delete the `statusLine` key (`ui.statusLine` on Qwen Code) from your CLI's
settings file and restart it. If you installed globally, `npm uninstall -g hudline`.
The Claude Code mod:
`/plugin uninstall pixel-hud`.

The status-line renderer writes no files and makes no network calls. The
wizard writes the settings file and a backup of an existing file, after showing
you the diff and getting confirmation. `npx` manages its own package cache.

## Coming from cc-token-statusline

`hudline` is the same project renamed. Your existing `--show` and `--hide`
flags still work unchanged — they now compile down to a Format internally.

Replace `npx -y cc-token-statusline` with `npx -y hudline` in your settings and
restart. Three things to expect:

- `wk` is now `7d` (`wk` still works as an alias), and there is a matching `5h`
- `{in}` no longer exists. It counted only the input that missed the cache both
  ways — a couple of tokens per request — and `{sent}` replaces it, counting
  everything sent to the model. `{cr}` `{cw}` `{th}` are now shares of their own
  layer rather than raw counts. A Format still naming `{in}` prints it literally.
- the line uses neon by default; `--theme=plain` keeps only basic threshold
  colours, and `--no-color` removes those too
