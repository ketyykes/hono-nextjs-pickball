# Specification: tour-experience

## ADDED Requirements

### Requirement: 首屏裝飾不攔截點擊

首屏底部的向下箭頭為純裝飾，SHALL NOT 攔截點擊：矮視窗下它與 CTA 重疊時，CTA 仍 SHALL 可點擊。

#### Scenario: 向下箭頭與 CTA 重疊時 CTA 仍可點擊

- **GIVEN** 視窗較矮（1280×720 的英文首頁）且啟用減少動態，向下箭頭停在 CTA 上方
- **WHEN** 使用者點擊 CTA
- **THEN** 進入互動體驗；箭頭帶有 `pointer-events-none`
- **驗收**：`nextjs-pickball/components/guide/Hero.test.tsx`，it 名稱「裝飾用的向下箭頭不攔截點擊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」（既有 E2E，合併前 gate）

## MODIFIED Requirements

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
