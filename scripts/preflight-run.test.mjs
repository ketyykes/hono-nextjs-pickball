import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildSteps,
  exitCodeOf,
  formatDuration,
  formatSummary,
  runSteps,
} from "./preflight-lib.mjs";

const OK = { ok: true, exitCode: 0 };
const FAIL = { ok: false, exitCode: 1 };
const INTERRUPTED = { ok: false, exitCode: null, interrupted: true };

/**
 * 依步驟編號排定回傳值的替身；值為 Error 時拋出，並記錄被呼叫的步驟編號。
 *
 * @param {Record<number, object | Error>} plan 未列出的步驟回傳成功
 */
function createExecute(plan = {}) {
  const called = [];
  const execute = async (step) => {
    called.push(step.number);
    const outcome = plan[step.number] ?? OK;
    if (outcome instanceof Error) throw outcome;
    return outcome;
  };
  return { execute, called };
}

/** 依序回傳固定毫秒數的時鐘替身。 */
function createNow(values) {
  let index = 0;
  return () => values[index++];
}

describe("runSteps", () => {
  it("全部通過時每步記錄耗時且結束碼為 0", async () => {
    const { execute } = createExecute();
    const started = [];
    const ended = [];
    const { results, totalMs } = await runSteps(buildSteps({ full: false }), {
      execute,
      now: createNow([0, 12_300, 77_300, 80_000, 90_000, 100_000]),
      onStepStart: (step) => started.push(step.number),
      onStepEnd: (result) => ended.push(result.step.number),
    });

    assert.deepStrictEqual(
      results.map((result) => result.status),
      ["passed", "passed", "passed", "passed", "passed"],
    );
    assert.deepStrictEqual(
      results.map((result) => result.durationMs),
      [12_300, 65_000, 2_700, 10_000, 10_000],
    );
    assert.equal(totalMs, 100_000);
    assert.deepStrictEqual(started, [1, 2, 3, 4, 5]);
    assert.deepStrictEqual(ended, [1, 2, 3, 4, 5]);
    assert.equal(exitCodeOf(results), 0);
  });

  it("第一個失敗即停止，其後步驟記為未執行", async () => {
    const { execute, called } = createExecute({ 3: FAIL });
    const { results } = await runSteps(buildSteps({ full: false }), {
      execute,
      now: createNow([0, 1_000, 2_000, 3_000]),
    });

    assert.deepStrictEqual(called, [1, 2, 3]);
    assert.deepStrictEqual(
      results.map((result) => result.status),
      ["passed", "passed", "failed", "skipped", "skipped"],
    );
    assert.equal(results[3].durationMs, null);
    assert.equal(results[4].durationMs, null);
    assert.equal(results[2].exitCode, 1);
    assert.equal(exitCodeOf(results), 1);
  });

  it("執行器拋錯時該步記為失敗並停止", async () => {
    const { execute, called } = createExecute({
      2: new Error("spawn pnpm ENOENT"),
    });
    const { results } = await runSteps(buildSteps({ full: false }), {
      execute,
      now: createNow([0, 1_000, 2_000]),
    });

    assert.deepStrictEqual(called, [1, 2]);
    assert.equal(results[1].status, "failed");
    assert.ok(results[1].detail.includes("spawn pnpm ENOENT"));
    assert.deepStrictEqual(
      results.slice(2).map((result) => result.status),
      ["skipped", "skipped", "skipped"],
    );
    assert.equal(exitCodeOf(results), 1);
  });

  it("中斷時停止並以 130 結束", async () => {
    const { execute, called } = createExecute({ 2: INTERRUPTED });
    const { results } = await runSteps(buildSteps({ full: false }), {
      execute,
      now: createNow([0, 1_000, 2_000]),
    });

    assert.deepStrictEqual(called, [1, 2]);
    assert.equal(results[1].status, "interrupted");
    assert.deepStrictEqual(
      results.slice(2).map((result) => result.status),
      ["skipped", "skipped", "skipped"],
    );
    assert.equal(exitCodeOf(results), 130);
  });
});

describe("formatSummary", () => {
  it("摘要列出各步狀態與耗時、失敗步驟與總耗時", async () => {
    const steps = buildSteps({ full: false });

    const failedRun = await runSteps(steps, {
      execute: createExecute({ 3: FAIL }).execute,
      now: createNow([0, 12_300, 77_300, 329_300]),
    });
    const failed = formatSummary(failedRun);
    for (const text of [
      "結果：第 3 步「前端單元測試」失敗",
      `總耗時 ${formatDuration(failedRun.totalMs)}`,
    ]) {
      assert.ok(failed.includes(text), `失敗摘要應含「${text}」\n${failed}`);
    }
    // 逐行比對：狀態字必須與步驟在同一行，不能只是整份摘要某處剛好出現。
    for (const pattern of [
      /^\s*1\.\s*ESLint\s+通過\s+12\.3s$/m,
      /^\s*3\.\s*前端單元測試\s+失敗\s+4m 12s（結束碼 1）$/m,
      /^\s*4\.\s*核心套件單元測試\s+未執行$/m,
    ]) {
      assert.match(failed, pattern, `失敗摘要應逐行符合 ${pattern}\n${failed}`);
    }

    const passedRun = await runSteps(steps, {
      execute: createExecute().execute,
      now: createNow([0, 1_000, 2_000, 3_000, 4_000, 5_000]),
    });
    assert.ok(
      formatSummary(passedRun).includes("結果：全部通過（第 1～5 步）"),
    );

    const interruptedRun = await runSteps(steps, {
      execute: createExecute({ 2: INTERRUPTED }).execute,
      now: createNow([0, 1_000, 2_000]),
    });
    const interrupted = formatSummary(interruptedRun);
    assert.ok(interrupted.includes("結果：第 2 步「型別檢查」被中斷"));
    assert.match(interrupted, /^\s*2\.\s*型別檢查\s+中斷\s+\d+(?:\.\d)?s$/m);
    assert.match(interrupted, /^\s*3\.\s*前端單元測試\s+未執行$/m);

    // 失敗原因另起一行縮排顯示，不與步驟行擠在一起。
    const detailRun = await runSteps(steps, {
      execute: createExecute({
        2: { ok: false, exitCode: null, detail: "preview 結束後仍有回應" },
      }).execute,
      now: createNow([0, 1_000, 2_000]),
    });
    const detailLines = formatSummary(detailRun).split("\n");
    const stepIndex = detailLines.findIndex((line) => /2\.\s*型別檢查\s+失敗/.test(line));
    assert.ok(stepIndex >= 0, detailLines.join("\n"));
    assert.ok(!detailLines[stepIndex].includes("preview 結束後仍有回應"));
    assert.equal(detailLines[stepIndex + 1], "       preview 結束後仍有回應");
  });
});

describe("formatDuration", () => {
  it("耗時未滿一分鐘顯示秒數，一分鐘以上顯示分與秒", () => {
    assert.equal(formatDuration(0), "0.0s");
    assert.equal(formatDuration(12_340), "12.3s");
    assert.equal(formatDuration(59_949), "59.9s");
    assert.equal(formatDuration(59_950), "1m 00s");
    assert.equal(formatDuration(59_999), "1m 00s");
    assert.equal(formatDuration(60_000), "1m 00s");
    assert.equal(formatDuration(245_000), "4m 05s");
  });
});
