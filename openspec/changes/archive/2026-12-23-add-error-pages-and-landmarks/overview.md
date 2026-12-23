# Overview: add-error-pages-and-landmarks

## Scope

頁面出錯時顯示看得懂的錯誤頁，可以重試或回首頁。每頁補齊 `main` 與 `h1`，加上「跳到主要內容」，並讓手機上的標誌連結有名稱、好點。

**Size**: medium — 影響 5 個 capability，但每一處都很小
**Frontend involved**: yes — 新增兩個錯誤畫面與一個鍵盤連結，其他畫面外觀不變
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: yes — 錯誤由框架的兩層邊界接手

---

## What Changes

- 頁面內容出錯：保留導覽列，換成錯誤頁
- 文件外殼出錯：換成中英文並列的獨立文件
- 首頁、計分板、即時看板改用 `main`
- 計分板、登入、互動體驗加上僅供報讀器的 `h1`
- 第一次按 Tab 出現「跳到主要內容」
- 標誌連結有名稱，點擊範圍約 36×44px

```
page            main             h1
--------------  ---------------  -------------------------
/               none  -> yes     yes (unchanged)
/scoreboard     none  -> yes     none -> "Scoreboard" (*)
/login          yes              none -> "Sign in" (*)
/tour           yes              none -> "Interactive ..." (*)
/live           none  -> yes     yes (unchanged)
other pages     yes              yes
(*) screen reader only, takes no space
```

---

## UI Mockups

```
=== State 1: page error, before ===
┌────────────────────────────────────────────┐
│ [logo]  Home  Tour  Scoreboard  Quiz  ...  │
├────────────────────────────────────────────┤
│                                            │
│          This page couldn't load           │  ← framework text,
│       Reload to try again, or go back.     │    English only
│                 [Reload]                   │
└────────────────────────────────────────────┘

=== State 2: page error, after (zh-TW or en) ===
┌────────────────────────────────────────────┐
│ [logo]  Home  Tour  Scoreboard  Quiz  ...  │
├────────────────────────────────────────────┤
│                                            │
│   Something went wrong                     │
│   This page didn't load. Try again, or     │
│   go back to the home page ...             │
│                                            │
│   [Try again]  [Back to home]              │
└────────────────────────────────────────────┘
        │ Try again                │ Back to home
        ▼                          ▼
   page is fetched again     full page load of / or /en

=== State 3: shell error, after ===
┌────────────────────────────────────────────┐
│                (no navbar)                 │
│   <zh-TW title>                            │
│   <zh-TW description>                      │
│   [<retry>]  [<home>]  → /                 │
│                                            │
│   Something went wrong                     │
│   This page didn't load. ...               │
│   [Try again]  [Back to home]  → /en       │
└────────────────────────────────────────────┘

=== State 4: first Tab press on any page ===
┌────────────────────────────────────────────┐
│ ┌──────────────────────┐ Tour  Scoreboard  │
│ │ Skip to main content │                   │  ← only while focused
├─└──────────────────────┘───────────────────┤
│   page content                             │
└────────────────────────────────────────────┘
        │ Enter
        ▼
   focus moves to <main>, URL unchanged

=== State 5: logo hit area at 375px ===
   before            after
   ┌──┐              ┌────────┐
   │◎ │ 16x16        │   ◎    │ 36x44
   └──┘              └────────┘
```

---

## Architecture

```
app/global-error.tsx          catches errors thrown by the shell
└─ app/site-document.tsx
   ├─ SkipToContentLink       new, first focusable element
   ├─ SiteNavbar              logo: aria-label + larger hit area
   ├─ LocalFallbackBanner
   ├─ div#main-content        fallback target without JavaScript
   └─ app/[locale]/error.tsx  catches errors thrown by the page
      └─ page (exactly one main, one h1)

messages/*.json  errorPage ──► error.tsx (shell namespace)
       ▲ unit test: equal
global-error-messages.json ──► global-error.tsx
```
