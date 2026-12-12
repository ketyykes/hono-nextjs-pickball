// 進入點：只負責接線（參數、翻譯檔、訊號、輸出、結束碼），判斷邏輯都在 preflight-lib.mjs。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  buildSteps,
  exitCodeOf,
  formatDuration,
  formatSummary,
  parsePreflightArgs,
  runSteps,
  usageText,
} from "./preflight-lib.mjs";
import {
  runCommand,
  runPreviewStep,
  stopProcessTree,
} from "./preflight-process.mjs";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

/**
 * 標題取自翻譯檔而不寫死在腳本裡，翻譯改了這裡才不會悄悄失準。
 *
 * @param {"zh-TW" | "en"} locale
 * @returns {string}
 */
function readSiteTitle(locale) {
  const file = new URL(`../nextjs-pickball/messages/${locale}.json`, import.meta.url);
  const title = JSON.parse(readFileSync(file, "utf8"))?.site?.metaTitle;
  if (typeof title !== "string" || title === "") {
    throw new Error(`${locale}.json 缺少 site.metaTitle`);
  }
  return title;
}

async function main() {
  const parsed = parsePreflightArgs(process.argv.slice(2));
  if (!parsed.ok) {
    console.error(`${parsed.message}\n\n${usageText()}`);
    return 2;
  }
  if (parsed.help) {
    console.log(usageText());
    return 0;
  }

  const steps = buildSteps({ full: parsed.full });
  const titles = parsed.full
    ? [
        { path: "/", title: readSiteTitle("zh-TW") },
        { path: "/en", title: readSiteTitle("en") },
      ]
    : [];

  if (parsed.full) {
    console.log("請先停掉既有的 dev server（README 第 6 步警告）。\n");
  }

  /** @type {import("node:child_process").ChildProcess | null} */
  let currentChild = null;
  let interrupted = false;
  const abortController = new AbortController();

  // 第 1～6 步的子程序與本程序同屬一個終端機，會自己收到 Ctrl+C，所以第一次只標記並等它們結束；
  // preview 是自己另開的 process group，收不到，要立即收尾。第二次才強制結束目前的 process tree。
  process.on("SIGINT", () => {
    if (!interrupted) {
      interrupted = true;
      abortController.abort();
      console.log("\n收到 Ctrl+C，等待目前步驟結束（再按一次強制結束）…");
      return;
    }
    if (currentChild) void stopProcessTree(currentChild);
  });

  // SIGTERM／SIGHUP 通常來自外層（關終端機、被別的程序結束），沒有人會再按第二次，
  // 所以不等目前步驟，直接收掉目前的 process tree；否則 detached 的 preview 會整組殘留。
  /** @type {Promise<void>[]} */
  const stops = [];
  let terminationCode = 0;
  for (const [signal, code] of /** @type {const} */ ([
    ["SIGTERM", 143],
    ["SIGHUP", 129],
  ])) {
    process.on(signal, () => {
      if (terminationCode !== 0) return;
      terminationCode = code;
      interrupted = true;
      abortController.abort();
      console.log(`\n收到 ${signal}，結束目前步驟並離開…`);
      if (currentChild) stops.push(stopProcessTree(currentChild));
    });
  }

  /** @param {import("node:child_process").ChildProcess} child */
  const onSpawn = (child) => {
    currentChild = child;
  };

  const { results, totalMs } = await runSteps(steps, {
    now: () => performance.now(),
    onStepStart: (step) => {
      console.log(`\n▶ 第 ${step.number} 步：${step.name}（${step.command}）`);
    },
    onStepEnd: (result) => {
      const label =
        result.status === "passed"
          ? "通過"
          : result.status === "interrupted"
            ? "中斷"
            : "失敗";
      console.log(
        `■ 第 ${result.step.number} 步 ${label}（${formatDuration(result.durationMs ?? 0)}）`,
      );
    },
    execute: async (step) => {
      if (interrupted) return { ok: false, exitCode: null, interrupted: true };
      const outcome =
        step.kind === "preview"
          ? await runPreviewStep({
              titles,
              cwd: REPO_ROOT,
              signal: abortController.signal,
              onSpawn,
            })
          : await runCommand(step.command, { cwd: REPO_ROOT, onSpawn });
      currentChild = null;
      return interrupted ? { ...outcome, interrupted: true } : outcome;
    },
  });

  await Promise.all(stops);
  console.log(`\n${formatSummary({ results, totalMs })}`);
  return terminationCode !== 0 ? terminationCode : exitCodeOf(results);
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  },
);
