# Overview: fix-contrast-and-dark-mode-leak

## Scope

計分板的發球方分數是淺綠字配白底，幾乎看不見；系統開深色模式的人會看到測驗頁跑出黑塊。改完後，兩隊分數都是深色字、發球方以綠底綠框標示，全站固定為淺色外觀，鍵盤焦點框與指南小字也看得清楚。

**Size**: medium — 4 個 capability，每處改動都很小，多半是一個 class
**Frontend involved**: yes — 計分板、首屏與全站焦點框
**DB schema touched**: no — 只改前端
**Data migration**: no — 沒有資料變更
**Cross-component flow**: no — 只有樣式與兩句文案

---

## What Changes

- 計分板：兩隊分數同為深色字，發球方面板加淺綠底與深綠框
- 計分板中文：「Undo」改「撤銷」，「Server #2」改「發球員 #2」
- 系統深色模式不再影響任何頁面
- 鍵盤焦點框改為不透明，深色底的區塊用白色；參賽者卡片的按鈕另加白色間隔
- 指南橘色小字加深；標題換行較平均
- 首屏箭頭置中且不壓按鈕；極窄螢幕不顯示浮球

---

## UI Mockups

### 計分板

```
=== State 1: before (Us serving) ===
┌──────────────────┬──────────────────┐
│   Us · 11 pts    │  Them · 11 pts   │  ← "11 pts" 70% opacity
│                  │                  │
│        3         │        2         │  ← "3" lime on white, 1.5:1
│                  │                  │
│  ● Server #2     │                  │  ← English text in zh UI
│ [Won rally +]    │ [Won rally +]    │
└──────────────────┴──────────────────┘
        [Undo]   [Reset]   [Record]

=== State 2: after (Us serving) ===
╔══════════════════╗──────────────────┐
║   Us · 11 pts    ║  Them · 11 pts   │
║                  ║                  │  ← lime-50 fill, 4px lime-700 ring
║        3         ║        2         │  ← both dark text, 19:1
║                  ║                  │
║  ● 發球員 #2     ║                  │
║ [Won rally +]    ║ [Won rally +]    │
╚══════════════════╝──────────────────┘
        [撤銷]   [Reset]   [Record]
```

發球權轉移時只有底色與外框換邊，文字與按鈕的位置都不動。

### 首屏（矮視窗）

```
=== State 3: before ===            === State 4: after ===
┌──────────────────────┐           ┌──────────────────────┐
│     Hero title    ●  │           │     Hero title    ●  │
│                      │           │                      │
│  [Enter full tour]   │           │  [Enter full tour]   │
│       v              │ overlap   │                      │
└──────────────────────┘ + 14px    │          v           │ centered
                         left      └──────────────────────┘
```

寬度小於 375px 時不顯示右上角的球（`●`）。

---

## Architecture

顏色規則集中在一個檔案，元件只決定自己是不是深色底。

```
 app/globals.css
   @custom-variant dark   -> only inside .dark (nobody uses it)
   --ring (slate-600) ----> outline of links, ring of controls
        ^
        | overridden to white inside .focus-on-dark
        |
        +-- Hero, Conclusion, TourShell, TourSkipButton   (always)
        +-- SiteNavbar, TocBar                            (over hero only)

 PlayerCard (user-picked colors) -> keeps slate-600 + 2px white gap

 TeamPanel  isServing -> data-serving + lime fill + inset ring
```
