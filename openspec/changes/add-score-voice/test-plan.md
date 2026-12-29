# Test Plan: add-score-voice

> 路徑皆在 `nextjs-pickball/` 下。純函式為整檔載入失敗、元件測試為執行失敗的真紅燈；E2E 在實作後執行。審查後補的測試中，「念到一半就進入下一球…」與「等待重念時又過一球…」為斷言失敗的真紅燈，「撤銷後…」與「場次失效…」加入即綠，屬 regression guard。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| scoreboard | `score-call.test.ts` 的 2 個 it | 雙打的報分、兩個數字的報分 | 數字 | 念的內容 | unit |
| scoreboard | `Scoreboard.voice.test.tsx` 的 10 個 it | 開啟後每一球都念、文字相同的下一球、比賽結束與離開、關閉、撤銷、被下一球打斷、連續打斷、場次失效或資料未就緒、英文語音、不支援語音 | 文字、次數 | 主要行為 | component |
| scoreboard | `scoreboard-voice.spec.ts` 的 2 個 test | 在瀏覽器中報分、不蓋到其他內容 | 文字、位置 | 真實版面 | e2e |

## Coverage gaps

- 實際的聲音無法自動測試，列入真機確認

## 既有測試涵蓋（regression guard）

- `tests/e2e/specs/scoreboard.spec.ts`、`scoreboard-binding.spec.ts` 的零捲動與面板餘量
- `hooks/hooksInventory.test.ts`：新 hook 要列入規格的歸屬清單
