# Specification: visual-export

## MODIFIED Requirements

### Requirement: 對戰頁的匯出入口與可用狀態

對戰頁（`/matchmaker`）SHALL 提供「匯出 JPG」與「列印 PDF」兩個匯出入口，實作為
`nextjs-pickball/components/matchmaker/ExportActions.tsx`，掛載於
`nextjs-pickball/app/[locale]/matchmaker/page.tsx`（`prd.md` 9.4、9.5、第 2 節「資料可攜」）。

本 Requirement 以本 capability 自身描述入口的存在，**SHALL NOT 修改 `match-stage`
capability 的任何既有 Requirement**——M6～M9 為並行 worktree，同時改寫同一條規格文字會造成
規格層級的合併衝突。

目前回合不存在時，兩個入口 MUST 帶 `disabled` 屬性，並 MUST 顯示繁體中文說明指出目前為何
無法匯出與下一步該做什麼（`prd.md` 12.3）。SHALL NOT 隱藏入口——隱藏會讓使用者以為本產品
沒有匯出功能（理由與被否決的替代方案見 design Decision 5）。

目前回合存在時，兩個入口 MUST 可被點擊，且 SHALL NOT 要求任何前置設定。

#### Scenario: 尚無目前回合時入口停用並說明原因

- **WHEN** 目前回合為 `null` 時渲染匯出入口
- **THEN** 「匯出 JPG」與「列印 PDF」兩顆按鈕皆帶 `disabled` 屬性
- **AND** 畫面出現繁體中文說明，指出需先產生本輪對戰才能匯出
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.test.tsx`，it 名稱「尚無目前回合時匯出 JPG 與列印 PDF 皆為 disabled 並顯示繁體中文說明」

#### Scenario: 目前回合存在時入口可用

- **WHEN** 傳入一個含至少一場對戰的匯出內容時渲染匯出入口
- **THEN** 兩顆按鈕皆未帶 `disabled` 屬性
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.test.tsx`，it 名稱「目前回合存在時匯出 JPG 與列印 PDF 皆可點擊」

#### Scenario: 匯出入口可於對戰頁找到

- **GIVEN** 已產生一輪對戰
- **WHEN** 開啟 `/matchmaker`
- **THEN** 頁面上同時存在「匯出 JPG」與「列印 PDF」兩個入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「對戰頁提供匯出 JPG 與列印 PDF 兩個入口」

---
