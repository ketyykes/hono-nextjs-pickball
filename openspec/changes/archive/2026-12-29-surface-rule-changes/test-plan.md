# Test Plan: surface-rule-changes

> 路徑皆在 `nextjs-pickball/` 下。第一項為斷言失敗的真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| rule-changes-page | 首頁犯規段落與速查表各有一個前往規則變更頁的連結，列印時不顯示 | 兩個入口 | 網址、文字 | 主要行為 | page |
| rule-changes-page | 首頁與速查表的入口夠大且能到達 | 點擊入口 | 尺寸、網址 | 真實版面 | e2e |

## 既有測試涵蓋（regression guard）

- `app/[locale]/rulings/entry-links.test.tsx`：常見爭議頁的連結不受影響
- `tests/e2e/i18n/cheatsheet.spec.ts`：速查表仍印成一頁
