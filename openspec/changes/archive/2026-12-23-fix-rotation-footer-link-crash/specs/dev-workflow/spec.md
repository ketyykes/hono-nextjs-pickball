## ADDED Requirements

### Requirement: 使用 asChild 的元件須宣告為 client 元件

`nextjs-pickball/app/` 與 `nextjs-pickball/components/` 內使用 `asChild` 的檔案 SHALL 以 `"use client"` 開頭。server 端的站內 `Link` 被 `asChild` 包住時，頁面在 React 接管時偶爾會整頁落到錯誤頁，偶發的錯誤無法靠執行測試穩定抓到，因此直接限制寫法。

#### Scenario: 檢查所有使用 asChild 的檔案

- **WHEN** 讀取 `app/` 與 `components/` 下所有非測試的 `.tsx` 檔並去掉註解
- **THEN** 使用 `asChild` 的檔案不少於 15 個，且全部以 `"use client"` 開頭
- **驗收**：`nextjs-pickball/app/server-as-child.test.ts`，it 名稱「使用 asChild 的檔案都宣告為 client 元件」
