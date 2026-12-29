# Proposal: split-tools-learning-group

## Why

工具總覽頁已有 25 項，其中「學習與練習」一類占 11 項。手機上要捲很久，新手要看的（常見問題、第一次臨打）和練習、測驗混在一起。

2026-12-29 查詢工具目錄頁的做法，沒有找到「每類幾項」的可靠研究，只有[一位目錄站作者的經驗](https://dev.to/bhavin-allinonetools/how-many-tool-categories-are-too-many-on-a-homepage-5bnn)：分類多寡不是重點，幾秒內找得到才是。

## What Changes

- 「學習與練習」拆成「新手入門」（5 項）與「練習與測驗」（6 項）。
- 頁首加上五個分類連結，點了直接捲到該分類，做法與術語表頁相同。

沒有 **BREAKING** 變更，不新增相依，不改後端。工具的網址、名稱與說明不變。

不做：搜尋框；調整其他三類。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tools-page`：REMOVED「工具總覽頁的內容」；ADDED「工具總覽頁的分類與內容」（取代前者，改為五類並加入分類連結）
- `warmup-timer`：MODIFIED「暖身頁的入口」（只改分類名稱）
- `racket-switch-guide`：MODIFIED「從其他球類轉打匹克球頁的入口」（只改分類名稱）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`data/tools.ts`、`app/[locale]/tools/page.tsx`、`messages/{zh-TW,en}.json`
- **測試**：更新 `app/[locale]/tools/page.test.tsx`、`tests/e2e/i18n/tools.spec.ts`
- **不動**：各工具頁、首頁的入口
