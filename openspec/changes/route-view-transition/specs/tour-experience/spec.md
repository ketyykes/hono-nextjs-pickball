# Specification: tour-experience

## MODIFIED Requirements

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

## ADDED Requirements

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
