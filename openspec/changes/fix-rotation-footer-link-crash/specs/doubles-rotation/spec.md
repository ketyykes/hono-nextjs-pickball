## ADDED Requirements

### Requirement: 輪轉表頁尾按鈕不使頁面出錯

`/rotation` 與 `/en/rotation` 頁尾前往其他頁面的按鈕 SHALL 由 client 元件渲染，SHALL NOT 使頁面在 React 接管時落到錯誤頁。

#### Scenario: 連續開啟輪轉表頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在兩個語系各以新的分頁開啟輪轉表頁 5 次，等 React 接管頁尾按鈕後按下它
- **THEN** 每次按下前仍顯示輪轉表的標題；沒有未捕捉的例外，console 也沒有 `Slot failed`；按鈕前往 `/matchmaker` 對應語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配」（E2E 驗收，合併前 gate）
