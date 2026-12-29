# Design: suggest-pause-before-delete

## Context

- `submitScore` 以名單解析該場球員，缺人時評分計算失敗，回傳 `score.scoringFailed`。
- 暫停的人仍在名單上，未打完的場次可以照常送出比分，下一輪不會排到他。

## Goals

- 主揪在刪除前就知道有更合適的做法；已經刪除的人知道怎麼繼續。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：一律提醒，不判斷是否在場上

參賽者頁沒有回合資料；為了一句提醒去讀回合，登入時會多一次請求，讀取中或失敗時還要處理第三種狀態。文字以「還有沒打完的比賽時」說明條件，任何時候都正確。

### D2：不禁止刪除

有人名單建錯，或這一輪不打算記分，仍需要刪除。

### D3：按鈕沿用卡片上的名稱

「設為暫停」與參賽者卡片上的按鈕同名、同效果，使用者下次可以直接按卡片上的。

### D4：缺人的場次不列入自動回填

對戰頁一次只送出清單的第一筆，成功後才輪到下一筆。缺人的場次送出必定失敗，留在清單會擋住後面的場地。略過後，主揪手動輸入該場比分時會看到原因。既有的「計分板結果的自動回填共用送出 pipeline」寫的是三個必要條件（成立「才」列入），本 change 再加一個必要條件，兩者不衝突；該條已超過 500 字，所以另立一條，不併入。

### D5：建議先送完其他場地，再產生下一輪

「重設／再排」與產生下一輪都會捨棄未打完的場次。計分中的場次在站上仍是未開始的狀態，直接重排會丟掉其他場地的進度，所以請主揪先送出其他場地的比分。

### 審查處置（2026-12-29）

兩輪：critical 0、warning 3、suggestion 7。

- warning：原本建議重新配對，會丟掉其他場地的進度 → D5；缺人的場次會無聲擋住其他場地 → D4。
- suggestion：更正核心套件過時的註解；測試暫停後焦點回到「刪除」；視窗開著時名單已在別處改成暫停，不再切換成恢復出場；關閉時內容維持到淡出結束；矮視窗的說法改正。
- 第二輪：回填條件分在兩條規格 → 理由記在 D4；測試移到對應的註解之外。略過缺人場次只在純函式測試，對戰頁的兩種模式都呼叫同一個函式並傳入名單，不另加頁面測試。

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.list.deletePauseHint` | 只是先走或想休息的話，設為暫停就好，下一輪就不會排到這位球友。 | If they're only leaving early or taking a break, choose "Sit out" instead. The next round will skip them. |
| `players.list.deleteMatchHint` | 這一輪還有這位球友沒打完的比賽時，刪除後那一場會送不出比分。 | If they're still in an unfinished match this round, you won't be able to submit that match's score after deleting them. |
| `errors.score.scoringFailed` | 這一場的比分無法送出。如果有球員已從名單刪除，請先送出其他場地的比分，再產生下一輪。 | This match's score couldn't be submitted. If a player in it was deleted from the roster, submit the other courts' scores first, then generate the next round. |

核心套件 `SCORING_FAILED_MESSAGE` 與 `errors.score.scoringFailed` 的中文相同。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 確認視窗變長，矮的手機放不下 → 目視 320×568；既有的矮視窗 E2E 只確認 375×667 時按得到「確定刪除」。
