# Overview: trim-font-css-and-cache-static-assets

## Scope

全站每一頁都要先下載一份 514,721 bytes 的字型 CSS，原因是同一批中文字型檔被 5 個字重各宣告一次。本 change 把它改成只宣告一次，並讓檔名帶雜湊的 JS、CSS、字型在回訪時直接用瀏覽器快取。

**Size**: medium — 只改兩個產品檔、tasks 不多，但影響 2 個 capability（`pickleball-guide-page`、`dev-workflow`）。
**Frontend involved**: yes — 版面與互動不變，但 600 字重的內文會略細。
**DB schema touched**: no — 不碰後端與資料庫。
**Data migration**: no — 沒有資料要搬移。
**Cross-component flow**: no — 沒有非同步或多步驟流程，只改靜態檔的宣告與回應標頭。

---

## What Changes

- `nextjs-pickball/app/fonts.ts`：Noto Sans TC 改用可變字重
- 新增 `nextjs-pickball/public/_headers`：`/_next/static/*` 快取一年
- 兩個新的單元測試檔（4 個 it）、`nextjs-pickball/CLAUDE.md` 兩處
- Outfit、Bebas Neue、`icon.svg`、HTML、API 都不變

下圖對照字型宣告與回訪請求；改後大小為估算值，以重新建置的實測為準。

```
=== Before ===
font CSS     : 540 @font-face -> 108 woff2 files (5 weights x 108)
               514,721 bytes, gzip about 186 KB, on every page
repeat visit : each JS / CSS / woff2 -> revalidate -> 304
               Cache-Control: public, max-age=0, must-revalidate

=== After ===
font CSS     : 108 @font-face -> 108 woff2 files (weight 100-900)
               about 104 KB, gzip about 37 KB (estimate)
repeat visit : /_next/static/* served from browser cache, no request
               Cache-Control: public,max-age=31536000,immutable
unchanged    : icon.svg, HTML, API
```

---

## UI Mockups

唯一的外觀差異是內文字型的 `font-semibold`，版面不變。

```
=== State 1: before (weight 600 falls back to 700) ===

┌────────────────────────────────────┐
│  Card title          <- drawn 700  │
│  Body text           <- drawn 400  │
└────────────────────────────────────┘

=== State 2: after (weight 600 drawn as 600) ===

┌────────────────────────────────────┐
│  Card title          <- drawn 600  │
│  Body text           <- drawn 400  │
└────────────────────────────────────┘

300 / 400 / 500 / 700 / 900: identical before and after
Scoreboard digits (Bebas Neue) and Outfit labels: untouched
```

---

## Architecture

設定如何從原始碼走到瀏覽器：字型在建置時決定，快取標頭由 Workers 靜態資源在 Worker 之前加上。

```
app/fonts.ts ──► next build ──► .next/static ──┐
(variable)       (Google Fonts)                │ OpenNext copies
                                               ▼
public/_headers ─────────────────► .open-next/assets
                                               │
                                               ▼
Browser ──► Workers static assets
             ├─ /_next/static/*  hit ──► immutable, 1 year
             ├─ /icon.svg        hit ──► max-age=0, revalidate
             └─ no asset ──► Worker (HTML, API, 404)
                             _headers not applied
```
