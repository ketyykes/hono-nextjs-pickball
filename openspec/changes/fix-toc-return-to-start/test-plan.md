# Test Plan: fix-toc-return-to-start

> 路徑皆在 `nextjs-pickball/` 下。斷言失敗的真紅燈，分三次 commit，對應 design 的三種做法。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 目前段落改變時，把它的連結帶到目錄列中間 | 目前段落改變 | 捲動參數、次數 | 主要行為 | component |
| pickleball-guide-page | 回到首屏時目錄列回到開頭 | 回到首屏 | 捲動參數 | 原本出錯的地方 | component |

## 既有測試涵蓋（regression guard）

- `tests/e2e/specs/guide-skills.spec.ts`「<寬度> 寬時讀到每一段…」：以四個 project 重複執行確認
