# Tasks: fix-guide-print-styles

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：RED `test:`、GREEN `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **每個 commit 都必須** `pnpm -r exec tsc --noEmit` exit 0（本 change 的 RED 不匯入不存在的模組，沒有型別錯誤）。
> **共同驗收**（每個 GREEN）：該組測試全綠、tsc exit 0、改動檔案 ESLint 0 errors。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑加引號）。
> **實作期間不執行 E2E、不啟動 dev server、不 build**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案；既有測試只允許 design D6 那一處，其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前五個 change（`add-next-step-and-live-share-entry`、`add-share-preview-and-search-metadata`、`add-daily-quiz-challenge`、`add-session-recap-image`、`add-player-type-quiz`）已合併進 `pre-develop`；確認分支為 `change/fix-guide-print-styles`、工作樹乾淨。前端單元測試檔數／it 數、lint 警告數取前一個 change 的驗收紀錄；另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`DO_NOT_TRACK=1 openspec validate --specs --strict`，數字與起點 SHA 填入 environment.md「Verification」（結果：前置 change 尚未全部合併，依序相疊於 `change/add-roll-call-to-empty-stage`；數字見 environment.md）
- [x] 1.2 重新核對現況，任一項不符先改 design 再開工：`Section`、`PartDivider` 仍以 `initial` 透明淡入；`Conclusion` 有 `mt-10 flex flex-wrap` 的三個下一步連結；首頁有 17 張 `data-slot="card"`（15 張一般卡片、2 個 `HighlightBox`）與 4 張比較表；`BrandsSection` 的 6 張卡片直接放在 `my-8 grid` 容器內；`globals.css` 只有一個 `@media print` 區塊；`visual-export.spec.ts` 中「非 matchmaker 路由的全站導覽不受列印樣式影響」仍前往 `/`；`pickleball-guide-page` 主 spec 沒有同名 Requirement（結果：皆相符）

## 2. 列印標記（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/[locale]/page.print.test.tsx`，3 個 it：「首頁根元素、13 段指南與三個章節分隔都帶列印標記」「目錄列、首屏裝飾與操作入口標為列印時隱藏」「深底區塊、卡片與球場圖都帶列印標記」。**預期 3 failed**，原因都是元素沒有 `data-print`（結果：3 failed，皆為沒有標記）
- [x] 2.2 GREEN：依 design D1 的表在 14 個元件檔（含 `app/[locale]/page.tsx`）加上 `data-print` 屬性，不改 class 與結構。驗收：2.1 為 3 passed；`components/guide` 目錄與 `app/[locale]/page` 開頭的測試不改即綠（含中文文字快照，不得用 `-u`）；`git diff` 只有新增屬性與因此產生的換行；共同驗收（結果：23 檔 62 passed，快照未更新；只加屬性與換行；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 3. 列印規則（B 組）
Depends on: §2

- [x] 3.1 RED（5 個真紅燈＋1 個 regression guard）：新增 `app/globals.guide-print.test.tsx`，6 個 it。真紅燈：「指南段落與章節分隔列印時強制不透明且不位移」「列印時隱藏全站導覽列的規則以首頁標記限定」「深底區塊列印時改為白底深字，球場圖保留底色」「標題、卡片、表格列與球場圖列印時不跨頁切斷」「首頁用到的列印標記與 globals.css 的列印規則一一對應」；regression guard：「指南的列印規則只寫在列印區塊內」。**預期 5 failed／1 passed**，前四個失敗原因為找不到選擇器，第五個為 CSS 端集合是空的（結果：5 failed／1 passed，原因如預期）
- [x] 3.2 GREEN：依 design D2 在 `app/globals.css` 的 `@media print` 區塊末尾加入規則，並改同檔列印註解的兩處。驗收：3.1 為 6 passed；`app/globals.print.test.ts`、`app/globals.reduced-motion.test.ts` 與 `components/matchmaker/PrintSheet` 開頭的測試不改即綠；`git diff` 中既有的 `sheet`、`court`、`hide` 規則沒有變動；共同驗收（結果：app/globals、PrintSheet 與首頁共 9 檔 40 passed；既有列印規則未變動）
- [x] 3.3 REFACTOR：確認註解都在說明原因、沒有重複宣告；沒有壞味道就註記 skipped（結果：skipped）

## 4. E2E 與文件（C 組，只撰寫不執行）
Depends on: §3

- [x] 4.1 授權修改：`tests/e2e/specs/visual-export.spec.ts` 依 design D6 把範例路由由 `/` 改為 `/quiz` 並更新註解。驗收：`git diff` 只有該 test 的註解與一行 `goto`；測試名稱與斷言不變。commit `test:`（結果：只改一行註解與一行 `goto`）
- [x] 4.2 E2E 驗收（合併前 gate）：新增 helper `tests/e2e/helpers/guide-print.ts`（簽章見 design D7）、`tests/e2e/specs/guide-print.spec.ts`（2 個 test：「不捲動直接列印首頁時指南全部可見且不印導覽列」「列印首頁時深底改為白底深字且區塊不跨頁切斷」）與 `tests/e2e/i18n/guide-print.spec.ts`（1 個 test：「不捲動直接列印英文首頁時指南全部可見且不印導覽列」），內容依 test-plan「E2E 內容」（結果：未執行，由 5.4 驗收）
- [x] 4.3 驗收（指令）：`playwright test --list` 比 1.1 多 11 個、2 個檔；三個檔都沒有 `waitForTimeout`；除 test 名稱與註解外沒有中文字面量；tsc exit 0；ESLint 0 errors（結果：`--list` 1366 tests in 81 files，多 11 個、2 檔；沒有 `waitForTimeout`；tsc exit 0；ESLint 0 errors）
- [x] 4.4 文件：`CLAUDE.md`「架構總覽」的 `/` 一項末尾加「列印首頁時由 `app/globals.css` 的 `@media print` 以 `data-print="guide*"` 標記處理（段落強制可見、深底改白底深字、不跨頁切斷）；首頁新增卡片、深底區塊或裝飾時要加上對應標記，由 `page.print.test.tsx` 與 `globals.guide-print.test.tsx` 守住」。commit `docs:`（結果：只加一句）

## 5. 驗收（coordinator）
Depends on: §4

- [x] 5.1 驗收（指令）：`~/pickball-e2e-resume/accept.sh fix-guide-print-styles`（在複本跑 tsc、lint、單元測試、build、validate，腳本自行管理鎖）。tsc／core／hono／lint／test 皆為 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試比 1.1 多 2 個檔、9 個 it；build 為 0；validate 0 ERROR、0 WARNING（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 5.2 驗收（指令）：以 `git diff pre-develop...change/fix-guide-print-styles --stat` 確認改動恰為 proposal Impact 的檔案與本 change 文件；delta 的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 5.3 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由；有改程式碼就重跑 5.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 5.4 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate-copy.sh change/fix-guide-print-styles fix-guide-print-styles`，在複本以 `gate.sh` 分批跑全部 project（腳本自行管理鎖，執行前不得先持有）。`guide-print.spec.ts` 兩檔、`visual-export.spec.ts`、`home-motion.spec.ts`、`i18n/guide.spec.ts`、`i18n/matchmaker-data.spec.ts` 皆須通過；其他失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 5.5 preview：`~/pickball-e2e-resume/preview.sh start`（用 5.1 的建置），`/`、`/en`、`/quiz`、`/matchmaker` 皆 200；依 environment.md 的指令，以邊界 1cm 輸出中英首頁的 A4 與 Letter 共四份 PDF，四份都要逐頁確認：13 段都有內容、沒有導覽列與目錄列、深底為白底深字、球場圖為綠底且圖外文字可讀、卡片與表格列沒有切成兩半、章節與段落標題不落單（特別看品牌介紹與擊球術語兩段）。指令會列出少於 130 字元的頁，每一頁都要確認不是只剩標題；球場圖獨佔一頁、段落最後一兩行落到下一頁屬正常。螢幕上的首頁與變更前相同。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。輸出中英首頁 A4（16、18 頁）與 Letter（17、20 頁）；四份都逐頁目視，13 段都有內容、無導覽列、標題不落單、卡片與表格列未切斷。球場圖獨佔一頁，前一頁留白較多，列為後續可改善。）
- [x] 5.6 合併與封存：`~/pickball-e2e-resume/land.sh fix-guide-print-styles "首頁指南可以正常列印"`（標準輸入給 5.1～5.5 的結果 JSON），以 `--no-ff` 合併進 `pre-develop` 並封存，不 push；封存後 spec 的 ERROR、WARNING 不多於封存前，沒有重複標題，`pickleball-guide-page` 比封存前多 2 條 Requirement、12 個 Scenario；沒有要追加的術語。確認後執行 `~/pickball-e2e-resume/land.sh --finish fix-guide-print-styles`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 5.7 回報使用者：請在 iPhone Safari、Android Chrome 與桌面 Safari 各列印（或另存 PDF）一次首頁確認（design Open Questions 第 1 項）（結果：列入本次工作的最終回報）
