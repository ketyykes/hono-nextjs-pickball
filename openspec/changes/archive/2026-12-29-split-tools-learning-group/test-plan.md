# Test Plan: split-tools-learning-group

> 路徑皆在 `nextjs-pickball/` 下。前兩項為真紅燈（斷言失敗與找不到元素）；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| tools-page | 依分類列出每一項工具的名稱、說明與連結 | 五類工具 | 標題、連結 | 分類內容 | page |
| tools-page | 頁首的分類連結依序指向每一個分類 | 分類連結 | 網址、文字 | 連結與分類一致 | page |
| tools-page | 點分類連結會捲到該分類，標題不被導覽列蓋住 | 跳到分類 | 位置 | 真實版面 | e2e |

## 既有測試涵蓋（regression guard）

- `app/[locale]/tools/page.test.tsx`「每個公開頁都列在總覽…」、`tests/e2e/i18n/tools.spec.ts`「總覽頁的每個連結都能開啟」：只取分類內的連結
