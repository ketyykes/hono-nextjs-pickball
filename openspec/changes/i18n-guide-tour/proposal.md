# Proposal: i18n-guide-tour

## Why

L1～L3 之後，`/en` 與 `/en/tour` 的 navbar 與 `<title>` 已是英文，但頁面本體——首頁的匹克球指南（Hero、目錄、Part 01～03、結論）與互動體驗的六個 stage——仍全是中文，`/en` 首頁打開就是一整頁中文。
指南也含台灣在地內容（購買管道、價位星級、玩家人數），使用者定案 2 要求英文版 MUST 明確標示為台灣的價格（Taiwan market prices、NT$），不得讓讀者誤以為是當地行情；本棒是全站第一個處理大量結構化內容資料的 change，定下「每語系一個資料模組、由 server 端依語系選取」的實際寫法，L8 的題庫照抄。

## What Changes

- **指南資料雙語化**：`data/guide/` 既有 10 個資料模組**原地保留為中文版、內容不動**（既有測試照常匯入）；新增同目錄、`.en.ts` 後綴、匯出名加 `En`、同型別同順序的英文版模組（寫法與 L5 `skillLevels.en.ts`、L8 `questions.en.ts` 一致；`skillLevels.en.ts` 由 L5 建立，本棒不重建），以及 server 端選取器 `data/guide/guide-data.ts` 的 `getGuideData(locale)`。兩語系以結構一致性測試綁住（筆數、順序、識別欄位、星級、推薦標記）
- **段落改為 server component**：首頁 13 個 `*Section`、`Conclusion`、`CourtDiagram` 與共用的 `BrandCard`、`MythRow`、`PriceStars` 不再標 `"use client"`（它們本身沒有 hook），改以 `useTranslations("guide")` 取散文、以 `getGuideData(useLocale())` 取資料；指南全文因此不進 client bundle，也不序列化成 client 翻譯。仍需 hook 或動畫的 `Hero`、`HeroTourCta`、`TocBar`、`PartDivider`、`shared/Section` 等維持 client component
- **翻譯檔新增**：`guide` namespace（server 專用：段落標籤與標題、散文、表格外的說明、Part 標題、頁尾、結論卡、價位星級的無障礙名稱）、`home` namespace（client：Hero 標章、標題、副標、三項統計、互動體驗 CTA、目錄標籤）；`tour` namespace 追加六個 stage 的標題、區域名稱、圖中文字與按鈕。中文值與現行畫面逐字相同（以實作前拍下的中文快照守住）
- **client namespace 範圍**：`CLIENT_NAMESPACES` 新增 `home: ["home"]`、`tour: ["tour"]`；`app/[locale]/page.tsx` 與 `app/[locale]/tour/page.tsx` 以巢狀 `NextIntlClientProvider` 只傳該頁範圍
- **台灣在地內容標示**：英文版台灣市場段標題標示 Taiwan 與 NT$，`PriceStars` 英文無障礙名稱為「Taiwan price level」，表格價位欄標示 Taiwan；翻譯檔與英文資料模組 SHALL NOT 出現任何金額（星級制度不變）。品牌名保留原文（英文版只保留拉丁字母部分，例如 `JNICE`、`MARC`）
- **英文長字串的版面**：首頁 Hero、目錄列與互動體驗各 stage 在 375px 視窗不造成水平捲動；SVG 圖中文字（球場示意圖、廚房犯規印章、場地標示）不超出圖框
- **`hardcodedHan` 允許清單**：移除 `removeIn: "i18n-guide-tour"` 的四項（`app/[locale]/page.tsx`、`components/guide/`、`components/tour/`、`data/guide/`）；`data/guide/` 收窄為 10 個中文資料模組的**逐檔永久項目**（中文版資料模組本來就該含中文，整批完成判準 3 已列為正當理由）
- **不含**：語系切換鈕、移除 `/en` 的 noindex（L9）；方向性過場在 `main` 上從未觸發的既有問題（runbook「後續候選」，另開 change）；`tour.spec.ts:31` 既有計時問題；指南內容的勘誤（見 design Open Questions）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「首頁的英文語系呈現」「指南資料每語系一個模組並以結構一致性綁住」「英文版的台灣價位標示為台灣行情」「英文首頁在窄螢幕不溢出」
- `tour-experience`：ADDED「互動體驗的英文語系呈現」「英文互動體驗在窄螢幕不溢出」
- `i18n`：MODIFIED「client 元件只收到所需的 namespace」（在 Scenario「登記的範圍」追加 `home`、`tour` 兩個範圍並新增兩個 Scenario；依 Wave 3 裁定，本文改為只寫原則由 L4 先做，本棒 apply 時以 L6 封存後的主 spec 原文重寫 delta）；ADDED「指南的中文資料模組為逐檔永久允許項目」「翻譯的 rich text 標籤兩語系一致」

## Impact

- **相依**：無新增、無升級（`package.json`、`pnpm-lock.yaml` SHALL NOT 變動）
- **前端產品程式碼**：
  - 新增 `nextjs-pickball/data/guide/{brands,courtComparison,kitchenMyths,paddleMaterials,paddleWeights,playHabits,shotTerms,tocItems,twMarketPrices}.en.ts`（`skillLevels.en.ts` 由 L5 建立）、`data/guide/guide-data.ts`、`components/guide/shared/rich-text.tsx`（指南段落共用的 `strong` handler，apply 期間經審查新增）
  - 修改 `nextjs-pickball/components/guide/**`（`main` 上 26 個非測試檔中的 21 個；`PartDivider.tsx`、`shared/{ComparisonTable,HighlightBox,TipCard,Section}.tsx` 不動；加上新增的 `shared/rich-text.tsx` 後共 27 個非測試檔）、`components/tour/{TourProgressRail,TourSkipButton}.tsx`、`components/tour/stages/{CourtSize,PlayerGrowth,TwoBounce,KitchenViolation,MaterialsSpectrum,Closing}Stage.tsx`
  - 修改 `nextjs-pickball/app/[locale]/page.tsx`、`app/[locale]/tour/page.tsx`（巢狀 provider、Part 標題與頁尾）
  - 修改 `nextjs-pickball/messages/{zh-TW,en}.json`（新增 `guide`、`home`；`tour` 追加 key）、`i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`
  - **不改** `data/guide/*.ts` 十個中文資料模組（內容與匯出逐字不變）、`data/tour/playerGrowth.ts`、`components/tour/{TourShell,TourStage}.tsx`、`components/tour/shared/**`、`components/tour/stages/{kitchenScene,closingScene}.ts`、`hooks/**`、`lib/**`
- **測試**：新增 16 個單元測試檔（含 2 個實作前拍下的中文快照 guard，以及合併前 gate 補的 `comparison-table-keys.test.tsx`）與 `tests/e2e/i18n/{guide,tour}.spec.ts`（i18n project 12 條）。**既有測試檔 0 變動**（逐檔盤點見 design「既有測試檔變動清單」）
- **文件**：`nextjs-pickball/CLAUDE.md`（目錄約定的 guide client／server 分界與 `HeroTourCta` 敘述、`data/guide/*.en.ts` 與 `getGuideData`、`CLIENT_NAMESPACES` 範圍清單）
- **不改**：`hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`middleware.ts`、`i18n/{routing,request,navigation}.ts`、`app/site-document.tsx`、`app/[locale]/layout.tsx`、`tests/setup.ts`、`tests/i18n-mock.ts`
- **使用者可見**：中文首頁與 `/tour` 逐字不變；`/en`、`/en/tour` 主內容為英文（`/en` 仍無入口且 noindex）
- **建置**：路由表不變（`/[locale]`、`/[locale]/tour` 兩語系皆 ●）；首頁 client JS 不再含中文指南資料（gzip 約少 12 KB），HTML 則因 server 段落的渲染結果進入 RSC flight data 而增加（`/` 約 +13 KB、`/en` 約 +11 KB，gzip）；HTML＋該頁 JS 的總傳輸量持平（`/` +1,036、`/en` −1,041、`/tour` −684 bytes，實測見 design Risks／Trade-offs）
- **相依 change**：需 L5 `i18n-matchmaker-play` 已合併（`data/guide/skillLevels.en.ts` 的 `skillLevelsEn` 由 L5 建立）
