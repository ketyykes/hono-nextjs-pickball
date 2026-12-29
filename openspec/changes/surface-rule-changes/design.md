# Design: surface-rule-changes

## Context

- 兩處已有前往常見爭議頁的連結，由 `rulings/entry-links.test.tsx` 守住。

## Goals

- 看規則的人順手就能看到今年改了什麼。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：放在既有連結旁邊

兩個連結都是「規則的下一步」，並排時寬度足夠就同一列，窄螢幕自動換行。列印時一起隱藏，速查表仍是一張 A4。

## 文案

沒有新增或修改，沿用 `ruleChanges.entryLink`。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 明年改版後連結文字過時 → 文字與頁面同在 `ruleChanges` namespace，前端 `CLAUDE.md` 已寫明改版時整頁重寫。
