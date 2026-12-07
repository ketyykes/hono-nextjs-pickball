# Overview: route-view-transition

## Scope

讓主 spec 寫的方向性換頁過場真的播放：首頁 CTA、跳過、ClosingStage 返回、導覽列連結，中英兩語系。根因是文件外殼的 `<ViewTransition>` 跨導覽保留，換頁對它是 `update`，程式卻只對應 `enter`／`exit` 並設 `default="none"`；修法是加一個 `update` 對應。另補能在 `main` 上真紅燈的 E2E。

**Size**: medium — 影響 `tour-experience`、`site-navbar` 兩個 capability，新增一個 E2E helper 模組；tasks 約 14 項。
**Frontend involved**: yes — 換頁時多了滑入動畫（畫面內容不變），附 UI Mockups 說明三個狀態。
**DB schema touched**: no — 不碰後端。
**Data migration**: no — 沒有資料。
**Cross-component flow**: yes — 導覽、React commit 與瀏覽器 View Transition API 有順序關係（也是 dev 漏播的成因），附 Sequence Diagram。

---

## What Changes

- `site-document.tsx` 的 `<ViewTransition>` 加 `update` 對應（與 enter／exit 相同）
- `globals.css`、`TourSkipButton.tsx` 只更正過時註解；CSS 規則與 reduced motion 區塊不變
- 新 E2E：包裝 `document.startViewTransition` 記錄 types，`ready` 時讀 `vt-slide` 的 `--slide-offset` 判定方向
- `tour-experience` 1,003 字的 Requirement 拆成三條（MODIFIED＋2 ADDED），`site-navbar` Scenario 補驗收

```
=== Before (main) ===
click CTA / skip / closing / navbar link
  -> Next: startTransition + addTransitionType("nav-*")
  -> React: shell <ViewTransition> sees an UPDATE
     update not mapped, default="none" -> class "none"
  -> no startViewTransition, content swaps instantly
  measured: 0 / 6 operations

=== After ===
same click
  -> React: UPDATE mapped {"nav-forward","nav-back",default:"none"}
  -> document.startViewTransition({ types: ["nav-*"] })
  -> CSS ::view-transition-old/new(.nav-forward|.nav-back) slides
  measured: dev 6 / 6 (retry-able miss, see D4), next start 36 / 36
  reduced motion: transition starts, all durations 0
```

---

## UI Mockups

換頁時只有 navbar 以下的內容區域滑動；navbar 在 `<ViewTransition>` 外側，固定不動。

```
=== State 1: on "/" (before click) ===
┌──────────────────────────────────────────┐
│ navbar  [首頁] [完整體驗] [計分板] ...    │ ← outside ViewTransition
├──────────────────────────────────────────┤
│  Hero                                    │
│        [進入完整體驗 →]                   │
└──────────────────────────────────────────┘
                    │ click (nav-forward)
                    ▼
=== State 2: during transition (~400ms) ===
┌──────────────────────────────────────────┐
│ navbar (unchanged)                       │
├──────────────────────────────────────────┤
│ old page  <── -60px, fading out          │
│           new /tour page  60px ──> 0     │ ← new content slides in from the right
└──────────────────────────────────────────┘
                    │ animation ends
                    ▼
=== State 3: on "/tour" ===
┌──────────────────────────────────────────┐
│ navbar (solid)                           │
├──────────────────────────────────────────┤
│  stage 1 ...                  [跳過 →]   │
└──────────────────────────────────────────┘
   [跳過 →] / [回到完整指南] / navbar [首頁] -> nav-back:
   new content slides in from the LEFT (old +60px, new -60px -> 0)
   prefers-reduced-motion: reduce -> State 2 lasts 0ms (instant swap)
```

---

## Architecture

```
+-------------------------------+      +--------------------------------------+
| call sites (unchanged)        |      | app/site-document.tsx (server shell) |
|  HeroTourCta  Link nav-forward|      |  <SiteNavbar/>  (outside VT)         |
|  SiteNavbar   Link nav-*      | ---> |  <ViewTransition                     |
|  TourSkipButton push nav-back |      |     enter/exit = {nav-*, none}       |
|  ClosingStage   push nav-back |      |   + update     = {nav-*, none}  NEW  |
+-------------------------------+      |     default="none">{children}        |
                                       +------------------+-------------------+
                                                          | view-transition-class
                                                          v
                                       +--------------------------------------+
                                       | app/globals.css (rules unchanged)    |
                                       |  ::view-transition-old/new(.nav-*)   |
                                       |  @media (prefers-reduced-motion) 0s  |
                                       +--------------------------------------+

tests/e2e/helpers/view-transition-probe.ts  (NEW)
  addInitScript: wrap Document.prototype.startViewTransition
    record types; on ready -> getAnimations() -> vt-slide --slide-offset, timings
  used by:
    tests/e2e/specs/route-view-transition.spec.ts   (NEW, 6 tests x 5 projects)
    tests/e2e/i18n/route-view-transition.spec.ts    (NEW, 1 test, i18n project)
```

---

## Sequence Diagram

正常情況（production、目標頁已 prefetch）與 dev 偶發漏播（design D4）。

```
User      Next router           React (canary in Next 16.2.9)        Browser
 |  click     |                          |                               |
 |----------->| startTransition {        |                               |
 |            |   addTransitionType(t)   |                               |
 |            |   dispatch navigate }    |                               |
 |            |------------------------->| queue types on ROOT           |
 |            |                          | (only if a transition lane    |
 |            |                          |  is already pending)          |
 |            |                          |                               |
 | [prod] navigation commit is the first transition commit               |
 |            |                          | claim types -> ["nav-*"]      |
 |            |                          | shell update class = nav-*    |
 |            |                          |-- startViewTransition ------->|
 |            |                          |   (mutation inside callback)  | slide
 |            |                          |                               |
 | [dev] RSC/chunks pending; Next's useDeferredValue commits first       |
 |            |                          | deferred commit claims types  |
 |            |                          | navigation commit: types=null |
 |            |                          | update class = none -> no VT  |
 |            |                          |   (E2E retries, max 3)        |
```
