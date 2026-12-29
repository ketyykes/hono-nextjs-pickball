# Proposal: suggest-pause-before-delete

## Why

2026-12-29 審查 `clarify-matchmaker-midway-changes` 時發現：把還在未打完場次裡的球員從名單刪除後，那一場的比分怎麼送都會失敗，訊息卻請使用者重新整理，重新整理也沒有用。核心套件既有的測試就是以「名單缺一位該場球員」觸發這個錯誤。

這正是第 34 輪研究看到的抱怨：打到一半有人受傷或先走時，主揪不知道怎麼辦。最直覺的動作是刪除那個人，結果把進行中的比賽弄壞。

## What Changes

- 刪除確認視窗說明：只是先走或想休息，設為暫停就好；還有未打完的比賽時，刪除後那一場送不出比分。
- 刪除確認視窗直接提供「設為暫停」按鈕；已經暫停的人不顯示。
- 比分因此送不出去時，訊息改為說明可能原因與解法，不再請使用者重新整理。
- 用場邊計分板打完的比分會自動帶回對戰頁。缺人的場次原本會排在前面一直失敗，後面場地的比分因此帶不回來；改為略過缺人的場次。

沒有 **BREAKING** 變更，不新增相依，不改資料格式與錯誤碼。

不做：禁止刪除；判斷這個人是否真的在未打完的場次裡；讓缺人的場次也能送出比分。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `player-roster`：ADDED「刪除前建議改為暫停」
- `round-lifecycle`：ADDED「球員已刪除而無法送出比分時的訊息」；MODIFIED「計分板結果的自動回填共用送出 pipeline」（增加一個條件）

## Impact

- **修改**：`nextjs-pickball/components/matchmaker/PlayerList.tsx`、`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`、`nextjs-pickball/app/[locale]/matchmaker/page.tsx`、`nextjs-pickball/messages/{zh-TW,en}.json`、`packages/pickball-core/src/matchmaker/round.ts`（只改訊息文字與註解）
- **測試**：更新 `nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`、`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`、`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`
- **不動**：名單與回合的資料處理、後端程式碼
