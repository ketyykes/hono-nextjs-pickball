# Environment: fix-guide-print-styles

> **不使用 git worktree**：依使用者既有裁決，在主 repo 分支進行。schema 的 `Worktree path` 在此填主 repo 路徑，apply Step 0 的 cwd 檢查以它為準。
> 分支由 coordinator 建立與切換；其他角色不切分支、不 merge、不 push、不 stash、不 reset。

## Branch

- **Branch name**: `change/fix-guide-print-styles`
- **Base branch**: `change/add-roll-call-to-empty-stage`（前置 change 尚未全部合併，依序相疊；5.2 的比對對象為該分支，最後合併目標仍為 `pre-develop`）

## Setup commands

由 coordinator 執行。提案當下主資料夾正被其他 change 使用，等它乾淨後才開始：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball status --porcelain
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch -c change/fix-guide-print-styles pre-develop
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install --frozen-lockfile
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit
pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run "app/[locale]/page" components/guide app/globals
```

全套單元測試的起點數字取前一個 change 的驗收紀錄，不重跑。

## 驗收指令

這些腳本在專案複本執行並自行管理重負載鎖，執行前不得先持有鎖：

```bash
# tasks 5.1：tsc、lint、單元測試、build、validate（複本 /tmp/pickball-accept）
~/pickball-e2e-resume/accept.sh fix-guide-print-styles

# tasks 5.4：全瀏覽器 E2E（複本 /tmp/pickball-gate）
~/pickball-e2e-resume/gate-copy.sh change/fix-guide-print-styles fix-guide-print-styles

# tasks 5.5：preview（port 8799，使用 5.1 的建置）
~/pickball-e2e-resume/preview.sh start
mkdir -p ~/pickball-e2e-resume/print-pdf
node - <<'JS'
const { chromium } = require("/tmp/pickball-accept/nextjs-pickball/node_modules/@playwright/test");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, path] of [["zh", "/"], ["en", "/en"]]) {
    await page.goto(`http://localhost:8799${path}`, { waitUntil: "load" });
    for (const format of ["A4", "Letter"]) {
      // 邊界必須指定：預設為 0，可用寬度會變大而套用 md 版面，和一般瀏覽器列印不同
      await page.pdf({
        path: `${process.env.HOME}/pickball-e2e-resume/print-pdf/${name}-${format}.pdf`,
        format,
        margin: { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" },
      });
    }
  }
  await browser.close();
})();
JS
# 列出總頁數與少於 130 字元的頁，逐一確認不是只剩標題（pdftotext 已安裝於 /opt/homebrew/bin）
node - <<'JS'
const { execFileSync } = require("node:child_process");
for (const name of ["zh-A4", "zh-Letter", "en-A4", "en-Letter"]) {
  const file = `${process.env.HOME}/pickball-e2e-resume/print-pdf/${name}.pdf`;
  const pages = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" }).split("\f").slice(0, -1);
  console.log(`${name}: ${pages.length} pages`);
  pages.forEach((text, index) => {
    const compact = text.replace(/\s+/g, " ").trim();
    if (compact.length < 130) console.log(`  p${index + 1} (${compact.length}): ${compact}`);
  });
}
JS
~/pickball-e2e-resume/preview.sh stop

# tasks 5.6：合併進 pre-develop 並封存（複本 /tmp/pickball-land，不 push）
~/pickball-e2e-resume/land.sh fix-guide-print-styles "首頁指南可以正常列印" < 驗收結果.json
~/pickball-e2e-resume/land.sh --finish fix-guide-print-styles
```

## Verification

- **Baseline tests**: 前端 363 檔／2010 it（由前一 change 起點 359／1996 加上它新增的 4 檔、14 個 it 推算，全套執行於 5.1）、`--list` 1355 tests／79 檔（實測）；lint 0 errors／2 warnings；`validate --specs --strict` 0 ERROR／147 WARNING
- **Initial commit hash**: `ec79331e`（`change/add-roll-call-to-empty-stage`）
- **Worktree path** (absolute): `/Users/m2_24gb/Desktop/project/nextjs-pickball`（主 repo，非 linked worktree）
- **完成後預期**（相對 1.1）：前端單元測試 ＋2 檔／＋9 it；`--list` ＋2 檔／＋11；lint 與 spec 警告不增加

## Teardown

合併進 `pre-develop` 並封存後，由 coordinator 執行：

```bash
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball switch pre-develop
git -C /Users/m2_24gb/Desktop/project/nextjs-pickball branch -d change/fix-guide-print-styles
```

## 注意事項

- 型別以 `pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。
- 只停止自己啟動的程序，禁止 `pkill -f`。
- 禁止任何遠端 Cloudflare 操作；本 change 不碰資料庫，也不新增相依。
