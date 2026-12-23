# Overview: add-share-preview-and-search-metadata

## Scope

連結貼到聊天群組時會出現圖片、站名與該頁自己的說明；搜尋引擎可以從網站地圖找到所有公開頁，並知道每頁的主要網址。頁面本身看起來完全不變，改的都是給爬蟲讀的標籤與檔案。

**Size**: large — 影響 4 個 capability（`i18n`、`tour-experience`、`scoreboard`、`live-board`），但每處改動都小。
**Frontend involved**: yes — 頁面畫面不變，改變的是聊天軟體裡的連結預覽。
**DB schema touched**: no — 不碰後端與資料庫。
**Data migration**: no — 沒有資料要搬移。
**Cross-component flow**: no — 都是建置時或單次請求就決定的靜態內容。

---

## What Changes

- 正式站網址集中到 `lib/site-origin.ts`
- 中英各一張分享預覽圖，由 layout 統一輸出
- 九個公開頁宣告主要網址；新增 `/sitemap.xml`、`/robots.txt`
- 對戰分配五頁與即時看板有自己的描述；改寫計分板的描述

下圖對照貼出 `/live` 連結時，爬蟲讀到的內容。

```
=== Before ===
og:title        Live Board | Pickleball Guide
og:description  site default (rules and paddle guide)
og:image        (none)
canonical       (none, all pages)
sitemap/robots  (none)

=== After ===
og:title        Live Board | Pickleball Guide
og:description  live board's own description
og:image        /share-preview-en.png (1200x630)
og:site_name    Pickleball Guide
canonical       public pages only, not on /live
sitemap         18 URLs (9 pages x 2 locales)
robots          allow all + sitemap link
```

---

## UI Mockups

站內頁面沒有變化。以下是聊天軟體中的示意，實際版面由各軟體決定。

```
=== State 1: before ===

┌──────────────────────────────────────┐
│ Scoreboard | Pickleball Guide        │
│ Pickleball scorekeeper with ...      │
│ nextjs-pickball....workers.dev       │  <- text only
└──────────────────────────────────────┘

=== State 2: after ===

┌──────────────────────────────────────┐
│ ┌──────────────────────────────────┐ │
│ │ Pickleball Guide          ( o )  │ │  <- 1200x630 image
│ │ Pickleball rules, ...            │ │
│ └──────────────────────────────────┘ │
│ Scoreboard | Pickleball Guide        │
│ Pickleball scoreboard for singles .. │  <- rewritten
└──────────────────────────────────────┘
```

---

## Architecture

網址只有一個來源，網站地圖與主要網址共用同一個函式。

```
lib/site-origin.ts (SITE_ORIGIN)
   │
   ├──► [locale]/layout.tsx ── metadataBase
   │       │
   │       └─ openGraphFor() ──► og:image, og:site_name, og:type
   │            ▲                (Next fills og:title and twitter:*)
   │            └─ messages: navbar.brand, site.shareImageAlt
   │
   ├──► i18n/seo.ts  PUBLIC_PATHS ─► absoluteUrlFor()
   │                                   ├─► canonicalFor() ─► 9 pages
   │                                   └─► app/sitemap.ts
   │
   └──► app/robots.ts

scripts/build-share-images.mjs ──(run by hand)──► public/*.png
```

---

## Task Tree

三組依序進行，因為都會改 `i18n/seo.ts` 或相同的測試檔。

```
1. Pre-flight (coordinator)
└── 2. Site origin and share image        [A]
    ├── 2.1-2.2 SITE_ORIGIN
    ├── 2.3-2.4 openGraphFor + layout
    └── 2.5-2.6 PNG files + script
        └── 3. Descriptions               [B]
            └── 4. Canonical URLs         [B]
                └── 5. sitemap + robots   [C]
                    ├── 6. E2E            [C]
                    └── 7. CLAUDE.md      [C]
                        └── 8. Acceptance (coordinator)
```

---

## Cross-Cutting Impact

| 檔案或模組 | 改動 | 風險 |
|---|---|---|
| `lib/site-origin.ts` | 新增 | 低；換網域時的唯一修改點 |
| `i18n/seo.ts` | 修改 | 中；所有網址由此產生 |
| `app/[locale]/layout.tsx` | 修改 | 中；影響每一頁的標籤 |
| 九個公開頁的 `generateMetadata` | 修改 | 中；網址寫錯會影響收錄 |
| `app/sitemap.ts`、`app/robots.ts` | 新增 | 低 |
| `messages/*.json` | 修改 | 低 |
| `public/share-preview-*.png`、產圖腳本 | 新增 | 低；建置流程不執行腳本 |
| `add-daily-quiz-challenge` | 後續相依 | 需登記 `/quiz/daily`，漏了守門測試會轉紅 |
