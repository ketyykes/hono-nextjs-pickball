# Tasks: save-large-recordings

> **commit**：RED `test:`、GREEN `fix:`、文件 `docs:`；繁體中文、不加 footer；只 `git add` 自己改的檔案。
> 以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：分支正確；起點記錄到 environment.md（結果：分支 `change/save-large-recordings`，起點 955576bd）

## 2. 存檔的判斷
Depends on: §1

- [x] 2.1 RED（真紅燈）：更新 `lib/scoreboard/recording/save-video.test.ts`（3 個新 it、3 個既有 it 改結果名稱）。**預期皆為斷言失敗**（結果：5 個斷言失敗的真紅燈（3 個新 it、2 個改結果名稱）；資料遺失的判斷後來改了兩次，各自重新看過紅燈）
- [x] 2.2 GREEN：修改 `lib/scoreboard/recording/save-video.ts`。驗收：該檔全綠（結果：6 個 it 全綠）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 3. 存檔畫面
Depends on: §2

- [x] 3.1 RED（真紅燈）：更新 `components/scoreboard/recording/RecordingPanel.test.tsx`（4 個新 it）與 `RecordingPanel.en.test.tsx`（1 個新 it）。**預期皆為斷言失敗**（結果：5 個真紅燈，皆為找不到文字或按鈕）
- [x] 3.2 GREEN：修改 `RecordingPanel.tsx` 與兩份翻譯檔。驗收：`components/scoreboard`、`lib/scoreboard`、`components/matchmaker`、`i18n` 全綠；`tsc` 0；ESLint 0（結果：相關單元測試全綠；tsc 0；ESLint 0）
- [x] 3.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped，沒有壞味道）

## 4. 瀏覽器驗證
Depends on: §3

- [x] 4.1 E2E：`tests/e2e/recording/scoreboard-recording.spec.ts` 加 2 個 test（實作後撰寫，不宣稱紅燈）；`recording` project 全過（結果：`recording` project 19 passed（於 86577aa7））
- [x] 4.2 目視：402×700、320×568、740×330、667×320，中英文，存檔前後（結果：四種尺寸、兩種語系以截圖確認；740×330 與 667×320 的五顆按鈕都在導覽列下方）
- [x] 4.3 WebKit 27.3 實測：以 `WKWebView` 測試程式操作本機頁面，194 MB 與 355 MB 都能存下完整檔案；網路 process 重啟後顯示無法存檔（結果：五種情境都符合設計：194 MB（一般）與 355 MB（私密瀏覽）完整存下、短影片分享成功、取消分享、資料遺失；另錄 6 秒真影片下載後可播放，有影像與聲音）

## 5. 文件與審查
Depends on: §4

- [x] 5.1 文件：`nextjs-pickball/CLAUDE.md` 的錄影段落補上大檔案的限制與存檔方式（結果：`nextjs-pickball/CLAUDE.md` 新增「存影片」一條）
- [x] 5.2 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：critical 1、warning 6、suggestion 5，全部處理，見 design「審查處置」）

- [x] 5.3 RED（真紅燈）：依審查結果更新 `session-store.test.ts`（3 個新 it）、`RecordingPanel.test.tsx`、`RecordingPanel.en.test.tsx`，新增 `build-save-video-deps.test.ts`（2 個 it）（結果：17 個失敗，為斷言失敗或函式尚不存在）
- [x] 5.4 GREEN：存檔結果移到 `session-store.ts` 的成果，影片以一般檔案型別下載（結果：相關單元測試全綠；tsc 0；ESLint 0）
- [x] 5.5 重跑 4.3 的 WebKit 27.3 實測，加上下載後才遺失、離開再回來、遺失後同一頁重錄（結果：七種情境都符合設計）

- [x] 5.6 RED／GREEN：依複查結果補 2 個新 it 與 3 處斷言，修正分享途中才遺失的情況（結果：3 個真紅燈後全綠）

## 6. 驗收、合併與封存（coordinator）
Depends on: §5

- [x] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh save-large-recordings offline`（結果：於 86577aa7：core／hono／tsc／lint／test／build 皆 0；前端 470 檔 2409、後端 34 檔 272、核心 17 檔 53 全部通過；validate 因既有長段落的 WARNING 回 1，0 ERROR）
- [x] 6.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate save-large-recordings --strict` 0 ERROR（結果：0 ERROR，2 個「本文過長」WARNING，理由見 design）
- [x] 6.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案、`nextjs-pickball/CLAUDE.md` 與本 change 文件（結果：與 proposal Impact 相符，另有 `nextjs-pickball/CLAUDE.md`）
- [x] 6.4 E2E gate：完整 E2E 全過（結果：1470 passed、42 skipped、0 failed。recording 19、i18n 185、user-data 65、chromium 244 於 86577aa7；firefox 231、webkit 231、mobile-chrome 241、mobile-safari 231、404 類 23 於 3b06f519，兩者只差文件；verify 補了 E2E 後，recording 19 於 d1aa464f 再次全過。首次執行因關機中斷，當時 firefox 有 1 個失敗（首頁目錄列），重跑通過）
- [x] 6.5 合併進 `pre-develop`，並把新用語追加到術語表；不 push（由使用者決定）（結果：使用者 2026-12-31 指示封存後合併並 teardown；以 --no-ff 合併到本機 pre-develop，未 push；新用語已追加到術語表）
- [x] 6.6 封存檢查：`openspec validate --specs --strict` 0 ERROR（結果：0 ERROR；WARNING 149，與封存前相同；標題無重複、原有標題無遺漏，前端 470 檔 2409 個單元測試全過）
