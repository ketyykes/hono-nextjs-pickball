# Proposal: cover-delete-midmatch-e2e

## Why

`suggest-pause-before-delete` 修正了刪除場上球員造成的兩個問題，但只有單元與元件測試，沒有人在瀏覽器裡走過整個流程。2026-12-29 使用者詢問後，以瀏覽器在正式站（舊版）與本機新版各操作一次：舊版刪除場地 1 的球員後，場地 1 與場地 2 用計分板打完都帶不回比分；新版的場地 2 正常完成。這條流程應該由 E2E 守住。

## What Changes

- 新增一條 E2E：刪除場上球員，兩個場地都用計分板打完並返回，再手動送出缺人的場次。

沒有 **BREAKING** 變更，不改任何產品程式碼。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `round-lifecycle`：MODIFIED「缺人的場次不列入自動回填」（新增一個 E2E 情境）

## Impact

- **測試**：更新 `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`
- **不動**：所有產品程式碼
