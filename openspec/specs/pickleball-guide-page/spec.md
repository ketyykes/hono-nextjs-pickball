## Purpose

定義匹克球新手指南頁面（`/`）的完整規格，包含頁面結構、元件架構、資料層、互動行為與視覺動畫。

本頁為站台首頁，內容涵蓋 Part 01 規則（場地、發球、計分、犯規、非截擊區）與 Part 02 選購
（材質、規格、品牌、台灣市場、入門套組）共 10 個 section，並提供 fixed overlay 的 TocBar
快速導覽、捲動觸發的進場動畫，以及通往 `/tour` 完整體驗的 CTA。

## Requirements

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

### Requirement: 共用展示元件全部建構於 shadcn 元件之上

系統的 BrandCard、TipCard、HighlightBox、MythRow（之 myth/fact cell）SHALL 使用 shadcn `Card` 為基底；4 張比較表 SHALL 使用 shadcn `Table`；所有 badge 樣式 SHALL 使用 shadcn `Badge`；分隔線 SHALL 使用 shadcn `Separator`。

#### Scenario: 比較表使用 shadcn Table

- **GIVEN** 進入 Court / Materials / Specs / TwMarket section
- **WHEN** 渲染表格
- **THEN** 四個 section 皆使用 `ComparisonTable`，其 DOM 由 shadcn `Table`、`TableHeader`、`TableBody`、`TableRow`、`TableHead`、`TableCell` 組成（使用端：`CourtSection.tsx`、`MaterialsSection.tsx`、`SpecsSection.tsx`、`TwMarketSection.tsx`）

#### Scenario: Badge 不在本專案擴充 variants

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/components/ui/badge.tsx`
- **THEN** 檔案內容與 `pnpm dlx shadcn@latest add badge` 當前產出一致（本專案未自行新增 variant）；所有顏色變化由使用端 className 控制

### Requirement: 色票全對應 Tailwind palette 或 shadcn token

系統 SHALL NOT 在 `nextjs-pickball/app/globals.css` 的 `@theme inline` 內新增任何匹克球專用色票變數（例如 `--color-pickle-green`）。所有色彩 SHALL 透過既有 Tailwind palette utility（如 `lime-400`、`slate-900`、`orange-500`、`emerald-700`、`amber-400`）或既有 shadcn semantic token（`background`、`foreground`、`muted`、`muted-foreground`、`border`、`card`）表達。

#### Scenario: index.css 不新增品牌色變數
- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/globals.css` 的 `@theme inline` 區塊
- **THEN** 不存在 `--color-pickle-green`、`--color-court-blue`、`--color-court-surface`、`--color-accent-coral`、`--color-accent-yellow` 任何一條

### Requirement: keyframes 與對應 utility 寫在 nextjs-pickball/app/globals.css

系統 SHALL 在 `nextjs-pickball/app/globals.css` 只定義**實際被使用**的 `@keyframes` 與對應 `animate-*` utility class，SHALL NOT 保留零使用的定義。

Hero 浮球 SHALL 套用 `animate-float-ball`（`floatBall`）；scroll indicator SHALL 套用 `animate-bounce-down`（`bounceDown`）；scoreboard 換發提示 SHALL 套用 `animate-rally-feedback`（`rallyFeedback`）。

啟用 `prefers-reduced-motion: reduce` 時，前兩者 SHALL 停止；換發提示見 `scoreboard`「視覺回饋 Toast」。

Hero 進場 SHALL 由 motion 的 `staggerChildren` 提供，SHALL NOT 使用 CSS keyframe（避免同一效果存在兩套機制）；section 捲入淡入亦由 motion 負責。

#### Scenario: Hero 浮球持續上下漂浮

- **GIVEN** 使用者未啟用減少動態並開啟頁面
- **WHEN** Hero 渲染完成
- **THEN** 浮球元素的 computed style 含有名稱為 `floatBall`（或對應 utility class `animate-float-ball`）的動畫且 `iteration-count` 為 `infinite`
- **驗收**：`nextjs-pickball/app/globals.reduced-motion.test.ts`，it 名稱「未啟用減少動態時三個動畫維持原設定」

#### Scenario: scroll indicator 持續上下跳動

- **GIVEN** 使用者未啟用減少動態，停留於 Hero 且尚未捲動
- **WHEN** 渲染 scroll indicator
- **THEN** scroll indicator 元素套用 `animate-bounce-down`（對應 `@keyframes bounceDown`）且 `iteration-count` 為 `infinite`
- **驗收**：`nextjs-pickball/app/globals.reduced-motion.test.ts`，it 名稱「未啟用減少動態時三個動畫維持原設定」

#### Scenario: 不存在零使用的動畫定義

- **WHEN** 對 `nextjs-pickball/app/globals.css` 定義的每個 `animate-*` utility，於 `nextjs-pickball/app/**` 與 `nextjs-pickball/components/**` 搜尋其使用處
- **THEN** 每個 utility 至少有一處使用；`animate-fade-in`、`animate-slide-up`、`animate-scale-in` 已連同其 `@keyframes` 一併移除
- **驗收**：指令驗收（test-plan「指令驗收」第 1 列）

#### Scenario: 不存在 fadeUp 動畫

- **WHEN** 於 `nextjs-pickball/app/globals.css` 搜尋 `fadeUp` 或 `animate-fade-up`
- **THEN** 零命中 —— Hero 進場改由 motion `staggerChildren` 提供（`nextjs-pickball/components/guide/Hero.tsx`），不再需要 CSS 版本
- **驗收**：指令驗收（test-plan「指令驗收」第 2 列）

#### Scenario: 減少動態時浮球與向下箭頭停止動畫

- **GIVEN** 使用者啟用 `prefers-reduced-motion: reduce`
- **WHEN** 檢查 `nextjs-pickball/app/globals.css` 的減少動態區塊
- **THEN** `.animate-float-ball` 與 `.animate-bounce-down` 的 `animation` 為 `none`
- **驗收**：`nextjs-pickball/app/globals.reduced-motion.test.ts`，it 名稱「減少動態時浮球與向下箭頭停止動畫」

### Requirement: 互動行為由三支 hooks 提供且各有 smoke test

系統 SHALL 提供三支 scroll / observer React hooks：`useScrollShadow`、`useScrollSpy`、`useScrolledPast`，分別位於 `nextjs-pickball/hooks/`。每支 hook SHALL 有對應 `*.test.ts` 檔，包含至少一個 happy-path scenario。`useScrolledPast` SHALL 接受 `threshold: number | (() => number)`：為 `number` 時以該值為固定門檻，為 function 時於每次 scroll 事件呼叫以取得當前門檻（供動態讀取 `window.innerHeight - navHeight` 等情境）。

本 capability 只擁有上述三支；`nextjs-pickball/hooks/` 下其餘 hook 歸屬其他 capability（`useQuiz` → quiz；`useRosterStore`、`useRemoteRosterStore` → player-roster；`useRoundStore`、`useRemoteRoundStore`、`useRoundTimer` → round-lifecycle；`useRemoteHistory` → match-history；`useScoreboardStore`、`useRemoteScoreboardStore`、`useRemoteMatchSlotStore`、`useFullscreen`、`useOrientation`、`useFocusMode` → scoreboard；`useEnterAnimationProgress`、`useReducedMotion` → tour-experience；`useSession` → auth；`useRecordingSession`、`useLeaveConfirm`、`useDraggablePosition` → scoreboard-recording）。

此歸屬清單為 `nextjs-pickball/hooks/` 跨 capability 分工的**單一來源**。其他 capability 於該目錄新增 hook 時，其 change SHALL 一併更新此清單 —— 否則本 capability 的規格會單邊失真。此規則已失效兩次：`4c5b724` 新增 `useFocusMode` 時只更新了 `scoreboard` 規格；change `add-player-roster`（實作 commit `d00fea6`、歸檔 commit `0974918`）新增 `useRosterStore` 時只更新了 `player-roster` 規格，且該 change 的 proposal 還明文宣告「對 `pickleball-guide-page` 無影響」—— 新增 hook 前 SHALL 直接核對本清單，SHALL NOT 以「本 capability 與 pickleball-guide-page 無關」推論無影響。

此清單與 `nextjs-pickball/hooks/` 的實際檔案 SHALL 由自動化守衛測試雙向驗證：目錄下每支 hook 都要出現在清單段落內，且清單段落提及的每個 hook 名稱都要有對應檔案。比對範圍 SHALL 限定為本 Requirement 起始至「此歸屬清單為」之前的兩段（本 capability 自己的三支，加其餘 capability 的歸屬），SHALL NOT 涵蓋其後的先例敘述 —— 先例句本身就會提到 hook 名稱，納入比對會讓「清單漏列、但先例句提過」的 hook 靜默通過（開發時實測確認過此漏洞）。散文規則已證實擋不住漏更新（上述兩次先例），守衛測試把它變成會轉紅的失敗。

#### Scenario: useScrollShadow 在 scrollY 超過 threshold 時回傳 true
- **GIVEN** 測試環境呼叫 `useScrollShadow(100)`
- **WHEN** `window.scrollY` 設為 150 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrollShadow.test.ts`，it 名稱「應在 scrollY 超過 threshold 時回傳 true」

#### Scenario: useScrollSpy 回傳目前可視 section 的 id
- **GIVEN** 測試 mock 了 IntersectionObserver 並呼叫 `useScrollSpy(['court', 'serve'])`
- **WHEN** 模擬 `serve` section 的開頭越過判定線（callback 觸發 entry.isIntersecting=true）
- **THEN** hook 回傳值為 `'serve'`
- **驗收**：`nextjs-pickball/hooks/useScrollSpy.test.ts`，it 名稱「應回傳目前可視 section 的 id」

#### Scenario: useScrolledPast 在 scrollY 超過固定 threshold 時回傳 true
- **GIVEN** 測試環境呼叫 `useScrolledPast(500)`
- **WHEN** `window.scrollY` 設為 600 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrolledPast.test.ts`，it 名稱「應在 scrollY 超過固定 threshold 時回傳 true」

#### Scenario: useScrolledPast 以 function threshold 動態判定
- **GIVEN** 測試環境呼叫 `useScrolledPast(() => window.innerHeight - 56)`，並將 `window.innerHeight` 設為 800（門檻 = 744）
- **WHEN** `window.scrollY` 設為 800 並 dispatch `scroll` 事件
- **THEN** hook 回傳值為 `true`
- **驗收**：`nextjs-pickball/hooks/useScrolledPast.test.ts`，it 名稱「應以 function threshold 動態判定是否已捲過門檻」

#### Scenario: hooks 目錄的每支 hook 都在歸屬清單內
- **GIVEN** `nextjs-pickball/hooks/` 下所有非測試檔的 hook
- **WHEN** 於清單段落（Requirement 起始至「此歸屬清單為」之前）內搜尋每支 hook 的名稱
- **THEN** 無任何一支缺漏（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/hooks/hooksInventory.test.ts`，it 名稱「hooks 目錄下每支 hook 都能在規格的歸屬清單中找到」

#### Scenario: 歸屬清單提及的 hook 都有對應檔案
- **GIVEN** 清單段落內提及的所有以 `use` 開頭的 hook 名稱
- **WHEN** 逐一檢查 `nextjs-pickball/hooks/` 是否存在同名 `.ts` 或 `.tsx` 檔
- **THEN** 無任何一個名稱指向不存在的檔案（hook 被移除或改名時清單須同步）
- **驗收**：`nextjs-pickball/hooks/hooksInventory.test.ts`，it 名稱「歸屬清單提及的每個 hook 名稱都有對應檔案」

### Requirement: 沿用 hooks 控制 sticky shadow / 主動 TOC link / scroll fade-in

`HomePage`、`TocBar` 與 section 元件 SHALL 透過 `useScrollShadow`、`useScrollSpy`、`useScrolledPast` 三支 hooks 提供等同於原型的互動體驗。TocBar SHALL 以 `useScrolledPast(() => window.innerHeight - navHeight)` 判定是否已捲離 Hero，並以此切換兩種視覺狀態：Hero 範圍內為透明底 + 極輕 backdrop-blur + 白色/半透明白文字；捲離 Hero 後為白底 + `shadow-sm` + 深色文字。`useScrollShadow` 保留供「單純 scrollY 超過固定門檻即加陰影」情境使用，TocBar 不直接依賴此 hook。

section 的捲入淡入不再由 hook 提供，改由 motion `whileInView` 負責，見「section 捲入視窗時以 motion whileInView 淡入」Requirement。

#### Scenario: TocBar 在 Hero 範圍內顯示為透明底 + 極輕 backdrop-blur
- **GIVEN** 使用者位於首頁且 `window.scrollY` 未超過 `window.innerHeight - navHeight`
- **WHEN** 渲染 TocBar
- **THEN** TocBar 根元素 className 含 `bg-slate-900/30` 與 `backdrop-blur-sm`，不含任何 `shadow-*`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TocBar 在 Hero 範圍內為透明底且不帶 shadow」

#### Scenario: TocBar 在捲離 Hero 後切換為白底 + shadow-sm
- **GIVEN** 使用者位於首頁
- **WHEN** `window.scrollY > window.innerHeight - navHeight` 並 dispatch `scroll` 事件
- **THEN** TocBar 根元素 className 含 `bg-background/90`、`shadow-sm` 與 `backdrop-blur-md`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TocBar 在捲離 Hero 後為白底加 shadow-sm」

#### Scenario: TOC link 在對應 section 進入視窗時高亮
- **GIVEN** 使用者捲動到 `#kitchen` section
- **WHEN** `useScrollSpy` 判定 `#kitchen` 為目前段落（見「目錄列跟著目前的段落捲動」）
- **THEN** TocBar 中 `href="#kitchen"` 的連結具有 active style（由 `useScrollSpy` 回傳值控制）
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: TOC 項目與 section 錨點一一對應
- **GIVEN** `nextjs-pickball/data/guide/tocItems.ts` 定義 10 個 TOC 項目
- **WHEN** 比對每個 item 的 `id` 與 `nextjs-pickball/components/guide/` 下 section 元件實際渲染的 `id` 屬性
- **THEN** 每個 TOC id 都能找到對應的 section id（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」

### Requirement: 拆檔結構符合 components / data / hooks 三層

系統 SHALL 將實作拆成下列檔案結構：

- `nextjs-pickball/app/[locale]/page.tsx`：純組合，不含資料宣告
- `nextjs-pickball/components/guide/`：頂層至少包含 13 個 `*Section`（`CourtSection`、`ServeSection`、`ScoringSection`、`FoulsSection`、`KitchenSection`、`MaterialsSection`、`SpecsSection`、`BrandsSection`、`TwMarketSection`、`StarterSection`、`ShotTermsSection`、`PlayHabitsSection`、`SkillLevelsSection`）與 `Hero`、`TocBar`、`PartDivider`、`Conclusion`、`CourtDiagram`；另有 `HeroTourCta`，其行為由 tour-experience capability 規範
- `nextjs-pickball/components/guide/shared/`：7 個共用元件（`BrandCard`、`TipCard`、`HighlightBox`、`MythRow`、`Section`、`ComparisonTable`、`PriceStars`）
- `nextjs-pickball/data/guide/`：10 個資料檔（tocItems、courtComparison、paddleMaterials、paddleWeights、brands、twMarketPrices、kitchenMyths、shotTerms、playHabits、skillLevels）
- `nextjs-pickball/hooks/`：本 capability 擁有 3 支（useScrollShadow、useScrollSpy、useScrolledPast）+ 各自 `.test.ts`；目錄下另有歸屬其他 capability 的 hook，清單見「互動行為由三支 hooks 提供且各有 smoke test」Requirement。該數量會隨其他 capability 增修而變動，SHALL NOT 於此寫死

驗收 SHALL 以「必要檔案是否存在」表述，SHALL NOT 使用「恰好 N 個檔」的數量斷言 —— 後者會在其他 capability 於同目錄新增檔案時誤報。

#### Scenario: HomePage 不含資料宣告

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/[locale]/page.tsx`
- **THEN** 檔案不含品牌資料、表格資料、myth/fact 資料、擊球術語、該做／不該做條目或實力分級的 inline 陣列；所有 list-driven 內容由對應 `nextjs-pickball/data/guide/*.ts` 匯入

#### Scenario: 每個 data 檔以 named export 提供常數

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/data/guide/` 下任一檔案
- **THEN** 提供至少一個具型別標註的 named export 常數，可被 section 元件 import

#### Scenario: shared 目錄含全部必要共用元件

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/shared/` 下的 `.tsx` 檔（不含 `*.test.tsx`）
- **THEN** `BrandCard.tsx`、`TipCard.tsx`、`HighlightBox.tsx`、`MythRow.tsx`、`Section.tsx`、`ComparisonTable.tsx`、`PriceStars.tsx` 皆存在

#### Scenario: guide 目錄頂層含全部必要元件檔

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/` 下的 `.tsx` 檔（不含 `shared/` 與 `*.test.tsx`）
- **THEN** 13 個 `*Section.tsx` 與 `Hero.tsx`、`TocBar.tsx`、`PartDivider.tsx`、`Conclusion.tsx`、`CourtDiagram.tsx` 皆存在

### Requirement: 原型 HTML 保存於 nextjs-pickball/docs/ 作為設計參考

原型 `pickleball-guide.html` SHALL 被視為**本機開發者選配**的設計對照資產，SHALL 於 `nextjs-pickball/.gitignore` 列入以避免誤提交，且 SHALL NOT 被任何驗收條件要求其存在。

原因：該檔被 gitignore 因而不入版控，任何「檔案必須存在」的斷言在乾淨 clone 上必然失敗。規格不得要求一個刻意不進版控的產物存在。

#### Scenario: gitignore 含原型路徑
- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/.gitignore`
- **THEN** 內容含一行 `docs/pickleball-guide.html`（gitignore 規則相對其所在 workspace 根目錄，不加前綴）

#### Scenario: 乾淨 clone 不因缺少原型而驗收失敗
- **GIVEN** 一份未包含 gitignore 檔案的全新 clone
- **WHEN** 執行本 capability 的所有驗收
- **THEN** 沒有任何一條因 `nextjs-pickball/docs/pickleball-guide.html` 不存在而失敗

### Requirement: HomePage 移除 starter 樣板內容

系統 SHALL 從 `nextjs-pickball/app/[locale]/page.tsx` 移除既有的 starter Card / Button import 與「React + Express Template」歡迎內容。

#### Scenario: HomePage 不再 import starter 用 Card / Button
- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/[locale]/page.tsx`
- **THEN** 不存在 `import ... from "@/components/ui/card"` 或 `import ... from "@/components/ui/button"` 用於展示「React + Express Template」歡迎卡片之用法

### Requirement: section 捲入視窗時以 motion whileInView 淡入

`nextjs-pickball/components/guide/shared/Section.tsx` SHALL 以 motion 的 `whileInView` 提供捲入淡入效果，且 `viewport.once` MUST 為 `true`（同一 section 只播放一次）。

啟用 `prefers-reduced-motion: reduce` 時，Section SHALL 自第一次繪製起以終點狀態顯示（不透明、無位移），不論是否已捲入視窗、是否已 hydrate。此降級 MUST 以 CSS media query 覆寫 motion 的行內樣式，SHALL NOT 只靠 `useReducedMotion` 切換 `initial`（理由同「章節分隔捲入淡入並在減少動態時直接顯示」）；該 hook 只用來省去 client 端掛載時的動畫。

本 Requirement 取代先前由 `useFadeInOnView` hook 提供的等效行為；該 hook 已於 commit `17ce6c6` 移除。

#### Scenario: 一般情況以 whileInView 觸發淡入且只播一次

- **GIVEN** 使用者未啟用 reduced motion
- **WHEN** 渲染 `Section`
- **THEN** 元素帶有 `initial={{ opacity: 0, y: 24 }}`、`whileInView={{ opacity: 1, y: 0 }}`，且 `viewport.once === true`
- **驗收**：`nextjs-pickball/components/guide/shared/Section.test.tsx`，it 名稱「一般情況下以 whileInView 觸發淡入且 viewport.once 為 true」

#### Scenario: reduced motion 下不套用位移

- **GIVEN** 使用者系統偏好為 `prefers-reduced-motion: reduce`
- **WHEN** 於 client 端掛載 `Section`（`useReducedMotion` 回傳 true）
- **THEN** 不套用 `initial` 的位移狀態，內容直接以終點狀態顯示
- **驗收**：`nextjs-pickball/components/guide/shared/Section.test.tsx`，it 名稱「prefers-reduced-motion 啟用時不套用 initial 位移」

#### Scenario: hydration 的第一次 render 已帶有減少動態的降級

- **GIVEN** `useReducedMotion` 回傳 false（伺服器端與 hydration 第一次 render 的固定值）
- **WHEN** 渲染 `Section`
- **THEN** 元素帶有減少動態時不透明且無位移的 class（`motion-reduce:opacity-100!` 與 `motion-reduce:transform-none!`）
- **驗收**：`nextjs-pickball/components/guide/shared/Section.test.tsx`，it 名稱「減少動態時段落以 CSS 固定於終點狀態」

#### Scenario: 減少動態時指南段落不捲動也看得到

- **GIVEN** 瀏覽器啟用 `prefers-reduced-motion: reduce`，分別在關閉與啟用 JavaScript 下
- **WHEN** 使用者開啟 `/` 且尚未捲動
- **THEN** 13 個指南段落的不透明度皆為 1、`transform` 皆為 `none`
- **驗收**：`nextjs-pickball/tests/e2e/specs/home-motion.spec.ts`，test 名稱「減少動態時指南段落直接以終點狀態顯示」（E2E 驗收，合併前 gate）

#### Scenario: Section 結構不受動畫設定影響

- **WHEN** 渲染 `Section` 並傳入 `id`、`tag`、`title`、`children`
- **THEN** 四者皆正確輸出，與 reduced motion 與否無關
- **驗收**：`nextjs-pickball/components/guide/shared/Section.test.tsx`，it 名稱「渲染 id、tag 與 title，children 原樣輸出」

### Requirement: 價位以 1~10 星級呈現，不揭露實際金額

系統 SHALL 以 1~10 顆星表達 guide 內的所有價位資訊，SHALL NOT 於 guide 的資料檔、元件與首頁原始碼中出現實際金額字樣。理由：金額具時效性，寫死金額會使內容隨市場與匯率變動而過期；星級表達的是**相對價位帶**，不因幣值調整而失效。

`nextjs-pickball/data/guide/` 的 `brands`、`paddleMaterials`、`twMarketPrices` SHALL 各自以 `priceStars` 欄位承載價位，其值 SHALL 為 1（最平價）至 10（頂級）的整數。

系統 SHALL 提供共用元件 `nextjs-pickball/components/guide/shared/PriceStars.tsx`：接受 `stars: number`，一律渲染 10 顆星形元素，實心星數為 `clamp(round(stars), 1, 10)`；`stars` 為非有限數（`NaN`、`Infinity`）時 SHALL 收斂至最小值 1，SHALL NOT 產生含 `NaN` 的標籤。元件 SHALL 以 `role="img"` 搭配 `aria-label="價位 N／10 顆星"` 提供輔助科技語意，個別星形元素 SHALL 標記 `aria-hidden` 並以 `data-star="filled" | "empty"` 區分。

金額字樣的守門範圍 SHALL 涵蓋 `nextjs-pickball/data/guide/`、`nextjs-pickball/components/guide/`、`nextjs-pickball/components/guide/shared/` 與 `nextjs-pickball/app/`（各目錄下的 `.ts` / `.tsx`，不含 `*.test.*`），比對 pattern SHALL 為 `/NT\$|US\$|NTD|TWD|USD/`。

> ⚠️ `nextjs-pickball/app/` **不屬本 capability 的專屬領地**（`app/[locale]/layout.tsx`、`app/[locale]/tour/`、`app/[locale]/quiz/`、`app/global-not-found.tsx` 等歸其他 capability；守門範圍為 `app/` 整棵目錄，頁面搬進 `app/[locale]/` 後仍涵蓋）。其他 capability 於該目錄寫入金額字樣同樣會使本守門測試轉紅 —— 這是刻意的跨檔耦合，與 `data/guide/tocItems.ts` 的 id 守衛同一性質，故在此明寫，避免對方看到一個沒頭沒尾的失敗。

#### Scenario: PriceStars 以 aria-label 表達星級語意

- **GIVEN** 以 `stars={7}` 渲染 `PriceStars`
- **WHEN** 以 `role="img"` 查詢該元素
- **THEN** 其 accessible name 為「價位 7／10 顆星」
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「以 aria-label 表達 1~10 星的價位語意」

#### Scenario: 一律渲染 10 顆星且實心數等於 stars

- **GIVEN** 以 `stars={4}` 渲染 `PriceStars`
- **WHEN** 計算 `[data-star='filled']` 與 `[data-star='empty']` 的元素數
- **THEN** 實心 4 顆、空心 6 顆，總數恆為 10
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「渲染 10 顆星，其中實心星數量等於 stars」

#### Scenario: 超出 1~10 範圍的 stars 收斂至邊界

- **GIVEN** 分別以 `stars={12}` 與 `stars={0}` 渲染 `PriceStars`
- **WHEN** 計算實心星數
- **THEN** 分別為 10 與 1，不會出現 12 顆星或 0 顆星
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「stars 超出範圍時收斂至 1~10 的邊界」

#### Scenario: 非有限數不產生 NaN 標籤

- **GIVEN** 以 `stars={Number.NaN}` 渲染 `PriceStars`
- **WHEN** 以 `role="img"` 查詢該元素
- **THEN** accessible name 為「價位 1／10 顆星」，不含 `NaN` 字樣
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「stars 為 NaN 時仍收斂至最小值，不產生 NaN 標籤」

#### Scenario: 三個資料檔的 priceStars 皆為 1~10 整數

- **GIVEN** `brands`、`paddleMaterials`、`twMarketPrices` 三個資料檔
- **WHEN** 逐筆檢查 `priceStars`
- **THEN** 每筆皆為整數且落在 1~10 之間
- **驗收**：`nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「每筆資料的 priceStars 都是 1~10 的整數」

#### Scenario: guide 與 app 原始碼不得殘留金額字樣

- **GIVEN** `data/guide`、`components/guide`、`components/guide/shared`、`app` 四個目錄下的 `.ts` / `.tsx`（不含 `*.test.*`）
- **WHEN** 以 pattern `/NT\$|US\$|NTD|TWD|USD/` 掃描檔案內容
- **THEN** 命中檔案清單為空陣列（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣」

### Requirement: 首頁顯示含 Part 01～03 的完整匹克球指南

系統 SHALL 在路由 `/` 直接渲染完整匹克球新手指南，依序包含 Hero、TOC、Part 01（規則 5 段）、Part 02（選購 5 段）、Part 03（技術與實力進階 3 段）、Conclusion 區塊。Part 01、Part 02 與 Conclusion SHALL 與原型 `pickleball-guide.html` 結構一致；Part 03 為本站新增、原型無對應段落，其內容由「Part 03 技術與實力進階內容」Requirement 規範。TocBar SHALL 以 fixed overlay 方式於頁面載入即顯示於視窗頂端，而非 sticky（非捲動後才出現）。TocBar SHALL 使用 `top-14`，固定在 SiteNavbar（高度 h-14 = 56px）下方，不與 Navbar 重疊。TocBar 在透明態 SHALL 採用 `bg-slate-900/30 backdrop-blur-sm` 且不再渲染 `border-b`，與 SiteNavbar 的 `slate-900/20` 形成自然漸深階序，避免兩條 nav 視覺切割。

#### Scenario: 訪問首頁可看到 Hero badge 與主標題
- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成
- **THEN** 畫面顯示「完全入門指南」badge、主標題「匹克球新手完全入門」與三項統計數字（14萬+、¼、11）

#### Scenario: TocBar 於頁面載入即顯示並列出全部 section 連結
- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成且 `window.scrollY === 0`
- **THEN** TocBar 即時可見於視窗頂端，依序列出 court / serve / scoring / fouls / kitchen / materials / specs / brands / tw-market / starter / shots / habits / levels 共 13 個錨點連結
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「TOC 依序列出 Part 01、Part 02、Part 03 共 13 個錨點」；`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「TocBar 列出 13 個錨點且 Part 03 三項位於最後」

#### Scenario: TocBar 位置（有 SiteNavbar 時）

- **WHEN** 使用者瀏覽首頁（`/`）
- **THEN** TocBar 顯示在 viewport top + 56px 的位置，SiteNavbar 佔據最上方 56px

#### Scenario: TocBar 透明態無 border-b 切割

- **WHEN** 路由為 `/`，且 `window.scrollY === 0`
- **THEN** `TocBar` 不渲染 `border-b` 樣式，背景為 `bg-slate-900/30 backdrop-blur-sm`

#### Scenario: 每個 section 都有對應錨點 id
- **GIVEN** 頁面渲染完成
- **WHEN** DOM 解析完成
- **THEN** 存在 `#court`、`#serve`、`#scoring`、`#fouls`、`#kitchen`、`#materials`、`#specs`、`#brands`、`#tw-market`、`#starter`、`#shots`、`#habits`、`#levels` 共 13 個 id
- **驗收**：`nextjs-pickball/data/guide/tocItems.test.ts`，it 名稱「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」（既有，回歸）

### Requirement: Part 03 技術與實力進階內容

首頁 SHALL 在 Part 02 的最後一段（`#starter`）之後、Conclusion 之前，以 `PartDivider`（`num="03"`、`title="技術與實力進階"`）開頭呈現 Part 03，依序包含三個以共用 `Section` 元件包裝的段落：

| 錨點 id | 元件 | TOC 標籤 | 內容 |
|---|---|---|---|
| `shots` | `ShotTermsSection` | 擊球術語 | 10 則擊球術語 |
| `habits` | `PlayHabitsSection` | 好習慣 | 該做與不該做各 10 條 |
| `levels` | `SkillLevelsSection` | 實力分級 | 1.0～5.5+ 共 10 級的實力分級參考 |

順序 SHALL 為術語在前、分級在後 —— 分級說明會使用 dink、drive、drop shot 等術語，讀者應先讀過術語段。

**擊球術語**：資料 SHALL 定義於 `nextjs-pickball/data/guide/shotTerms.ts`，恰為 10 則，依序為 Volley、Dink、Drop Shot、Lob、Smash、Drive、Third Shot Drop、Groundstroke、Topspin、Backspin；每則 SHALL 含英文名稱、中文名稱與一句說明，畫面上三者皆可見。

**該做與不該做**：資料 SHALL 定義於 `nextjs-pickball/data/guide/playHabits.ts`，「該做」與「不該做」各恰 10 條。畫面 SHALL 以「該做」「不該做」兩個標題分組呈現；每條前的勾、叉記號 SHALL 使用 `lucide-react` 的 `Check` 與 `X` 圖示（`aria-hidden`，語意由分組標題承擔），SHALL NOT 使用 emoji 或文字符號（✅、❌、✓、✕ 等），以符合 `emoji-free-ui` capability。兩組 SHALL 在寬螢幕並排、窄螢幕上下堆疊。段落結尾 SHALL 顯示標語「聰明打球。正確打球。掌握比賽。好習慣贏得分數。好態度贏得尊重。」

**實力分級**：資料 SHALL 定義於 `nextjs-pickball/data/guide/skillLevels.ts`，恰為 10 級，依級別由低到高排列，每級含級別、分類名稱與技術特徵說明：

| 級別 | 分類名稱 |
|---|---|
| 1.0 | 新手 |
| 1.5 | 新手 |
| 2.0 | 初學者 |
| 2.5 | 入門級 |
| 3.0 | 初中階 |
| 3.5 | 中階 |
| 4.0 | 進階 |
| 4.5 | 菁英 |
| 5.0 | 半職業 |
| 5.5+ | 職業選手 |

段落標題 SHALL 為「實力分級參考（自評用）」，SHALL NOT 以「DUPR 等級」作為標題 —— DUPR 是依實際比賽結果計算的評分系統，本表為文字描述的自評參考，兩者不同。段落 SHALL 附一行說明，指出 DUPR 是依比賽結果計算的另一套評分系統、本表僅供自評。分級內容 SHALL 以文字呈現，SHALL NOT 嵌入圖片，也 SHALL NOT 標註內容出處。10 級在 375px 寬的視窗中 SHALL 不需水平捲動即可完整閱讀。

**用詞**：三個資料檔中出現的「Kitchen」SHALL 一律寫成「廚房（Kitchen）」，或直接寫「廚房」，與既有指南的「廚房」用詞一致；SHALL NOT 單獨出現未附中文的「Kitchen」。

#### Scenario: Part 03 位於 Part 02 與 Conclusion 之間

- **GIVEN** 使用者開啟 `/`
- **WHEN** 頁面載入完成
- **THEN** 標題「技術與實力進階」出現在 `#starter` 之後、Conclusion 之前，且 `#shots`、`#habits`、`#levels` 依此順序出現在文件中
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列」

#### Scenario: 擊球術語恰為 10 則且依指定順序

- **WHEN** 讀取 `shotTerms`
- **THEN** 長度為 10，英文名稱依序為 Volley、Dink、Drop Shot、Lob、Smash、Drive、Third Shot Drop、Groundstroke、Topspin、Backspin，且每則的中文名稱與說明皆為非空字串
- **驗收**：`nextjs-pickball/data/guide/shotTerms.test.ts`，it 名稱「擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明」

#### Scenario: 該做與不該做各 10 條

- **WHEN** 讀取 `playHabits`
- **THEN** 「該做」與「不該做」各為 10 條非空字串，且組內無重複
- **驗收**：`nextjs-pickball/data/guide/playHabits.test.ts`，it 名稱「該做與不該做各恰 10 條且組內不重複」

#### Scenario: 實力分級恰為 10 級且由低到高

- **WHEN** 讀取 `skillLevels`
- **THEN** 級別依序為 1.0、1.5、2.0、2.5、3.0、3.5、4.0、4.5、5.0、5.5+，分類名稱與上表一致，且每級說明皆為非空字串
- **驗收**：`nextjs-pickball/data/guide/skillLevels.test.ts`，it 名稱「實力分級恰為 10 級，級別由低到高且分類名稱符合規格」

#### Scenario: 資料檔不出現未附中文的 Kitchen

- **WHEN** 掃描 `shotTerms`、`playHabits`、`skillLevels` 的所有字串
- **THEN** 每個「Kitchen」出現處都緊接在「廚房（」之後
- **驗收**：`nextjs-pickball/data/guide/shotTerms.test.ts`，it 名稱「Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現」

#### Scenario: 該做與不該做以圖示呈現且不含 emoji

- **GIVEN** 使用者開啟 `/`
- **WHEN** 捲動至 `#habits`
- **THEN** 可見「該做」與「不該做」兩組標題，各含 10 個列表項目，每個項目前有一個 `aria-hidden` 的 `<svg>` 圖示，段落結尾可見標語
- **AND** `nextjs-pickball/app/emojiFree.test.ts` 掃描 `components/` 與 `data/` 仍為綠燈（既有守門，回歸）
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「該做與不該做各 10 條並以圖示標示」

#### Scenario: 實力分級以文字呈現且附 DUPR 說明

- **GIVEN** 使用者開啟 `/`
- **WHEN** 捲動至 `#levels`
- **THEN** 段落標題為「實力分級參考（自評用）」，10 個級別（1.0～5.5+）與其分類名稱皆可見，可見含「DUPR」的說明文字
- **AND** `#levels` 內不含任何 `<img>` 元素
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「實力分級以文字呈現 10 級並附 DUPR 說明」

#### Scenario: 窄螢幕閱讀實力分級不需水平捲動

- **GIVEN** 視窗寬度為 375px
- **WHEN** 捲動至 `#levels`
- **THEN** `#levels` 內每一列的級別、分類與說明都不超出列表右緣、也不在自身範圍內被裁切，分類與級別同一行、說明位於兩者下方並撐滿列寬，且整頁不需水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「375px 寬時實力分級不需水平捲動」

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁除 Scenario「中文首頁逐字不變」列出的項目外，SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label`、擊球術語「畫面上三者皆可見」、Part 03 標題與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement。

#### Scenario: 英文首頁不含中日韓字元

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/page.tsx` 的首頁元件
- **THEN** 畫面文字與所有 `aria-label` 皆不含中日韓字元（`tests/cjk.ts`），且可見英文 Part 標題與頁尾
- **驗收**：`nextjs-pickball/app/[locale]/page.en.test.tsx`，it 名稱「英文語系的首頁文字與無障礙名稱不含中日韓字元」與「英文語系的首頁顯示英文的 Part 標題與頁尾」

#### Scenario: 英文 Hero 與目錄

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染 `Hero` 與 `TocBar`
- **THEN** Hero 顯示 `home` namespace 的英文標章、標題、三項統計，CTA 連結名稱為英文且指向 `/tour`；目錄的標籤為英文，13 個連結名稱依序為英文資料模組的標籤、`href` 與中文版相同
- **驗收**：`nextjs-pickball/components/guide/Hero.en.test.tsx`，it 名稱「英文語系的 Hero 顯示英文標章、標題、統計與 CTA」；`nextjs-pickball/components/guide/TocBar.en.test.tsx`，it 名稱「英文語系的目錄列出 13 個英文錨點連結且 href 不變」

#### Scenario: 英文擊球術語卡片不顯示中文名稱列

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `ShotTermsSection`
- **THEN** 10 張卡片依序為 Volley～Backspin，各含英文說明，卡片內沒有中文名稱那一列
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的擊球術語卡片不顯示中文名稱列」

#### Scenario: 中文首頁逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 渲染首頁元件，取出 `textContent`、所有 `aria-label` 與強調片段（`strong` 及標題、段落內 accent `span` 的文字）
- **THEN** 與快照完全相同；快照只隨「指南的規則敘述與 USA Pickleball 規則書一致」的勘誤、「結語的下一步入口」、「雙打發球輪轉互動」、「計分段落的報分練習入口」、「首頁前往規則速查表的入口」、指南開頭前往新手常見問題頁的入口、犯規段落前往常見爭議頁的入口、好習慣段落前往練習菜單與第一次去臨打的入口、場地段落前往貼線教學與從其他球類轉打匹克球頁的入口、規格段落前往握把與重量換算頁的入口、擊球術語段落前往術語表的入口與前往工具總覽頁的兩個入口更新，差異限於勘誤內容（含「球擊中身體」加註「握拍的手除外」）、十五個入口的文字，以及互動區的文字、球場圖與目錄列的無障礙名稱；強調片段不變
- **驗收**：`nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在勘誤、入口或互動區實作的同一 commit 以 `-u` 更新）

#### Scenario: 英文首頁在瀏覽器中沒有中文與缺漏翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en` 並捲到頁尾
- **THEN** Hero 標題、目錄 13 個連結與三個 Part 標題為英文；移除 navbar（`header`、`[role="banner"]`，屬 L2／L9 範圍）與 `script`、`style`、`noscript` 後的 `body` 文字不含中日韓字元；console 沒有 `MISSING_MESSAGE` 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的 Hero、目錄與三個 Part 標題為英文」與「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 關閉 JavaScript 時英文首頁仍為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 開啟 `/en`
- **THEN** 伺服器輸出的 Hero 標題、目錄標籤與段落標題為英文，畫面上沒有 `home.`、`guide.` 開頭的 key 路徑
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「關閉 JavaScript 時英文首頁的伺服器輸出為英文」（E2E 驗收，合併前 gate）

### Requirement: 指南資料每語系一個模組並以結構一致性綁住

`nextjs-pickball/data/guide/` 的 10 個中文資料模組 SHALL 原地保留、匯出不變，內容除「指南的規則敘述與 USA Pickleball 規則書一致」列出的勘誤外不變；英文版 SHALL 放在同目錄的 `<模組>.en.ts`，匯出名加 `En`，型別只以 `import type` 取自中文模組（可省略中文專屬欄位）。兩語系 SHALL 筆數與順序相同，識別欄位（目錄 id、術語英文名）、星級、推薦標記與數值欄位相同；英文模組 SHALL NOT 含中日韓字元或金額字樣。資料 SHALL 只在 server 端經 `data/guide/guide-data.ts` 的 `getGuideData(locale)` 選取；client 元件 SHALL NOT 匯入指南資料模組，唯一例外是 `TocBar` 匯入兩語系的 `tocItems`。

#### Scenario: 兩語系的筆數、順序與識別欄位一致

- **WHEN** 逐一比對本 change 新增的 9 組中英資料模組（`skillLevels` 由 L5 的 `data/guide/skillLevels.en.test.ts` 綁住，不重複比對）
- **THEN** 每組筆數與順序相同；`tocItems` 的 id、`shotTerms` 的英文名、`brands`／`paddleMaterials`／`twMarketPrices` 的 `priceStars`、各表的 `recommended` 與數值欄位、表頭欄數皆相同；每個英文模組指向中文模組的匯入皆為 `import type`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組與中文版的筆數、順序與識別欄位一致」「英文資料模組只以型別匯入中文模組」

#### Scenario: 英文資料模組不含中日韓字元與金額

- **WHEN** 走訪本 change 新增的 9 個英文模組匯出的所有字串；並以既有金額守門掃描 `data/guide` 頂層原始碼（`.en.ts` 與中文模組同層，自動納入）
- **THEN** 沒有字串含中日韓字元；`Kitchen` 一律首字大寫；沒有檔案命中 `/NT\$|US\$|NTD|TWD|USD/`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組不含中日韓字元」「英文資料模組的 Kitchen 一律首字大寫」；既有 `nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣」（既有，不改）

#### Scenario: 依語系選取資料

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `getGuideData`
- **THEN** 分別回傳中文與英文模組的同一個物件參照（不複製、不轉換）
- **驗收**：`nextjs-pickball/data/guide/guide-data.test.ts`，it 名稱「依語系回傳對應語系的指南資料」

#### Scenario: client 元件不匯入指南資料

- **WHEN** 掃描 `components/guide/**` 與 `components/tour/**` 中以 `"use client"` 開頭的非測試檔
- **THEN** 只有 `components/guide/TocBar.tsx` 以值匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en`；其他檔案沒有任何以值匯入 `@/data/guide/` 的敘述（`import type` 不計）
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 英文段落顯示英文資料

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染品牌、台灣市場、材質、規格、場地、廚房、好習慣、實力分級等資料驅動段落
- **THEN** 列表與表格內容取自英文模組（例如品牌名為 `JNICE`、表頭為英文、該做與不該做各 10 條英文）
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的資料驅動段落顯示英文資料」

#### Scenario: 頁面 HTML 只含當前語系的資料

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/` 與 `/en` 的 HTML
- **THEN** `/en` 不含中文 `shotTerms` 第一則的說明；`/` 不含英文 `shotTerms` 第一則的說明
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯」（E2E 驗收，合併前 gate）

### Requirement: 英文版的台灣價位標示為台灣行情

台灣市場段與價位星級屬台灣在地內容。英文版 SHALL 明確標示為台灣行情：台灣市場段標題 SHALL 含 `Taiwan` 與 `NT$`；`PriceStars` 的英文無障礙名稱 SHALL 為「Taiwan price level: N/10 stars」；材質表與台灣市場表的價位欄標題 SHALL 含 `Taiwan`；品牌卡的星級同為台灣行情，品牌段標題 SHALL 含 `Taiwan`。星級制度不變，`NT$` 只作幣別標示，翻譯檔與英文資料模組 SHALL NOT 出現任何金額。品牌名保留原文，英文版只保留拉丁字母部分。

#### Scenario: 英文台灣市場段標題標示台灣與幣別

- **WHEN** 讀取兩個翻譯檔的 `guide.twMarket.title`
- **THEN** 英文值含 `Taiwan` 與 `NT$`；中文值仍為「台灣購買管道與價位參考」
- **驗收**：`nextjs-pickball/messages/tw-market-label.test.ts`，it 名稱「英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變」

#### Scenario: 翻譯檔不含金額

- **WHEN** 掃描兩個翻譯檔的所有值
- **THEN** 沒有值命中「幣別符號或代碼後接數字」（例如 `NT$ 1,000`、`USD 50`）或「數字後接元、塊」
- **驗收**：`nextjs-pickball/messages/tw-market-label.test.ts`，it 名稱「翻譯檔不含金額」

#### Scenario: 英文價位星級的無障礙名稱

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `stars={7}` 與 `stars={Number.NaN}` 渲染 `PriceStars`
- **THEN** `role="img"` 的名稱分別為「Taiwan price level: 7/10 stars」與「Taiwan price level: 1/10 stars」
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.en.test.tsx`，it 名稱「英文語系以 aria-label 表達台灣價位星級」

#### Scenario: 英文品牌段標題標示台灣價位

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `BrandsSection`
- **THEN** 品牌段標題（取自 `messages/en.json` 的 `guide.brands.title`）含 `Taiwan`，讓讀者知道品牌卡星級為台灣行情
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的資料驅動段落顯示英文資料」

#### Scenario: 瀏覽器中的英文台灣市場段

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en` 並捲到 `#tw-market`
- **THEN** 段落標題含 `Taiwan` 與 `NT$`，表格價位欄標題含 `Taiwan`，星級的無障礙名稱以「Taiwan price level」開頭；整段不含數字接幣別的金額
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的台灣市場段標示台灣價格與 NT$」（E2E 驗收，合併前 gate）

### Requirement: 英文首頁在窄螢幕不溢出

英文字串較長。`/en` 首頁在 375px 寬的視窗 SHALL NOT 造成水平捲動；Hero 的標章、標題、統計與 CTA SHALL 完整落在視窗內；目錄列 SHALL 維持單行（可橫向捲動，高度與中文版相同）；球場示意圖的每個 SVG 文字 SHALL 完整落在該 `<svg>` 的外框內。

#### Scenario: 375px 寬時 Hero 與目錄不溢出

- **GIVEN** 視窗寬 375px、高 800px
- **WHEN** 開啟 `/en`，等字型載入完成
- **THEN** `document.documentElement.scrollWidth` 不大於 `clientWidth`；Hero 的標章、`h1`、三項統計與 CTA 的左右緣都在視窗內；目錄列每個連結的高度相同且等於同寬度下 `/` 的目錄連結高度
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「375px 寬時英文首頁的 Hero 與目錄不造成水平捲動」（E2E 驗收，合併前 gate）

#### Scenario: 球場示意圖的文字在圖框內

- **GIVEN** 視窗寬分別為 1280px 與 375px
- **WHEN** 開啟 `/en` 並捲到 `#court`
- **THEN** 示意圖每個 `<text>` 的 `getBoundingClientRect()`（已含旋轉）都在該 `<svg>` 的 `getBoundingClientRect()` 內（容差 1px）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的球場示意圖文字都在圖框內」（E2E 驗收，合併前 gate）

### Requirement: 指南的規則敘述與 USA Pickleball 規則書一致

首頁指南（`guide` namespace 與 `data/guide/{brands,kitchenMyths}{,.en}.ts`）下列內容 SHALL 中英同步，規則敘述與 2027 年版 USA Pickleball Official Rulebook 一致、器材與品牌敘述與規則書及品牌官方資料一致，且 SHALL NOT 再出現已勘誤說法。適用的 key 與正確說法由以下 Scenario 逐項列出：`starter.tip`、JOOLA 的 `origin`、`scoring.p1`、`scoring.tip`、`scoring.calloutRule`、`serve.p1`～`serve.p3`、`serve.tip`、`kitchen.p2`、`fouls.p1`、`fouls.p2`、`fouls.serveFaults`、`fouls.otherFaults`、廚房迷思「球拍不能伸入廚房上空」。勘誤 SHALL NOT 改變 key 集合與 rich text 標籤。

#### Scenario: 器材與品牌敘述正確

- **WHEN** 讀取兩語系的 `guide.starter.tip`、`guide.twMarket.tip`，以及 `brands`、`brandsEn` 中 JOOLA 的 `origin`
- **THEN** `starter.tip` 寫室內球孔洞較大、室外球孔洞較小且較多（英文含 `indoor balls have larger holes` 與 `outdoor balls have smaller, more numerous holes`），不再出現相反的舊說法；JOOLA 的 `origin` 分別為美國國旗加「美國（源自德國桌球品牌）」與美國國旗加 `USA (originally a German table tennis brand)`；`twMarket.tip` 仍稱 JOOLA 為美國品牌
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「starter.tip 室內球孔洞較大、室外球孔洞較小」「JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌」

#### Scenario: 計分敘述正確

- **WHEN** 讀取兩語系的 `guide.scoring.p1` 與 `guide.scoring.tip`
- **THEN** `scoring.p1` 寫明接球方贏得回合不得分，並區分單打、雙打第一發球員與第二發球員的結果，且以「發球員」失去發球權為主詞，不再出現「只是拿回發球權」與 `wins back the serve`；`scoring.tip` 寫明決勝分同樣由回合勝方取得、屬選擇性規則且錦標賽由主辦單位決定是否採用，並寫明報分只報兩個數字、雙打每次換邊前只有一位發球員（英文 `called as two numbers`、`only one player serves before each side out`），不再出現「暫行規則」與 `provisional`、「決勝分仍須由發球方取得」「僅限部分錦標賽」與 `must still be won by the serving side`、`only in some tournaments`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定」「scoring.tip 拉力計分的決勝分不限發球方且屬選擇性規則」「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」

#### Scenario: 發球敘述正確

- **WHEN** 讀取兩語系的 `guide.serve.p1`、`serve.p2`、`serve.p3`、`serve.tip`
- **THEN** `serve.p1` 以「不像網球有第二發」說明只有一次發球機會（不再出現「沒有「第二發」」與 `there is no second serve`），把下手方式限定為凌空發球的要求，三項限制為球拍呈明顯向上弧線、球不得高於腰部、拍頭最高點不得高於手腕關節最高處，不再出現「匹克球的發球必須以」「手臂揮動」「擊球點必須低於腰部」與 `Every pickleball serve must be hit`、`the arm must swing`、`contact must be below the waist`；`serve.p2` 以擊球瞬間判定並要求至少一腳著地，不再出現「踏出邊線及中線的延長線外」與 `When serving, at least one foot must be behind the baseline`；`serve.p3` 中文為「每局開始時」「發球員與隊友互換」，不再出現「每場比賽開始時」「雙方互換」；`serve.tip` 寫明彈跳次數不限，不再出現「彈跳一次」與 `bounce once`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「serve.p1 下手方式與三項限制只適用凌空發球」「serve.p2 發球站位只在擊球瞬間判定且至少一腳著地」「serve.p3 每局開始且由發球員與隊友互換位置」「serve.tip 落地發球彈跳次數不限」

#### Scenario: 動量規則敘述正確

- **WHEN** 讀取兩語系的 `guide.kitchen.p2`
- **THEN** 內容寫明動量犯規以截擊產生的動量結束為限，並說明動量未結束是尚未恢復平衡與控制、且仍朝廚房移動（英文 `before you regain your balance and control or stop moving toward the Kitchen`），不再出現「甚至比賽已結束」「沒有時間限制」與 `the game is over`、`there is no time limit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「kitchen.p2 動量犯規以動量結束為限」

#### Scenario: 雙彈跳後可截擊的時機正確

- **WHEN** 讀取兩語系的 `guide.fouls.p1`
- **THEN** 中文寫明前兩拍回球是「接球方回發球、發球方打第三拍」，且「從第四拍開始」才可以選擇截擊，不再出現「從第三拍開始」；英文維持 `the first two shots of every rally (the serve and the return) must bounce before they are hit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p1 發球與回發球落地後，從第四拍起才可以截擊」

#### Scenario: 犯規後果敘述正確

- **WHEN** 讀取兩語系的 `guide.fouls.p2`
- **THEN** 發球方犯規時以「發球員」失去發球權為主詞，並區分單打或雙打第二發球員換邊、雙打第一發球員換隊友（英文 `the server loses the serve`、`the serve passes to their partner`），與 `scoring.p1` 用語一致；接球方犯規則發球方得一分；不再出現「發球方犯規則失去發球權」「換下一位發球員」與 `it loses the serve`、`the serve passes to the next server`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p2 發球方犯規時由發球員失去發球權」

#### Scenario: 沒有報分的發球

- **WHEN** 讀取兩語系的 `guide.scoring.calloutRule` 與 `guide.fouls.serveFaults`
- **THEN** `scoring.calloutRule` 寫明邊報分邊發球是犯規，完全沒有報分就發球不算犯規、對方回發球前任何球員都可以喊停重打、沒有人喊停或這一球已結束則結果照算；`fouls.serveFaults` 列出邊報分邊發球；兩者不再出現「未唱報」與 `without calling it is a fault`、`failing to call`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「沒有報分就發球不算犯規，邊報分邊發球才是」

#### Scenario: 廚房上空與干擾對手

- **WHEN** 讀取兩語系廚房迷思的第 3 筆與英文 `guide.fouls.otherFaults`
- **THEN** 廚房迷思寫明人與身上、手上的東西都不可碰到廚房，不再只提腳；`otherFaults` 以 `distracting an opponent` 稱呼干擾對手，不使用規則書中指場外干擾的 `hinder`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「廚房上空可以截擊的條件包含身上與手上的東西，英文以 distracting 稱呼干擾對手」

### Requirement: 中文字型以單一可變字重載入

`nextjs-pickball/app/fonts.ts` SHALL 匯入 Noto Sans TC 的可變字重樣式表，SHALL NOT 匯入多個固定字重的樣式表：逐一宣告固定字重會讓約 108 個分片各重複宣告多次，使每一頁都要先下載的 CSS 變大。建置產物中，每個 Noto Sans TC 字型檔 SHALL 恰由一條 `@font-face` 宣告，字重範圍為 `100 900`。

字重 300、400、500、700、900 的呈現 SHALL 與逐一宣告固定字重時相同；字重 600（`font-semibold`）SHALL 以 600 呈現，不以 700 代替。

#### Scenario: 中文字型只指定可變字重

- **WHEN** 讀取 `nextjs-pickball/app/fonts.ts` 匯入的樣式表中 `Noto Sans TC Variable` 的 `@font-face`
- **THEN** 條數大於 0 且等於其中不重複的字型檔數，`font-weight` 只有 `100 900` 一種
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「中文字型以單一可變字重載入」

#### Scenario: 三套字型的變數名稱與載入方式一致

- **WHEN** 讀取 `nextjs-pickball/app/fonts.css` 與 `fonts.ts` 匯入的樣式表
- **THEN** CSS 變數恰為 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`，三套字型都含拉丁字集分片，所有 `@font-face` 的 `font-display` 皆為 `swap`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: 建置產物不重複宣告中文字型檔

- **GIVEN** 已執行 OpenNext build 並啟動 preview
- **WHEN** 統計首頁樣式表中 `Noto Sans TC Variable` 的 `@font-face`
- **THEN** 條數大於 0 且等於其中不重複的字型檔數，`font-weight` 只有 `100 900` 一種
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: 固定字重與可變字重的呈現相同

- **GIVEN** 同一頁以同一批字型檔宣告兩個家族：一個逐一列出 300、400、500、700、900，另一個為 `100 900`
- **WHEN** 在 Chromium 與 WebKit 以這五種字重各渲染同一段中英數字樣並截圖
- **THEN** 每一種字重的兩張截圖內容相同
- **驗收**：tasks.md 指令驗收 C3 紀錄

#### Scenario: 字重 600 不以 700 代替

- **GIVEN** 與前一個 Scenario 相同的兩個家族，字型檔皆載入成功
- **WHEN** 在 Chromium 與 WebKit 以 600 與 700 各渲染同一段中英數字樣並截圖
- **THEN** `100 900` 的家族，600 與 700 的截圖不同；固定字重的家族沒有宣告 600，兩者截圖相同
- **驗收**：tasks.md 指令驗收 C3 紀錄

### Requirement: 章節分隔捲入淡入並在減少動態時直接顯示

`nextjs-pickball/components/guide/PartDivider.tsx` SHALL 以 motion 的 `whileInView` 讓三個 Part 的大數字與標題捲入時淡入並上移，且只播放一次。

啟用 `prefers-reduced-motion: reduce` 時，章節分隔 SHALL 自第一次繪製起以終點狀態顯示（不透明、無位移），不論是否已捲入視窗、是否已 hydrate。此降級 SHALL 以 CSS media query 覆寫 motion 的行內樣式，SHALL NOT 以執行期 hook 切換 motion 的 `initial`：`initial` 只在掛載時讀取一次，而 hook 在 hydration 的第一次 render 固定回傳 false，內容會停在透明的起點。

#### Scenario: 一般情況捲入時淡入

- **GIVEN** 使用者未啟用減少動態
- **WHEN** 在伺服器端渲染 `PartDivider`
- **THEN** 外層元素的行內樣式為 `opacity:0` 與 `translateY(24px)`，作為捲入淡入的起點
- **AND** 捲入後的終點為 `whileInView={{ opacity: 1, y: 0 }}`，且 `viewport.once === true`
- **驗收**：`nextjs-pickball/components/guide/PartDivider.test.tsx`，it 名稱「一般情況下章節分隔以透明與位移為淡入起點」與「一般情況下章節分隔以 whileInView 淡入到終點且 viewport.once 為 true」

#### Scenario: 減少動態時固定於終點狀態

- **WHEN** 在伺服器端渲染 `PartDivider`
- **THEN** 外層元素帶有減少動態時不透明且無位移的 class（`motion-reduce:opacity-100!` 與 `motion-reduce:transform-none!`）
- **驗收**：`nextjs-pickball/components/guide/PartDivider.test.tsx`，it 名稱「減少動態時章節分隔固定於終點狀態」

#### Scenario: 減少動態時章節分隔不捲動也看得到

- **GIVEN** 瀏覽器啟用 `prefers-reduced-motion: reduce`，分別在關閉與啟用 JavaScript 下
- **WHEN** 使用者開啟 `/` 且尚未捲動
- **THEN** 三個 Part 的章節分隔不透明度皆為 1、`transform` 皆為 `none`
- **驗收**：`nextjs-pickball/tests/e2e/specs/home-motion.spec.ts`，test 名稱「減少動態時章節分隔直接以終點狀態顯示」（E2E 驗收，合併前 gate）

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入

系統 SHALL 在 `nextjs-pickball/app/fonts.ts` 匯入 Noto Sans TC、Bebas Neue、Outfit 三個字型套件、`site-fonts/` 的樣式表與 `app/fonts.css`，並在後者的 `:root` 定義 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`。`app/site-document.tsx`（`app/[locale]/layout.tsx` 與 `app/global-not-found.tsx` 共用的文件外殼）SHALL 匯入 `fonts.ts`，兩邊字型一致。元件 SHALL 透過 Tailwind utility class（如 `font-bebas`、`font-outfit`）套用。`<html lang>` 依語系決定（中文為 `zh-Hant`，見 `i18n`）；全站預設 metadata 由 `app/[locale]/layout.tsx` 的 `generateMetadata` 產生，中文值與變更前逐字相同。

#### Scenario: nextjs-pickball/app/fonts.ts 匯入三個字型套件

- **WHEN** 讀取 `nextjs-pickball/app/fonts.ts` 匯入的套件樣式表與 `nextjs-pickball/app/fonts.css`
- **THEN** `fonts.ts` 匯入 `./fonts.css`，三個 CSS 變數定義在 `:root`，第一個字型家族依序為 `Noto Sans TC Variable`、`Bebas Neue`、`Outfit Variable`，三者都在匯入的樣式表中有 `@font-face` 宣告
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: HTML lang 與 metadata title 已設定
- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`
- **THEN** `<html>` 的 `lang` 屬性為 `zh-Hant`，文件 `<title>` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」（內含「匹克球新手完全入門」）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant」與「英文首頁的標題與描述為英文，中文首頁維持原文」

### Requirement: 拉丁字集預先載入並以調整過度量的後備字型銜接

文件外殼 SHALL 在渲染時預先載入三套字型的拉丁字集檔案，每套一個，靜態預產的頁面 SHALL 在 HTML 的 `<head>` 含對應的 preload（逐次渲染的 404 頁不要求）；網址 SHALL 與樣式表 `@font-face` 宣告的相同，避免重複下載。其他分片 SHALL NOT 預先載入，由瀏覽器依頁面用字取得。

每套字型 SHALL 各有一個以 `local("Arial")` 為來源的後備字型，以 `size-adjust`、`ascent-override`、`descent-override`、`line-gap-override` 調整成與網頁字型相近的字寬與行高，讓網頁字型換上時版面位移維持在最小。

#### Scenario: 預先載入的檔案就是樣式表宣告的拉丁字集

- **WHEN** 呼叫 `nextjs-pickball/app/fonts.ts` 的 `preloadFonts()`
- **THEN** 恰預先載入三個檔案，依序與三個套件樣式表中 unicode-range 以 `U+0000-00FF` 開頭的 `@font-face` 指向同一個檔案，選項為 `as: "font"`、`type: "font/woff2"`、`crossOrigin: "anonymous"`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「預先載入三套字型宣告的拉丁字集檔案」

#### Scenario: 文件外殼渲染時呼叫預先載入

- **WHEN** 渲染 `nextjs-pickball/app/site-document.tsx` 的 `SiteDocument`
- **THEN** `preloadFonts` 被呼叫一次，`<html>` 的 `className` 為 `antialiased`
- **驗收**：`nextjs-pickball/app/site-document.test.tsx`，it 名稱「文件外殼預先載入字型且 html 不需要字型 class」

#### Scenario: 建置產物的預先載入網址與樣式表一致

- **GIVEN** 已執行 OpenNext build 並啟動 preview
- **WHEN** 請求 `/`、`/en`
- **THEN** 每份 HTML 恰有三個字型 preload，網址都在該頁樣式表宣告的字型檔內，且都回應 200 與長效快取
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: 後備字型的度量調整值

- **WHEN** 讀取 `nextjs-pickball/app/fonts.css` 的三條 `@font-face`
- **THEN** 來源皆為 `local("Arial")`，`size-adjust` 依 Noto Sans TC、Bebas Neue、Outfit 為 `104.76%`、`76.72%`、`99.82%`，其餘度量與改用套件前的建置產物相同
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「後備字型以 Arial 調整成網頁字型的度量」

### Requirement: 結語的下一步入口

首頁結語 SHALL 在三張結論卡之後，依序提供四個連結：「做規則測驗」（`/quiz`）、「開計分板」（`/scoreboard`）、「安排球聚對戰」（`/matchmaker`）、「看全部工具」（`/tools`，文字取自 `tools.conclusionLink`），導向目前語系的頁面並使用前進過場（`nav-forward`）。其餘文案取自 `guide.conclusion`，`Conclusion` SHALL 維持 server component。入口為本站新增、原型無對應內容，是「首頁顯示含 Part 01～03 的完整匹克球指南」所定 Conclusion 與原型結構一致的例外；三張卡的內容與順序 SHALL NOT 改變。

#### Scenario: 結語提供三個入口

- **WHEN** 渲染 `Conclusion`
- **THEN** 連結恰為 4 個，文字與 `href` 依序為「做規則測驗」`/quiz`、「開計分板」`/scoreboard`、「安排球聚對戰」`/matchmaker`、「看全部工具」`/tools`，過場類型皆為 `nav-forward`，且都位於第三張卡的標題之後
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「結語在三張卡之後依序提供測驗、計分板、對戰分配與工具總覽的入口」

#### Scenario: 英文語系的結語入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `Conclusion`
- **THEN** 四個連結的文字依序等於 `en.json` 的 `guide.conclusion.quizLink`、`scoreboardLink`、`matchmakerLink` 與 `tools.conclusionLink`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「英文語系的結語入口為英文」

#### Scenario: E2E 結語入口導向對應頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 從 `/` 依序點擊三個入口，每次都重新開啟 `/`
- **THEN** 網址依序為 `/quiz`、`/scoreboard`、`/matchmaker`，各頁的主要內容可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「首頁結語的三個入口導向測驗、計分板與對戰分配」（E2E 驗收，合併前 gate）

#### Scenario: E2E 英文版的入口保留語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序點擊 `/en` 結語的三個入口、`/en/tour` 結尾的測驗入口、`/en/quiz` 結果頁的計分板入口與沒有分享碼的 `/en/live` 的開場入口
- **THEN** 網址依序為 `/en/quiz`、`/en/scoreboard`、`/en/matchmaker`、`/en/quiz`、`/en/scoreboard`、`/en/matchmaker`，`<html lang>` 維持 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/next-step.spec.ts`，test 名稱「英文版各頁的下一步入口導向英文頁面」（E2E 驗收，合併前 gate）

### Requirement: 球場示意圖的左右發球區

首頁球場示意圖（`nextjs-pickball/components/guide/CourtDiagram.tsx`）的發球區標籤 SHALL 以該半場球員面向球網的方向區分左右，與 USA Pickleball 規則書圖 3-1 一致：下半場的右發球區在中線右側、左發球區在中線左側；上半場相反。同名的兩個發球區因此 SHALL 互為對角（7.E：發球須落在對角的發球區）。

#### Scenario: 下半場的右發球區在中線右側

- **WHEN** 渲染 `CourtDiagram`，取球網以下的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線右側，「左發球區」在中線左側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「下半場的右發球區在中線右側、左發球區在左側」

#### Scenario: 上半場的左右與下半場相反

- **WHEN** 渲染 `CourtDiagram`，取球網以上的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線左側，「左發球區」在中線右側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「上半場面向球網時左右相反，同名發球區互為對角」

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

### Requirement: 首頁指南的列印呈現

以瀏覽器列印 `/` 與 `/en` 時，不論是否捲動過，13 段指南與三個章節分隔 SHALL 以不透明且無位移的狀態印出。全站導覽列、目錄列、首屏的裝飾元素、首屏的互動體驗入口與結語的下一步入口 MUST NOT 印出。

列印規則 MUST 集中在 `nextjs-pickball/app/globals.css` 的 `@media print` 區塊，以語系中立的 `data-print` 屬性選取。規則 MUST NOT 改變螢幕上的呈現、其他路由的列印與對戰分配頁的列印。

#### Scenario: 指南內容帶有列印標記

- **WHEN** 渲染首頁
- **THEN** 根元素的 `data-print` 為 `guide`；`tocItems` 的 13 個錨點元素皆為 `guide-section`，其標題區為 `guide-heading`；三個章節分隔皆為 `guide-divider`
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「首頁根元素、13 段指南與三個章節分隔都帶列印標記」

#### Scenario: 導覽、裝飾與操作入口標為不印

- **WHEN** 渲染首頁
- **THEN** 目錄列、首屏每個 `aria-hidden` 裝飾、通往 `/tour` 的入口與結語四個下一步連結，都位於 `data-print="hide"` 的元素之內；首屏主標題與結語標題則不在其內
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「目錄列、首屏裝飾與操作入口標為列印時隱藏」

#### Scenario: 列印規則覆寫進場動畫的行內樣式

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-section` 與 `guide-divider` 都宣告 `opacity: 1 !important` 與 `transform: none !important`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「指南段落與章節分隔列印時強制不透明且不位移」

#### Scenario: 導覽列只在首頁列印時隱藏

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** 隱藏 `header` 的規則以 `body:has([data-print="guide"])` 限定，沒有不帶限定的 `header` 規則
- **AND** 在 `/quiz` 模擬列印媒體時，全站導覽列仍可見
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「列印時隱藏全站導覽列的規則以首頁標記限定」
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「非 matchmaker 路由的全站導覽不受列印樣式影響」（E2E 驗收，合併前 gate）

#### Scenario: 標記與規則一一對應

- **WHEN** 收集首頁渲染結果中以 `guide` 開頭的 `data-print` 值，與 `@media print` 區塊內出現的同類選擇器值
- **THEN** 兩個集合相同
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「首頁用到的列印標記與 globals.css 的列印規則一一對應」

#### Scenario: 螢幕呈現不受列印規則影響

- **WHEN** 移除 `globals.css` 的註解與 `@media print` 區塊後搜尋
- **THEN** 不含任何以 `guide` 開頭的 `data-print` 選擇器
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「指南的列印規則只寫在列印區塊內」

#### Scenario: 不捲動直接列印中文首頁

- **GIVEN** 開啟 `/` 且未捲動，最後一段指南在螢幕上仍為透明
- **WHEN** 模擬列印媒體
- **THEN** 13 段指南與三個章節分隔連同祖先的不透明度皆為 1、`transform` 為 `none`；全站導覽列、目錄列、互動體驗入口與四個下一步入口皆不可見
- **AND** 切回螢幕媒體後，導覽列與目錄列恢復可見，最後一段指南仍為透明
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-print.spec.ts`，test 名稱「不捲動直接列印首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）

#### Scenario: 不捲動直接列印英文首頁

- **GIVEN** 開啟 `/en` 且未捲動
- **WHEN** 模擬列印媒體
- **THEN** 結果與中文首頁相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide-print.spec.ts`，test 名稱「不捲動直接列印英文首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）

### Requirement: 首頁指南列印時的配色與分頁

列印首頁時，首屏、結語、`HighlightBox` 與比較表表頭 SHALL 改為透明背景與頁面前景色的文字，不依賴瀏覽器的「列印背景」設定也讀得到。球場示意圖 SHALL 要求瀏覽器保留底色，讓圖外框的淺色文字可讀。

`TipCard`、`MythRow`、`BrandCard`、`HighlightBox`、表格列、清單項目與球場示意圖 MUST NOT 跨頁切斷；章節分隔與段落標題 MUST NOT 與其後的內容分在兩頁。首屏 MUST NOT 因視窗高度設定而佔滿整張紙。

#### Scenario: 深底區塊、卡片與球場圖帶有列印標記

- **WHEN** 渲染首頁
- **THEN** 首屏、結語與四張比較表的表頭列皆為 `guide-ink`；兩個 `HighlightBox` 為 `guide-ink`，其餘 15 張卡片為 `guide-block`；六張品牌卡的格線容器為 `guide-cards`；球場示意圖的外框為 `guide-figure`
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「深底區塊、卡片與球場圖都帶列印標記」

#### Scenario: 列印規則改為白底深字並保留球場圖底色

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-ink` 與其所有後代宣告透明背景、`var(--foreground)` 文字色與 `transition: none`，且 `guide-ink` 與其直接子元素的 `min-height` 為 `0`；`guide-figure` 宣告 `print-color-adjust: exact`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「深底區塊列印時改為白底深字，球場圖保留底色」

#### Scenario: 列印規則避免區塊跨頁

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-divider`、`guide-heading`、`guide-ink`、`guide-block`、`guide-figure` 與首頁內的 `tr`、`li` 皆宣告 `break-inside: avoid`；`guide-divider`、`guide-heading` 另宣告 `break-after: avoid`；`guide-cards` 宣告 `display: flex` 與 `flex-wrap: wrap`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「標題、卡片、表格列與球場圖列印時不跨頁切斷」

#### Scenario: 瀏覽器列印媒體下的配色與分頁

- **GIVEN** 開啟 `/`，首屏在螢幕上為深色背景
- **WHEN** 模擬列印媒體
- **THEN** 深底區塊連同其後代的背景透明且沒有背景圖，文字色等於頁面前景色；首屏高度小於視窗高度
- **AND** 卡片、表格列、清單項目、球場圖的 `break-inside` 為 `avoid`，章節分隔與段落標題的 `break-after` 為 `avoid`，球場圖的 `print-color-adjust` 為 `exact`，品牌卡格線的 `display` 由 `grid` 變為 `flex`
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-print.spec.ts`，test 名稱「列印首頁時深底改為白底深字且區塊不跨頁切斷」（E2E 驗收，合併前 gate）

### Requirement: 雙打發球輪轉互動

首頁發球段落 SHALL 在雙打輪轉的文字之後、單打文字之前提供互動區：俯視球場標出 A1、A2、B1、B2 的站位，以文字標示發球員與接發球員，並顯示下一球的報分與一句原因；另以固定文字說明三個數字的意思與左右以面向球網為準。操作 SHALL 只有「A 隊贏這球」「B 隊贏這球」「上一步」「重來」四個按鈕。

計分、換發與復原 SHALL 使用核心 `scoreboardReducer`（雙打、發球得分制、11 分、A 隊先發），發球側 SHALL 使用 `resolveServeSide`；站位依規則書 5.B.3 由各隊分數奇偶決定。一局結束後 SHALL NOT 再計分。暫時不能用的按鈕 SHALL 保留鍵盤焦點。伺服器輸出 SHALL 已是完整的 0-0-2 開局圖。使用者偏好減少動態時，球員 SHALL 直接到位。列印時整個互動區 SHALL NOT 出現。

#### Scenario: 開局站位

- **WHEN** 還沒按任何按鈕
- **THEN** 報分為「0-0-2」；A1 在 A 隊右側發球，B1 在 B 隊右側接球；A2、B2 在各自左側；說明為 `home.rotation.start`；報分數字與左右方向的讀法（`home.rotation.intro`）可見，且不在 `role="status"` 內
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「開局由 A1 站右側發球給 B1，報 0-0-2」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「初始畫面就是 0-0-2 的完整站位」

#### Scenario: 發球方得分

- **GIVEN** 開局
- **WHEN** A 隊贏這球
- **THEN** 報分為「1-0-2」；A1 與 A2 互換左右，A1 改從左側發給 B2；B 隊不動
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「發球方得分後同隊互換左右，同一人續發」

#### Scenario: 換邊發球與換第二發球員

- **GIVEN** A 隊得 1 分
- **WHEN** B 隊贏一球，接著 A 隊贏一球
- **THEN** 報分依序為「0-1-1」（B1 從右側發給 A2）與「0-1-2」（B2 從左側發給 A1）；這兩球四個人的站位都不變；圖上的發球、接球標示與落點區塊隨之更新
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「換邊發球與換第二發球員時四個人的站位不變」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「按下哪隊贏球後更新報分、說明與站位」

#### Scenario: 所有短局面與實際站位一致

- **WHEN** 走訪 A 隊先發、10 球以內的全部 2,047 個局面
- **THEN** 四個人的站位、發球員、接發球員與發球側，都與只依規則書 5.B 搬動球員的追蹤器一致
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「十球以內的所有局面都與四人站位追蹤器一致」

#### Scenario: 每一球都說明原因

- **WHEN** 依序由 A、B、A、A 隊贏球
- **THEN** 說明依序為：A 隊得分且 A1 續發；A 隊失球換邊發球、B1 先發；B 隊換第二發球員 B2 從左側發；B 隊失球換邊發球、A2 先發
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「每一球的說明對應實際發生的變化」

#### Scenario: 上一步與重來

- **GIVEN** 已打了三球
- **WHEN** 按「上一步」，再按「重來」
- **THEN** 先回到第二球後的報分、站位與說明，再回到開局；開局時「上一步」與「重來」標為 `aria-disabled`
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「上一步回到前一個局面，重來回到開局」

#### Scenario: 一局結束

- **GIVEN** A 隊連贏 11 球
- **WHEN** 再按「B 隊贏這球」
- **THEN** 仍顯示終場比分「11-0」與結束說明，沒有發球員與接發球員；兩個贏球按鈕為 `aria-disabled` 且仍可聚焦；按「上一步」回到「10-0-2」
- **驗收**：`nextjs-pickball/lib/guide/serve-rotation.test.ts`，it 名稱「這局結束後沒有發球員，只報兩隊分數」；`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「這局結束後不能再計分，仍可回上一步」

#### Scenario: 報讀器

- **WHEN** 按下任一隊贏球
- **THEN** 報分與說明位於同一個既有的 `role="status"` 內並更新；球場圖為 `role="img"`，無障礙名稱列出四個人的站位與誰發給誰
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「按下哪隊贏球後更新報分、說明與站位」

#### Scenario: 英文語系

- **GIVEN** 語系為 `en`
- **WHEN** 渲染互動區並依序打出得分、換發、換第二發球員與結束
- **THEN** 可見文字與無障礙名稱為 `home.rotation` 的英文，不含中日韓字元
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「英文語系的畫面文字與無障礙名稱為英文」

#### Scenario: 減少動態與列印

- **WHEN** 檢查互動區輸出的標記
- **THEN** 四個球員的移動過場在 `prefers-reduced-motion: reduce` 時關閉；最外層帶 `data-print="hide"`
- **驗收**：`nextjs-pickball/components/guide/ServeRotationDemo.test.tsx`，it 名稱「移動過場在減少動態時關閉，列印時整塊隱藏」

#### Scenario: 位置

- **WHEN** 渲染發球段落
- **THEN** 互動區恰有一個，位於 `guide.serve.p3` 之後、`guide.serve.p4` 之前
- **驗收**：`nextjs-pickball/components/guide/ServeSection.rotation.test.tsx`，it 名稱「輪轉互動位於雙打輪轉說明之後、單打說明之前」

#### Scenario: 瀏覽器中以鍵盤操作

- **GIVEN** 前後端 dev server 皆已啟動，已捲到發球段落
- **WHEN** 聚焦「A 隊贏這球」按 Enter，再聚焦「B 隊贏這球」按空白鍵
- **THEN** 報分依序為「1-0-2」「0-1-1」；console 沒有錯誤
- **驗收**：`nextjs-pickball/tests/e2e/specs/serve-rotation.spec.ts`，test 名稱「在指南以鍵盤選哪隊贏球後更新報分」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度

- **GIVEN** 視窗寬 320 的 `/en`（文字最長）與寬 375 的 `/`
- **WHEN** 依序打出得分、換發與換第二發球員
- **THEN** 頁面不水平溢出；四個按鈕高度都至少 44px，且位置不因說明長短而移動
- **驗收**：`nextjs-pickball/tests/e2e/specs/serve-rotation.spec.ts`，test 名稱「手機寬度下互動區不溢出且按鈕不跳動」（E2E 驗收，合併前 gate）

### Requirement: 計分段落的報分練習入口

首頁計分段落 SHALL 在「比分唱報方式」說明框之後提供一個前往 `/quiz/score-call` 的連結，文字取自 `guide.scoring.drillLink`，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 計分段落的連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次計分段落
- **THEN** 段落內恰有一個連結，`href` 為 `/quiz/score-call`（單元測試替身不補語系前綴），名稱為該語系的 `guide.scoring.drillLink`，位置在唱報說明框之後、`guide.scoring.p2` 之前，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/components/guide/ScoringSection.drill-link.test.tsx`，it 名稱「計分段落在唱報說明之後提供報分練習的連結，列印時不顯示」

### Requirement: 首頁前往規則速查表的入口

首頁 SHALL 在第一個 Part 標題之後、球場段落之前提供一個前往 `/cheatsheet` 的連結，文字取自 `cheatsheet.entryLink`，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 首頁的速查表連結

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次首頁
- **THEN** 恰有一個 `href` 為 `/cheatsheet` 的連結（單元測試替身不補語系前綴），名稱為該語系的 `cheatsheet.entryLink`，位置在 `guide.part01Title` 之後、`#court` 之前，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/page.cheatsheet-link.test.tsx`，it 名稱「首頁在球場段落之前提供速查表連結，列印時不顯示」

### Requirement: 首頁列印時球場示意圖的大小

列印首頁時，球場示意圖 SHALL 限制高度，讓它能與前後內容放在同一頁，SHALL NOT 獨佔一整張紙。螢幕上的大小 SHALL NOT 因此改變。

#### Scenario: 列印規則限制球場圖高度

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-figure` 內的 `svg` 宣告 `max-height: 150mm`，`guide-figure` 的 `margin-block` 與 `padding-block` 皆為 `1.5rem`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「球場圖列印時限制高度，不獨佔一頁」

#### Scenario: 實際輸出

- **WHEN** 以 A4 與 Letter、邊界 1cm 輸出 `/` 與 `/en` 的 PDF
- **THEN** 球場示意圖所在的頁面同時有其他內容
- **驗收**：tasks.md 目視紀錄

### Requirement: 首頁球場示意圖的文字可讀

首頁球場示意圖的文字 SHALL 為不透明的白色，對所在底色（場地、廚房區、圖框）的對比 MUST ≥ 4.5:1。視窗寬 375px 時，圖中文字 SHALL 不小於 11px，且 SHALL 完整落在 `<svg>` 的外框內。

#### Scenario: 圖中文字的顏色與大小

- **WHEN** 渲染 `CourtDiagram`
- **THEN** 每個 `<text>` 的填色為白色、字級至少 17 單位；白色對場地底色、疊上廚房區顏色後的底色與圖框底色的對比皆 ≥ 4.5:1；圖說為白色
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「圖中文字為白色且對各底色至少 4.5:1」

#### Scenario: 手機寬度的圖中文字

- **WHEN** 以 375px 寬的視窗開啟 `/` 與 `/en`
- **THEN** 圖中每個文字的實際字級至少 11px，且左右上下都在 `<svg>` 外框內、彼此不重疊
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「手機寬度的首頁球場圖文字夠大且沒有被裁切」（E2E 驗收，合併前 gate）

### Requirement: 深色提示卡內的粗體與內文同色

首頁深色底的 `HighlightBox` 內，粗體 SHALL 使用卡片內文的顏色，不套用段落在淺色底上的粗體顏色。列印時 SHALL 跟著卡片改為深色字。

#### Scenario: 計分段落提示卡的粗體

- **WHEN** 開啟 `/`，讀取計分段落提示卡內粗體的顏色，再切換到列印媒體讀取一次
- **THEN** 兩次都與所在段落的文字同色
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「深色提示卡內的粗體與內文同色」（E2E 驗收，合併前 gate）

### Requirement: 目錄列跟著目前的段落捲動

目前段落 SHALL 為開頭已越過視窗高度 40% 處的最後一段，MUST 與段落的長度無關；都還沒越過時（首屏）SHALL NOT 標示任何一段，目錄列 SHALL 回到開頭。目前段落改變時，目錄列 SHALL 把該段落的連結捲到目錄列中間（受頭尾限制時盡量靠近），SHALL NOT 捲動頁面。使用者要求減少動態時 SHALL 直接到位，不做平滑捲動。目前段落的連結 SHALL 帶有 `aria-current="location"`，其餘連結 SHALL NOT 帶有。

#### Scenario: 判定的位置

- **WHEN** 段落不依順序越過判定線，再依序退回
- **THEN** 目前段落為已越過的段落中順序最後的一段；全部退回後為 `null`
- **驗收**：`nextjs-pickball/hooks/useScrollSpy.test.ts`，it 名稱「回傳開頭已越過判定線的最後一段，都還沒越過時為 null」

#### Scenario: 目前段落改變

- **WHEN** 目前段落由無變為在目錄列右側畫面外的一段，再以相同段落重新渲染
- **THEN** 目錄列平滑捲動一次，使該連結置中；重新渲染不再捲動
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「目前段落改變時，把它的連結捲到目錄列中間」

#### Scenario: 回到首屏

- **WHEN** 目前段落由有變為無
- **THEN** 目錄列捲回開頭
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「回到首屏時捲回開頭」

#### Scenario: 減少動態

- **WHEN** 使用者要求減少動態，目前段落改變
- **THEN** 以 `instant` 捲動到相同位置
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「使用者要求減少動態時直接到位」

#### Scenario: 讀屏得知目前段落

- **WHEN** 目前段落為廚房
- **THEN** 只有廚房的連結帶有 `aria-current="location"`
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「TOC link 在對應 section 進入視窗時高亮」

#### Scenario: 讀過每一段

- **WHEN** 以 375 與 1280 寬開啟首頁，由第一段讀到最後一段再往回讀，然後跳到頁尾、再跳回頂端
- **THEN** 每一段都被標示為目前段落，連結完整落在畫面內，頁面的捲動位置不變；頁尾標示最後一段，頂端不標示且目錄列回到開頭
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，test 名稱「<寬度> 寬時讀到每一段，目錄列都標出該段並把連結帶到畫面內」（E2E 驗收，合併前 gate）

### Requirement: 中文版以本站用字的單一字型檔顯示

系統 SHALL 另以一個 Noto Sans TC 可變字重檔提供中文版用得到的字，家族、字重範圍與顯示方式與套件相同，並在 `nextjs-pickball/app/fonts.ts` 中宣告於套件樣式表之後，使中文版頁面 SHALL NOT 下載套件的中文分片（國旗所在的分片例外，套件宣告了國旗卻沒有字形）。語言名稱與英文版也會用到的符號 SHALL 獨立成一個小檔，英文版 SHALL NOT 下載前述的檔。不在其中的字 SHALL 仍由套件的分片顯示。字型檔由腳本產生並 commit；建置與開發 SHALL NOT 執行該腳本或連線下載。字形、度量與排版特性 MUST 與套件相同，版面不變。

#### Scenario: 宣告的順序與描述

- **WHEN** 讀取 `fonts.ts` 的匯入順序與 `site-fonts.css`
- **THEN** 本站的樣式表排在 Noto Sans TC 套件之後，兩條 `@font-face` 的家族、字重、樣式與顯示方式皆與套件相同
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「宣告在套件分片之後，家族、字重與顯示方式相同」

#### Scenario: 英文版用得到的字獨立

- **WHEN** 比對兩條 `@font-face` 的範圍與英文版的文字
- **THEN** 小檔恰含語言名稱與英文版用到、拉丁字集沒有的字，小於 10 KB，與另一個檔不重疊
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「英文頁用得到的字獨立一檔，與本站用字不重疊」

#### Scenario: 涵蓋範圍

- **WHEN** 以翻譯檔與資料檔的文字比對字型的範圍
- **THEN** 缺少的字不超過 30 個，檔案小於 420 KB；超過時訊息列出缺字與重新產生的指令
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「涵蓋中文版幾乎所有的字」

#### Scenario: 各頁實際下載的字型

- **WHEN** 開啟 `/`、`/rulings`、`/warmup`、`/en`、`/en/rulings`、`/en/tour` 並捲到底
- **THEN** 都不下載套件的中文分片（首頁的國旗分片例外）；中文版恰下載一次本站用字的檔，英文版不下載；兩者都下載小檔
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「<路徑> 不下載套件的中文分片」（E2E 驗收，合併前 gate）

#### Scenario: 字形齊全與清單以外的字

- **WHEN** 把兩個檔宣告的每個字放上頁面，再放一個站上沒有用過的字
- **THEN** 前者不下載任何套件分片，後者才下載對應的分片
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「宣告的每個字都有字形，清單以外的字由套件分片顯示」（E2E 驗收，合併前 gate）

#### Scenario: 畫面與原本相同

- **GIVEN** 變更前後的正式建置
- **WHEN** 以 375 與 1280 寬對多個中文與英文頁面各截一張全頁圖
- **THEN** 頁面高度相同，內容除相鄰全形標點可多壓縮半格外都相同
- **驗收**：tasks.md 指令驗收 4.5 紀錄

### Requirement: 目錄列的無障礙名稱

首頁目錄列的 `nav` SHALL 以該語系的 `home.tocLabel` 為無障礙名稱，使讀屏使用者能與網站導覽列區分。

#### Scenario: 目錄列的名稱

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染目錄列
- **THEN** 依序有名稱為「目錄」與「Contents」的導覽區
- **驗收**：`nextjs-pickball/components/guide/TocBar.test.tsx`，it 名稱「目錄列有自己的名稱，讀屏分得出它與網站導覽列」；`nextjs-pickball/components/guide/TocBar.en.test.tsx`，it 名稱「英文語系的目錄列出 13 個英文錨點連結且 href 不變」
