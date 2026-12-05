# Overview: i18n-guide-tour

## Scope

把首頁的匹克球指南（Hero、目錄、Part 01～03、結論）與互動體驗的六個 stage 翻成英文，`/en`、`/en/tour` 的主內容不再是一整頁中文；中文頁逐字不變。指南的列表與表格資料改為「中文模組原地、英文模組為同目錄的 `<模組>.en.ts`、server 端依語系選取」，段落改為 server component，指南全文不進 client bundle。英文版的台灣價格明確標示 Taiwan 與 NT$。

**Size**: large — 影響 3 個 capability，但 tasks 44 項（> 20），且新增一套資料模組與 server／client 分界。
**Frontend involved**: yes — 首頁與 `/tour` 的文字、無障礙名稱、SVG 圖中文字與窄螢幕版面。
**DB schema touched**: no — 只動前端靜態內容。
**Data migration**: no — 沒有使用者資料；中文資料模組原地不動。
**Cross-component flow**: no — server 端同步渲染，沒有非同步或多服務流程。

---

## What Changes

- 新增 9 個英文資料模組（`skillLevels` 沿用 L5）與 `getGuideData(locale)`，以結構一致性測試綁住兩語系
- 13 個段落、結論、球場示意圖與 3 個共用元件改為 server component，以 `guide` namespace 取散文
- 新增 `home`（Hero、目錄標籤）與 `tour` stage 文案；`CLIENT_NAMESPACES` 加 `home`、`tour` 兩個範圍
- 台灣市場段標題標示 Taiwan 與 NT$、價位星級英文名稱為「Taiwan price level」，不引入金額
- 允許清單移除本棒四項，中文資料模組改為 10 個逐檔永久項目
- 實作前拍下中文快照守住「中文逐字不變」；新增 12 條英文 E2E（含 375px 與 SVG 不溢出）

變更前後對照：

```
=== Before ===
/en       navbar 英文 | 其餘全中文 (Hero, 目錄, 13 段, 結論, 頁尾)
/en/tour  navbar 英文 | 6 個 stage 全中文 (含 aria-label, SVG 文字)
段落      "use client" + import data/guide/*.ts (中文資料進 client bundle)
允許清單  app/[locale]/page.tsx, components/guide/, components/tour/,
          data/guide/  (removeIn: i18n-guide-tour)

=== After ===
/en       全英文; 台灣市場段 "Taiwan Market Prices (NT$)"
/en/tour  全英文; "140,000 players in Taiwan"
段落      server component: useTranslations("guide")
          + getGuideData(useLocale())  (資料不進 client bundle)
允許清單  data/guide/<10 個中文模組>.ts (removeIn: null), 其餘移除
/ , /tour 與變更前逐字相同 (快照守住)
```

---

## UI Mockups

首頁與互動體驗在 375px 寬的英文版面。版面結構不變，只換文字；重點是英文較長的字串不得造成水平捲動或超出 SVG 框。

```
=== State 1: /en before (navbar 英文, 內容中文) ===

┌───────────────────────────────────┐
│ Pickleball Guide  [Tour] [...]    │  <- L2 已英文
├───────────────────────────────────┤
│        完全入門指南                │
│   匹克球新手完全入門               │
│   14萬+ 台灣活躍玩家  ...          │
│   [進入完整體驗 →]                 │
├───────────────────────────────────┤
│ 目錄 | 場地 | 發球 | 計分 | ...     │
└───────────────────────────────────┘


=== State 2: /en after (375px) ===

┌───────────────────────────────────┐
│ Pickleball Guide  [Tour] [...]    │
├───────────────────────────────────┤
│  The Complete Beginner's Guide    │  <- 標章可換行
│  Pickleball for                   │
│  Beginners                        │  <- accent 色
│  140K+ active players in Taiwan   │
│  ¼ a quarter the size of a        │
│    tennis court                   │
│  11 points to win a game          │
│  [Start the Tour →]               │
├───────────────────────────────────┤
│ Contents | Court | Serve | Sco..> │  <- 單行, 橫向捲動
└───────────────────────────────────┘
              │
              │ 捲到 #tw-market
              ▼

=== State 3: /en 台灣市場段 ===

┌───────────────────────────────────┐
│ TAIWAN MARKET                     │
│ Where to Buy in Taiwan:           │
│ Taiwan Market Prices (NT$)        │
│ ┌──────────┬────────────┬───────┐ │
│ │ Tier     │ Taiwan     │ Exa.. │ │
│ │          │ price level│       │ │
│ ├──────────┼────────────┼───────┤ │
│ │ Entry .. │ ★★★☆☆..    │ HEAD..│ │  <- aria: "Taiwan price
│ └──────────┴────────────┴───────┘ │     level: 3/10 stars"
└───────────────────────────────────┘
              │
              │ 點 [Start the Tour →]
              ▼

=== State 4: /en/tour kitchen stage (375px) ===

┌───────────────────────────────────┐
│ ▮▮▯▯▯▯  (Tour progress)  [Skip →] │
│                                   │
│   The Kitchen: no volleys         │
│  ┌─────────────────────────────┐  │
│  │ Kitchen line   Net          │  │
│  │      ┌───────────────┐      │  │
│  │      │ X   FAULT     │      │  │  <- 英文縮小字級, 不出框
│  │      └───────────────┘      │  │
│  └─────────────────────────────┘  │
│  You can enter the Kitchen        │
│  (Non-Volley Zone) any time, but  │
│  ... you can never volley         │
└───────────────────────────────────┘
              │
              │ 點 [Skip →] 或最後的 [Back to the full guide]
              ▼

=== State 5: 回到 /en#court 或 /en (lang 維持 en) ===
```

---

## Architecture

server 端依 request 語系選資料與翻譯，只有少量 client 文案經巢狀 provider 送到瀏覽器。

```
 request /en  ──► middleware (L1) ──► app/[locale]/page.tsx (server)
                                       │ setRequestLocale(locale)
                                       │ getTranslations("guide")  Part 標題
                                       │ NextIntlClientProvider
                                       │   messages = pick(home)   ~1 KB
                                       ▼
   ┌────────────────────────── server components ──────────────────┐
   │ *Section, Conclusion, CourtDiagram, BrandCard, MythRow,       │
   │ PriceStars                                                    │
   │   useTranslations("guide") ──► messages/{zh-TW,en}.json       │
   │   getGuideData(useLocale()) ─► data/guide/*.ts      (zh-TW)   │
   │                                data/guide/*.en.ts   (en)      │
   └──────────────┬────────────────────────────────────────────────┘
                  │ ReactNode as children/props
                  ▼
   ┌────────────────────────── client components ──────────────────┐
   │ Section, TipCard, HighlightBox, ComparisonTable, PartDivider  │
   │ (只收 props, 不翻譯)                                          │
   │ Hero, HeroTourCta  ── useTranslations("home")                 │
   │ TocBar ── useTranslations("home") + tocItems (zh/en 兩份)     │
   └───────────────────────────────────────────────────────────────┘

 request /en/tour ──► app/[locale]/tour/page.tsx (server)
                       │ NextIntlClientProvider messages = pick(tour)
                       ▼
                     TourShell ─► 6 stages (client)
                                   useTranslations("tour")
```

---

## Task Tree

各組依序執行（共用同一個工作樹）；F 組邏輯上只依賴 C 組。

```
1. 對齊與查證 (leader)            1.1 基線  1.2 對齊 main (L5)  1.3 Context7
2. A 中文快照與允許清單收窄
├── 2.1 guard  首頁中文快照 (第一個產品相關 commit)
├── 2.2 guard  互動體驗中文快照
└── 2.3 RED / 2.4 GREEN  data/guide 10 個逐檔永久項目
3. B 英文資料模組 (depends 2)
├── 3.1 RED / 3.2 GREEN  data/guide/*.en.ts + 一致性
└── 3.3 RED / 3.4 GREEN  getGuideData
4. C Hero / 目錄 / client 範圍 (depends 3)
├── 4.1 RED / 4.2 GREEN  home + Hero + rich-tags
├── 4.3 RED / 4.4 GREEN  TocBar
└── 4.5 RED / 4.6 GREEN  CLIENT_NAMESPACES + 首頁 provider
5. D Part 01 server 化 (depends 4)
└── 5.1 RED / 5.2 GREEN  7 檔
6. E Part 02/03 + 結論 (depends 5)
├── 6.1 RED / 6.2 GREEN  PriceStars + 台灣市場
├── 6.3 RED / 6.4 GREEN  7 段落 + client 不匯入資料
├── 6.5 RED / 6.6 GREEN  整頁英文 + Part 標題
└── 6.7 REFACTOR
7. F 互動體驗 (depends 4)
├── 7.1 RED / 7.2 GREEN  rail, skip, 3 stages
└── 7.3 RED / 7.4 GREEN  3 stages + /tour provider
8. G E2E spec 只寫不跑 (depends 6, 7)   8.1 guide 7 條  8.2 tour 5 條
9. 文件 (leader)
10. 驗收 (leader) -> Final Review -> verify -> preview curl -> gate -> merge
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `data/guide/*.en.ts`（9 檔） | new | low：一致性測試綁住 |
| `data/guide/guide-data.ts` | new | low |
| `data/guide/*.ts`（10 個中文模組） | 不動 | — |
| `components/guide/*Section.tsx`、`Conclusion`、`CourtDiagram`、`shared/{BrandCard,MythRow,PriceStars}` | modify（改為 server） | medium：server／client 邊界、中文空白規則 |
| `components/guide/{Hero,HeroTourCta,TocBar}.tsx` | modify（client） | low |
| `components/tour/**`（8 檔） | modify | medium：SVG 英文字寬 |
| `app/[locale]/page.tsx`、`app/[locale]/tour/page.tsx` | modify（巢狀 provider） | medium：範圍漏列會缺翻譯 |
| `messages/{zh-TW,en}.json` | modify（`guide`、`home`、`tour`） | medium：與其他棒同檔 |
| `i18n/client-namespaces.ts` | modify（`home`、`tour`） | low：與 L4／L5／L8 同檔 |
| `i18n/hardcoded-han-allowlist.ts` | modify（四項移除、10 項永久） | low |
| `nextjs-pickball/CLAUDE.md` | modify | low |
| 既有測試檔 | 0 變動 | — |
