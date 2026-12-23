# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 首屏向下箭頭置中且不與按鈕重疊

首屏底部的向下箭頭 SHALL 水平置中於首屏，播放動畫與減少動態時皆然；`bounceDown` keyframes SHALL 只移動垂直位置，水平置中由元素自己的 class 負責。首屏 SHALL 在內容下方保留箭頭的空間，使箭頭 SHALL NOT 與「進入完整體驗」按鈕重疊；視窗太矮時首屏隨內容增高，箭頭留在內容下方。

#### Scenario: 動畫不影響水平位置

- **WHEN** 編譯 `app/globals.css` 並檢查 `bounceDown`
- **THEN** 內容只有垂直位移，沒有水平位移
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「向下箭頭的動畫只移動垂直位置」

#### Scenario: 內容下方保留箭頭的空間

- **WHEN** 在伺服器端渲染 `Hero`
- **THEN** 主內容所在的偏移層帶有 80px 的底部內距（`pb-20`）
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「首屏內容下方保留向下箭頭的空間」

#### Scenario: 各種視窗下箭頭置中且不重疊

- **GIVEN** 未啟用減少動態，視窗為 1280×720、1280×600、375×667
- **WHEN** 開啟 `/` 與 `/en`，等進場播完
- **THEN** 箭頭與首屏的水平中心相差不超過 1px，且箭頭上緣在「進入完整體驗」按鈕下緣之下
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「首屏向下箭頭水平置中且不與按鈕重疊」（E2E 驗收，合併前 gate）

### Requirement: 指南小字標籤的對比

指南中以橘色標示的小字標籤（段落標籤、「常見迷思」、提醒類提示卡的標籤）SHALL 使用 `orange-700`，對所在底色的對比 MUST ≥ 4.5:1。左側色邊與清單圖示等裝飾 SHALL 維持 `orange-500`；深色底上的橘色標題不受影響。

#### Scenario: 橘色小字標籤清楚可讀

- **WHEN** 渲染一個指南段落、一組迷思對照與一張提醒類提示卡
- **THEN** 段落標籤與提示卡標籤對白色、「常見迷思」對其橘色淺底的對比皆 ≥ 4.5:1；迷思格與提示卡的左側色邊仍為 `orange-500`
- **驗收**：`nextjs-pickball/components/guide/shared/label-contrast.test.tsx`，it 名稱「橘色小字標籤對底色至少 4.5:1，色邊維持原色」

## MODIFIED Requirements

### Requirement: Hero 浮球與主內容避開 fixed nav 合計高度

`nextjs-pickball/components/guide/Hero.tsx` 的浮球（`aria-hidden` 的 lime 圓球）與主內容 SHALL 全部落在 `SiteNavbar (56px) + TocBar (56px)` = 112px 之下。兩者掛在一層 `pt-[calc(var(--site-nav-h)+var(--toc-bar-h))]` 的偏移層之內：主內容由 `pt-` 與 `flex flex-col items-center justify-center` 推到 nav 之下置中；浮球為 absolute child，`top` SHALL 明確含 nav offset（`…+15%`，`max-md` 為 `…+10%`）。

寬度小於 375px 的視窗 SHALL NOT 顯示浮球：此寬度下它會疊在主標題上。

背景光暈 SHALL 仍鋪滿整個 section（含 nav 區）。Hero section 維持 `min-h-screen overflow-hidden bg-slate-900`。

#### Scenario: globals.css 定義 --toc-bar-h

- **WHEN** 檢查 `nextjs-pickball/app/globals.css`
- **THEN** `:root` 區塊內存在 `--toc-bar-h: 3.5rem;` 一條 CSS variable

#### Scenario: Hero 浮球與主內容包在 nav 偏移層內

- **WHEN** 檢查 `nextjs-pickball/components/guide/Hero.tsx` 的 JSX
- **THEN** 浮球與 motion.div 主內容皆為「nav 偏移層」之子節點；該偏移層套用 `pt-[calc(var(--site-nav-h)+var(--toc-bar-h))]`

#### Scenario: 矮視窗下浮球不被 fixed nav 遮擋

- **GIVEN** 使用者開啟 `/`，viewport 寬度至少 375px、高度為 700px
- **WHEN** 頁面載入完成、`window.scrollY === 0`
- **THEN** 浮球元素 `getBoundingClientRect().top` 大於等於 112px（fixed nav 合計高度）

#### Scenario: 主標題仍位於視窗可視區內

- **GIVEN** 使用者開啟 `/`，viewport height 為 800px
- **WHEN** 頁面載入完成
- **THEN** 主標題 `<h1>匹克球新手完全入門</h1>` 完整位於視窗範圍內且未被遮擋

#### Scenario: 極窄視窗不顯示浮球

- **WHEN** 以 320px 寬開啟 `/`，再以 375px 寬開啟
- **THEN** 320px 時浮球不顯示，375px 時顯示
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「寬度小於 375px 時不顯示浮球」；`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「寬度小於 375px 時首屏不顯示浮球」（E2E 驗收，合併前 gate）
