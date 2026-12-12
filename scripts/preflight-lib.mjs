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
    "結束碼：0 全部通過；1 有步驟失敗；2 參數錯誤；130 被中斷。",
  ].join("\n");
}
