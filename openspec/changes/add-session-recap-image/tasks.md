# Tasks: add-session-recap-image

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：RED commit 有型別錯誤，主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> **重負載**：全套單元測試、全套 lint、build（含 preview 的 build）一律先取得 `/tmp/heavy-lock.sh`，再經 `heavy.py` 執行，成功或失敗都要 release；指令見 environment.md。`gate.sh` 自行管理鎖，執行前不得先持有。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案。本 change 不修改任何既有測試；既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前面六個 change 都已合併進 `pre-develop` 並封存；確認分支為 `change/add-session-recap-image`、工作樹乾淨；依檔頭「重負載」跑前端全套單元測試與全套 lint，另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`openspec validate --specs --strict`；數字與起點 SHA 填入 environment.md「Verification」（結果：見 environment.md；疊在前一個 change 之上，前置 change 尚未全部合併，基線為累加值）
- [x] 1.2 重新比對主 spec 現文與程式碼：（結果：三項皆與 design 相符，不需修改；`playwright test --list` 為 1312 tests in 72 files。前置 change 的影響：字型改為自帶、body 字型清單仍以 `local("Arial")` 為後備，D3 不變；對話框基底的高度上限改為 `calc(100dvh-2rem)`，D5 的 `max-h-[90dvh]` 由 `dialog.layout.test.tsx` 確認會覆寫；焦點框改為 2px 加 2px 間距，D5 捲動容器的 4px 內距剛好足夠）
  - `match-history` 主 spec 沒有與「歷史頁提供今日戰報入口」同名或衝突的 Requirement，也沒有名為 `session-recap` 的 capability（本 change 只有 ADDED，沒有要合併的舊文字）
  - `lib/site-origin.ts` 匯出 `SITE_ORIGIN`；`saveVideo`、`SaveVideoDeps`、`RecordingPanel` 內的 `buildSaveVideoDeps`、`downloadBlob` 與 design Context 相符
  - `HistoryView`、`RemoteHistoryView`「有紀錄」分支的結構，以及 `CLIENT_NAMESPACES.matchmaker` 仍含 `matchmakerHistory`、`ui`
  - 任一項不符時先改 design 再開工

## 2. 統計與版面（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/matchmaker/session-recap.test.ts`，6 個 it：「統計總場次、上場人數與總得分，且結果與傳入順序無關」「最接近的一場取分差最小者，同分差取總分較高者，再相同取較晚者」「最長連勝以平手與落敗中斷，未滿 5 場的球員不列入」「出場最多與最常搭檔列出所有並列者，最高只有 1 次時不列」「同一人當天改名時採最後一場的姓名，結果不含強度分數」「檔名日期採裝置時區」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，`Failed to resolve import "./session-recap"`）
- [x] 2.2 GREEN：依 design D1 新增 `lib/matchmaker/session-recap.ts`。驗收：6 passed；tsc exit 0；ESLint 0 errors（結果：6 passed；tsc exit 0；ESLint 0 errors、0 warnings；程式碼與 design D1 逐字相同）
- [x] 2.3 REFACTOR：檢查命名與註解；期望值不得為遷就實作而改（結果：skipped：沒有壞味道；期望值未改）
- [x] 2.4 RED（真紅燈）：新增 `lib/matchmaker/recap-scene.test.ts`，5 個 it：「依序排出站名、標題、日期、總計與各項目，頁尾為網址」「只有一場時標示為本場比分，沒有結果的項目不佔版面」「過長姓名截斷加刪節號，文字不超出畫布也不互相重疊」「並列超過兩人時只寫並列數量」「隱藏姓名時同一人編號相同且文字不含任何原姓名」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，`Failed to resolve import "./recap-scene"`）
- [x] 2.5 GREEN：依 design D2 新增 `lib/matchmaker/recap-scene.ts`。驗收：5 passed；tsc exit 0；ESLint 0 errors（結果：5 passed；tsc exit 0；ESLint 0 errors、0 warnings；程式碼與 design D2 逐字相同。首跑 2 failed／3 passed：本測試自訂的固定值（姓名、日期、並列文字）在「字數 × 字級」的假量測下過寬，只縮短固定值，規則、尺寸與五場範例的期望值未改）
- [x] 2.6 REFACTOR：檢查版面常數是否都有用到、沒有散落的數字需要命名（結果：skipped：版面常數都有用到（ESLint 無未使用警告），卡片內的列位置各只用一次）

## 3. 文案、文字物件與繪製（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/matchmaker/recap-text.test.ts`，2 個 it：「中文戰報文字依翻譯檔組成」「英文戰報文字不含中日韓字元」。**預期整檔載入失敗**（結果：1 failed suite、0 個 it，`Failed to resolve import "./recap-text"`）
- [x] 3.2 GREEN：兩個翻譯檔加入 design「使用者可見文案」的 24 個 `matchmakerHistory.recap` key；依 D4 新增 `components/matchmaker/recap-text.ts`。驗收：2 passed；`messages`、`i18n`、`app/emojiFree.test.ts` 全綠；tsc exit 0；ESLint 0 errors（結果：2 passed；連同 messages、i18n、app/emojiFree.test.ts 共 34 檔 89 passed；tsc exit 0；ESLint 0 errors、0 warnings；兩檔各加 24 個 key，與 design 文案表逐字相同）
- [x] 3.3 例外層（不宣稱紅燈）：依 design D3 新增 `lib/matchmaker/recap-canvas.ts`，由 6.1、6.2 的 E2E 驗收。驗收：tsc exit 0；ESLint 0 errors；檔內沒有內容或版面判斷；`document.fonts.load` 之後有等待 `document.fonts.ready`。commit `feat:`（結果：例外層，未宣稱紅燈，瀏覽器實際繪製尚未執行；tsc exit 0；ESLint 0 errors、0 warnings；檔內只有「無 2D context」「編碼失敗」兩個錯誤分支，沒有內容或版面判斷；`document.fonts.load` 之後等待 `document.fonts.ready`）
- [x] 3.4 REFACTOR：檢查 `recap-text.ts` 與 `export-scene-text.ts` 的寫法是否一致（結果：skipped：兩檔都以翻譯函式組出 lib 層的文字物件，寫法一致）

## 4. 戰報視窗（C 組）
Depends on: §3

- [x] 4.1 REFACTOR（先整理再加功能）：依 design D6 把 `buildSaveVideoDeps` 連同 iPhone 手勢註解搬到 `components/scoreboard/recording/build-save-video-deps.ts`，`RecordingPanel.tsx` 改為匯入並移除不再使用的匯入。驗收：`components/scoreboard/recording`、`lib/scoreboard/recording` 的既有測試不改即綠；tsc exit 0。commit `refactor:`（結果：既有測試未改，18 檔 76 passed；tsc exit 0；ESLint 0 errors、0 warnings；`RecordingPanel.tsx` 只移除函式並換匯入）
- [x] 4.2 RED（真紅燈）：新增 `components/matchmaker/SessionRecapDialog.test.tsx`，7 個 it：「開啟後產生預覽並提示圖片包含球員姓名」「勾選隱藏姓名後收起舊圖並重新產圖，完成前不能分享」「較晚完成的舊圖不會取代隱藏姓名的圖」「產圖失敗時顯示說明且不能分享」「關閉後釋放預覽圖，重新開啟時恢復顯示姓名」「支援分享檔案時在點擊當下開啟系統分享，取消時不下載」「不支援分享檔案時下載圖片」；新增 `SessionRecapDialog.en.test.tsx`，1 個 it：「英文語系的戰報視窗文字皆為英文」。**預期兩檔皆整檔載入失敗**（結果：2 failed suites、0 個 it，皆為 `Failed to resolve import "./SessionRecapDialog"`）
- [x] 4.3 GREEN：依 design D5 新增 `components/matchmaker/SessionRecapDialog.tsx`。驗收：7＋1 passed；tsc exit 0；ESLint 0 errors、0 warnings（結果：7＋1 passed；tsc exit 0；ESLint 0 errors、0 warnings；元件與 design D5 逐字相同。測試檔的兩個 spy 型別改用 `MockInstance`（原寫法 tsc 報 TS2344），斷言未改）
- [x] 4.4 REFACTOR：檢查狀態是否都有必要、effect 的清除是否涵蓋切換與關閉（結果：skipped：三個狀態各有用途；effect 清除同時涵蓋切換與關閉，由「較晚完成的舊圖」與「關閉後釋放」兩個 it 守住）

## 5. 歷史頁入口（C 組）
Depends on: §4

- [x] 5.1 RED：新增 `components/matchmaker/HistoryView.recap.test.tsx`，2 個 it：「今日有紀錄時在篩選器之後提供製作今日戰報，其他區間不提供」（真紅燈）「今日沒有紀錄時不提供製作今日戰報」（regression guard）；新增 `RemoteHistoryView.recap.test.tsx`，1 個 it：「雲端今日紀錄載入完成後提供製作今日戰報，載入中與其他區間不提供」（真紅燈）。**預期合計 2 failed／1 passed**，原因為找不到按鈕（結果：合計 2 failed／1 passed；兩個失敗皆為找不到名為「製作今日戰報」的按鈕，通過的一個為 regression guard（加入即綠）；此時 tsc exit 0）
- [x] 5.2 GREEN：依 design D7 修改 `HistoryView.tsx`、`RemoteHistoryView.tsx`。驗收：3 passed；`components/matchmaker` 全綠且既有測試不改；tsc exit 0；ESLint 0 errors（結果：3 passed；`components/matchmaker` 57 檔 302 passed，既有測試未改；tsc exit 0；ESLint 0 errors、0 warnings）
- [x] 5.3 REFACTOR：確認兩檔各只多一個判斷，沒有另外抽元件的必要（結果：skipped：兩檔各只多一個區間判斷，不需另抽元件）

## 6. E2E 與文件（D 組）
Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/session-recap.spec.ts`，2 個 test：「今日戰報可預覽、隱藏姓名並下載 PNG，過程不寫入也不送出資料」「支援分享檔案時把戰報圖片交給系統分享」，內容依 test-plan「E2E 內容」。不執行；驗收：`--list` 比 1.1 多 10 個 test、1 個檔；tsc exit 0；ESLint 0 errors（結果：未執行；`--list` 本檔 10 個 test（五個瀏覽器各 2 個）、1 個檔；tsc exit 0；ESLint 0 errors、0 warnings）
- [x] 6.2 E2E 驗收（合併前 gate）：新增 `tests/e2e/i18n/session-recap.spec.ts`，1 個 test：「英文戰報圖片文字為英文且不超出畫布，手機寬度不溢出」。不執行；驗收：`--list` 比 1.1 共多 11 個 test、2 個檔；tsc exit 0；ESLint 0 errors（結果：未執行；`--list` 由 1312 tests in 72 files 變為 1323 tests in 74 files（共多 11 個 test、2 個檔）；tsc exit 0；ESLint 0 errors、0 warnings。入口按鈕高度在開啟視窗前量，因為視窗開啟後背景為 aria-hidden）
- [x] 6.3 文件：依 design D8 修改 `CLAUDE.md` 四處；「瀏覽器 I/O 擺放慣例」不再寫「唯一例外」。commit `docs:`（結果：四處已改；`lib/matchmaker` 不再寫「唯一例外」）

## 6A. 獨立審查意見（design D10）

- [x] 6A.1 RED／GREEN（W1）：分享期間改用 `aria-disabled`（結果：2 failed／6 passed → 9 passed，含英文檔）
- [x] 6A.2 RED（W2、S1～S4）：新增與調整測試（結果：4 failed、`wait-at-most.test.ts` 整檔載入失敗；原因依序為姓名平分、沒有常駐狀態列、沒有預覽框、模組不存在）
- [x] 6A.3 GREEN（W2、S1～S4）：依 D10 修改（結果：`lib/matchmaker`、`components/matchmaker`、`i18n`、`messages` 等 135 檔 904 passed；tsc exit 0；ESLint 0 errors、0 warnings）

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；全套 lint（重負載）的 errors 與 warnings 不多於 1.1（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 驗收（指令）：前端全套單元測試（重負載）全綠，比 1.1 多 8 個檔、29 個 it；後端與核心未改動，不重跑（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.3 驗收（指令）：`git diff pre-develop --stat` 恰為 proposal Impact 的檔案與本 change 文件，沒有修改既有測試檔；delta 的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 驗收（指令）：確認 :3005／:8787 無 listener、清 `.next` 後 `pnpm --filter ./nextjs-pickball build`（重負載）exit 0，`/[locale]/matchmaker/history` 仍為 ●（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate add-session-recap-image --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.6 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.7 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate.sh add-session-recap-image` 分批跑全部 project（腳本自行管理雙鎖）；`specs/session-recap.spec.ts` 在五個瀏覽器皆通過，既有歷史、錄影、匯出的 spec 通過。失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.8 preview：清 `.next` 後依 environment.md 先 build（重負載）、釋放鎖再啟動 preview server，`/`、`/en`、`/matchmaker/history`、`/en/matchmaker/history` 皆 200；種入五場範例，目視中英文、顯示與隱藏姓名、一場與五場的圖片，以及 375 寬的視窗：字型正確、文字不重疊、按鈕完整可見；結束後停止自己啟動的程序並清 `.next`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。種入 1 場與 5 場，目視中英文、顯示與隱藏姓名共 6 張圖片與 375 寬視窗：字型正確、長姓名截斷、文字不重疊、按鈕可見。）
- [x] 7.9 合併：以 `--no-ff` 合併進 `pre-develop`，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.10 封存：`openspec archive add-session-recap-image`；`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`session-recap`、`match-history` 主 spec 以 root `CLAUDE.md` 的 python 計數法回報「無重複」；design「新增翻譯用語」五列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.11 回報使用者：iPhone、Android 真機的系統分享與傳到 LINE 後的清晰度、Android 圖片上的中文字型是否一致，待確認（結果：列入本次工作的最終回報）
