## ADDED Requirements

### Requirement: 輪轉表頁尾按鈕不使頁面出錯

`/rotation` 與 `/en/rotation` 頁尾前往其他頁面的按鈕 SHALL 由 client 元件渲染；`nextjs-pickball/app/` 下的 server 元件檔 SHALL NOT 使用 `asChild`，避免站內連結在 hydration 時使整頁落到錯誤頁。

#### Scenario: 伺服器頁面檔不使用 asChild

- **WHEN** 讀取 `nextjs-pickball/app/` 下所有非測試的 `.tsx` 檔
- **THEN** 沒有以 `"use client"` 開頭的檔案都不含 `asChild`
- **驗收**：`nextjs-pickball/app/server-as-child.test.ts`，it 名稱「server 元件的頁面檔不使用 asChild」

#### Scenario: 連續開啟輪轉表頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在兩個語系各以新的分頁開啟輪轉表頁 5 次，再按頁尾按鈕
- **THEN** 每次都顯示輪轉表的標題、沒有未捕捉的例外；按鈕前往 `/matchmaker` 對應語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rotation.spec.ts`，test 名稱「連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配」（E2E 驗收，合併前 gate）
