# Delta Spec: tour-experience

## ADDED Requirements

### Requirement: 結尾的測驗入口

互動體驗最後一個 stage SHALL 在「回到完整指南」按鈕之後提供連結「測驗看看學會多少」，導向目前語系的 `/quiz` 並使用前進過場（`nav-forward`），文案取自 `tour.quizLink`。入口 SHALL 與標題、返回按鈕一起淡入，減少動態時直接可見。視窗寬度足夠時兩者 SHALL 同列，不足時換行；「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」SHALL 仍然成立。入口的外框與透明底 SHALL NOT 隨系統深色模式改變。返回按鈕的文字、外觀與返回過場 SHALL NOT 改變。

#### Scenario: 結尾提供測驗入口

- **WHEN** 渲染 `ClosingStage`
- **THEN** 連結恰為 1 個，文字為「測驗看看學會多少」、`href` 為 `/quiz`、過場類型為 `nav-forward`，且位於「回到完整指南」按鈕之後、與它在同一個容器內
- **驗收**：`nextjs-pickball/components/tour/stages/ClosingStage.test.tsx`，it 名稱「結尾在返回按鈕之後提供測驗入口」

#### Scenario: 測驗入口不受系統深色模式影響

- **WHEN** 渲染 `ClosingStage`，檢查測驗入口的樣式
- **THEN** 入口沒有任何只在系統深色模式生效的底色、外框或文字顏色樣式（含滑過時）
- **驗收**：`nextjs-pickball/components/tour/stages/ClosingStage.test.tsx`，it 名稱「測驗入口的外觀不隨系統深色模式改變」

#### Scenario: 返回按鈕行為不變

- **WHEN** 在 `ClosingStage` 按「回到完整指南」
- **THEN** 以 `/` 與 `{ transitionTypes: ["nav-back"] }` 呼叫導覽 1 次
- **驗收**：`nextjs-pickball/components/tour/stages/ClosingStage.test.tsx`，it 名稱「返回按鈕仍以返回過場回到首頁」

#### Scenario: 英文語系的測驗入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `ClosingStage`
- **THEN** 連結文字等於 `en.json` 的 `tour.quizLink`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/tour/stages/ClosingStage.test.tsx`，it 名稱「英文語系的測驗入口為英文」

#### Scenario: E2E 結尾入口導向測驗

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，捲到最後一個 stage，按「測驗看看學會多少」
- **THEN** 網址為 `/quiz`，第一題的題號可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面」（E2E 驗收，合併前 gate）

#### Scenario: E2E 320px 寬時入口不裁切

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour` 並捲到最後一個 stage
- **THEN** 測驗入口完整在 stage 可視範圍內，且不與「跳過」按鈕重疊（既有測試掃描 stage 內所有含直接文字的元素，自動涵蓋新入口）
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」（皆為既有測試，不改；E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 互動體驗的英文語系呈現

`/en/tour` 的六個 stage SHALL 以英文呈現標題、區域名稱（`aria-label`）、SVG 圖中文字（場地名稱、圖例、廚房線、犯規印章等）、說明文字與按鈕，進度條的無障礙名稱與「跳過」按鈕亦同；文案取自 `tour` namespace，英文譯名依 runbook 術語表。台灣玩家人數屬在地內容，英文標題 SHALL 標示 Taiwan。`data-stage-id`、stage 順序、動畫與 reduced-motion 終點狀態不因語系而異。英文首頁 CTA SHALL 導向 `/en/tour`，跳過與返回按鈕 SHALL 回到 `/en`。中文 `/tour` SHALL 與變更前逐字相同，唯一例外是「結尾的測驗入口」。主 spec 其他 Requirement 寫明的中文文案（如首頁 CTA「進入完整體驗 →」、「回到完整指南」按鈕、「跳過 →」按鈕與「準備好開始了嗎？」標題）指 `zh-TW` 語系，英文依本 Requirement。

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
- **THEN** 與快照完全相同；快照只隨「結尾的測驗入口」更新，差異限於最後一個 stage 多出的入口文字，強調片段與無障礙名稱不變（既有 `tests/e2e/specs/tour.spec.ts` 的 `STAGE_ARIAS` 因此不需修改）
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.zh-text.test.tsx`，it 名稱「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在入口實作的同一 commit 以 `-u` 更新）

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
