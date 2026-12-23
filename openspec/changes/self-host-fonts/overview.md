# Overview: self-host-fonts

## Scope

每次建置與啟動 dev server 都要即時向 Google 下載約 110 個字型檔，下載失敗就無法部署。本 change 把同樣的三套字型改由 npm 套件提供，安裝套件後就不再需要連線；畫面、字型與載入順序維持不變。

**Size**: medium — 只改字型模組，但新增三個相依、影響 2 個 capability（`pickleball-guide-page`、`dev-workflow`）。
**Frontend involved**: no — 沒有介面、互動或版面變更，字形與改前相同，因此不附 UI Mockups。
**DB schema touched**: no — 不碰後端與資料庫。
**Data migration**: no — 沒有資料要搬移。
**Cross-component flow**: no — 只有建置時的檔案來源改變。

---

## What Changes

- 新增三個字型套件，釘住版本
- `nextjs-pickball/app/fonts.ts`：匯入套件樣式表，提供 `preloadFonts()`
- 新增 `nextjs-pickball/app/fonts.css`：三個 CSS 變數與三個後備字型
- `nextjs-pickball/app/site-document.tsx`：渲染時呼叫 `preloadFonts()`
- 改寫 1 個、新增 1 個單元測試檔（合計 6 個 it）；`CLAUDE.md`、`README.md` 與兩行註解

下圖對照字型檔的來源；改前數字為 2026-12-23 建置產物的實測。

```
=== Before ===
build / dev  : download ~110 woff2 from Google -> any failure stops the build
page         : 2 CSS files, 188,852 bytes, gzip 52,914
               3 font preloads, 3 size-adjusted fallbacks

=== After ===
pnpm install : 3 font packages from npm (pinned versions)
build / dev  : no font request at all
page         : same 3 fonts, same 112 files by glyph / width / metrics
               3 font preloads, 3 size-adjusted fallbacks (same values)
```

---

## Architecture

字型檔從套件到瀏覽器的路徑。樣式表與預先載入指向同一個雜湊檔名，瀏覽器只下載一次。

```
node_modules/@fontsource*          app/fonts.css
  *.css + files/*.woff2            3 variables, 3 fallbacks
        │                                │
        └───────────┬────────────────────┘
                    ▼
              app/fonts.ts ──► preloadFonts()
                    │               │
                    ▼               ▼
            app/site-document.tsx (all pages + 404)
                    │
        ┌───────────┴───────────────┐
        ▼                           ▼
  <link stylesheet>        <link preload as=font> x3
  @font-face url() ──────► /_next/static/media/<name>.<hash>.woff2
                           (same URL, immutable cache)
```
