"use strict";

const claudeCode = require("./claude-code.js");
const copilotCli = require("./copilot-cli.js");
const antigravity = require("./antigravity.js");
const qwenCode = require("./qwen-code.js");

// Hosts that can show a custom status line but have no Adapter here yet. They
// are listed rather than hidden so the Wizard can tell the truth about coverage
// instead of silently offering broken installs. Each note says what is missing:
// some need only an Adapter, others an integration that is not a command.
const PENDING = [
  { id: "cursor-cli", name: "Cursor CLI", supported: false,
    note: "payload not sampled yet; a custom line also replaces Cursor's own footer rows" },
  { id: "droid", name: "Factory Droid", supported: false,
    note: "payload is documented; no adapter written yet" },
  { id: "codex", name: "OpenAI Codex CLI", supported: false,
    note: "needs an MCP status line provider; Codex does not run a command" },
  { id: "opencode", name: "opencode", supported: false,
    note: "needs a TUI plugin; opencode does not run a command" },
];

const HOSTS = [claudeCode, copilotCli, antigravity, qwenCode, ...PENDING];

function getHost(id) {
  return HOSTS.find((host) => host.id === id);
}

function supportedHosts() {
  return HOSTS.filter((host) => host.supported);
}

module.exports = { HOSTS, PENDING, getHost, supportedHosts };
