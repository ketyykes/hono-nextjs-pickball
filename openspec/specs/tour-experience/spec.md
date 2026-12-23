# tour-experience Specification

## Purpose

定義 `/tour` 互動體驗路由：6 段 100vh stage 的 scroll-snap 沉浸式介紹，每段在使用者進入 viewport 時觸發一次性進場動畫，搭配 `/` ↔ `/tour` 之 React 19 `<ViewTransition>` 方向性過場。本 capability 也包含 `/` 首頁的「進入完整體驗 →」CTA、`prefers-reduced-motion` 全域降級，以及配合 stage 動畫所需的 helper hook 與資料模組。

> **實作注意**：原始 design doc（`docs/superpowers/specs/2026-05-08-scroll-driven-tour-design.md`，位於 repo root）規劃為「CSS scroll-timeline + motion useScroll fallback」雙路徑、Hero scroll-driven 升級。實作期間因 hydration mismatch、snap-mandatory 下無捲動進度中間態等實際限制，已調整為「IntersectionObserver 進場動畫」單一路徑、Hero 改為 staggerChildren 直接全部載入。詳見 design doc 末尾 Implementation Changelog。

## Requirements

### Requirement: `/tour` 路由提供 6 段 scroll-snap 體驗

系統 SHALL 在 `/tour` 路由依序渲染 6 個 stage：CourtSize、PlayerGrowth、TwoBounce、KitchenViolation、MaterialsSpectrum、Closing。外層 `<main>` element SHALL 套用 `scroll-snap-type: y mandatory`、`overflow-y-scroll`，作為內部 scroll container，且其高度 SHALL 為 `calc(100dvh - var(--site-nav-h))`、`margin-top: var(--site-nav-h)`，使可視 snap 區完全位於 `SiteNavbar` 下方、避免 stage 標題與主圖被 fixed navbar 遮擋。height 與 margin-top SHALL 以 inline `style` 形式套用（而非 Tailwind arbitrary value），確保 `var()` 與 `calc()` 在 build pipeline 上被瀏覽器正確處理。每個 stage SHALL 為 `h-full`（即 main 可視高度）的 scroll container，並套用 `scroll-snap-align: start` 強制停靠；stage 內以 `flex items-center justify-center` 維持垂直置中。

#### Scenario: 訪問 `/tour` 可見第一個 stage 標題

- **GIVEN** 使用者開啟 `/tour`
- **WHEN** 頁面載入完成
- **THEN** 視窗內可見 stage 1「比網球更小，但同樣激烈」標題，且該標題未被 SiteNavbar 遮擋（`getBoundingClientRect().top` 大於等於 56px）

#### Scenario: 6 個 stage 皆掛載於 DOM

- **GIVEN** 使用者開啟 `/tour`
- **WHEN** DOM 解析完成
- **THEN** 存在以 `data-stage-id` 標示的 6 個 stage 容器，依序為 `court-size`、`player-growth`、`two-bounce`、`kitchen-violation`、`materials-spectrum`、`closing`

#### Scenario: 捲動到底可見 ClosingStage 與返回按鈕

- **GIVEN** 使用者已捲動 `/tour` 至最後一個 stage
- **WHEN** ClosingStage 進入視窗
- **THEN** 視窗內可見「準備好開始了嗎？」標題與「回到完整指南」按鈕

#### Scenario: main 縮短後 IntersectionObserver 仍以 mainRef 為 root

- **WHEN** 檢查 `nextjs-pickball/components/tour/TourShell.tsx` 與 `nextjs-pickball/components/tour/TourProgressRail.tsx`
- **THEN** `<ScrollTimelineProvider>` 接收 `containerRef={mainRef}`；`TourProgressRail` 透過 `useTourScrollContainer()` 取得同一個 ref 作為 observer root（與既有實作一致，僅 main 容器尺寸改變）

#### Scenario: 對應 E2E 驗收

- **WHEN** 執行 `pnpm --filter ./nextjs-pickball test:e2e -- tests/e2e/specs/tour.spec.ts`
- **THEN** 上述情境之 Playwright 測試案例全數通過

### Requirement: Stage 進場動畫由 IntersectionObserver 觸發

系統 SHALL 提供 `nextjs-pickball/hooks/useEnterAnimationProgress.ts`：以 `IntersectionObserver`（root 接受可選 RefObject，預設為 viewport）監聽目標元素，當 `intersectionRatio >= amount`（預設 0.5）時將 `motion useMotionValue` 從 0 動畫到 1（預設 duration 1.5s、ease easeOut）；`once=true`（預設）時觸發後立即 disconnect observer。

`nextjs-pickball/hooks/useStageProgress.ts`（位於 `nextjs-pickball/components/tour/shared/ScrollTimelineProvider.tsx`）SHALL 整合 `useReducedMotion()` 與 `useEnterAnimationProgress(target, { root: containerRef })`：當 `useReducedMotion()` 為 true 時 SHALL 回傳 `null`，stage 元件以 `useMotionValue(1)` fallback 配 `useTransform` 直接呈現動畫終點狀態；其餘情境 SHALL 回傳由 IntersectionObserver 驅動的 `MotionValue<number>`，stage 元件以 `useTransform` 將進度映射到 opacity / scale / x / y 等視覺屬性。

`<ScrollTimelineProvider>` SHALL 接受可選 `containerRef` prop（內部 scroll container 的 ref），透過 React context 傳遞給 `useStageProgress` 與 `TourProgressRail`，使 IntersectionObserver 能以該 container 為 root 正確偵測 stage 進入。`useTourScrollContainer()` SHALL 暴露給內部子元件用於取得該 ref。

#### Scenario: useEnterAnimationProgress 元素進入 viewport 後啟動 0→1 motion 動畫

- **GIVEN** 元件以 ref 呼叫 `useEnterAnimationProgress(ref)` 並掛載至已連接 DOM 的元素
- **WHEN** IntersectionObserver callback 收到 `isIntersecting && intersectionRatio >= amount`
- **THEN** motion `animate` 被呼叫，將回傳之 `MotionValue<number>` 從 0 跑到 1
- **TEST** `nextjs-pickball/hooks/useEnterAnimationProgress.test.ts` 中 `it('元素進入 viewport 後啟動 0→1 motion 動畫')`

#### Scenario: useEnterAnimationProgress 卸載時 disconnect observer

- **GIVEN** 元件已掛載 `useEnterAnimationProgress(ref)`
- **WHEN** 元件卸載
- **THEN** 內部 IntersectionObserver 被 disconnect，無 leak
- **TEST** `nextjs-pickball/hooks/useEnterAnimationProgress.test.ts` 中 `it('卸載時 disconnect observer')`

### Requirement: `prefers-reduced-motion` 全域降級

系統 SHALL 提供 `nextjs-pickball/hooks/useReducedMotion.ts`：監聽 `(prefers-reduced-motion: reduce)` media query，回傳目前值；media query 變動時 SHALL 觸發 React 重新渲染；元件卸載時 SHALL 移除事件監聽。

當 `useReducedMotion()` 為 true 時，`useStageProgress` SHALL 回傳 `null`；stage 元件 SHALL 以 `useMotionValue(1)` fallback 配 `useTransform` 直接呈現動畫終點狀態（球場尺寸 counter 收斂至最終值、廚房犯規印章落定且警示紅常駐、CTA 完全可見等），確保使用者看到完整內容而非空白起點。`scroll-snap` 與 progress rail SHALL 保留以利使用者控制節奏與感知位置。

本 Requirement 約束的是「reduced-motion 下終點畫面可讀」這件事，SHALL NOT 以動畫實作常數（特定 opacity、座標、緩動參數）表述終點狀態 —— 那些值會隨每次動畫重做而變動，把它們寫進規格只會製造規格漂移。可驗證性改由 stage 的場景純函式在 `p=1` 的行為承載。

> 前一版本此處寫「（counter=81、廚房紅區 0.85、CTA opacity=1 等）」。其中「廚房紅區 0.85」來自舊版 `KitchenViolationStage.tsx` 的 `useTransform(source, [0, 0.35], [0, 0.85])`（一塊俯視廚房紅區矩形），該物件已於 commit `49ed54a` 的側視場景重做中刪除，現行終點值為 `kitchenScene.ts` 的 `kitchenFlashOpacity(1) = 0.28`。讀者依規格去程式碼找 0.85 的廚房紅區會找不到對應物 —— 這正是「規格不該釘實作常數」的實例。

#### Scenario: useReducedMotion 在 reduce 設定時回 true

- **GIVEN** 測試環境 mock `window.matchMedia('(prefers-reduced-motion: reduce)').matches` 為 true
- **WHEN** 呼叫 `useReducedMotion()`
- **THEN** 回傳 true
- **TEST** `nextjs-pickball/hooks/useReducedMotion.test.ts` 中 `it('在 prefers-reduced-motion: reduce 啟用時回傳 true')`

#### Scenario: useReducedMotion 在偏好變動時更新

- **GIVEN** 元件已掛載 `useReducedMotion()`
- **WHEN** matchMedia 之 change 事件觸發、值改為 true
- **THEN** hook 回傳值更新為 true 並造成 re-render
- **TEST** `nextjs-pickball/hooks/useReducedMotion.test.ts` 中 `it('於 matchMedia change 事件後回傳新值')`

#### Scenario: useReducedMotion 卸載時移除監聽

- **GIVEN** 元件掛載 `useReducedMotion()` 並註冊 listener
- **WHEN** 元件卸載
- **THEN** matchMedia 之 `removeEventListener` 被呼叫
- **TEST** `nextjs-pickball/hooks/useReducedMotion.test.ts` 中 `it('卸載時移除 matchMedia 監聽')`

#### Scenario: reduced motion 下 `/tour` 仍可訪問所有 stage 內容

- **GIVEN** 使用者瀏覽器 `prefers-reduced-motion: reduce` 設定為啟用
- **WHEN** 使用者開啟 `/tour` 並捲動
- **THEN** 6 個 stage 之內容文字皆可讀取，scroll-snap 仍生效，progress rail 仍正常更新

#### Scenario: 廚房 stage 於 p=1 保留可讀的犯規終點畫面

- **GIVEN** reduced-motion 啟用，`KitchenViolationStage` 以 `useMotionValue(1)` fallback 取代進度來源
- **WHEN** 以 `p=1` 求值 `kitchenScene.ts` 的場景純函式
- **THEN** 廚房警戒區保留警示紅色調（`> 0`）、幽靈軌跡與落點標記維持可見，使違規事實在無動畫下仍可判讀
- **TEST** `nextjs-pickball/components/tour/stages/kitchenScene.test.ts` 中 `it('p=1 廚房區保留警示紅色調（終點狀態傳達違規）')` 與 `it('p=1 幽靈軌跡與落點標記保持可見（reduced-motion 終點可讀）')`

#### Scenario: 廚房 stage 於 p=1 不殘留過程中的動態元素

- **GIVEN** reduced-motion 啟用
- **WHEN** 以 `p=1` 求值震動位移、撞擊波紋與全畫面紅閃
- **THEN** 三者皆歸零（位移為 `{ x: 0, y: 0 }`、波紋與紅閃 opacity 為 0），終點畫面乾淨不殘留過場效果
- **TEST** `nextjs-pickball/components/tour/stages/kitchenScene.test.ts` 中 `it('撞擊前（p=0）與 p=1 皆無位移')`、`it('p=1 所有波紋已淡出（終點畫面乾淨）')` 與 `it('p=1 紅閃已完全退去（終點畫面乾淨）')`

### Requirement: Hero 入場動畫直接顯示全部內容

系統 SHALL 在 `nextjs-pickball/components/guide/Hero.tsx` 以 motion `staggerChildren` 變體於頁面載入時依序帶出全部內容（badge、主標題、副標、三項統計、CTA），不依賴 scroll 進度。進場 SHALL 只有短距位移，SHALL NOT 改變透明度：伺服器輸出的 HTML 在 JavaScript 載入前即可見。所有元素 SHALL 於進場開始後 1 秒內完成並維持可見。

啟用 `prefers-reduced-motion: reduce` 時，上述元素 SHALL 自第一次繪製起（不等 hydration）停在終點位置。

入場動畫 SHALL NOT 違反 `pickleball-guide-page` 對 Hero 的要求。

> 不採 scroll-driven：progress 與 CTA 進入視窗的時機對不上，CTA 會看不到（`docs/superpowers/specs/2026-05-08-scroll-driven-tour-design.md` 9.3）。

#### Scenario: 載入 `/` 後 Hero 全部內容可見

- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成、stagger 入場動畫播完（約 1 秒內）
- **THEN** 視窗內可見 badge「完全入門指南」、主標題「匹克球新手完全入門」、副標、三項統計、與「進入完整體驗 →」CTA，五個進場項目的 `transform` 皆為 `none`
- **驗收**：`nextjs-pickball/tests/e2e/specs/home-motion.spec.ts`，test 名稱「首頁首屏進場播完後內容可見且回到原位」（E2E 驗收，合併前 gate）

#### Scenario: reduced motion 下 Hero 行為向下相容

- **GIVEN** 使用者瀏覽器 `prefers-reduced-motion: reduce` 啟用
- **WHEN** 使用者開啟 `/`
- **THEN** Hero 顯示 badge、主標題與三項統計（與既有 `pickleball-guide-page` 規格一致）；伺服器輸出的五個進場項目皆帶有減少動態時固定於終點位置的 class（`motion-reduce:transform-none!`）
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「首屏五個進場項目在減少動態時固定於終點位置」

#### Scenario: 伺服器輸出的 Hero 內容不透明

- **WHEN** 在伺服器端渲染 `Hero`
- **THEN** 輸出的 HTML 含主標題，且沒有任何 `opacity:0` 的行內樣式
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「伺服器輸出的首屏內容不帶 opacity 0」

#### Scenario: 一般情況仍以短距位移依序進場

- **WHEN** 在伺服器端渲染 `Hero`
- **THEN** badge、主標題、副標、三項統計、CTA 五個項目都以 `translateY(20px)` 為起點
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「首屏五個項目以短距位移為進場起點」

#### Scenario: 關閉 JavaScript 時 Hero 內容可見

- **GIVEN** 瀏覽器關閉 JavaScript
- **WHEN** 使用者開啟 `/`
- **THEN** badge、主標題、副標、三項統計與 CTA 可見，且五個進場項目連同祖先元素的不透明度皆為 1
- **驗收**：`nextjs-pickball/tests/e2e/specs/home-motion.spec.ts`，test 名稱「關閉 JavaScript 時首頁首屏內容可見」（E2E 驗收，合併前 gate）

#### Scenario: 減少動態時 Hero 不位移且裝飾動畫停止

- **GIVEN** 瀏覽器啟用 `prefers-reduced-motion: reduce`，分別在關閉與啟用 JavaScript 下
- **WHEN** 使用者開啟 `/`
- **THEN** 五個進場項目的 `transform` 皆為 `none`；浮球與向下箭頭沒有任何動畫，且向下箭頭水平置中
- **驗收**：`nextjs-pickball/tests/e2e/specs/home-motion.spec.ts`，test 名稱「減少動態時首頁首屏不位移且裝飾動畫停止」（E2E 驗收，合併前 gate）

### Requirement: 首頁 CTA 串接並觸發方向性過場

系統 SHALL 於 `nextjs-pickball/components/guide/Hero.tsx` 主內容末段（三項統計之後）渲染「進入完整體驗 →」按鈕（`HeroTourCta`），以 shadcn `Button asChild` 包 `@/i18n/navigation` 的 `<Link href="/tour" transitionTypes={["nav-forward"]}>`（依語系補前綴並原樣轉傳 `transitionTypes`，見 `i18n`「站內導覽保留目前語系」）。`/tour` 的 ClosingStage「回到完整指南」與 `TourSkipButton` 點擊 SHALL 呼叫 `@/i18n/navigation` `useRouter()` 的 `router.push(href, { transitionTypes: ['nav-back'] })`：前者導回 `/`，Skip 導向 `/#court` 並捲至 `#court`。過場如何播放見「換頁過場依 transition type 播放方向性動畫」。

#### Scenario: 首頁 CTA 點擊後導向 `/tour`

- **GIVEN** 使用者位於 `/`
- **WHEN** 使用者點擊「進入完整體驗 →」按鈕
- **THEN** URL 變為 `/tour`，且播放 `nav-forward` 過場（新內容由右側滑入）
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「首頁 CTA 進入 /tour 播放前進過場」（E2E 驗收，合併前 gate）；導向本身另由既有 `nextjs-pickball/tests/e2e/specs/tour.spec.ts`「首頁有 CTA 並能導向 /tour」守住（既有，不改）

#### Scenario: ClosingStage 返回按鈕導回 `/`

- **GIVEN** 使用者位於 `/tour` 並捲動至 ClosingStage
- **WHEN** 使用者點擊「回到完整指南」按鈕
- **THEN** URL 變為 `/`，且播放 `nav-back` 過場（新內容由左側滑入）
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「ClosingStage 返回按鈕回到首頁播放返回過場」（E2E 驗收，合併前 gate）

#### Scenario: Skip 按鈕導向 `/#court`

- **GIVEN** 使用者位於 `/tour`
- **WHEN** 使用者點擊右下角「跳過 →」按鈕
- **THEN** URL 變為 `/#court`，頁面捲動位置位於 court section，且播放 `nav-back` 過場（新內容由左側滑入）
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「跳過按鈕回到首頁播放返回過場」（E2E 驗收，合併前 gate）；網址與捲動位置另由既有 `nextjs-pickball/tests/e2e/specs/tour.spec.ts`「Skip 按鈕導向 /#court」守住（既有，不改）

#### Scenario: 英文語系下的入口同樣帶方向性過場

- **GIVEN** 使用者位於 `/en`
- **WHEN** 使用者點擊首頁 CTA；之後在 `/en/tour` 點擊「跳過 →」
- **THEN** 網址依序變為 `/en/tour`、`/en/#court`（或等價的 `/en#court`），過場方向與中文版相同（前進由右滑入、返回由左滑入）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`，test 名稱「英文首頁 CTA 與跳過按鈕播放與中文相同方向的過場」（E2E 驗收，合併前 gate）；轉傳契約另由既有 `nextjs-pickball/i18n/navigation.test.tsx`，it 名稱「Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」與「useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」守住（既有，不改）

### Requirement: stage 2 玩家成長資料純資料化

系統 SHALL 將 PlayerGrowthStage 折線圖所需之台灣匹克球玩家年度資料抽出為 `nextjs-pickball/data/tour/playerGrowth.ts`：資料 SHALL 為 `readonly` 陣列，每筆含 `year`（西元年）、`players`（人數）兩欄；至少包含 6 筆年度（2020–2025），年份遞增不重複，人數遞增。

#### Scenario: playerGrowth 資料形狀正確

- **GIVEN** 已建立 `nextjs-pickball/data/tour/playerGrowth.ts`
- **WHEN** 執行對應 Vitest
- **THEN** 匯出之常數為 readonly array、長度 ≥ 6、年份從 2020 起遞增不重複、`players` 數值遞增
- **TEST** `nextjs-pickball/data/tour/playerGrowth.test.ts` 中 `it('提供至少 6 筆年度資料且年份與人數均遞增')`

### Requirement: 互動體驗的英文語系呈現

`/en/tour` 的六個 stage SHALL 以英文呈現標題、區域名稱（`aria-label`）、SVG 圖中文字（場地名稱、圖例、廚房線、犯規印章等）、說明文字與按鈕，進度條的無障礙名稱與「跳過」按鈕亦同；文案取自 `tour` namespace，英文譯名依 runbook 術語表。台灣玩家人數屬在地內容，英文標題 SHALL 標示 Taiwan。`data-stage-id`、stage 順序、動畫與 reduced-motion 終點狀態不因語系而異。英文首頁 CTA SHALL 導向 `/en/tour`，跳過與返回按鈕 SHALL 回到 `/en`。中文 `/tour` SHALL 與變更前逐字相同，例外只有「結尾的測驗入口」、僅供報讀器的 `h1`（見 `site-page-structure`）與兩跳規則 stage 的文字。主 spec 其他 Requirement 寫明的中文文案（如首頁 CTA「進入完整體驗 →」、「回到完整指南」按鈕、「跳過 →」按鈕與「準備好開始了嗎？」標題）指 `zh-TW` 語系，英文依本 Requirement。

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
- **THEN** 與快照完全相同；快照只隨「結尾的測驗入口」、`h1`「匹克球互動體驗」與「兩跳規則 stage 的內容」更新，差異限於最後一個 stage 多出的入口文字、第一個 stage 之前多出的 `h1` 文字與兩跳規則 stage 標題之後多出的文字，強調片段與無障礙名稱不變（既有 `tests/e2e/specs/tour.spec.ts` 的 `STAGE_ARIAS` 因此不需修改）
- **驗收**：`nextjs-pickball/app/[locale]/tour/page.zh-text.test.tsx`，it 名稱「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在這三項實作的同一 commit 以 `-u` 更新）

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

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊

`/tour` 與 `/en/tour` 在 320×568 的視窗 SHALL NOT 水平捲動；六個 stage 的文字元素（含標題、說明、按鈕、材質卡片與球場計數列）與圖（`<svg>` 及球場對比圖外框）SHALL 完整落在視窗左右緣內，stage 內容 SHALL NOT 超出 stage 可視高度，且 SHALL NOT 與右下角「跳過」按鈕重疊；最後一個 stage 的「回到完整指南」按鈕 SHALL 完整落在 `<main>` 可視範圍內。直放、寬度小於 480px 且可視高度不超過 660px 的手機（瀏覽器工具列占去高度時）SHALL 使用同一組版面，並在寬 375px、高 553px 以上符合相同的要求。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `compact` 變體表達（左右內距除外）；橫放的矮視窗見「互動體驗在手機橫放時不裁切」，標題的左右內距見「標題不與左側進度條重疊」。左側進度條是 4px 寬的裝飾，與圖重疊不在此限。

#### Scenario: 320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 各 stage 捲到上緣與 `<main>` 上緣對齊（差 ≤ 1px）後量測，不可見或寬高為 0 的元素不計；頁面與 `<main>` 皆不水平捲動；每個 stage 的 `scrollHeight` 不大於 `clientHeight`；stage 內每個含直接文字的非 SVG 元素與每個最外層 `<svg>` 的左右緣都在 0～320 之內、上下緣在 `<main>` 可視範圍內，且外框都不與「跳過」按鈕外框相交（容差 1px）；最後一個 stage 的「回到完整指南」按鈕完整落在 `<main>` 可視範圍內
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario；按鈕以 `messages/en.json` 的 `tour.skip`、`tour.backToGuide` 定位
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 小螢幕樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `compact:` 與一個 `max-md:` 的 class
- **THEN** `compact:` 的規則限定在寬度小於 375px，或寬度小於 480px 且高度不超過 660px，並排在 `max-md:` 的規則之後
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「小螢幕樣式在窄螢幕與較矮的直放手機生效，並蓋過寬度斷點」

#### Scenario: 較矮的直放手機

- **GIVEN** 視窗依序為 375×553、430×660 與 375×661，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「直放高度較矮時互動體驗不裁切且不與跳過按鈕重疊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「直放高度較矮時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 375px 以上的版面不變

- **WHEN** 檢查調整窄螢幕或矮視窗版面的 change 對 `nextjs-pickball/components/tour/` 的 diff，內容重做的兩跳規則 stage 與放大圖中文字的 change 除外
- **THEN** 只有新增的 class token，且每個新增 token 都以 `max-[375px]:`、`compact:` 或 `short:` 開頭，例外只有讓標題避開左側進度條、讓廚房段落說明文字離開螢幕邊緣的 `min-[375px]:max-md:px-10`，與球場大小段落為「跳過」留空間的 `max-md:pb-14`；既有 token 除 `max-[375px]:` 改名為 `compact:` 外沒有刪除或改寫；既有 test「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」照常通過
- **驗收**：tasks.md 指令驗收紀錄（token 比對）與合併前 gate

### Requirement: 換頁過場依 transition type 播放方向性動畫

`nextjs-pickball/app/site-document.tsx`（`[locale]/layout.tsx` 與 `global-not-found.tsx` 共用的文件外殼）的主內容 SHALL 由 React `<ViewTransition>` 包覆，`nextjs-pickball/next.config.ts` SHALL 啟用 `experimental.viewTransition`。外殼跨導覽不重新掛載，換頁對它是 `update` 而非 `enter`／`exit`，因此其 `update`、`enter`、`exit` SHALL 皆把 `nav-forward`、`nav-back` 對應到同名 class，其他 type 與無 type 的 transition（含初次載入、瀏覽器上一頁）SHALL 為 `none`。`nextjs-pickball/app/globals.css` SHALL 以這兩個 class 套用方向：前進時新內容由右滑入，返回時由左滑入。

#### Scenario: 前進與返回播放相反方向的過場

- **GIVEN** 使用者位於 `/`
- **WHEN** 點擊首頁 CTA 進入 `/tour`，再點擊「跳過 →」回到首頁
- **THEN** 兩次導覽各啟動一次 view transition，transition types 依序含 `nav-forward`、`nav-back`；前進時 `::view-transition-new` 的 `vt-slide` 動畫 `--slide-offset` 為 `60px`、`::view-transition-old` 為 `-60px`，返回時兩者對調
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「首頁 CTA 進入 /tour 播放前進過場」與「跳過按鈕回到首頁播放返回過場」（E2E 驗收，合併前 gate）

#### Scenario: 沒有 transition type 的導覽不播放過場

- **GIVEN** 使用者由首頁經 CTA 進入 `/tour`
- **WHEN** 使用者按瀏覽器「上一頁」
- **THEN** 網址回到 `/`，且這次導覽不啟動 view transition
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「瀏覽器上一頁不播放過場」（regression guard：`main` 上同樣不啟動）

### Requirement: 換頁過場尊重 prefers-reduced-motion

使用者啟用 `prefers-reduced-motion: reduce` 時，`nextjs-pickball/app/globals.css` SHALL 將 `::view-transition-old(*)`、`::view-transition-new(*)`、`::view-transition-group(*)` 的動畫時長與延遲設為 0，內容瞬間切換、不做位移。過場是否啟動與 transition type SHALL NOT 因此改變。

#### Scenario: reduced motion 下換頁不做位移動畫

- **GIVEN** 使用者瀏覽器 `prefers-reduced-motion: reduce` 啟用，位於 `/`
- **WHEN** 使用者點擊首頁 CTA
- **THEN** URL 變為 `/tour`，啟動一次 transition types 含 `nav-forward` 的 view transition，且其所有 `::view-transition-*` 動畫的時長與延遲皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`，test 名稱「reduced motion 下換頁過場時長為 0」（E2E 驗收，合併前 gate）

### Requirement: 首屏裝飾不攔截點擊

首屏底部的向下箭頭為純裝飾，SHALL NOT 攔截點擊。它平時不與 CTA 重疊（見 `pickleball-guide-page`「首屏向下箭頭置中且不與按鈕重疊」）；即使字級放大等情況造成重疊，CTA 仍 SHALL 可點擊。

#### Scenario: 向下箭頭與 CTA 重疊時 CTA 仍可點擊

- **GIVEN** 視窗較矮（1280×720 的英文首頁）且啟用減少動態；字級放大等情況使箭頭與 CTA 重疊時亦同
- **WHEN** 使用者點擊 CTA
- **THEN** 進入互動體驗；箭頭帶有 `pointer-events-none`
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「裝飾用的向下箭頭不攔截點擊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」（既有 E2E，合併前 gate）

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

### Requirement: `/tour` 的標題、描述與搜尋收錄

系統 SHALL 為 `nextjs-pickball/app/[locale]/tour/page.tsx` 提供獨立 metadata：title 為「匹克球新手完全入門 · 互動體驗 | 匹克球指南」、description 為「用捲動的方式快速看完匹克球規則與器材重點，6 個互動場景帶你 5 分鐘上手」。`/tour` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false`（兩個語系皆同，layout 亦不設定 robots，見 `i18n`；本頁 SHALL NOT 自行設定 robots）。

`/tour` 與 `/en/tour` SHALL 列入網站地圖，SHALL NOT 標示 priority；主要網址見 `i18n`「公開頁宣告自己語系的主要網址」。

#### Scenario: `/tour` head 中 title 與 description 設定正確

- **GIVEN** 完成實作
- **WHEN** 訪問 `/tour` 並檢查 document head
- **THEN** title 含「匹克球新手完全入門 · 互動體驗」、meta description 為上述定義之文字
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」

#### Scenario: `/tour` 列入網站地圖且不標示優先度

- **WHEN** 呼叫 `nextjs-pickball/app/sitemap.ts` 的預設匯出
- **THEN** 結果含 `/tour` 與 `/en/tour` 的正式站絕對網址，且兩個項目都只有 `url` 欄位
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

### Requirement: 兩跳規則 stage 的內容

兩跳規則的 stage SHALL 以側視球場自動演出一個來回：球網、發球員與接發球員，球依序經過發球、落地、回發球、落地、第三拍，最後由接發球員在第四拍凌空截擊。四拍 SHALL 在圖中以 1～4 編號，圖外另有對應的文字；兩次落地的位置 SHALL 留下標記。圖下 SHALL 固定有一行說明，不必操作就看得到規則。球的位置與軌跡 SHALL 由同一個純函式計算，每次過網 SHALL 高於網頂。演出 SHALL 在 5 秒內結束；減少動態時 SHALL 直接顯示四拍與兩次落地都標好的畫面。規則以規則書 10.A 為準：發球與回發球都要先落地。規格 SHALL NOT 以座標、透明度等實作常數描述畫面。

#### Scenario: 發球與回發球都先落地才被擊出

- **WHEN** 以 0 到 1 的進度逐點求值球的位置
- **THEN** 球恰好觸地兩次：第一次在第 1 拍之後、第 2 拍之前，第二次在第 2 拍之後、第 3 拍之前
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「發球與回發球都先落地，才被下一拍擊出」

#### Scenario: 第四拍是凌空截擊

- **WHEN** 求值第 3 拍擊出後到結束的球的位置
- **THEN** 球沒有觸地，最後停在接球方半場、廚房線之外、離地的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「第四拍在廚房外凌空截擊，之前沒有第三次落地」

#### Scenario: 每次過網都高於網頂

- **WHEN** 求值球經過球網水平位置的所有時刻
- **THEN** 恰有三次過網，球的下緣都高於網頂
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「三次過網都高於網頂」

#### Scenario: 球不會瞬間跳動

- **WHEN** 以固定的小間隔求值整段進度
- **THEN** 相鄰兩點的距離都小於球的半徑，球也沒有低於地面
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「球的移動連續且不會穿過地面」

#### Scenario: 軌跡與球的路線相同

- **WHEN** 讀取軌跡點
- **THEN** 每個軌跡點都等於球在該點出現時刻的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「軌跡點都在球實際經過的位置上」

#### Scenario: 終點畫面的標記完整

- **WHEN** 以進度 1 求值四拍編號、兩次落地標記與軌跡
- **THEN** 全部完全可見
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「終點畫面看得到四拍編號、兩次落地與完整軌跡」

#### Scenario: 不必操作就看得到規則

- **WHEN** 以中文語系渲染兩跳規則的 stage
- **THEN** 圖外依序列出「1 發球」「2 回發球」「3 第三拍」「4 可以截擊」；可見的說明為「發球和回發球都要先落地才能打，從第四拍起可以直接截擊。」
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「圖外依序列出四拍並顯示一行說明」

#### Scenario: 減少動態

- **GIVEN** 系統設定為減少動態
- **WHEN** 渲染兩跳規則的 stage
- **THEN** 四拍編號與兩個落地標記一開始就完全可見
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「減少動態時直接顯示四拍編號與兩次落地」

#### Scenario: 英文語系

- **GIVEN** 語系為 `en`
- **WHEN** 渲染兩跳規則的 stage，並切換到犯規對照
- **THEN** 兩種畫面的文字都不含中日韓字元，四拍文字等於 `en.json` 的對應值
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「英文語系的兩跳規則與犯規對照為英文」

#### Scenario: 演出時間

- **WHEN** stage 以自訂的秒數與等速啟動進場動畫
- **THEN** `useStageProgress` 把設定原樣交給 `useEnterAnimationProgress`，後者以該秒數與速度啟動動畫；沒有自訂的 stage 維持 1.5 秒
- **驗收**：`nextjs-pickball/components/tour/shared/ScrollTimelineProvider.test.tsx`，it 名稱「stage 可自訂進場動畫的秒數與速度」；`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「演出等速且在 5 秒內結束」；`nextjs-pickball/hooks/useEnterAnimationProgress.test.ts`，it 名稱「以自訂的秒數與速度啟動動畫」

### Requirement: 直接截擊回發球的犯規對照

兩跳規則的 stage SHALL 提供一個按鈕「如果直接截擊回發球？」。按下後同一個畫面 SHALL 停在發球方於回發球落地前截擊的瞬間，標出「犯規」並把說明換成原因，按鈕文字變為「回到正確打法」；再按一次 SHALL 恢復原本的畫面。擊球位置 SHALL 在廚房之外，避免與廚房規則混淆。兩種說明 SHALL 占用相同的空間，切換時版面不位移。這個操作是選用的，SHALL NOT 使用拖曳或滑桿。

#### Scenario: 停在回發球落地之前

- **WHEN** 求值犯規對照停住的進度
- **THEN** 第一次落地已標出、第二次落地與第 3 拍尚未標出；球已過網、離地，位於發球方半場的廚房線之外，且在發球員打得到的位置
- **驗收**：`nextjs-pickball/components/tour/stages/twoBounceScene.test.ts`，it 名稱「犯規對照停在回發球落地之前，擊球點在廚房外」

#### Scenario: 犯規對照的畫面

- **GIVEN** 減少動態
- **WHEN** 按下「如果直接截擊回發球？」
- **THEN** 四拍編號只看得到前兩拍，落地只看得到第一次；球在擊球點、發球員在球旁
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「犯規對照停在回發球落地之前，發球員移到球旁」

#### Scenario: 切換與恢復

- **WHEN** 按下「如果直接截擊回發球？」，再按「回到正確打法」
- **THEN** 第一次按下後圖中出現「犯規」，可見的說明變為「回發球還沒落地，發球方就直接截擊：發球方犯規。」；第二次按下後「犯規」消失、說明與按鈕文字恢復
- **驗收**：`nextjs-pickball/components/tour/stages/TwoBounceStage.test.tsx`，it 名稱「按下後顯示犯規與原因，再按一次恢復」

### Requirement: 互動體驗在手機橫放時不裁切

視窗高度不超過 480px 且寬度至少 480px 時，`/tour` 與 `/en/tour` 的六個 stage SHALL 改用矮視窗版面：縮小標題、圖與間距，需要時圖文左右並排。每個 stage 的標題 SHALL 完整在導覽列以下，文字與圖 SHALL 完整在 stage 可視範圍內，且 SHALL NOT 與「跳過」按鈕重疊；最後一個 stage 的按鈕 SHALL 完整可見。以上完整性在寬 640px、高 290px 以上的視窗 SHALL 成立；更小的橫放視窗不保證。球場大小、兩跳規則與廚房三個 stage 的內容比可用高度高時，SHALL 從 stage 上方開始排、只往下延伸，這是 stage 垂直置中的例外。停靠捲動、內容與順序不變。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `short` 變體表達，SHALL NOT 影響其他視窗大小。

#### Scenario: 矮視窗樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `short:` 與一個 `max-md:` 的高度 class
- **THEN** `short:` 的規則限定在寬度至少 480px 且高度不超過 480px，並排在 `max-md:` 的規則之後，因此會蓋過它
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點」

#### Scenario: 中文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360、802×293 與 640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度；兩跳規則 stage 的兩種說明都納入檢查
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「手機橫放時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 英文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360、802×293 與 640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

### Requirement: 標題不與左側進度條重疊

`/tour` 與 `/en/tour` 在寬 360～430px 的直向手機視窗，每個 stage 的標題與兩跳規則的四拍文字 SHALL NOT 與左側進度條重疊。一行放不下時 SHALL 在進度條右側換行，SHALL NOT 為此縮小字級，也 SHALL NOT 移動或隱藏進度條。圖與進度條重疊不在此限。

#### Scenario: 英文標題在常見手機寬度避開進度條

- **GIVEN** 視窗高 667px、寬依序為 360、375、390、412、430px，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲到定位
- **THEN** 標題每一行文字與兩跳規則四拍文字的外框，都不與進度條的外框相交
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」（在既有 test 末尾加上檢查；E2E 驗收，合併前 gate）

### Requirement: 廚房段落的說明文字與螢幕邊緣保持距離

`/tour` 與 `/en/tour` 在寬 360～430px 的直向手機視窗，廚房段落的說明文字 SHALL 距離螢幕左右緣至少 16px。

#### Scenario: 常見手機寬度下說明文字不貼邊

- **GIVEN** 視窗高 667px、寬依序為 360、375、390、412、430px，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，等字型載入完成後量測廚房段落說明文字的每一行
- **THEN** 每一行的左緣不小於 16px，右緣不大於視窗寬度減 16px
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「手機直向時廚房段落的說明文字離螢幕兩側至少 16px」（E2E 驗收，合併前 gate）

### Requirement: 互動體驗的次要文字清楚可讀

`/tour` 深色底上的白色文字（含 SVG 圖中的文字）不透明度 MUST ≥ 50%，對 `slate-900` 的對比因此 ≥ 4.5:1。廚房段落地板色帶上的文字，在警戒紅顯示時對色帶的對比 MUST ≥ 4.5:1。

#### Scenario: 白色文字的不透明度

- **WHEN** 讀取 `components/tour/` 下所有元件的原始碼
- **THEN** `text-white/<數字>` 皆 ≥ 50；`<text>` 的 `rgba(255,255,255,…)` 填色皆 ≥ 0.5
- **驗收**：`nextjs-pickball/components/tour/text-contrast.test.ts`，it 名稱「白色文字的不透明度至少 50%」

#### Scenario: 廚房色帶上的文字

- **WHEN** 依動畫進度 0.5～1 計算警戒紅色帶疊在深色底上的實際顏色
- **THEN** 「廚房」與「還沒落地！」的文字色對它的對比皆 ≥ 4.5:1
- **驗收**：`nextjs-pickball/components/tour/text-contrast.test.ts`，it 名稱「廚房色帶上的文字對警戒紅至少 4.5:1」

### Requirement: 互動體驗的圖中文字在手機上可讀

`/tour` 與 `/en/tour` 的 SVG 圖中文字，在直放 320×568 以上與橫放 640×290 以上的視窗，實際顯示大小 SHALL 至少 10px，包含切到犯規對照時才出現的文字。文字 MUST 完整落在圖內，彼此 MUST NOT 重疊。

#### Scenario: 圖中文字的最小字級

- **WHEN** 分別以中文與英文渲染互動體驗頁，切到犯規對照，依每張圖的 `viewBox` 與小螢幕、橫放（視窗高 290px）兩組版面的寬高換算字級，倍率取寬、高兩者較小的
- **THEN** 每個 `<text>` 都至少 10px
- **驗收**：`nextjs-pickball/components/tour/diagram-text-size.test.tsx`，it 名稱「中文的圖中文字在最窄版面至少 10px」與「英文的圖中文字在最窄版面至少 10px」

#### Scenario: 瀏覽器中的字級與範圍

- **GIVEN** 視窗依序為 320×568、375×553、430×660、375×661，以及橫放的 667×375、844×390、640×360、802×293、640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 每個 `<text>` 的實際字級至少 10px、外框在所屬的圖內，同一張圖的文字外框互不重疊
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts` 與 `nextjs-pickball/tests/e2e/i18n/tour.spec.ts` 既有的窄螢幕、較矮直放與橫放 test（共用 `tests/e2e/helpers/tour-narrow-layout.ts`；E2E 驗收，合併前 gate）
