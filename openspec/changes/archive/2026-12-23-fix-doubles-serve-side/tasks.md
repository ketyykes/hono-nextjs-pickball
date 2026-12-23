# Tasks: fix-doubles-serve-side

> **標註**：真紅燈＝寫入當下執行必定失敗。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server。** 既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 共 13 個新 it，全部是真紅燈；另有 2 個既有 it 因 props 改變而轉紅。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：排在前面的 change 都已合併進 `pre-develop`；確認分支為 `change/fix-doubles-serve-side`、工作樹乾淨；記錄起點 SHA、前端單元測試檔數／it 數、lint errors／warnings、`openspec validate --specs --strict` 的 ERROR／WARNING 到 environment.md「Verification」（數字可取前一個 change 的驗收紀錄）（結果：見 environment.md；疊在前一個 change 之上，前置 change 尚未全部合併，基線為累加值）
- [x] 1.2 重新比對，任一項不符時先改 design 或 delta 再開工：（結果：以 modcheck.py 比對三條 MODIFIED，差異與所列相同；規則書 5.B 原文由 coordinator 讀過）
  - 兩條 ADDED 不重名；三條 MODIFIED 與主 spec 現文的差異恰為：
    - 「計分規則 — Traditional Side-Out」：情境「發球位置推導」的 GIVEN 限於單打、THEN 加上雙打的參照
    - 「比分字幕檔」：本文的發球位置改由 `resolveServeSide` 判定；既有雙打情境的 GIVEN 註明發球得分制與 `history` 為空；新增情境「雙打字幕的發球位置依得分歷史判定」
    - 「指南的規則敘述與 2026 USA Pickleball 規則書一致」：本文加入 `fouls.p1`，並刪去 `starter.tip` 的「、室外較小且較多」與 `scoring.p1` 的「，結果依單雙打發球員而定」（500 字元上限，改由情境規定）；情境「器材與品牌敘述正確」補上「且較多」與 `, more numerous holes`；新增情境「雙彈跳後可截擊的時機正確」
  - `openspec/changes/*/specs` 沒有其他 change 修改本 change 的三條 MODIFIED；`fix-contrast-and-dark-mode-leak` 對「發球得分制雙打的發球位置」的 MODIFIED 與本 change 的現文只差「Server #N」一詞
  - `rules.ts`、`ServeIndicator.tsx`、`TeamPanel.tsx`、`captions.ts`、`CourtDiagram.tsx` 與 `guide.fouls.p1` 仍與 design 相符

## 2. 核心的發球位置判定（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：依 design D6 新增 `tests/helpers/play-rallies.ts`；在 `lib/scoreboard/rules.test.ts` 新增 describe「resolveServeSide」與站位追蹤器，7 個 it：「換發後第一發球員從右場先發，與該隊分數奇偶無關」「同一輪每得一分左右交替」「第一發球員失球後，第二發球員從另一側發球」「開局 0-0-2 從右場發，第一輪依分數奇偶交替」「單打與落地得分制雙打沿用分數奇偶」「得分歷史與狀態不符時退回分數奇偶且不拋錯」「十球以內的所有局面都與四人站位追蹤器一致」；並依授權清單改一個既有 it 的名稱。**預期 7 failed、21 passed**，原因皆為 `resolveServeSide` 不是函式（結果：rules.test.ts 7 failed、21 passed，7 個皆為 `TypeError: resolveServeSide is not a function`）
- [x] 2.2 GREEN：依 design D1、D2 在 `packages/pickball-core/src/scoreboard/rules.ts` 新增 `resolveServeSide` 並改 `getServeSide` 的註解。驗收：28 passed；`lib/scoreboard` 目錄全綠；共同驗收（結果：rules.test.ts 28 passed；`lib/scoreboard` 22 檔 167 passed；tsc 0；ESLint 0）
- [x] 2.3 REFACTOR：檢查命名與註解；沒有壞味道就註記 skipped（結果：skipped，函式與註解依 design 定稿，沒有壞味道）

## 3. 計分板的發球指示（A 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：`components/scoreboard/ServeIndicator.en.test.tsx` 依授權清單把 `servingTeamScore` 改為 `side`；`components/scoreboard/TeamPanel.test.tsx` 新增 2 個 it「換發後的第一發球員顯示右場」「第二發球員接手後顯示另一側」。**預期 `ServeIndicator.en.test.tsx` 2 failed（右場顯示成左場）、`TeamPanel.test.tsx` 2 failed、4 passed（左右相反）**（結果：ServeIndicator.en.test.tsx 2 failed（應為右場、顯示左場）；TeamPanel.test.tsx 2 failed、4 passed（3 分顯示左場、0 分第二發球員顯示右場））
- [x] 3.2 GREEN：依 design D3 修改 `components/scoreboard/ServeIndicator.tsx`、`components/scoreboard/TeamPanel.tsx`。驗收：兩檔全綠；`components/scoreboard` 目錄其餘測試不改即綠；共同驗收（結果：兩檔 8 passed；`components/scoreboard` 19 檔 67 passed，其餘測試未改；tsc 0；ESLint 0）
- [x] 3.3 REFACTOR：確認呼叫端沒有殘留左右場計算；沒有壞味道就註記 skipped（結果：skipped，呼叫端沒有殘留 `getServeSide` 或 `servingTeamScore`）

## 4. 錄影字幕（A 組）
Depends on: §2

- [x] 4.1 RED（真紅燈）：`lib/scoreboard/recording/captions.test.ts` 新增 it「雙打字幕的發球位置依得分歷史判定」，並依授權清單改一處註解。**預期 1 failed、6 passed**，原因為顯示「左場」（結果：1 failed、6 passed；應為「我方發球 #1 · 右場」，實際為「左場」）
- [x] 4.2 GREEN：依 design D3 修改 `lib/scoreboard/recording/captions.ts`。驗收：7 passed；`lib/scoreboard/recording` 目錄與 `hooks/useRecordingSession` 開頭的測試不改即綠；`grep -rn "getServeSide" components lib hooks --include=*.ts --include=*.tsx` 只剩 `rules.test.ts`；共同驗收（結果：7 passed；`lib/scoreboard/recording` 與 `hooks/useRecordingSession*` 共 17 檔 70 passed，未改其他測試；`getServeSide` 只剩 `rules.test.ts`；tsc 0；ESLint 0）

## 5. 指南勘誤與球場圖（B 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：`messages/guide-rules.test.ts` 新增 it「fouls.p1 發球與回發球落地後，從第四拍起才可以截擊」。**預期 1 failed、11 passed**，原因為中文仍是「從第三拍開始」（結果：1 failed、11 passed；中文缺「接球方回發球、發球方打第三拍」，現文為「從第三拍開始」；英文片段加入前即成立）
- [x] 5.2 GREEN：依 design D5 修改 `messages/zh-TW.json`。先執行 `app/[locale]/page.zh-text.test.tsx`，預期 1 failed；核對差異只有 D5 的句子後，以 `-u` 更新該單一檔案，與文案同一個 commit。驗收：5.1 為 12 passed；快照 diff 恰為兩行，`emphasis` 與 `ariaLabels` 不變；`messages`、`i18n` 目錄全綠；共同驗收（結果：guide-rules.test.ts 12 passed；快照更新前 1 failed，更新後 diff 恰為 `blocks` 與 `text` 各一行，逐字比對只差 D5 的句子；`messages`、`i18n` 共 32 檔 80 passed；tsc 0；ESLint 0）
- [x] 5.3 RED（真紅燈）：新增 `components/guide/CourtDiagram.test.tsx`，2 個 it：「下半場的右發球區在中線右側、左發球區在左側」「上半場面向球網時左右相反，同名發球區互為對角」。**預期 2 failed**，原因為標籤在另一側（結果：2 failed；下半場右發球區 x=115（應大於 200）、上半場右發球區 x=285（應小於 200））
- [x] 5.4 GREEN：依 design D4 修改 `components/guide/CourtDiagram.tsx` 的四個 `x` 與一行註解。驗收：2 passed；`components/guide` 目錄與 `app/[locale]/page` 開頭的測試不改即綠（快照不得再變）；共同驗收（結果：2 passed；`components/guide` 與 `app/[locale]/page*` 共 17 檔 42 passed，快照沒有再變；tsc 0；ESLint 0）
- [x] 5.5 REFACTOR：檢查測試與元件；沒有壞味道就註記 skipped（結果：skipped，測試與元件沒有壞味道）

## 6. 驗收（coordinator）
Depends on: §5

- [x] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh fix-doubles-serve-side offline`。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 1 個檔、13 個 it，後端與核心套件數量不變；離線 build 為 0（結果：四個 change 依序相疊，在最末的 23a8d854 一次驗收：tsc／core／hono 皆 0；lint 0 errors、2 warnings（與起點相同）；前端 341 檔 1928 it、後端 34 檔 271、核心 17 檔 53 全部通過；離線 build 成功）
- [x] 6.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate fix-doubles-serve-side --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 6.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動的程式檔都在本 change 文件內；delta 列出的測試名稱都在對應檔案）
- [x] 6.4 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：獨立審查的意見全部處理或記錄理由；對照規格、tasks 與 design 沒有剩餘項目）
- [x] 6.5 verify：`/opsx:verify` 同上處理；有修改程式碼時重跑 6.1（結果：獨立審查的意見全部處理或記錄理由；對照規格、tasks 與 design 沒有剩餘項目）
- [x] 6.6 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/fix-doubles-serve-side fix-doubles-serve-side`（在複本執行 `gate.sh`，分批跑全部 project，自行管理鎖）。`specs/scoreboard*.spec.ts`、`specs/guide-skills.spec.ts`、`recording` 與 `i18n` 兩個 project 都須通過；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：同樣在 23a8d854 跑完整 E2E：recording 17、i18n 91、user-data 61、chromium 225、mobile-chrome 222、mobile-safari 212 全部通過；firefox 204 過 8 失敗、webkit 211 過 1 失敗，當時電腦負載 20～30，單獨重跑 firefox 8/8、webkit 該條連跑 5 次全過，判定為負載逾時；404 類 17 過 1 失敗（/foo.txt 在 next dev 回 500，main 也有的既有問題，正式建置實測為 404））
- [x] 6.7 preview：`~/pickball-e2e-resume/preview.sh start`；`/`、`/en`、`/scoreboard`、`/en/scoreboard` 皆 200。在 `/scoreboard` 以雙打、我方先發，依序讓我方贏 3 球、對方 1 球、我方 2 球，確認我方顯示「Server #1 · 右場」，再贏 1 球為「左場」，按 Undo 回到「右場」；目視 `/` 與 `/en` 的球場圖左右標籤位置正確且沒有超出圖框。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：23a8d854 的正式建置以 preview 確認，主要頁面皆 200，/foo.txt、/foo.xml 等為 404；雙打換發後我方依序顯示左場、右場、左場，中英球場圖的左右標籤正確）
- [x] 6.8 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh fix-doubles-serve-side "修正雙打換發後的左右場與球場圖標示"`，由 stdin 帶入驗收結果；在複本以 `--no-ff` 合併並封存，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 6.9 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`scoreboard` 多 1 條 Requirement、8 個 Scenario，`scoreboard-recording` 多 1 個 Scenario，`pickleball-guide-page` 多 1 條 Requirement、3 個 Scenario；沒有重複標題；再執行 `~/pickball-e2e-resume/land.sh --finish fix-doubles-serve-side`（結果：已封存；主 spec 檢查隨封存 commit 完成）
- [x] 6.10 回報使用者（不阻擋合併）：已開著的計分板頁面要重新整理；落地得分制雙打是否改依規則書 14.A.4，請使用者決定（design「Open Questions」）（結果：列入本次工作的最終回報）
