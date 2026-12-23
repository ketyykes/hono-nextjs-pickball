# Proposal: fix-doubles-serve-side

## Why

發球得分制雙打換發後，計分板、錄影字幕常常顯示錯的左右場：核心 `getServeSide` 只看發球方分數的奇偶，那是單打的規則。首頁球場圖的左右發球區也標反了，中文指南又把可以截擊的時機早寫了一拍。規則工具給錯答案，會讓分享出去的內容失去可信度；後面規劃的報分練習與輪轉互動也要用同一套判斷，所以先修。

依據為 2026 USA Pickleball Official Rulebook（<https://usapickleball.org/docs/rules/USAP-Official-Rulebook.pdf>），條號與原文：

| 條號 | 原文 | 現況 |
|---|---|---|
| 5.A.1（單打） | "When the server's score is zero or even, the serve must be made from the right serving area" | 正確，但程式也套用到雙打 |
| 5.B.2（雙打） | "After each side out, service begins with the player correctly positioned on the right side according to the team's score." | 換發當下為奇數分時顯示左場 |
| 5.B.5、5.B.6 | "alternating between right and left serving areas after each point is won, until the serving team loses a rally" | 換第二發球員時沒有換邊 |
| 圖 3-1 | 近端半場：Left Service Court 在左、Right Service Court 在右 | 首頁球場圖四個標籤左右相反 |
| 10.A | "The serve and the return of serve must each bounce before being returned." | 第三拍也必須等球落地，指南卻寫「從第三拍開始」可以截擊 |

影響範圍：以四人站位追蹤器窮舉 10 球以內的所有局面（4,094 種，含兩種先發方），現行判定有 2,206 種（54%）不符，改用新判定後 0 種。這是把每種局面視為等機率的窮舉，不是實際使用資料。

## What Changes

- **核心新增 `resolveServeSide(state)`**：發球得分制雙打由得分歷史推出發球方本次取得發球權後得了幾分，再判定左右場。單打與落地得分制的結果不變。不新增儲存欄位，舊的本機與雲端紀錄直接適用。
- **計分板發球指示與錄影字幕改用同一個函式**，兩處結果一致。
- **首頁球場圖**：四個發球區標籤左右對調。
- **中文 `guide.fouls.p1`**：改為「從第四拍開始」，並註明前兩拍回球是哪兩拍。英文版原本就正確，不改。

不做：

- **不改落地得分制雙打的左右場**。使用者 2026-12-08 已裁決照分數奇偶（`docs/scoring-mode-runbook-c1-c3.md` 第 25 行）。規則書 14.A.4 的寫法不同，列在 design「Open Questions」，待使用者決定。
- 不顯示是哪一位球員發球；不改計分、換發、勝負判定；不重做已存檔的錄影字幕。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard`：ADDED「發球得分制雙打的發球位置」；MODIFIED「計分規則 — Traditional Side-Out」（情境「發球位置推導」限於單打）
- `scoreboard-recording`：MODIFIED「比分字幕檔」（發球位置改由 `resolveServeSide` 判定）
- `pickleball-guide-page`：ADDED「球場示意圖的左右發球區」；MODIFIED「指南的規則敘述與 2026 USA Pickleball 規則書一致」（加入 `fouls.p1`）。這條本文原有 498 字元，為維持 500 字元上限，`starter.tip` 的「室外較小且較多」與 `scoring.p1` 的「結果依單雙打發球員而定」改由同一條的情境「器材與品牌敘述正確」「計分敘述正確」規定，要求不變、既有測試不改

**與其他未封存 change 的關係**：已比對 `openspec/changes/` 現有的 delta（含排在後面的 `add-session-recap-image`、`add-player-type-quiz`、`add-round-text-share`、`add-roll-call-to-empty-stage`、`fix-guide-print-styles`），沒有一條 MODIFIED 與本 change 的三條相同。排在後面的 `fix-contrast-and-dark-mode-leak` 會 MODIFIED 本 change 新增的「發球得分制雙打的發球位置」，只把計分板情境的「Server #N」改為「發球員 #N」；它以本 change 的 delta 為現文，因此本 change 若改動這條 Requirement 的文字，要同步更新它的 delta。`fix-mobile-blocked-controls` 只改計分板的專注模式與錄影懸浮框，沒有重疊。tasks 1.2 開工前再比對一次。`add-next-step-and-live-share-entry` 修改的「首頁的英文語系呈現」允許快照隨規則勘誤更新、但強調片段不變；`fouls.p1` 的新寫法不動 `<strong>` 內的文字，因此該條不需再改。

**不需 delta 的既有條文**：「計分規則 — 落地得分制」（結果不變）；「計分板英文語系呈現」與「英文字幕檔」的範例狀態沒有得分歷史，依新 Requirement 退回分數奇偶，既有結果與測試都不變。

## Impact

- **產品程式碼**（6 檔）：`packages/pickball-core/src/scoreboard/rules.ts`；`nextjs-pickball/` 下的 `components/scoreboard/ServeIndicator.tsx`、`components/scoreboard/TeamPanel.tsx`、`lib/scoreboard/recording/captions.ts`、`components/guide/CourtDiagram.tsx`、`messages/zh-TW.json`
- **測試**（`nextjs-pickball/` 下）：新增 `components/guide/CourtDiagram.test.tsx` 與 helper `tests/helpers/play-rallies.ts`；修改 5 個既有測試檔與 1 份快照（逐項列在 design「授權修改的既有測試」）。共新增 13 個 it。E2E 不修改
- 不新增翻譯 key、相依、資料庫欄位；沒有 **BREAKING** 變更；後端不受影響
- 已開著的計分板頁面要重新整理才會套用；已匯出的字幕檔不會更新
- **相依的 change**：無（只要求排在前面的 change 先合併，避免快照衝突）
