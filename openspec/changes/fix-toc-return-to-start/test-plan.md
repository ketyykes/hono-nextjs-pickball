# Test Plan: fix-toc-return-to-start

> 路徑皆在 `nextjs-pickball/` 下。斷言失敗的真紅燈。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 平滑捲動還沒離開開頭就回到首屏時，也要取消捲動 | 捲動途中回到首屏 | 捲動參數 | 重現原因 | component |

## 既有測試涵蓋（regression guard）

- `tests/e2e/specs/guide-skills.spec.ts` 的「讀到每一段…」：原本會偶發失敗，修正後重複執行確認
