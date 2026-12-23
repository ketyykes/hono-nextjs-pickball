# Tasks: add-round-text-share

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 有型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、tsc exit 0、改動檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。重負載指令見 environment.md；驗收腳本自行管理鎖，執行前不得先持有。
> **範圍**：只動 proposal Impact 所列檔案。既有單元測試一律不改，轉紅時停下回報；E2E 只能依 design「授權修改的既有測試」修改。
> 本 change 共 4 個 RED task、17 個 it，全部是真紅燈；審查後另加 1 個 regression guard。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前面五個 change 都已合併進 `pre-develop` 並封存；確認分支為 `change/add-round-text-share`、工作樹乾淨；跑前端全套單元測試與全套 lint（重負載）、`pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」（結果：見 environment.md；疊在前一個 change 之上，基線為累加值）
- [x] 1.2 重新比對主 spec 現文與程式碼，任一項不符時先改 design 或 delta 再開工：（結果：三條 MODIFIED 只差預定修改的句子，兩條 ADDED 不重名；三個分享與網址的介面相符。改一處：分享進行中改用 `aria-disabled`，見 design D3）
  - 三條 MODIFIED 與 `visual-export` 主 spec 現文的差異只有本 change 要改的句子；兩條 ADDED 不重名
  - `lib/share/share-text.ts` 的 `shareText`、`browserShareDeps`、`ShareTextResult`，`lib/site-origin.ts` 的 `SITE_ORIGIN`，`i18n/seo.ts` 的 `absoluteUrlFor` 且 `PUBLIC_PATHS` 含 `/matchmaker`
  - `ExportActions.tsx`、`page.tsx`、`matchmakerExport` 與 design Context 相符；`CLIENT_NAMESPACES.matchmaker` 仍含 `matchmakerExport`

## 2. 分享文字（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/matchmaker/round-text.test.ts`，7 個 it：「雙打逐場一行列出場地與兩隊姓名，其後為休息名單與網址」「單打每隊只列一人，沒有人休息時不輸出休息行」「已完成場次附比分，計分中與未開打的場次不附」「場上球員已離開名單時以替代文字呈現，休息名單則略過」「姓名內的換行與連續空白合併為一個空白」「八個場地的雙打仍為一場一行，不以空格對齊」「文字不含強度與休息次數，也不修改輸入」。**預期整檔載入失敗：1 個檔案 failed、0 個 it 執行**（結果：1 個檔案 failed、0 個 it 執行，模組不存在）
- [x] 2.2 GREEN：依 design D1 新增 `lib/matchmaker/round-text.ts`。驗收：7 passed；共同驗收（結果：7 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：檢查命名與註解；沒有壞味道就註記 skipped（結果：skipped：沒有壞味道）

## 3. 文案與文字物件（A 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/matchmaker/round-text-labels.test.ts`，2 個 it：「中文分享文字的完整內容」「英文分享文字的完整內容不含中日韓字元」。**預期整檔載入失敗：1 個檔案 failed、0 個 it 執行**（結果：1 個檔案 failed、0 個 it 執行，模組不存在）
- [x] 3.2 GREEN：兩個翻譯檔加入 design「使用者可見文案」的 9 個 key；依 D2 新增 `components/matchmaker/round-text-labels.ts`。驗收：2 passed；`messages`、`i18n` 目錄與 `app/emojiFree.test.ts` 全綠；共同驗收（結果：2 passed；連同 messages、i18n、emojiFree 共 35 檔 96 passed；兩檔各加 9 個 key）
- [x] 3.3 REFACTOR：檢查與 `export-scene-text.ts` 的寫法是否一致；沒有壞味道就註記 skipped（結果：skipped：寫法一致）

## 4. 匯出區的分享按鈕（A 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `components/matchmaker/ExportActions.share.test.tsx`，6 個 it：「沒有回合時分享對戰文字停用並沿用既有說明，有回合時可點擊」「點擊當下以本輪文字開啟系統分享，進行中停用，取消後不顯示結果」「不支援系統分享時複製本輪文字並告知已複製」「分享與複製皆失敗時建議改用匯出 JPG」「本輪文字改變後不再顯示先前的複製結果」「英文語系的分享按鈕與結果訊息為英文」。**預期 6 failed**，原因皆為找不到按鈕（結果：6 failed，皆為找不到按鈕）
- [x] 4.2 GREEN：依 design D3 修改 `components/matchmaker/ExportActions.tsx`。驗收：6 passed；`ExportActions.test.tsx`、`ExportActions.en.test.tsx`、`ExportActions.zh.test.tsx` 不改即綠；共同驗收（結果：連同既有 3 檔共 19 passed，既有測試未改；分享中以 `aria-disabled` 標示）
- [x] 4.3 REFACTOR：確認元件上方註解已改為三顆按鈕、狀態都有必要；沒有壞味道就註記 skipped（結果：skipped：註解已改，兩個狀態都有用途）

## 5. 對戰頁接線（A 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `app/[locale]/matchmaker/page.round-text.test.tsx`，2 個 it：「對戰頁把目前回合與對戰分配網址交給系統分享」「英文對戰頁分享的文字附英文頁網址」。**預期 2 failed**，原因為按鈕停用、系統分享沒有被呼叫（結果：2 failed，皆為系統分享未被呼叫）
- [x] 5.2 GREEN：依 design D4 修改 `app/[locale]/matchmaker/page.tsx`，含 `NO_ROUND_FILE_NAME_PLACEHOLDER` 註解的「兩顆」改「三顆」。驗收：2 passed；`app/[locale]/matchmaker`、`components/matchmaker` 目錄全綠；共同驗收（結果：`app/[locale]/matchmaker` 9 檔 22 passed；tsc exit 0；ESLint 0 errors）
- [x] 5.3 REFACTOR：確認頁面沒有自行組字串或讀取 `window`；沒有壞味道就註記 skipped（結果：skipped：頁面只傳網址與翻譯）

## 6. E2E 與文件（B 組，只撰寫不執行）
Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：依 design「授權修改的既有測試」第 1 項與 test-plan「E2E 內容」第 1～4 項修改 `tests/e2e/specs/visual-export.spec.ts`（含兩處註解由兩個入口改為三個），新增 test「分享對戰文字把目前回合交給系統分享且不修改本機資料」「沒有系統分享時複製對戰文字並顯示已複製」。commit `test:`（結果：未執行，由 7.6 驗收）
- [x] 6.2 E2E 驗收（合併前 gate）：依同節第 2 項與「E2E 內容」第 5 項修改 `tests/e2e/i18n/matchmaker-data.spec.ts`，新增 test「英文語系分享的對戰文字為英文且附英文頁網址」。commit `test:`（結果：未執行，由 7.6 驗收）
- [x] 6.3 驗收（指令）：`--list` 比 1.1 多 11 個 test、檔案數不變；兩檔的 diff 沒有刪除或放寬既有斷言，新增內容沒有 `waitForTimeout`；tsc exit 0；ESLint 0 errors（結果：`--list` 1347 tests in 76 files，多 11 個；只刪改三行註解；tsc exit 0；ESLint 0 errors）
- [x] 6.4 文件：依 design「文件改動」修改 `CLAUDE.md`，只加一行。commit `docs:`（結果：只加一行）

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`~/pickball-e2e-resume/accept.sh add-round-text-share`（在複本跑 tsc、lint、三個 workspace 的單元測試、OpenNext build 與 validate）。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 4 個檔、18 個 it，後端與核心數量不變；build 為 0，`/[locale]/matchmaker` 仍為 ●（靜態預產）（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-round-text-share --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.3 驗收（指令）：`git diff pre-develop...change/add-round-text-share --stat` 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次；既有單元測試沒有改動（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 Final Code Review：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：warning 0、suggestion 3，全部採納，見 design）
- [x] 7.5 `/opsx:verify`：同上；有修改程式碼時重跑 7.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.6 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-round-text-share add-round-text-share`（在複本執行 `gate.sh`，分批跑全部 project，自行管理鎖）。`visual-export.spec.ts` 在五個瀏覽器、`i18n/matchmaker-data.spec.ts`、`matchmaker-local-mode.spec.ts` 皆須通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.7 preview：7.1 的 build 完成後 `~/pickball-e2e-resume/preview.sh start`，`/`、`/en`、`/matchmaker`、`/en/matchmaker` 皆 200；320 與 375 寬目視中英文按鈕列、已複製與失敗訊息不溢出；以 8 場地雙打、32 位場上球員與數位休息者複製文字，貼進約 260px 寬、保留換行的欄位，確認每場仍讀得出是哪一場、末行網址完整；結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。8 場地雙打、32 位上場與 2 位休息：貼進 260px 寬欄位後每場仍讀得出場地，末行網址完整；320 與 375 寬中英按鈕列與已複製訊息不溢出。失敗訊息未另外截圖，由單元測試涵蓋。）
- [x] 7.8 合併：`~/pickball-e2e-resume/land.sh add-round-text-share "對戰頁可把本輪對戰分享成純文字"`，由 stdin 帶入驗收結果；在複本以 `--no-ff` 合併進 `pre-develop` 並封存，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.9 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`visual-export` 主 spec 沒有重複標題，Requirement／Scenario 由 8／32 變為 10／49；design「新增翻譯用語」三列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」；再執行 `~/pickball-e2e-resume/land.sh --finish add-round-text-share`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.10 回報使用者，由人工確認、不阻擋合併：（結果：列入本次工作的最終回報）
  - iPhone 與 Android 真機的分享選單、傳到 LINE 後的換行與連結預覽
  - 桌面 Chrome 與 Safari 按下「分享對戰文字」後，分享面板能否把文字送到聊天軟體或複製；取消後本頁沒有直接複製的入口，不能時建議另開 change 加「複製」
