# Tasks: fix-contrast-and-dark-mode-leak

> **標註**：真紅燈＝寫入當下執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。
> **commit**：RED `test:`、GREEN `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **每個 commit 都必須** `pnpm -r exec tsc --noEmit` exit 0（helper 與 RED 測試同一個 commit，不匯入不存在的模組）。
> **共同驗收**（每個 GREEN）：該組測試全綠、tsc exit 0、改動檔案 ESLint 0 errors。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> **實作期間不執行 E2E、不啟動 dev server、不 build**，只允許 `playwright test --list`。
> **範圍**：只動 proposal Impact 所列檔案；既有測試只允許 design「授權修改的既有測試」，其他既有測試轉紅時停下回報。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：前五個 change（`add-next-step-and-live-share-entry`、`add-share-preview-and-search-metadata`、`add-daily-quiz-challenge`、`fix-doubles-serve-side`、`fix-mobile-blocked-controls`）已合併進 `pre-develop`；確認分支為 `change/fix-contrast-and-dark-mode-leak`、工作樹乾淨。前端單元測試檔數／it 數、lint 警告數取前一個 change 的驗收紀錄；另跑 `pnpm -r exec tsc --noEmit`、`playwright test --list`、`DO_NOT_TRACK=1 openspec validate --specs --strict`，數字與起點 SHA 填入 environment.md「Verification」
  - 結果：前置 change 尚未合併進 `pre-develop`，而是依序疊在本分支（起點 `19377554`）。實跑 tsc exit 0、`--list` 1292 tests in 71 files、與 environment.md 相同；specs 0 ERROR／150 WARNING（原記 147 是 `pre-develop` 主 spec 的數字，已重跑確認；本分支尚未含最近兩次封存，已更正 environment.md）；單元測試檔 333 個相符，it 數與 lint 沿用前一個 change 的紀錄，未重跑。工作樹除其他 change 未追蹤的提案目錄外乾淨
- [x] 1.2 同步 delta：以主 spec 現文重新比對 6 條 MODIFIED Requirement（`scoreboard` 4 條、`pickleball-guide-page` 與 `tour-experience` 各 1 條）。「發球得分制雙打的發球位置」在提案時取自 `fix-doubles-serve-side` 的草稿，若合併後的文字不同，改以現文為底、只套用「Server #」→「發球員 #」；另查 `fix-mobile-blocked-controls` 沒有改到同名 Requirement。重跑 validate
  - 結果：「發球得分制雙打的發球位置」以 `fix-doubles-serve-side` 的 delta 為現文，只差「Server #」→「發球員 #」；「首屏裝飾不攔截點擊」以 `pre-develop` 的主 spec 為現文；其餘 4 條以主 spec 比對，差異都是本 change 要改的句子。`fix-mobile-blocked-controls` 沒有同名 Requirement。delta 不需修改，validate --strict 通過
- [x] 1.3 重新核對現況，任一項不符先改 design 再開工：`globals.css` 沒有 `@custom-variant dark`；自己的元件只有 `QuestionCard`、`WrongAnswerReview`、健康檢查頁使用 `dark:`，`ClosingStage` 只在註解提到；`TeamPanel` 仍以 `text-lime-400` 表示發球方；含可操作元素的深色底區塊只有 design D3 六處，以 inline style 上色且含可操作元素的只有 `PlayerCard`（深色底 class 與 `style` 的 `background` 都要掃，含前五個 change 新增的元件）；全站的 `<Badge` 都沒有 `asChild` 或 `tabIndex`；`RollCallDialog` 的捲動容器仍沒有內距；`TeamPanel.test.tsx` 有「換發後的第一發球員顯示右場」「第二發球員接手後顯示另一側」
  - 結果：逐項相符：`dark:` 為 3 檔 7 行加 `ClosingStage` 註解；深色底與 inline style 掃描沒有新的可操作區塊（`TourProgressRail`、`CourtDiagram` 沒有可聚焦元素）；`<Badge` 都沒有 `asChild`／`tabIndex`；`RollCallDialog` 捲動容器沒有內距；`TeamPanel.test.tsx` 兩個 it 都在

## 2. 停用跟隨系統的深色樣式（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 helper `tests/helpers/compile-globals.ts`（簽章見 design D8）與 `app/globals.appearance.test.ts`，2 個 it：「dark 樣式只在有 .dark 時生效，不看系統設定」「components/ui 以外的元件不使用 dark 樣式」。**預期 2 failed**：前者因編成 `prefers-color-scheme`，後者列出 4 個檔案
  - 結果：實跑 2 failed（真紅燈）：`dark:bg-red-950` 編成 `@media (prefers-color-scheme: dark)`；清單列出健康檢查頁、`QuestionCard`、`WrongAnswerReview`、`ClosingStage` 4 檔
- [x] 2.2 GREEN：依 design D1 加入 `@custom-variant`，刪除 7 行 `dark:` class 與 `ClosingStage.tsx` 的註解，更新 `ClosingStage.test.tsx` 的註解（斷言不變）。驗收：2.1 為 2 passed；`components/quiz`、`components/tour/stages/ClosingStage` 開頭的測試為綠；共同驗收
  - 結果：2.1 為 2 passed；`app/globals`、`components/quiz`、`ClosingStage` 開頭共 17 檔 56 passed；tsc exit 0、ESLint 0 errors。刪除 7 行內的 15 個 `dark:` class
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped
  - 結果：skipped，沒有壞味道

## 3. 鍵盤焦點框（A 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 helper `tests/helpers/theme-colors.ts`；`app/globals.appearance.test.ts` 加 3 個 it：「焦點框顏色不透明且對淺色底至少 3:1」「鍵盤焦點的預設外框為 2px 實線」「深色底區塊的焦點框為白色」；新增 `components/ui/focus-ring.test.tsx` 1 個 it：「共用控制項的焦點框都是不透明的同一個顏色」；新增 `components/layout/focus-on-dark.test.tsx` 2 個 it：「首屏、結語與互動體驗使用白色焦點框」「導覽列與目錄列只在首屏範圍內使用白色焦點框」；新增 `components/matchmaker/focus-visibility.test.tsx` 2 個 it：「參賽者卡片按鈕的焦點框與卡片底色之間有白色間隔」「貼上接龍對話框的捲動區保留焦點框的空間」。**預期四檔合計 8 failed／2 passed**（2 passed 為 2.1 的兩個）
  - 結果：四檔合計 8 failed／2 passed，與預期相同。原因：`--ring` 對白 2.63:1；沒有 `:focus-visible`、`.focus-on-dark` 規則；按鈕為 `ring-ring/50`；首屏、導覽列沒有 `focus-on-dark`；卡片按鈕沒有間隔；接龍捲動容器沒有內距
- [x] 3.2 GREEN：依 design D2、D3 修改。驗收：3.1 為 10 passed；`components/ui`、`components/layout`、`components/guide`、`components/tour`、`components/matchmaker` 目錄的測試不改即綠；`components/ui/` 的 diff 只有光環相關 class，`badge.tsx` 沒有變動；共同驗收
  - 結果：3.1 為 10 passed；五個目錄加 `app/globals` 開頭共 86 檔 434 passed，既有測試沒有修改；`components/ui/` 只動光環 class，`badge.tsx` 沒有變動；tsc exit 0、ESLint 0 errors。`navItemStyles`、`TourSkipButton`、`TocBar` 另加說明原因的註解
- [x] 3.3 REFACTOR：沒有壞味道就註記 skipped
  - 結果：skipped，沒有壞味道

## 4. 首屏、標題與指南小字（B 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：`app/globals.appearance.test.ts` 加 2 個 it：「h1 到 h3 的標題平衡斷行」「向下箭頭的動畫只移動垂直位置」；`components/guide/Hero.test.tsx` 加 2 個 it：「寬度小於 375px 時不顯示浮球」「首屏內容下方保留向下箭頭的空間」；新增 `components/guide/shared/label-contrast.test.tsx` 1 個 it：「橘色小字標籤對底色至少 4.5:1，色邊維持原色」。**預期 5 failed**，既有的 it 全部 passed
  - 結果：三檔合計 5 failed／9 passed，與預期相同。原因：沒有 `h1, h2, h3` 規則；`bounceDown` 含 `translateX(-50%)`；偏移層沒有 `pb-20`；浮球沒有 `max-[375px]:hidden`；段落標籤 2.89:1
- [x] 4.2 GREEN：依 design D6、D7 修改。驗收：4.1 全綠；`components/guide` 目錄、`app/[locale]/page` 開頭（中文快照不得用 `-u`）、`app/globals` 開頭的測試不改即綠；共同驗收
  - 結果：4.1 全綠；`components/guide`、`app/[locale]/page`、`app/globals`、`app/emojiFree` 開頭共 22 檔 65 passed，中文快照沒有更新；tsc exit 0、ESLint 0 errors
- [x] 4.3 REFACTOR：沒有壞味道就註記 skipped
  - 結果：skipped，沒有壞味道

## 5. 計分板（B 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `components/scoreboard/TeamPanel.contrast.test.tsx` 3 個 it：「發球方與非發球方的分數都是深色字」「發球方面板以底色與不佔版面的外框標示」「名稱行與發球指示的文字對面板底色至少 4.5:1」。**預期 3 failed**
  - 結果：實跑 3 failed，與預期相同：發球方分數為 `#9ae600` 而非深色；沒有 `data-serving`；「11 分制」帶 `opacity-70`
- [x] 5.2 GREEN：依 design D4 修改 `TeamPanel.tsx`。驗收：5.1 為 3 passed；`components/scoreboard/TeamPanel` 開頭的既有測試不改即綠；共同驗收
  - 結果：5.1 為 3 passed；`TeamPanel` 開頭 4 檔 18 passed，既有測試沒有修改；tsc exit 0、ESLint 0 errors
- [x] 5.3 RED（真紅燈）：`ActionBar.en.test.tsx` 新增「撤銷與重置按鈕的名稱以可見文字開頭」；依 design「授權修改的既有測試」改 `ActionBar.en.test.tsx`、`ServeIndicator.en.test.tsx`、`TeamPanel.test.tsx` 的中文字面量。**預期三檔合計 6 failed**：新增 1 個，既有 5 個（「中文語系的動作列與重置確認對話框與變更前逐字相同」「中文語系的發球指示與變更前逐字相同」「發球得分制雙打的發球指示仍顯示發球員編號」「換發後的第一發球員顯示右場」「第二發球員接手後顯示另一側」）；「落地得分制雙打的發球指示不顯示發球員編號」為 regression guard，改完仍為綠
  - 結果：三檔合計 6 failed／5 passed，失敗的就是所列 6 個（畫面仍為「Undo」與「Server #」）；「落地得分制雙打的發球指示不顯示發球員編號」改完仍為綠（regression guard）
- [x] 5.4 GREEN：依 design D5 修改 `messages/zh-TW.json` 兩個 key 與 `ServeIndicator.tsx` 的註解。驗收：5.3 全綠；`components/scoreboard`、`i18n`、`messages` 目錄的測試為綠；`en.json` 沒有變動；共同驗收
  - 結果：5.3 全綠；`components/scoreboard`、`i18n`、`messages` 共 54 檔 153 passed；`en.json` 沒有變動；tsc exit 0、ESLint 0 errors
- [x] 5.5 REFACTOR：沒有壞味道就註記 skipped
  - 結果：skipped，沒有壞味道

## 6. E2E 與文件（C 組，只撰寫不執行）
Depends on: §5

- [x] 6.1 授權修改：`tests/e2e/specs/scoreboard.spec.ts` 的 4 處 `text-lime-400` 斷言依 design 改為檢查 `[data-serving]`，並更新註解。驗收：`git diff` 只有「落地得分制下接發方贏球直接得分並取得發球權」「重新整理後保留落地得分制」兩個 test；全檔不再有 `text-lime-400`。commit `test:`
  - 結果：只動兩個 test 與它們共用的新函式 `expectServingPanel`；原本由 class 斷言順帶確認的「我方分數存在」改為 `toBeVisible`，其他斷言不動；全檔沒有 `text-lime-400`
- [x] 6.2 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/appearance.spec.ts` 4 個 test：「系統為深色模式時測驗、計分板與資料頁的顏色和淺色模式相同」「鍵盤焦點框在淺色底與深色底都清楚可見」「首屏向下箭頭水平置中且不與按鈕重疊」「寬度小於 375px 時首屏不顯示浮球」，內容依 test-plan「E2E 內容」
  - 結果：4 個 test 已撰寫，尚未執行（合併前 gate）；等待方式與外框寬度容差的細節已同步到 test-plan
- [x] 6.3 驗收（指令）：`playwright test --list` 比 1.1 多 20 個、1 個檔；沒有 `waitForTimeout`；除 test 名稱與註解外沒有中文字面量；tsc exit 0；ESLint 0 errors
  - 結果：`--list` 為 1312 tests in 72 files（1292＋20、71＋1）；沒有 `waitForTimeout`；沒有中文字面量；tsc exit 0、ESLint 0 errors
- [x] 6.4 文件：`CLAUDE.md`「專案規範提醒」末尾加一條「外觀：全站只有淺色外觀，`app/globals.css` 以 `@custom-variant dark` 停用跟隨系統的 `dark:` 樣式，`components/ui/` 以外的元件不要寫 `dark:`。鍵盤焦點框顏色取自 `--ring`，不要加透明度；新增深色底（含 inline style 上色）且含可操作元素的區塊時加上 `focus-on-dark`，焦點框才會改為白色；底色由使用者自選時改在按鈕加白色間隔，寫法見 `components/matchmaker/PlayerCard.tsx`」。commit `docs:`
  - 結果：已加在「專案規範提醒」末尾

- [x] 6.5 審查修正（RED → GREEN）：對話框關閉鈕、揭曉後的測驗選項、分享進行中的按鈕、對戰分配分頁列與比較表的焦點框；「不使用 dark 樣式」的掃描納入 `.ts`
  - 結果：實跑 4＋1 failed，實作後相關測試全綠；共新增 2 檔 5 個 it；tsc exit 0、ESLint 0 errors

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 驗收（指令）：`~/pickball-e2e-resume/accept.sh fix-contrast-and-dark-mode-leak offline`（在複本跑 tsc、lint、單元測試、離線 build、validate，腳本自行管理鎖）。tsc／core／hono／lint／test 皆為 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試比 1.1 多 6 個檔、19 個 it；build 為 0；validate 0 ERROR、0 WARNING（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；lint 0 errors、2 warnings（與起點相同）；前端 341 檔 1928 it、後端 34 檔 271、核心 17 檔 53 全部通過；離線 build 成功）
- [x] 7.2 驗收（指令）：以 `git diff pre-develop...change/fix-contrast-and-dark-mode-leak --stat` 確認改動恰為 proposal Impact 的檔案與本 change 文件；delta 的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動的程式檔都在本 change 文件內；delta 列出的測試名稱都在對應檔案）
- [x] 7.3 Final Code Review 與 `/opsx:verify`：critical、warning、suggestion 全部處理或在 design 記錄不處理的理由；有改程式碼就重跑 7.1（結果：獨立審查的意見全部處理或記錄理由；對照規格、tasks 與 design 沒有剩餘項目）
- [x] 7.4 E2E gate：coordinator 執行 `~/pickball-e2e-resume/gate-copy.sh change/fix-contrast-and-dark-mode-leak fix-contrast-and-dark-mode-leak`，在複本以 `gate.sh` 分批跑全部 project（腳本自行管理鎖，執行前不得先持有）。`appearance`、`scoreboard`、`scoreboard-binding`、`home-motion`、`tour`、`navbar-rwd`、`quiz-feedback`、`next-step`、`daily-quiz`、`dialog-small-viewport`、`i18n/scoreboard`、`i18n/tour`、`i18n/guide` 皆須通過；其他失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：同樣在 23a8d854 跑完整 E2E：recording 17、i18n 91、user-data 61、chromium 225、mobile-chrome 222、mobile-safari 212 全部通過；firefox 204 過 8 失敗、webkit 211 過 1 失敗，當時電腦負載 20～30，單獨重跑 firefox 8/8、webkit 該條連跑 5 次全過，判定為負載逾時；404 類 17 過 1 失敗（/foo.txt 在 next dev 回 500，main 也有的既有問題，正式建置實測為 404））
- [x] 7.5 preview：`~/pickball-e2e-resume/preview.sh start`（用 7.1 的建置），`/`、`/en`、`/scoreboard`、`/quiz`、`/tour` 皆 200。截圖逐張確認：計分板一般與專注模式的直向 390×664、橫向 844×390（外框四邊完整、不壓到文字，換發後位置不變）；首屏 320、375、1280 寬（箭頭置中、標題不被球遮住）；系統深色模式下的測驗作答結果與計分板；新增參賽者與重置確認對話框的標題斷行；參賽者頁以鍵盤移到卡片的三顆按鈕、貼上接龍對話框的輸入框與預覽 checkbox（焦點框完整、看得清楚）。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：23a8d854 的正式建置以 preview 確認，主要頁面皆 200，/foo.txt、/foo.xml 等為 404；計分板直向與橫向、首屏 320 與 375 寬、對話框標題斷行皆正常）
- [x] 7.6 合併與封存：`~/pickball-e2e-resume/land.sh fix-contrast-and-dark-mode-leak "提高計分板對比並固定淺色外觀"`（標準輸入給 7.1～7.5 的結果 JSON），以 `--no-ff` 合併進 `pre-develop` 並封存，不 push；封存後 spec 的 ERROR、WARNING 不多於封存前，沒有重複標題，新增 `site-appearance`（3 條 Requirement）、`scoreboard` 與 `pickleball-guide-page` 各多 2 條，`site-appearance` 的 Purpose 不是範本文字。確認後執行 `~/pickball-e2e-resume/land.sh --finish fix-contrast-and-dark-mode-leak`，並把 design「新增翻譯用語」追加到術語表（結果：以 --no-ff 合併並封存到本機 pre-develop，未 push）
- [x] 7.7 回報使用者：請在球場以手機看一次發球方標示是否夠明顯（design Open Questions 第 1 項）；落地得分制雙打左右場與規則書 14.A.4 的差異待決定（第 2 項）（結果：列入本次工作的最終回報）
