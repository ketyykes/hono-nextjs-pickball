# Overview: ui-small-fixes

## Scope

一次修三個使用者看得到的小問題：對話框關閉鈕的螢幕報讀文字跟著語系走、`/tour` 在 320px 寬的手機上不再被裁切或被「跳過」按鈕蓋住、對戰分配五頁有自己的分頁標題。

**Size**: medium — 影響 `i18n`、`tour-experience`、`dev-workflow` 三個 capability，tasks 共 27 項，無新相依與架構變更。
**Frontend involved**: yes — 對話框文字、`/tour` 窄螢幕版面、頁面 `<title>` 都是介面變更。
**DB schema touched**: no — 不動後端與資料庫。
**Data migration**: no — 不搬移任何資料。
**Cross-component flow**: no — 沒有非同步或多服務流程；metadata 由 Next 在 server 端同步解析。

---

## What Changes

- `dialog.tsx` 兩處關閉文字改取 `ui.dialog.close`（中文「關閉」、英文 Close），`ui` 登記到 matchmaker 與 scoreboard 範圍
- `/tour` 只在寬度 < 375px 時縮小圖、標題字級與間距，並把跳過按鈕往角落移 12px
- 對戰分配五頁加 `metaTitle` 與 `generateMetadata`（client page 由區段 layout 承載）
- 連帶調整：`GameOverDialog` 的兩個單元測試與兩個 E2E 改以頁尾範圍定位關閉鈕；`metadata.spec.ts` 上限 240 秒

Before / after 對照：

```
=== Before ===
dialog X (sr-only)      : "Close"            (zh and en)
/tour @ 320x568         : column 360px wide, h2 and art clipped,
                          counter row under the Skip button
/matchmaker/* <title>   : site title for all five pages

=== After ===
dialog X (sr-only)      : zh "關閉" / en "Close"   (ui.dialog.close)
/tour @ 320x568         : art 288px, h2 1.75rem, bottom padding 56px,
                          nothing clipped, nothing under Skip
/tour @ >= 375px        : unchanged (only max-[375px]: tokens added)
/matchmaker/* <title>   : "<page> | 匹克球指南" / "<Page> | Pickleball Guide"
```

---

## UI Mockups

以下以 320×568 的 `/en/tour` 第一個 stage 為例（State 1、2），再畫對話框與分頁標題。

```
=== State 1: /en/tour court-size @ 320x568 (before) ===

┌──────────────────────────────┐
│ Home Tour Scoreboard ...     │ ← navbar 56px
├──────────────────────────────┤
maller than tennis,           │ ← h2 clipped at both edges
│    just as intense           │
┌──────────────────────────────┐
│ Tennis court                 │ ← art 360px wide, clipped
│ |      [Pickleball]          │
└──────────────────────────────┘
│     TENNIS COURT 260 m2      │
│            |                 │
│  PICKLEBALL COUR[ Skip -> ]  │ ← counter row under Skip
└──────────────────────────────┘


=== State 2: /en/tour court-size @ 320x568 (after) ===

┌──────────────────────────────┐
│ Home Tour Scoreboard ...     │
├──────────────────────────────┤
│        Smaller than          │ ← h2 1.75rem, fits 288px
│     tennis, just as          │
│          intense             │
│  ┌────────────────────────┐  │ ← art 288x160
│  │ Tennis court  [Pickle] │  │
│  └────────────────────────┘  │
│     TENNIS COURT 260 m2      │
│            |                 │
│   PICKLEBALL COURT 81 m2     │
│                  [ Skip -> ] │ ← right-3 bottom-3, clear area
└──────────────────────────────┘


=== State 3: players page add dialog (zh) ===

┌──────────────────────────────┐
│ 新增參賽者               [X] │ ← X accessible name: "關閉"
│ ...form...                   │    (before: "Close")
│                   [新增]     │
└──────────────────────────────┘


=== State 4: browser tab titles ===

 before: [匹克球新手完全入門：規則與球拍...]  (all five pages)
 after : [參賽者名單 | 匹克球指南]   /matchmaker/players
         [Player Roster | Pickleball Guide]   /en/matchmaker/players
```

---

## Architecture

翻譯取用與 metadata 的承載位置：

```
messages/{zh-TW,en}.json
  ui.dialog.close ───────────────┐
  matchStage / players / ...     │
    .metaTitle ──────┐           │
                     │           ▼
                     │   CLIENT_NAMESPACES
                     │     matchmaker [..., "ui"] ──► matchmaker/layout.tsx
                     │     scoreboard [..., "ui"] ──► scoreboard/page.tsx
                     │           │  (nested NextIntlClientProvider)
                     │           ▼
                     │   components/ui/dialog.tsx  useTranslations("ui.dialog")
                     ▼
  i18n/page-metadata.ts  pageMetadata(locale, ns)
        ▲            ▲              ▲
        │            │              │
 matchmaker/     players/layout   history/page
 layout.tsx      stats/layout     data/page
 (/matchmaker)   (new, server)    (existing server pages)
```
