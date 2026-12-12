// 所有碰作業系統的動作（子程序、HTTP、訊號收尾）都放這裡；匯入時不執行任何東西，
// 指令驗收才能直接匯入單一函式實測，而不會觸發進入點。
import { spawn, spawnSync } from "node:child_process";
import { StringDecoder } from "node:string_decoder";
import { fileURLToPath } from "node:url";
import { parseReadyUrl, checkPreviewResponse } from "./preflight-lib.mjs";

/** 固定在 repo root 執行，確保 pnpm 在 repo 內運作（在 repo 外會被 corepack 換成別的版本）。 */
const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

/** 含 OpenNext build，較慢的機器要給足時間。 */
export const PREVIEW_READY_TIMEOUT_MS = 15 * 60 * 1000;
const PREVIEW_FETCH_TIMEOUT_MS = 60_000;
const STOP_GRACE_MS = 10_000;
const PORT_RELEASE_TIMEOUT_MS = 30_000;
/** 只保留尚未收到換行的那一行：`Ready on` 可能被切在兩塊輸出之間，但不必存下整個 build 的輸出。 */
const PENDING_LINE_MAX_CHARS = 4096;

const PREVIEW_COMMAND = "pnpm --filter ./nextjs-pickball preview";

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {import("node:child_process").ChildProcess} child */
function hasExited(child) {
  return child.exitCode !== null || child.signalCode !== null;
}

/**
 * @param {import("node:child_process").ChildProcess} child
 * @param {number} ms
 * @returns {Promise<boolean>} 是否在時限內結束
 */
function waitForExit(child, ms) {
  if (hasExited(child)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.off("exit", onExit);
      resolve(false);
    }, ms);
    const onExit = () => {
      clearTimeout(timer);
      resolve(true);
    };
    child.once("exit", onExit);
  });
}

/**
 * 執行一個步驟指令，輸出與輸入都直接繼承終端機，保有 TTY 色彩與進度。
 * 以 shell 執行與 README 逐字相同的指令字串：Windows 不帶 shell 無法直接執行 `pnpm.cmd`，
 * 且指令都是固定字面量，沒有任何外部字串拼進來。
 * POSIX 上讓子程序自成 process group：強制結束時才能整組收掉，
 * 而不是只結束最外層的 shell、讓底下的孫程序變孤兒。代價是它不再自動收到終端機的 Ctrl+C，
 * 由呼叫端以 signalProcessTree 轉送。
 *
 * @param {string} command
 * @param {{ cwd?: string, onSpawn?: (child: import("node:child_process").ChildProcess) => void }} [options]
 * @returns {Promise<{ ok: boolean, exitCode: number | null, signal: string | null }>}
 */
export function runCommand(command, { cwd = REPO_ROOT, onSpawn } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      shell: true,
      cwd,
      detached: process.platform !== "win32",
      stdio: "inherit",
      // 互動終端機下 E2E 失敗時，Playwright 的 HTML 報告會開瀏覽器並等待，preflight 會卡住；
      // 只關掉這件事，不設 CI，免得連 reuseExistingServer 與重試等行為都跟著改變。
      env: { ...process.env, PLAYWRIGHT_HTML_OPEN: "never" },
    });
    // 步驟自成 process group 後，外部若直接 SIGKILL preflight 會留下它；印出 PID 讓人事後可依 PID 精準清除。
    if (child.pid !== undefined) console.log(`  子程序 PID ${child.pid}`);
    onSpawn?.(child);
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      resolve({ ok: code === 0, exitCode: code, signal });
    });
  });
}

/**
 * 把訊號轉送給子程序所在的 process group。子程序已不屬於終端機的前景 group，
 * 收不到使用者按下的 Ctrl+C，只能由這裡代送。Windows 的子程序仍與本程序共用 console，
 * 會自己收到，不必也不能代送。
 *
 * @param {import("node:child_process").ChildProcess} child
 * @param {NodeJS.Signals} signal
 */
export function signalProcessTree(child, signal) {
  if (process.platform === "win32" || child.pid === undefined) return;
  try {
    process.kill(-child.pid, signal);
  } catch {
    // group 已經不存在，代表它自己結束了
  }
}

/**
 * 依 PID 結束自己啟動的 process tree。只用 spawn 得到的 PID，
 * 不以名稱或埠號找 process：埠可能被別的專案佔用，誤殺的代價遠大於多留一個殘留。
 *
 * @param {import("node:child_process").ChildProcess} child
 * @param {{ graceMs?: number }} [options]
 * @returns {Promise<void>}
 */
export async function stopProcessTree(child, { graceMs = STOP_GRACE_MS } = {}) {
  const pid = child.pid;
  if (pid === undefined) return;

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    return;
  }

  // 所有子程序都以 detached 啟動而自成 process group，負 PID 即整個 group。
  // 只有 group 不存在（ESRCH）時才退回結束它本身，那代表它已經自己結束。
  /** @param {NodeJS.Signals | 0} signal */
  const signalGroup = (signal) => {
    try {
      process.kill(-pid, signal);
      return true;
    } catch {
      return false;
    }
  };

  if (!signalGroup("SIGTERM")) {
    if (!hasExited(child)) child.kill("SIGTERM");
    if (!(await waitForExit(child, graceMs))) child.kill("SIGKILL");
    return;
  }

  // shell 結束後 group 內可能還有孫程序，所以輪詢 group 是否清空，而不只看最上層。
  const deadline = Date.now() + graceMs;
  while (Date.now() < deadline) {
    if (!signalGroup(0)) return;
    await sleep(100);
  }
  signalGroup("SIGKILL");
}

/**
 * fetch 連到 localhost 時，若同時解析出 IPv4 與 IPv6，失敗會包成 AggregateError，
 * 各位址的錯誤在 `errors` 裡。每個位址都被拒絕才算埠已釋放：
 * 只要有一個位址不是被拒絕（逾時、重設等），就不能斷定那一頭沒有東西在聽。
 *
 * @param {unknown} error fetch 拋出的錯誤
 * @returns {boolean}
 */
export function isConnectionRefused(error) {
  const cause = /** @type {{ cause?: { code?: string, errors?: { code?: string }[] } }} */ (
    error
  )?.cause;
  const errors = Array.isArray(cause?.errors) ? cause.errors : [];
  if (errors.length > 0) return errors.every((entry) => entry?.code === "ECONNREFUSED");
  return cause?.code === "ECONNREFUSED";
}

/**
 * @param {string} url
 * @returns {Promise<boolean>} 連線是否已被拒絕（埠已釋放）
 */
async function isPortClosed(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2000) });
    return false;
  } catch (error) {
    return isConnectionRefused(error);
  }
}

/**
 * 啟動 preview、等就緒、確認兩個語系首頁屬於本專案，最後關掉自己啟動的 process tree。
 * 網址取自 preview 自己的輸出，不假設埠號，也不會連到別人佔用的埠。
 *
 * @param {{
 *   titles: { path: string, title: string }[],
 *   cwd?: string,
 *   signal?: AbortSignal,
 *   onSpawn?: (child: import("node:child_process").ChildProcess) => void,
 *   readyTimeoutMs?: number,
 * }} options
 * @returns {Promise<{ ok: boolean, exitCode: number | null, interrupted?: boolean, detail?: string }>}
 */
export async function runPreviewStep({
  titles,
  cwd = REPO_ROOT,
  signal,
  onSpawn,
  readyTimeoutMs = PREVIEW_READY_TIMEOUT_MS,
}) {
  const child = spawn(PREVIEW_COMMAND, {
    shell: true,
    cwd,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
  });
  onSpawn?.(child);
  if (child.pid !== undefined) console.log(`preview PID ${child.pid}`);

  /** @type {string | null} */
  let readyUrl = null;
  /** @type {(url: string) => void} */
  let notifyReady = () => {};
  const ready = new Promise((resolve) => {
    notifyReady = resolve;
  });
  // 只解析到最後一個換行為止：整行都到齊才判斷，否則 `Ready on http://localhost:87`
  // 這種被切斷的半截網址會被當成完整網址。解析完才捨棄已完整的行，只留尚未結束的那一行。
  /** @param {NodeJS.WriteStream} sink */
  const forward = (sink) => {
    const decoder = new StringDecoder("utf8");
    let pending = "";
    return (/** @type {Buffer} */ chunk) => {
      sink.write(chunk);
      pending += decoder.write(chunk);
      const lastNewline = pending.lastIndexOf("\n");
      if (lastNewline === -1) {
        pending = pending.slice(-PENDING_LINE_MAX_CHARS);
        return;
      }
      if (readyUrl === null) {
        readyUrl = parseReadyUrl(pending.slice(0, lastNewline));
        if (readyUrl !== null) notifyReady(readyUrl);
      }
      pending = pending.slice(lastNewline + 1).slice(-PENDING_LINE_MAX_CHARS);
    };
  };
  child.stdout?.on("data", forward(process.stdout));
  child.stderr?.on("data", forward(process.stderr));

  /** @type {string | null} */
  let failure = null;
  let interrupted = false;

  /** @type {Promise<{ kind: "exit", code: number | null }>} */
  const exited = new Promise((resolve) => {
    child.once("exit", (code) => resolve({ kind: "exit", code }));
  });
  // 啟動失敗（例如 cwd 不存在）不會有 exit 事件，必須自己加入 race，否則要等到就緒逾時才失敗。
  /** @type {Promise<{ kind: "error", message: string }>} */
  const spawnFailed = new Promise((resolve) => {
    child.on("error", (error) => resolve({ kind: "error", message: error.message }));
  });
  const aborted = new Promise((resolve) => {
    if (signal?.aborted) resolve(undefined);
    signal?.addEventListener("abort", () => resolve(undefined), { once: true });
  });

  try {
    let timer;
    const timedOut = new Promise((resolve) => {
      timer = setTimeout(() => resolve(undefined), readyTimeoutMs);
    });
    const outcome = await Promise.race([
      ready.then(() => "ready"),
      exited.then((exit) => exit),
      spawnFailed.then((error) => error),
      aborted.then(() => "aborted"),
      timedOut.then(() => "timeout"),
    ]);
    clearTimeout(timer);

    if (outcome === "aborted") {
      interrupted = true;
    } else if (outcome === "timeout") {
      failure ??= `等待 ${Math.round(readyTimeoutMs / 60_000)} 分鐘仍未在輸出中找到 Ready on`;
    } else if (typeof outcome === "object" && outcome.kind === "error") {
      failure ??= `無法啟動 preview：${outcome.message}`;
    } else if (typeof outcome === "object") {
      failure ??= `preview 在就緒前結束（結束碼 ${outcome.code}），未在輸出中找到 Ready on`;
    } else if (readyUrl !== null) {
      console.log(`\npreview 就緒：${readyUrl}`);
      for (const { path, title } of titles) {
        if (signal?.aborted) {
          interrupted = true;
          break;
        }
        // 逾時與 Ctrl+C 都要能中止請求，否則按了 Ctrl+C 還要等請求逾時才會收尾。
        const fetchSignal = AbortSignal.any([
          ...(signal ? [signal] : []),
          AbortSignal.timeout(PREVIEW_FETCH_TIMEOUT_MS),
        ]);
        try {
          const response = await fetch(new URL(path, readyUrl), {
            redirect: "manual",
            signal: fetchSignal,
          });
          const body = await response.text();
          const verdict = checkPreviewResponse({
            path,
            status: response.status,
            body,
            expectedTitle: title,
          });
          if (verdict.ok) {
            console.log(`  ${path} → ${response.status}，標題相符`);
          } else {
            console.log(`  ${path} → ${verdict.reason}`);
            failure ??= verdict.reason;
          }
        } catch (error) {
          if (signal?.aborted) {
            interrupted = true;
            break;
          }
          const message = error instanceof Error ? error.message : String(error);
          console.log(`  ${path} → 請求失敗：${message}`);
          failure ??= `${path} 請求失敗：${message}`;
        }
      }
    }
  } finally {
    await stopProcessTree(child);
    await waitForExit(child, STOP_GRACE_MS);
  }

  if (readyUrl !== null) {
    const deadline = Date.now() + PORT_RELEASE_TIMEOUT_MS;
    let released = await isPortClosed(readyUrl);
    while (!released && Date.now() < deadline) {
      await sleep(1000);
      released = await isPortClosed(readyUrl);
    }
    if (!released) {
      failure ??= `preview 結束後 ${readyUrl} 仍有回應（PID ${child.pid}），請手動確認並清除`;
    }
  }

  if (interrupted) return { ok: false, exitCode: null, interrupted: true };
  if (failure !== null) return { ok: false, exitCode: null, detail: failure };
  return { ok: true, exitCode: 0 };
}
