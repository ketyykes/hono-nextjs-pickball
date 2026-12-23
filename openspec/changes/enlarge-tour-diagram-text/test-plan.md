# Test Plan: enlarge-tour-diagram-text

> 路徑皆在 `nextjs-pickball/` 下。新單元測試的兩個 it 皆為真紅燈（目前最小約 5px）；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| tour-experience | 中文的圖中文字在最窄版面至少 10px | 圖中文字的最小字級 | 每個 `<text>` 換算後的字級 | 問題本身 | unit |
| tour-experience | 英文的圖中文字在最窄版面至少 10px | 圖中文字的最小字級 | 同上 | 英文有自己的字級 | unit |
| tour-experience | 既有的窄螢幕、較矮直放與橫放 test | 瀏覽器中的字級與範圍 | 實際字級、外框、重疊 | 字寬只有瀏覽器算得出來 | e2e |

## 既有測試涵蓋（regression guard）

- `page.zh-text.test.tsx`（文字與變更前相同）、`page.en.test.tsx`、`text-contrast.test.ts`，零修改
- `tests/e2e/i18n/tour.spec.ts` 的 375px 檢查：場地名稱在球場框內

## Coverage gaps

- 文字是否壓到圖形、動畫中途的畫面：以目視確認
- 犯規對照的文字只由單元測試檢查字級，E2E 不切換到該狀態
