import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  buildSteps,
  extractChecklistCommands,
  parsePreflightArgs,
  usageText,
} from "./preflight-lib.mjs";

describe("parsePreflightArgs", () => {
  it("未帶參數時為預設模式", () => {
    assert.deepStrictEqual(parsePreflightArgs([]), {
      ok: true,
      full: false,
      help: false,
    });
  });

  it("--full 開啟完整模式", () => {
    assert.deepStrictEqual(parsePreflightArgs(["--full"]), {
      ok: true,
      full: true,
      help: false,
    });
  });

  it("--help 與 -h 要求顯示用法", () => {
    for (const flag of ["--help", "-h"]) {
      const result = parsePreflightArgs([flag]);
      assert.equal(result.ok, true);
      assert.equal(result.help, true);
    }
    const usage = usageText();
    assert.ok(usage.includes("--full"));
    assert.ok(usage.includes("--help"));
    assert.ok(usage.includes("-h"));
  });

  it("未知選項或多餘參數回傳錯誤", () => {
    for (const arg of ["--bogus", "--ful", "lint"]) {
      const result = parsePreflightArgs([arg]);
      assert.equal(result.ok, false);
      assert.equal(typeof result.message, "string");
      assert.ok(result.message.length > 0);
      assert.ok(result.message.includes(arg));
    }
  });
});

describe("buildSteps", () => {
  const sharedCommands = [
    "pnpm lint",
    "pnpm -r exec tsc --noEmit",
    "pnpm --filter ./nextjs-pickball test --run",
    "pnpm --filter ./packages/pickball-core test --run",
    "pnpm test:api --run",
  ];
  const sharedNames = [
    "ESLint",
    "型別檢查",
    "前端單元測試",
    "核心套件單元測試",
    "後端單元測試",
  ];

  it("預設模式依序為清單第 1～5 步", () => {
    const steps = buildSteps({ full: false });
    assert.deepStrictEqual(
      steps.map((s) => s.number),
      [1, 2, 3, 4, 5],
    );
    assert.deepStrictEqual(
      steps.map((s) => s.command),
      sharedCommands,
    );
    assert.deepStrictEqual(
      steps.map((s) => s.kind),
      ["command", "command", "command", "command", "command"],
    );
    assert.deepStrictEqual(
      steps.map((s) => s.name),
      sharedNames,
    );
  });

  it("完整模式依序為清單第 1～7 步且第 7 步為 preview", () => {
    const steps = buildSteps({ full: true });
    assert.deepStrictEqual(
      steps.map((s) => s.number),
      [1, 2, 3, 4, 5, 6, 7],
    );
    assert.deepStrictEqual(steps.slice(0, 5), buildSteps({ full: false }));
    assert.equal(steps[5].command, "pnpm test:e2e");
    assert.equal(steps[5].kind, "command");
    assert.equal(steps[5].name, "Playwright E2E");
    assert.equal(steps[6].command, "pnpm --filter ./nextjs-pickball preview");
    assert.equal(steps[6].kind, "preview");
    assert.equal(steps[6].name, "preview 整合驗證");
  });
});

describe("extractChecklistCommands", () => {
  it("步驟指令與 README 部署前手動檢查清單逐字一致", () => {
    const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const commands = extractChecklistCommands(readme);
    assert.equal(commands.length, 7);
    assert.deepStrictEqual(
      commands,
      buildSteps({ full: true }).map(({ number, command }) => ({
        number,
        command,
      })),
    );
  });
});
