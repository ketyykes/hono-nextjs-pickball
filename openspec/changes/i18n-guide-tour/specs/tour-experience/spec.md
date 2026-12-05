# Specification: tour-experience

## ADDED Requirements

### Requirement: 互動體驗的英文語系呈現

`/en/tour` 的六個 stage SHALL 以英文呈現標題、區域名稱（`aria-label`）、SVG 圖中文字（場地名稱、圖例、廚房線、犯規印章等）、說明文字與按鈕，進度條的無障礙名稱與「跳過」按鈕亦同；文案取自 `tour` namespace，英文譯名依 runbook 術語表。台灣玩家人數屬在地內容，英文標題 SHALL 標示 Taiwan。`data-stage-id`、stage 順序、動畫與 reduced-motion 終點狀態不因語系而異。英文首頁 CTA SHALL 導向 `/en/tour`，跳過與返回按鈕 SHALL 回到 `/en`。中文 `/tour` SHALL 與變更前逐字相同。主 spec 其他 Requirement 寫明的中文文案（如首頁 CTA「進入完整體驗 →」、「回到完整指南」按鈕、「跳過 →」按鈕與「準備好開始了嗎？」標題）指 `zh-TW` 語系，英文依本 Requirement。

#### Scenario: 英文互動體驗不含中日韓字元

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/tour/page.tsx` 的頁面元件
- **THEN** 畫面文字（含 SVG 文字）與所有 `aria-label` 皆不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.en.test.tsx`，it 名稱「英文語系的互動體驗頁文字與無障礙名稱不含中日韓字元」

#### Scenario: 英文 stage 的區域名稱

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染互動體驗頁
- **THEN** 六個 `data-stage-id` 依序為 `court-size`、`player-growth`、`two-bounce`、`kitchen-violation`、`materials-spectrum`、`closing`，其 `aria-label` 依序等於 `tour` namespace 對應的英文區域名稱，其中 `player-growth` 的名稱含 `Taiwan`
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.en.test.tsx`，it 名稱「英文語系的六個 stage 區域名稱為英文」

#### Scenario: 中文互動體驗逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 渲染互動體驗頁，取出 `textContent`、所有 `aria-label` 與強調片段（標題、段落內 accent `span` 的文字）
- **THEN** 與實作開始前拍下的快照完全相同（既有 `tests/e2e/specs/tour.spec.ts` 的 `STAGE_ARIAS` 因此不需修改）
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.zh-text.test.tsx`，it 名稱「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」（regression guard，快照於任何產品程式碼變動前提交）

#### Scenario: 瀏覽器中的英文 stage

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 每個 stage 的 region 名稱與 `h2` 為英文；移除 navbar（`header`、`[role="banner"]`，屬 L2／L9 範圍）與 `script`、`style`、`noscript` 後的 `body` 文字不含中日韓字元；console 沒有 `MISSING_MESSAGE` 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文互動體驗的六個 stage 區域名稱與標題為英文」與「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 英文入口與返回保留語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 `/en` 點擊 Hero 的英文 CTA；在 `/en/tour` 點擊英文「跳過」按鈕；再進入 `/en/tour` 捲到底點擊英文返回按鈕
- **THEN** 網址依序為 `/en/tour`、`/en#court`（或等價的 `/en/#court`）、`/en`，`<html lang>` 維持 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」（E2E 驗收，合併前 gate；過場動畫不在此驗收，見「首頁 CTA 串接並觸發方向性過場」）

#### Scenario: 關閉 JavaScript 時英文互動體驗仍為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 開啟 `/en/tour`
- **THEN** 伺服器輸出的六個 stage 區域名稱為英文，可見文字沒有 `tour.` 開頭的 key 路徑；HTML 不含英文 `guide.court.p1` 的開頭片段
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文」（E2E 驗收，合併前 gate）

### Requirement: 英文互動體驗在窄螢幕不溢出

`/en/tour` 在 375px 寬的視窗 SHALL NOT 造成水平捲動；每個 stage 的標題、說明、材質卡片文字與按鈕 SHALL 完整落在視窗內；SVG 圖中文字 SHALL 完整落在該 `<svg>` 的外框內，廚房犯規印章的文字 SHALL 落在印章框內，球場對比圖中的場地名稱 SHALL 落在對應場地的框內。

#### Scenario: 375px 寬時 stage 內容與圖中文字不超出範圍

- **GIVEN** 視窗寬 375px、高 667px，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 頁面不需水平捲動；每個 stage 內 `h2`、`p`、按鈕與材質卡片文字的左右緣都在視窗內，卡片文字的 `scrollWidth` 不大於 `clientWidth`；每個 `<text>` 的螢幕外框都在其 `<svg>` 外框內（容差 1px）；犯規印章文字的外框在印章 `<rect>` 外框內，匹克球場名稱的外框在匹克球場 `<rect>` 外框內
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」（E2E 驗收，合併前 gate）
