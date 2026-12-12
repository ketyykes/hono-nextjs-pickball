// 純邏輯：不碰子程序、網路、檔案系統與訊號，才能在不啟動任何東西的情況下單元測試。
import { parseArgs } from "node:util";

/**
 * @typedef {{ number: number, name: string, command: string, kind: "command" | "preview" }} Step
 */

/** 清單第 1～7 步；指令須與 README「部署前手動檢查清單」逐字一致（由測試鎖住）。 */
const ALL_STEPS = /** @type {const} */ ([
  { number: 1, name: "ESLint", command: "pnpm lint", kind: "command" },
  {
    number: 2,
    name: "型別檢查",
    command: "pnpm -r exec tsc --noEmit",
    kind: "command",
  },
  {
    number: 3,
    name: "前端單元測試",
    command: "pnpm --filter ./nextjs-pickball test --run",
    kind: "command",
  },
  {
    number: 4,
    name: "核心套件單元測試",
    command: "pnpm --filter ./packages/pickball-core test --run",
    kind: "command",
  },
  {
    number: 5,
    name: "後端單元測試",
    command: "pnpm test:api --run",
    kind: "command",
  },
  { number: 6, name: "Playwright E2E", command: "pnpm test:e2e", kind: "command" },
  {
    number: 7,
    name: "preview 整合驗證",
    command: "pnpm --filter ./nextjs-pickball preview",
    kind: "preview",
  },
]);

/** 預設模式只跑到第 5 步；E2E 與 preview 太慢，由 --full 才開啟。 */
const DEFAULT_LAST_STEP = 5;

/**
 * 解析命令列參數。嚴格模式：未知選項與位置參數一律回錯誤，
 * 避免 `--ful` 這類打錯字默默跑成預設模式而少跑 E2E 與 preview。
 *
 * @param {string[]} argv
 * @returns {{ ok: true, full: boolean, help: boolean } | { ok: false, message: string }}
 */
export function parsePreflightArgs(argv) {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        full: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
      strict: true,
      allowPositionals: false,
    });
    return { ok: true, full: values.full === true, help: values.help === true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * @param {{ full: boolean }} options
 * @returns {Step[]}
 */
export function buildSteps({ full }) {
  const steps = full
    ? ALL_STEPS
    : ALL_STEPS.filter((step) => step.number <= DEFAULT_LAST_STEP);
  return steps.map((step) => ({ ...step }));
}

/**
 * 取出 README「部署前手動檢查清單」之後第一個 bash 區塊中，
 * 形如「指令＋空白＋`# N. 說明`」的行。
 *
 * @param {string} markdown
 * @returns {{ number: number, command: string }[]}
 */
export function extractChecklistCommands(markdown) {
  const heading = markdown.indexOf("### 部署前手動檢查清單");
  if (heading === -1) return [];
  const afterHeading = markdown.slice(heading);
  const fence = /```bash\r?\n([\s\S]*?)```/.exec(afterHeading);
  if (!fence) return [];
  const commands = [];
  for (const line of fence[1].split(/\r?\n/)) {
    const match = /^(\S.*?)\s+#\s*(\d+)\.\s/.exec(line);
    if (match) commands.push({ number: Number(match[2]), command: match[1] });
  }
  return commands;
}

/** @returns {string} */
export function usageText() {
  return [
    "用法：pnpm preflight [--full]",
    "",
    "依 README「部署前手動檢查清單」的順序執行檢查，第一個失敗即停止並印出摘要。",
    "",
    "選項：",
    "  --full        另跑第 6 步 Playwright E2E 與第 7 步 preview 整合驗證",
    "  --help, -h    顯示本說明並結束，不執行任何步驟",
    "",
    "預設只跑第 1～5 步（ESLint、型別檢查、前端／核心套件／後端單元測試）。",
    "",
    "結束碼：0 全部通過；1 有步驟失敗；2 參數錯誤；130 被 Ctrl+C 中斷；143、129 收到 SIGTERM、SIGHUP。",
  ].join("\n");
}

/**
 * @typedef {{
 *   step: Step,
 *   status: "passed" | "failed" | "interrupted" | "skipped",
 *   durationMs: number | null,
 *   exitCode: number | null,
 *   detail: string | null,
 * }} StepResult
 */

/**
 * 依序執行各步，第一個失敗或中斷即停止，其後步驟記為未執行。
 * 執行與計時都由呼叫端注入，才能不碰 process 地測試 fail-fast。
 *
 * @param {Step[]} steps
 * @param {{
 *   execute: (step: Step) => Promise<{ ok: boolean, exitCode: number | null, interrupted?: boolean, detail?: string }>,
 *   now: () => number,
 *   onStepStart?: (step: Step) => void,
 *   onStepEnd?: (result: StepResult) => void,
 * }} options
 * @returns {Promise<{ results: StepResult[], totalMs: number }>}
 */
export async function runSteps(
  steps,
  { execute, now, onStepStart, onStepEnd },
) {
  const startedAt = now();
  let previousAt = startedAt;
  let lastAt = startedAt;
  let stopped = false;
  /** @type {StepResult[]} */
  const results = [];

  for (const step of steps) {
    if (stopped) {
      results.push({
        step,
        status: "skipped",
        durationMs: null,
        exitCode: null,
        detail: null,
      });
      continue;
    }

    onStepStart?.(step);
    /** @type {Pick<StepResult, "status" | "exitCode" | "detail">} */
    let outcome;
    try {
      const run = await execute(step);
      outcome = {
        status: run.interrupted ? "interrupted" : run.ok ? "passed" : "failed",
        exitCode: run.exitCode ?? null,
        detail: run.detail ?? null,
      };
    } catch (error) {
      outcome = {
        status: "failed",
        exitCode: null,
        detail: error instanceof Error ? error.message : String(error),
      };
    }

    lastAt = now();
    /** @type {StepResult} */
    const result = { step, ...outcome, durationMs: lastAt - previousAt };
    previousAt = lastAt;
    results.push(result);
    onStepEnd?.(result);
    if (result.status !== "passed") stopped = true;
  }

  return { results, totalMs: lastAt - startedAt };
}

/**
 * 中斷優先於失敗：使用者按 Ctrl+C 時，結束碼要讓外層看得出是被中斷。
 *
 * @param {StepResult[]} results
 * @returns {0 | 1 | 130}
 */
export function exitCodeOf(results) {
  if (results.some((result) => result.status === "interrupted")) return 130;
  if (results.some((result) => result.status === "failed")) return 1;
  return 0;
}

/**
 * 未滿一分鐘顯示一位小數的秒數，一分鐘以上顯示分與補零的秒數。
 * 先四捨五入到 0.1 秒再判斷是否滿一分鐘，否則 59.96 秒會顯示成「60.0s」。
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  const tenths = Math.round(ms / 100);
  if (tenths < 600) return `${(tenths / 10).toFixed(1)}s`;
  const totalSeconds = Math.max(60, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}m ${seconds}s`;
}

const STATUS_LABEL = {
  passed: "通過",
  failed: "失敗",
  interrupted: "中斷",
  skipped: "未執行",
};

/**
 * 組出結尾摘要。步驟名稱以 padEnd(12) 補齊字元數，但中文全形字的欄寬是 2，
 * 含中文的名稱在終端機上無法真的對齊，這裡只求可讀。
 *
 * @param {{ results: StepResult[], totalMs: number }} run
 * @returns {string}
 */
export function formatSummary({ results, totalMs }) {
  const lines = ["── preflight 摘要 ──"];
  for (const { step, status, durationMs, exitCode, detail } of results) {
    let line = `  ${step.number}. ${step.name.padEnd(12)} ${STATUS_LABEL[status]}`;
    if (durationMs !== null) {
      line += `    ${formatDuration(durationMs)}`;
      if (status === "failed" && exitCode !== null) {
        line += `（結束碼 ${exitCode}）`;
      }
    }
    lines.push(line);
    if (detail) lines.push(`       ${detail}`);
  }

  const stopped = results.find(
    (result) => result.status === "failed" || result.status === "interrupted",
  );
  if (stopped) {
    const verdict = stopped.status === "failed" ? "失敗" : "被中斷";
    lines.push(`結果：第 ${stopped.step.number} 步「${stopped.step.name}」${verdict}`);
  } else {
    const lastNumber = results.at(-1)?.step.number ?? 0;
    lines.push(`結果：全部通過（第 1～${lastNumber} 步）`);
  }
  lines.push(`總耗時 ${formatDuration(totalMs)}`);
  return lines.join("\n");
}

/**
 * wrangler 的輸出帶色碼與游標控制，不先去除的話網址前後會夾雜控制字元。
 * 依 CSI 的結構比對（參數、中間字元、結尾字元），才涵蓋 `ESC[?25h` 這類帶 `?` 的私有序列。
 */
const ANSI_PATTERN = /\u001b\[[0-?]*[ -/]*[@-~]/g;

/**
 * 網址只取自自己啟動的 preview 程序的輸出，不猜埠號；
 * 埠被別的專案佔用時，wrangler 會改用其他埠並印在這一行。
 *
 * @param {string} text
 * @returns {string | null}
 */
export function parseReadyUrl(text) {
  const plain = text.replace(ANSI_PATTERN, "");
  const match = /Ready on (https?:\/\/\S+)/.exec(plain);
  return match ? match[1] : null;
}

/**
 * 依 React 輸出文字節點的跳脫規則處理，才能比對進了 HTML 的標題。
 *
 * @param {string} text
 * @returns {string}
 */
function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

/**
 * 只看 200 不夠：埠被別的專案佔用時照樣回 200，所以還要確認本文含本專案的標題。
 * 狀態碼不跟隨轉址，3xx 一律算失敗。
 *
 * @param {{ path: string, status: number, body: string, expectedTitle: string }} response
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function checkPreviewResponse({ path, status, body, expectedTitle }) {
  if (status !== 200) {
    return { ok: false, reason: `${path} 回應 ${status}，預期 200` };
  }
  if (!body.includes(escapeHtml(expectedTitle))) {
    return {
      ok: false,
      reason: `${path} 的回應不含本專案標題，可能打到別的服務`,
    };
  }
  return { ok: true };
}
