# Test Plan: add-tournament-duration

> 路徑皆在 `nextjs-pickball/` 下。兩個新測試檔為整檔載入失敗的真紅燈，頁面測試為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| tournament-schedules | `duration.test.ts` 的 2 個 it | 循環賽、單淘汰 | 場數、分鐘 | 計算的依據 | unit |
| tournament-schedules | `DurationEstimator.test.tsx` 的 3 個 it | 畫面上的結果、換賽制、英文版的估算 | 文字 | 主要行為 | component |
| tournament-schedules | 頁首可以估算要打多久，列印時不顯示 | 在頁面上的位置 | 順序、祖先 | 不影響列印 | page |
| tournament-schedules | 估算要打多久，兩種寬度都不溢出 | 在手機與電腦上使用 | 文字、寬度 | 真實版面 | e2e |

## 既有測試涵蓋（regression guard）

- `tests/e2e/i18n/tournament.spec.ts` 的三個列印與版面測試
