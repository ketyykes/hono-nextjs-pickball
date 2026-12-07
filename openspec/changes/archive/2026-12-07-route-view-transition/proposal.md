# Proposal: route-view-transition

## Why

主 spec 寫明首頁 CTA、跳過、ClosingStage 返回與導覽列連結會播放方向性換頁過場（前進由右滑入、返回由左滑入），但這些過場從來沒有播過：L1 8.10 以 CDP Animation domain 實測正式站三個操作皆 0 次，本 change propose 時在 `main` 的 APFS 複本以 E2E 探針重測，六個操作 `document.startViewTransition` 也都是 0 次。根因是 `app/site-document.tsx` 的 `<ViewTransition>` 在文件外殼裡，跨導覽不會重新掛載，換頁對它是 `update`；程式只對應了 `enter`／`exit`，又設 `default="none"`，`update` 因此被關掉（React 與 Next.js 16.2.9 文件依據見 design D1）。使用者 2026-12-07 裁決選項 A：修程式讓動畫真的播放（`followup-runbook-f1-f4.md`「V1」）。

## What Changes

- `nextjs-pickball/app/site-document.tsx` 的 `<ViewTransition>` 加上 `update` 對應，內容與既有 `enter`／`exit` 相同（`nav-forward`、`nav-back` 對應同名 class，其餘為 `none`）。`default="none"` 保留，沒有 transition type 的導覽與初次載入照舊不播放。
- `app/globals.css` 的方向動畫與 `prefers-reduced-motion` 區塊**不改規則**（propose 實測 reduce 時所有過場動畫時長皆為 0），只更正過時註解（指向已不存在的 `app/layout.tsx`、只提 `enter`）。`TourSkipButton.tsx` 的過時註解一併更正。
- `next.config.ts` 不改（`experimental.viewTransition: true` 已啟用）；呼叫端的 `transitionTypes` 全部不改。
- 新增可量測的 E2E：以 `addInitScript` 包裝 `document.startViewTransition`，記錄 React 傳入的 transition types，並在 `ready` 時以 `document.getAnimations()` 讀取 `::view-transition-old/new` 的 `vt-slide` 動畫與 `--slide-offset` 判定方向。`main` 上 0 次（真紅燈，propose 已實測），修正後各操作皆播放正確方向。
- 沒有新增使用者可見文案；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tour-experience`：「首頁 CTA 串接並觸發方向性過場」（本文 1,003 字）MODIFIED 並拆分——原 Requirement 只留入口與導覽方式，四個 Scenario 改以新 E2E 驗收過場方向（跳過鈕補上過場）；ADDED「換頁過場依 transition type 播放方向性動畫」（外殼 `<ViewTransition>` 的 `update` 對應、無 type 不播放）、ADDED「換頁過場尊重 prefers-reduced-motion」。
- `site-navbar`：「全域導航列」MODIFIED，Scenario「連結點擊帶 view transition」補上實際播放對應方向的過場並以 E2E 驗收；本文的「root layout」改為文件外殼。

## Impact

- **產品程式碼**：`nextjs-pickball/app/site-document.tsx`（加 `update` prop 與註解）；`nextjs-pickball/app/globals.css`、`nextjs-pickball/components/tour/TourSkipButton.tsx`（只改註解）。
- **測試**（新增 3 檔，既有測試檔零修改，見 design「既有測試檔變動清單」）：`nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts`、`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`（五個瀏覽器 project 各 6 條）、`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`（i18n project 1 條）。E2E `--list` 1027 → 1058、檔數 51 → 53；前端、後端、核心單元測試數不變。
- **建置**：只改 client 元件的 prop，路由表 ●／ƒ 不變（propose 在複本 `next build` 實測與 V2 封存紀錄相同）。404（`global-not-found`）與兩語系行為不變。
- **框架限制**（design D4）：Next.js 16.2.9 內附 React canary 把 transition types 存在 root、由第一個符合條件的 transition commit 領走；dev server 下偶爾被 Next 內部 `useDeferredValue` 的 commit 先領走，該次導覽不播放（propose 實測 dev 約 4～15%，`next start` 36／36 全部播放）。E2E 因此每條最多嘗試 3 次並記錄次數，preview（workerd）須每條第 1 次就通過。升級到 Next 16.5.0 也一樣（已查內附 React 原始碼）。
- 不新增或升級相依、無 migration、不動路由與 metadata、無遠端 CF 操作；術語表不追加。
