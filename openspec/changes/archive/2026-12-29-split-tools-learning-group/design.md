# Design: split-tools-learning-group

## Context

- 術語表頁已有同樣的分類連結，外觀與錨點的留白沿用它。

## Goals

- 新手一眼找到自己要看的；手機上不必捲過其他分類。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：拆成兩類，不新增第三層

依「還沒打過」與「想變強」區分。兩類各 5～6 項，與「揪團與打球」的 7 項相近。

### D2：頁內連結用原生錨點

不需要 JavaScript。分類標題以 `scroll-mt-20` 避開固定的導覽列。

### 審查處置（2026-12-29）

critical 0、warning 1，已處理：另外兩份規格寫著被拆掉的分類名稱 → 一併更新。

## 文案

| key | zh-TW | en |
|---|---|---|
| `tools.jumpLabel` | 選擇分類 | Choose a category |
| `tools.beginnerTitle` | 新手入門 | New to pickleball |
| `tools.practiceTitle` | 練習與測驗 | Practice and quizzes |

刪除 `tools.learnTitle`。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 之後新增頁面時不知道放哪一類 → 還沒打過球會看的放「新手入門」，其餘放「練習與測驗」。
