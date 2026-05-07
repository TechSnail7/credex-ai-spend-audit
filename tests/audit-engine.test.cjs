const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function resolveWithTs(request, parent, isMain, options) {
  try {
    return originalResolveFilename.call(this, request, parent, isMain, options);
  } catch (error) {
    if (request.startsWith(".") && !path.extname(request)) {
      return originalResolveFilename.call(this, `${request}.ts`, parent, isMain, options);
    }
    throw error;
  }
};

require.extensions[".ts"] = function compileTs(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    },
    fileName: filename
  }).outputText;
  module._compile(output, filename);
};

const { auditSpend } = require("../src/lib/audit-engine.ts");

const tests = [];

function test(name, fn) {
  tests.push([name, fn]);
}

test("downgrades Claude Team below the five-seat minimum", () => {
  const result = auditSpend({
    teamSize: 3,
    useCase: "writing",
    items: [
      {
        id: "claude-team",
        tool: "claude",
        plan: "team",
        seats: 3,
        monthlySpend: 125
      }
    ]
  });

  assert.equal(result.items[0].recommendedAction, "Use Pro until Team minimum is justified");
  assert.equal(result.items[0].monthlySavings, 65);
});

test("does not manufacture savings for an efficient low-spend stack", () => {
  const result = auditSpend({
    teamSize: 1,
    useCase: "mixed",
    items: [
      {
        id: "chatgpt-plus",
        tool: "chatgpt",
        plan: "plus",
        seats: 1,
        monthlySpend: 20
      }
    ]
  });

  assert.equal(result.segment, "healthy");
  assert.equal(result.totalMonthlySavings, 0);
  assert.match(result.summary, /spending well|disciplined/i);
});

test("routes routine Anthropic API traffic from Opus to Haiku for data work", () => {
  const result = auditSpend({
    teamSize: 6,
    useCase: "data",
    items: [
      {
        id: "anthropic-api",
        tool: "anthropic_api",
        plan: "opus_4_7",
        seats: 1,
        monthlySpend: 1000
      }
    ]
  });

  assert.equal(result.items[0].recommendedPlan, "Haiku 4.5");
  assert.ok(result.items[0].monthlySavings > 750);
  assert.equal(result.items[0].confidence, "medium");
});

test("moves small Cursor Business teams down to Pro", () => {
  const result = auditSpend({
    teamSize: 4,
    useCase: "coding",
    items: [
      {
        id: "cursor-business",
        tool: "cursor",
        plan: "business",
        seats: 4,
        monthlySpend: 160
      }
    ]
  });

  assert.equal(result.items[0].recommendedPlan, "Pro");
  assert.equal(result.items[0].monthlySavings, 80);
});

test("surfaces Credex for high-savings enterprise cleanup", () => {
  const result = auditSpend({
    teamSize: 18,
    useCase: "coding",
    items: [
      {
        id: "cursor-enterprise",
        tool: "cursor",
        plan: "enterprise",
        seats: 18,
        monthlySpend: 2200
      }
    ]
  });

  assert.equal(result.segment, "high_savings");
  assert.equal(result.credexEligible, true);
  assert.ok(result.totalMonthlySavings >= 1000);
});

test("flags overlapping coding assistants when per-developer spend is high", () => {
  const result = auditSpend({
    teamSize: 10,
    useCase: "coding",
    items: [
      {
        id: "cursor",
        tool: "cursor",
        plan: "business",
        seats: 10,
        monthlySpend: 400
      },
      {
        id: "copilot",
        tool: "github_copilot",
        plan: "business",
        seats: 10,
        monthlySpend: 190
      },
      {
        id: "v0",
        tool: "v0",
        plan: "team",
        seats: 10,
        monthlySpend: 300
      }
    ]
  });
  const v0Line = result.items.find((item) => item.toolId === "v0");

  assert.equal(v0Line?.recommendedPlan, "Remove overlapping seat set");
  assert.equal(v0Line?.monthlySavings, 300);
});

for (const [name, fn] of tests) {
  fn();
  console.log(`ok - ${name}`);
}

console.log(`${tests.length} audit engine tests passed`);
