import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { buildTestAccountSeedSql, deriveSwitchAccountEmail } from "../src/db/seed/test-account.ts";

// 以腳本位置推導 hono-pickball/，避免依賴執行時的 cwd
const projectRoot = join(import.meta.dirname, "..");
const devVarsPath = join(projectRoot, ".dev.vars");
const tmpDir = join(projectRoot, ".wrangler", "tmp");
// 以 process.execPath 直接執行 wrangler 的 JS 進入點，不經 pnpm 與 shell：Windows 上 PATH 未必有 pnpm.exe
const wranglerEntry = join(projectRoot, "node_modules", "wrangler", "bin", "wrangler.js");

const requiredVars = [
  "TEST_ACCOUNT_EMAIL",
  "TEST_ACCOUNT_PASSWORD",
  "TEST_ACCOUNT_NAME",
] as const;

function fail(message: string): never {
  console.error(`[seed-test-account] ${message}`);
  process.exit(1);
}

if (!existsSync(devVarsPath)) {
  fail(`找不到 ${devVarsPath}，請先由 .dev.vars.example 複製並填入測試帳密`);
}
// 不用 loadEnvFile：它不會覆寫 shell 已 export 的值，會 seed 到錯的帳號；
// 也避免把 BETTER_AUTH_SECRET 等注入 process.env 後被 wrangler 子行程繼承
const devVars = parseEnv(readFileSync(devVarsPath, "utf8"));

for (const name of requiredVars) {
  if (!devVars[name]) {
    fail(`缺少環境變數 ${name}，請在 .dev.vars 補上`);
  }
}

const password = devVars.TEST_ACCOUNT_PASSWORD as string;
const email = devVars.TEST_ACCOUNT_EMAIL as string;
const name = devVars.TEST_ACCOUNT_NAME as string;
const now = new Date();

// 第二帳號供「另一分頁換帳號」E2E 使用；與原帳號同密碼、寫入同一個暫存檔一次執行
const sql = [
  await buildTestAccountSeedSql({ email, password, name, now }),
  await buildTestAccountSeedSql({
    email: deriveSwitchAccountEmail(email),
    password,
    name: `${name}（B）`,
    now,
  }),
].join("\n");

mkdirSync(tmpDir, { recursive: true });
// 每次呼叫用唯一目錄，避免並行執行時互相刪除對方的暫存檔
const runDir = mkdtempSync(join(tmpDir, "seed-"));
const sqlPath = join(runDir, "seed-test-account.sql");
writeFileSync(sqlPath, sql, { mode: 0o600 });

try {
  // 暫存目錄含密碼雜湊，無論成敗都必須刪除，因此放在 finally
  execFileSync(
    process.execPath,
    [wranglerEntry, "d1", "execute", "DB", "--local", "--env", "local", "--file", sqlPath],
    { cwd: projectRoot, stdio: "inherit" },
  );
} catch (error) {
  console.error("[seed-test-account] wrangler 執行失敗", error);
  process.exitCode = 1;
} finally {
  rmSync(runDir, { recursive: true, force: true });
}
