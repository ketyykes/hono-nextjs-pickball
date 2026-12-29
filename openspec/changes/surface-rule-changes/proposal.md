# Proposal: surface-rule-changes

## Why

2027 年規則 1 月 1 日生效，`/rule-changes` 在這段時間最有用，但目前只能由常見爭議頁與工具總覽頁找到。看指南犯規段落或速查表的人，正是想知道規則的人。2026-12-29 搜尋時，[The Dink](https://www.thedinkpickleball.com/usa-pickleball-2027-rulebook/) 等站也剛推出同類文章。沒有流量數字，因此不預估效果。

## What Changes

- 首頁犯規段落與規則速查表的「常見犯規」，在常見爭議頁的連結旁加上前往規則變更頁的連結。

沒有 **BREAKING** 變更，不新增相依、文案，不改後端。

不做：首頁最上方的公告橫幅；把新規則加進測驗題庫（會改變當天每日挑戰的題組）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `rule-changes-page`：ADDED「首頁與速查表的規則變更入口」
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（快照的入口清單）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/FoulsSection.tsx`、`app/[locale]/cheatsheet/page.tsx`
- **測試**：新增 `app/[locale]/rule-changes/entry-links.test.tsx`；更新 `app/[locale]/cheatsheet/page.test.tsx`、首頁快照、`tests/e2e/i18n/rule-changes.spec.ts`
- **不動**：規則變更頁本身、翻譯檔、後端
