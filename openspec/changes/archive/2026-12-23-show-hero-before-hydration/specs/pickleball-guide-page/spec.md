# Specification: pickleball-guide-page

## ADDED Requirements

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

## MODIFIED Requirements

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
