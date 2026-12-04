# Specification: tour-experience

## MODIFIED Requirements

### Requirement: 首頁 CTA 串接並觸發方向性過場

系統 SHALL 於 `nextjs-pickball/components/guide/Hero.tsx` 內部主內容區塊末段（三項統計之後）渲染「進入完整體驗 →」按鈕（`HeroTourCta` 元件）。`HeroTourCta` SHALL 使用 `@/i18n/navigation` 的 `<Link href="/tour" transitionTypes={["nav-forward"]}>`（next-intl 包裝 `next/link`，依目前語系補上網址前綴並原樣轉傳 `transitionTypes`，見 `i18n`「站內導覽保留目前語系」）配 shadcn `Button asChild` 形式，享受 prefetch 與 no-JS fallback；Next.js 16 router 內部會於 view transition 期間呼叫 React 的 `addTransitionType`。

`/tour` 內之 ClosingStage「回到完整指南」按鈕與 `TourSkipButton` 點擊 SHALL 呼叫 `@/i18n/navigation` 之 `useRouter()` 的 `router.push(href, { transitionTypes: ['nav-back'] })` 並導航回 `/`（Skip 目標為 `/#court`，額外 scroll 至 `#court`）。這兩個入口為 imperative，因為它們在點擊瞬間即離開頁面，prefetch 收益低。

`nextjs-pickball/app/site-document.tsx`（由 `nextjs-pickball/app/[locale]/layout.tsx` 與 `nextjs-pickball/app/global-not-found.tsx` 共用的文件外殼）之主內容 SHALL 由 React 19 `<ViewTransition>` 包覆，透過 CSS 對 `nav-forward` 與 `nav-back` 兩 transition type 套用不同方向滑入動畫。專案 SHALL 於 `nextjs-pickball/next.config.ts` 啟用 `experimental.viewTransition: true`。

#### Scenario: 首頁 CTA 點擊後導向 `/tour`

- **GIVEN** 使用者位於 `/`
- **WHEN** 使用者點擊「進入完整體驗 →」按鈕
- **THEN** URL 變為 `/tour`，且過場動畫由右側滑入

#### Scenario: ClosingStage 返回按鈕導回 `/`

- **GIVEN** 使用者位於 `/tour` 並捲動至 ClosingStage
- **WHEN** 使用者點擊「回到完整指南」按鈕
- **THEN** URL 變為 `/`，過場動畫由左側滑入

#### Scenario: Skip 按鈕導向 `/#court`

- **GIVEN** 使用者位於 `/tour`
- **WHEN** 使用者點擊右下角「跳過 →」按鈕
- **THEN** URL 變為 `/#court`，且頁面捲動位置位於 court section

#### Scenario: 英文語系下的入口同樣帶方向性過場

- **GIVEN** 使用者位於 `/en`
- **WHEN** 使用者點擊首頁 CTA；之後在 `/en/tour` 點擊「跳過 →」
- **THEN** 網址依序變為 `/en/tour`、`/en/#court`（或等價的 `/en#court`），過場方向與中文版相同（由右滑入、由左滑入）
- **驗收**：`nextjs-pickball/i18n/navigation.test.tsx`，it 名稱「Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」與「useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」（轉傳契約）；動畫本身以 tasks.md 的 View Transition 手動驗收紀錄為準（自動化探針在未改動的 `main` 上同樣量不到動畫，不可用來判定退化）

### Requirement: `/tour` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/tour/page.tsx` 提供獨立 metadata：title 為「匹克球新手完全入門 · 互動體驗 | 匹克球指南」、description 為「用捲動的方式快速看完匹克球規則與器材重點，6 個互動場景帶你 5 分鐘上手」。`/tour` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false`（指中文版；`/en/tour` 在英文版上線前依 `i18n`「英文版上線前不進搜尋索引」帶 noindex，那是語系層的設定，本頁 SHALL NOT 自行設定 robots）。

本站目前不提供 `sitemap.xml`（`nextjs-pickball/app/` 下無 `sitemap.ts` 亦無 `robots.ts`）。若日後新增，`/tour` 不給高 priority。

> 先前版本寫「sitemap 不給高 priority」，描述了一個不存在的產物。規格不得描述未實作的東西 ——
> 那會讓讀者以為 sitemap 已存在而去找設定。

#### Scenario: `/tour` head 中 title 與 description 設定正確

- **GIVEN** 完成實作
- **WHEN** 訪問 `/tour` 並檢查 document head
- **THEN** title 含「匹克球新手完全入門 · 互動體驗」、meta description 為上述定義之文字

#### Scenario: 目前不提供 sitemap

- **WHEN** 列出 `nextjs-pickball/app/` 下的檔案
- **THEN** 不存在 `sitemap.ts` 與 `robots.ts`；規格中關於 sitemap priority 的敘述為條件式（「若日後新增」）而非現況描述
