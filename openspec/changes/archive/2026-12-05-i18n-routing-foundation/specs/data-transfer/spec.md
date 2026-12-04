# Specification: data-transfer

## MODIFIED Requirements

### Requirement: 資料工具頁與其導覽入口

系統 SHALL 提供資料工具頁 `/matchmaker/data`，集中放置 JSON 完整備份、歷史賽果 CSV 匯出、
參賽者名單 CSV 匯入與清除本機資料四個功能區塊。該頁 SHALL 可從 matchmaker 區段的導覽抵達。

本頁 MUST 以自身的入口描述導覽可達性，SHALL NOT 改寫其他 capability 既有的導覽 requirement
——匯出入是與對戰舞台、歷史頁平行的第三個功能面，各自宣告入口才能讓多個 milestone 並行交付
而不互相覆寫規格。

頁面 SHALL 明確標示「CSV 匯出與匯入處理的是不同的東西，不構成 round-trip；需要完整還原請用
JSON」（`prd.md` 9.3 前言）。此說明 MUST 出現在畫面上，SHALL NOT 只寫在程式碼註解——
使用者若誤以為 CSV 可完整備份，會在清除本機資料後才發現回合與歷史無法還原。

實作位於 `nextjs-pickball/app/[locale]/matchmaker/data/page.tsx`。

#### Scenario: 從 matchmaker 區段導覽抵達資料頁

- **WHEN** 使用者在 matchmaker 區段點擊「資料匯入匯出」入口
- **THEN** 瀏覽器停在 `/matchmaker/data`，且頁面顯示四個功能區塊的標題
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts`，test 名稱「可從 matchmaker 區段導覽抵達資料頁並看到四個功能區塊」

#### Scenario: 頁面標示 CSV 匯出入不對稱

- **WHEN** 開啟 `/matchmaker/data`
- **THEN** 畫面上可讀到「CSV 匯出的是歷史賽果、匯入的是參賽者名單，兩者不構成 round-trip」的說明
- **AND** 該說明 MUST 同時指出完整還原請使用 JSON
- **驗收**：`nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts`，test 名稱「資料頁標示 CSV 匯出入不對稱且完整還原請用 JSON」

---
