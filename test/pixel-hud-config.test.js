"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");

const plugin = require("../plugins/pixel-hud/.claude-plugin/plugin.json");

test("pixel-hud offers the stage theme picker with slimes as the default", () => {
  assert.deepEqual(plugin.userConfig.stage, {
    type: "string",
    title: "Stage theme",
    options: ["slimes", "quest", "masters"],
    default: "slimes",
    description: "What walks above the meters: the slime family, a hero who fights a monster each time a task finishes, or two monster masters marching behind three slimes that hop in profile.",
  });
});
