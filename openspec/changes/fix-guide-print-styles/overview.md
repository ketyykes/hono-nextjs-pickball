# Overview: fix-guide-print-styles

## Scope

直接列印首頁時，指南內容現在是空白的，每頁只有導覽列。改完後，任何時候列印都會得到完整、白底深字的指南。螢幕上的畫面不變。

**Size**: medium — 只影響 1 個 capability，但 tasks 超過 8 項；實際改動是一段 CSS 加上各元件的屬性
**Frontend involved**: yes — 列印版面
**DB schema touched**: no — 只改前端
**Data migration**: no — 沒有資料變更
**Cross-component flow**: no — 純 CSS，沒有非同步流程

---

## What Changes

- 13 段指南與三個章節分隔列印時一律可見
- 首頁列印時不印導覽列、目錄列、首屏裝飾與通往其他頁的按鈕
- 首屏、結語、重點框、表頭改為白底深字；球場圖保留綠底
- 卡片、表格列、清單項目、球場圖不切成兩頁，標題不落單
- 新增 2 個單元測試檔、2 個 E2E 檔與 1 個 helper，改 1 條既有 E2E

下圖對照不捲動直接列印中文首頁的結果（Chromium、A4）。

```
=== Before (16 pages) ===
page 1      : nav + toc + hero (pale text)
pages 2-14  : nav + toc, nothing else
page 15     : nav + toc + conclusion (pale text)
page 16     : nav + toc

=== After (15 pages) ===
page 1      : hero + part 01 title + court section
pages 2-14  : guide content
page 15     : conclusion + footer
```

---

## UI Mockups

螢幕畫面不變，以下只畫紙本。

```
=== State 1: printed page 1 (before) ===
┌──────────────────────────────────────┐
│ Home  Tour  Scoreboard  Quiz  Match  │  ← repeated on every page
│ TOC | Court Serve Scoring Fouls ...  │  ← repeated on every page
│                                      │
│        Pickleball for Beginners      │  ← pale text
│         [Enter the full tour]        │
│                                      │
│              (empty)                 │
└──────────────────────────────────────┘

=== State 2: printed page 2 (before) ===
┌──────────────────────────────────────┐
│ Home  Tour  Scoreboard  Quiz  Match  │
│ TOC | Court Serve Scoring Fouls ...  │
│                                      │
│              (empty)                 │  ← section is still opacity 0
└──────────────────────────────────────┘
```

列印後，首屏縮成一般高度，後面直接接指南內容。

```
=== State 3: printed page 1 (after) ===
┌──────────────────────────────────────┐
│       THE COMPLETE BEGINNER'S GUIDE  │
│        Pickleball for Beginners      │  ← dark text on white
│       140K+       1/4        11      │
│                                      │
│                 01                   │
│         The Rules, Explained         │
│                                      │
│ COURT AND NET                        │
│ A quarter the size of a tennis court │
│ A standard pickleball court ...      │
└──────────────────────────────────────┘

=== State 4: printed page 2 (after) ===
┌──────────────────────────────────────┐
│ ┌──────────────────────────────────┐ │
│ │ court diagram (green kept)       │ │  ← never split across pages
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

---

## Architecture

元件只負責標記，列印長相全部由一段 CSS 決定，測試檢查兩邊的標記一致。

```
 page.tsx            data-print="guide"
   ├─ Hero           guide-ink      (decorations, CTA: hide)
   ├─ TocBar         hide
   ├─ PartDivider    guide-divider
   ├─ Section        guide-section
   │    ├─ heading          guide-heading
   │    ├─ TipCard, MythRow, BrandCard   guide-block
   │    ├─ brand card grid  guide-cards
   │    ├─ HighlightBox, table header    guide-ink
   │    └─ CourtDiagram     guide-figure
   └─ Conclusion     guide-ink      (next-step links: hide)
            │
            ▼
 globals.css  @media print { [data-print="..."] }
            ▲
            │ rendered values == selector values
 globals.guide-print.test.tsx
```
