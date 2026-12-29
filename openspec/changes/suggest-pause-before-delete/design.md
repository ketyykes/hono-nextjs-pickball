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

## 文案

| key | zh-TW | en |
|---|---|---|
| `players.list.deletePauseHint` | 只是先走或想休息的話，設為暫停就好，下一輪就不會排到這位球友。 | If they're only leaving early or taking a break, choose "Sit out" instead. The next round will skip them. |
| `players.list.deleteMatchHint` | 這一輪還有這位球友沒打完的比賽時，刪除後那一場會送不出比分。 | If they're still in an unfinished match this round, you won't be able to submit that match's score after deleting them. |
| `errors.score.scoringFailed` | 這一場的比分無法送出。如果有球員已從名單刪除，請重新配對本輪，或產生下一輪。 | This match's score couldn't be submitted. If a player in it was deleted from the roster, reshuffle this round or generate the next one. |

核心套件 `SCORING_FAILED_MESSAGE` 與 `errors.score.scoringFailed` 的中文相同。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 確認視窗變長，矮的手機放不下 → 目視 320×568，並由既有的矮視窗 E2E 守住。
