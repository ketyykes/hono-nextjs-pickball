# Design: route-view-transition

## Context

- 來源：`followup-runbook-f1-f4.md`「V1 換頁過場動畫從未觸發」，使用者 2026-12-07 裁決**選項 A：修程式讓動畫運作**（要先以 Context7 查 React 19 `ViewTransition` 現行 API，並補可量測的 E2E）。
- 分支 `change/route-view-transition` 由 coordinator 從 `main@74f09d80` 建立；本檔行號皆以 `74f09d80` 為準。
- 歷史紀錄：
  - S0（`docs/i18n-runbook-l1-l9.md` 第 266 行）用 `startViewTransition` 攔截與 `::view-transition` 動畫偵測兩種探針，在 `main` 上都量到 0 次，當時判定「探針本身不可靠」，L1 改為手動驗收。
  - L1 8.10（封存 `2026-12-05-i18n-routing-foundation/tasks.md` 第 182～187 行；runbook 第 1197 行）以 CDP `Animation` domain 量測，正式站與 L1 分支六個操作皆 0 次；陽性對照（手動呼叫 `document.startViewTransition`）立即量到動畫，方法有效。當時推測根因為「外殼的 `<ViewTransition>` 只對應 enter／exit 並設 `default="none"`，換頁屬 update 被關閉」。
  - **本 change 釐清**：S0 的探針沒有問題，0 次就是這個 bug 的真實結果（React 判定沒有邊界要動畫，所以根本不呼叫 `startViewTransition`），見 D1 的實測。
- 現行程式：
  - `nextjs-pickball/app/site-document.tsx:40-54`：`<ViewTransition enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }} exit={{ …同上… }} default="none">{children}</ViewTransition>`，包在 `SiteNavbar`、`LocalFallbackBanner` 之後；`[locale]/layout.tsx` 與 `global-not-found.tsx` 都經由它輸出文件。第 35～39 行註解只提 enter／exit。
  - `nextjs-pickball/next.config.ts`：`experimental.viewTransition: true` 已啟用。
  - `nextjs-pickball/app/globals.css:158-207`：`::view-transition-old/new(.nav-forward|.nav-back)` 以 `fade` 與 `vt-slide` 動畫、`--slide-offset` ±60px 表示方向（與 Next.js 指南範例相同）；第 162 行註解指向不存在的 `app/layout.tsx` 且只提 `enter`。第 209～217 行 `@media (prefers-reduced-motion: reduce)` 已把 old／new／group 的 `animation-duration`、`animation-delay` 設為 `0s !important`（與 Next.js 指南範例逐字相同）。
  - 帶 transition type 的呼叫端（grep `transitionTypes`、`addTransitionType`、`nav-forward`、`nav-back`）：`components/guide/HeroTourCta.tsx:21`（`Link`，nav-forward）、`components/layout/SiteNavbar.tsx:68`（logo，nav-back）與 `:85`（`/` 為 nav-back、其餘 nav-forward）、`components/layout/AccountEntry.tsx:51`（登入，nav-forward）、`components/layout/NotFoundActions.tsx:21`／`:26`、`components/tour/TourSkipButton.tsx:15`（`router.push("/#court")`，nav-back）、`components/tour/stages/ClosingStage.tsx:131`（`router.push("/")`，nav-back）。程式碼中沒有任何直接呼叫 `addTransitionType` 或 `startTransition` 之處。`TourSkipButton.tsx:8-9` 註解寫「讓 app/layout.tsx 的 `<ViewTransition exit=…>` 觸發」，已過時。
- 主 spec 與本 change 相關的位置（grep `過場`、`view transition`、`nav-forward`、`ViewTransition`、`transitionTypes` 掃 `openspec/specs/**`）：
  - `tour-experience`「首頁 CTA 串接並觸發方向性過場」（本文 1,003 字，主 spec 現有 162 個 WARNING 之一）：Scenario「首頁 CTA 點擊後導向 `/tour`」（由右滑入）、「ClosingStage 返回按鈕導回 `/`」（由左滑入）、「英文語系下的入口同樣帶方向性過場」——就是 runbook 說的**三個方向性過場 Scenario**；「Skip 按鈕導向 `/#court`」只寫網址與捲動，本文則寫 Skip 帶 `nav-back`。英文 Scenario 的驗收寫「動畫本身以 tasks.md 的 View Transition 手動驗收紀錄為準（自動化探針在未改動的 `main` 上同樣量不到動畫，不可用來判定退化）」，本 change 改為 E2E。
  - `site-navbar`「全域導航列」（本文 467 字）：Scenario「連結點擊帶 view transition」只寫觸發 `transitionTypes`；本文寫導覽列「掛在 root layout 的 `<ViewTransition>` 外側」（實際在 `site-document.tsx`）。
  - `i18n`「站內導覽保留目前語系」Scenario「Link 與 router 帶語系前綴並轉傳過場類型」：只管轉傳契約，本 change 不改。
  - `site-navbar`「帳號入口」寫登入連結帶 `nav-forward`：只是 prop，本 change 不改、不另加 E2E。

## 查證依據（Context7，2026-12-07）

| 來源 | Context7 library ID | 查得內容 |
|---|---|---|
| React 官方文件 `reference/react/ViewTransition.md` | `/reactjs/react.dev` | 觸發種類：「`enter`: If a `ViewTransition` is the first component inserted in this Transition」「`exit`: … the first component deleted」「`update`: If a `ViewTransition` has any DOM mutations inside it that React is doing … or if the `ViewTransition` boundary itself changes size or position」「`share`: …named … deleted … and … inserted」。Props：「`default` … If set to `"none"`, all other triggers are turned off unless explicitly specified」；各 trigger 值可為 `"auto"`／`"none"`／class 名稱／`{[type]: value, default: value}`（「applies `value` if the animation matches the Transition Type」） |
| React 官方文件 `reference/react/addTransitionType.md`、部落格 `2026/09/09/react-19-3.md` | `/reactjs/react.dev` | `addTransitionType` 在 `startTransition` 內呼叫，讓 `enter`／`exit`（或 `default`）的物件對應挑選 class；範例以 `key` 切換子元件，讓 `<ViewTransition>` 本身被插入／刪除而觸發 enter／exit。只有標記為 Transition 的更新（`startTransition`、Suspense reveal、`useDeferredValue`）才會產生動畫 |
| Next.js 16.2.9 `docs/01-app/02-guides/view-transitions.mdx`（repo 內 `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` 同文） | `/vercel/next.js`（version 16.2.9） | 方向性動畫：`<Link transitionTypes={['nav-forward']}>`／`['nav-back']`，「The transition type is not automatic」；把 enter／exit 對應寫在 **`app/photo/[id]/page.tsx`（頁面元件內）**的 `<ViewTransition>`，`default: 'none'` 讓無 type 的 transition 不動畫；reduced motion 範例 CSS 與 `globals.css` 第 209～217 行逐字相同 |
| Next.js 16.2.9 `use-router.mdx`、`link.mdx` | `/vercel/next.js`（version 16.2.9） | `router.push(href, { transitionTypes })`：「The optional `transitionTypes` are passed to `React.addTransitionType` inside the navigation Transition」；`<Link transitionTypes>` 同樣傳給 `React.addTransitionType` |

**與現行程式的對照**：Next.js 指南把對應寫在**每個頁面內**的 `<ViewTransition>`——換頁時舊頁的邊界被刪除、新頁的被插入，所以是 enter／exit。本專案把它放在文件外殼，外殼跨導覽保留，邊界本身既沒被插入也沒被刪除，只是內部 DOM 變了，依 React 文件就是 `update`；而 `default="none"` 讓沒寫的 `update` 關閉。程式照抄了指南的 enter／exit 寫法，卻放在不同位置，這就是根因。原始碼佐證（Next 16.2.9 內附 React canary，`next/dist/compiled/react-dom/cjs/react-dom-client.development.js`）：before-mutation 階段對既有的 `<ViewTransition>` 以 `getViewTransitionClassName(props.default, props.update)` 決定 class，結果為 `"none"` 時不套用、也不會設定 `shouldStartViewTransition`，`commitRoot` 因此直接同步提交、不呼叫 `startViewTransition`。

## Decisions

### Decision D1: 根因已以文件、原始碼與實測三方確認；修法是在外殼加 `update` 對應

**Choice**：`site-document.tsx` 的 `<ViewTransition>` 新增

```tsx
update={{
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
}}
```

`enter`、`exit`、`default="none"` 保留不動；第 35～39 行註解改為說明「外殼跨導覽保留，換頁是 update；enter／exit 保留給邊界本身被掛載或卸載的情況」。

**propose 實測**（2026-12-07，`/tmp/pickball-vt` APFS 複本，`main@74f09d80`，雙鎖，load 2～7）：

| 情境 | `startViewTransition` 次數與 types | 方向證據 |
|---|---|---|
| `main`，dev，chromium，六個操作（中文 CTA、跳過、ClosingStage、導覽列計分板、英文 CTA、reduced motion CTA） | **全部 0 次**（`records: []`） | — |
| 加上 `update` 後，dev，同六個操作 | 各 1 次，types 依序 `["nav-forward"]`、`["nav-back"]`、`["nav-back"]`、`["nav-forward"]`、`["nav-forward"]`、`["nav-forward"]` | 前進：`::view-transition-new(_t_0_)` 的 `vt-slide` `--slide-offset` 60px、old −60px；返回：new −60px、old 60px |
| 同上，reduced motion | 1 次 `["nav-forward"]` | 所有 `::view-transition-*` 動畫（含 UA 的 `-ua-view-transition-group-anim-*`）時長皆 0 |
| 同上，firefox、webkit、mobile-chrome、mobile-safari（中文 CTA、跳過、reduced） | 皆有記錄、types 與方向正確 | firefox／webkit 的 reduced 時長皆 0 |
| 加上 `update` 後 `next build` + `next start`（production），chromium，9 個情境 × 4 輪 | **36／36 全部第 1 次就播放**，types 正確 | — |

另以除錯版 React（只在複本內插 log）確認：修正後的導覽 commit 走 before-mutation 的 `update` 分支，`update-class` 為 `nav-forward`／`nav-back`。

**Rationale**：一個 prop、零呼叫端改動，`main` 上的 0 次與修正後的正確方向都已實測。`default="none"` 仍讓無 type 的 transition（初次載入、瀏覽器上一頁、Next 內部的 `useDeferredValue` commit）不動畫。

**Alternatives considered**：

- 把 `default` 改成物件對應（一個 prop 涵蓋所有 trigger）：效果相同，但會連 `share` 一起打開，且與指南寫法差更遠；只加 `update` 改動最小、意圖最明確。
- 照 Next.js 指南把 `<ViewTransition>` 移到每個頁面（或 `[locale]/template.tsx` 每次導覽重新掛載）以取得 enter／exit：要改 10 個以上的 page 或新增 template（template 會讓整個子樹每次導覽重掛載，影響 state 與 global-not-found 外殼的一致性），範圍遠大於一個 prop，且仍受 D4 同一個框架限制。
- 用 client 元件以 `usePathname()` 當 `key`：要把 server 外殼拆出 client 包裝，並改變子樹掛載語意，同樣沒有必要。

### Decision D2: `prefers-reduced-motion` 沿用既有 CSS，不改規則

`globals.css` 第 209～217 行已與 Next.js 指南的 reduced motion 範例逐字相同，propose 實測 chromium、firefox、webkit 在 reduce 下所有過場動畫時長皆為 0。本 change 只更正第 158～163 行的過時註解（指向 `app/site-document.tsx`、說明 enter／exit／update 三者都對應），規則一字不改。過場仍會「啟動」（瞬間完成），這是指南的作法，spec 以「時長與延遲為 0」表述。

### Decision D3: delta spec——`tour-experience` MODIFIED 拆分＋兩條 ADDED，`site-navbar` MODIFIED

- `tour-experience`「首頁 CTA 串接並觸發方向性過場」原本 1,003 字（已是 WARNING）。MODIFIED 只留入口與導覽方式（**487 字**），外殼 `<ViewTransition>` 與 CSS 的規則移到 ADDED「換頁過場依 transition type 播放方向性動畫」（**458 字**），reduced motion 另立 ADDED「換頁過場尊重 prefers-reduced-motion」（**230 字（verify 第 1 輪 S2 後由 218 變為 230）**）。四個原 Scenario 名稱全部保留，不需三步改名；各補 E2E 驗收行，「Skip 按鈕導向 `/#court`」補上 `nav-back` 過場（本文本來就寫 Skip 帶 `nav-back`）。英文 Scenario 的「手動驗收、探針不可靠」說法刪除。
- `site-navbar`「全域導航列」MODIFIED（**481 字**）：本文「root layout」改為「文件外殼（`app/site-document.tsx`）」，五個 Scenario 名稱全部保留，只有「連結點擊帶 view transition」補上播放方向與 E2E 驗收。
- 字數以 `DO_NOT_TRACK=1 openspec show route-view-transition --json --deltas-only` 量測，皆 ≤ 500；`openspec validate route-view-transition --strict` valid、0 WARNING。
- **archive 演練**（`/tmp/pickball-archive` APFS 複本）：`openspec archive route-view-transition -y` 成功（Totals: + 2, ~ 2, - 0, → 0）；封存後 `validate --specs --strict` **0 ERROR／161 WARNING**（基線 162，少的一個就是被拆分的 1,003 字 Requirement）；python 計數法 `tour-experience` 12 Requirement／35 Scenario、`site-navbar` 10／60，皆「無重複」。MODIFIED 的 Requirement 留在原位，兩條 ADDED 接在檔尾。複本已刪除。

### Decision D4: 框架限制——dev server 下 transition types 偶爾被別的 commit 領走

**現象**：加上 `update` 後在 **dev server** 重複量測，部分導覽 `startViewTransition` 沒被呼叫（「直接開 `/tour` 再按跳過」約五成；「由首頁經 CTA 進入再操作」的流程，前進約 4～15%、返回約 4%）。同一份程式在 `next start` 下 36／36 全部播放。

**原因**（在複本以除錯版 React 確認）：Next 16.2.9 內附 React canary 的 `queueTransitionTypes(root, types)` 把 types 存在 **root** 上（且只在 root 已有待處理的 transition lane 時才存），`commitRoot` 以 `claimQueuedTransitionTypes(root)` 讓**第一個**只含 transition／deferred lane 的 commit 領走。dev 模式下導覽要等 RSC 與 chunk，期間 Next `layout-router.js`／`app-router.js` 的 `useDeferredValue(rsc, prefetchRsc)` 產生的 deferred lane commit 可能先提交、把 types 領走（log：`commit lanes=1<<19 types=["nav-back"]` 之後才是 `commit lanes=1<<9 types=null`、`update-class:none`），真正的導覽 commit 就沒有 type、對應為 `none`。production 下目標頁已 prefetch、導覽同步提交，沒有這個競態。
已查 `next@16.5.0`（npm latest）內附 React：`queueTransitionTypes`／`claimQueuedTransitionTypes` 寫法相同，升級不會解決；runbook 也不建議現在升級框架。

**Choice**：

- 產品程式碼**不為 dev 限制加繞道**（例如自建方向 state 取代 transition types）：那要改 7 個呼叫端與 server 元件 `HeroTourCta`，並引入第二套方向來源，與「最小修法」和 Next.js 文件的建議用法相違；正式站（production）已實測 100% 播放。
- **E2E 每條最多嘗試 3 次**（D5），並以 annotation 記下實際嘗試次數，讓 dev 的漏播看得見；嘗試全部落空或**任何一次方向錯誤**即失敗。`main` 上三次皆 0 次，紅燈是確定的。
- **preview（workerd，production 模式）為必跑項**（tasks 3.7）：同兩個 spec 在 preview 下每條都必須第 1 次就通過，證明正式站行為與 `next start` 實測一致。

**Rationale**：E2E 跑在 dev server（`playwright.config.ts` 的 webServer），無法避開 dev 才有的競態；有上限的重試只吸收已知、已定位的框架雜訊，不會讓 `main` 變綠，也不會放過方向錯誤。真正的使用者環境由 preview 單次通過把關。

**coordinator 裁決（2026-12-07）**：接受上述作法——每條 E2E 最多 3 次並以 annotation 記嘗試次數；方向錯誤立即失敗；產品程式碼不加繞道；preview 必跑，且每條都須第 1 次就通過。

### Decision D5: E2E 量測方法

**探針**（新 helper `nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts`）：

1. `page.addInitScript` 包裝 `Document.prototype.startViewTransition`（瀏覽器不支援時不包裝並標記）：每次呼叫推入一筆紀錄，`types` 取自 React 傳入參數的 `types`（`Array.from`）；在回傳物件的 `ready` resolve 後，以 `document.getAnimations()` 取 `effect.pseudoElement` 以 `::view-transition` 開頭的動畫：
   - `slides`：`animationName === "vt-slide"` 者的 `pseudoElement` 與 `getComputedStyle(document.documentElement, pseudoElement).getPropertyValue("--slide-offset").trim()`；
   - `timings`：全部動畫的 `effect.getComputedTiming().duration` 與 `effect.getTiming().delay`；
   - `ready` reject 時記下錯誤；無論成敗都標記 `settled`。
2. 方向判定：`nav-forward` ＝ types 含 `nav-forward`、`slides` 非空、所有 `::view-transition-new(…)` 的 offset 為 `60px` 且所有 `::view-transition-old(…)` 為 `-60px`；`nav-back` 反之（new `-60px`、old `60px`）。數值來自 `globals.css` 的規則，propose 已在五個瀏覽器 project 實測讀得到。
3. 等待：每次嘗試先 `page.goto(起點)`，以 `window.history.state?.__NA === true` 等 hydration（L1 8.10 用法；App Router hydration 後寫入的內部旗標），清空紀錄後操作；等網址與目的頁內容可見——React 在提交 DOM 之前就呼叫 `startViewTransition`，**目的頁內容可見時仍無紀錄即判定這次漏播**，不需另等；有紀錄時以 `expect.poll` 等 `settled`（上限 5 秒）。不使用 `waitForTimeout`。
4. 重試：`MAX_ATTEMPTS = 3`，每條 test 以 `test.info().annotations` 記 `{ type: "vt-attempts", description: "<n>" }`；三次皆無正確方向紀錄時，失敗訊息列出每次嘗試的紀錄。任何一筆紀錄方向相反立即失敗（不重試）。
5. 支援偵測：瀏覽器沒有 `document.startViewTransition` 時 `test.skip(true, "此瀏覽器不支援 View Transition API")`。propose 實測 Playwright（`@playwright/test` 1.60）的 chromium、firefox、webkit 與兩個 mobile project 皆支援，**預期不會 skip**。

**test 清單**（新檔，五個瀏覽器 project 各跑一次）`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`：

| test 名稱 | 操作 | 判定 | main 上 |
|---|---|---|---|
| 首頁 CTA 進入 /tour 播放前進過場 | `/` 點 `zhTw.home.tourCta` | 該次導覽為 `nav-forward` | 紅（0 次） |
| 跳過按鈕回到首頁播放返回過場 | `/` 經 CTA 進入 `/tour`，清紀錄後點 `zhTw.tour.skip` | 網址 `/#court`、該次為 `nav-back` | 紅 |
| ClosingStage 返回按鈕回到首頁播放返回過場 | 同上進入 `/tour`，捲 `main` 到底，等「回到完整指南」與所有祖先 computed opacity 為 1，點擊 | 網址 `/`、該次為 `nav-back` | 紅 |
| 導覽列的計分板與首頁連結播放對應方向的過場 | `/` 點 header `<nav>` 內 `zhTw.navbar.links.scoreboard`，再點 `zhTw.navbar.links.home` | 依序 `nav-forward`、`nav-back`（同一次嘗試內兩者皆成立才算成功） | 紅 |
| 瀏覽器上一頁不播放過場 | `/` 經 CTA 進入 `/tour`，清紀錄後 `page.goBack()`，等首頁 CTA 可見 | 紀錄為 0 筆（單次、不重試） | 綠（regression guard） |
| reduced motion 下換頁過場時長為 0 | `reducedMotion: "reduce"` 的新 context，`/` 點 CTA | 該次為 `nav-forward` 的紀錄存在，且 `timings` 非空、全部 duration 與 delay 為 0 | 紅 |

`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`（i18n project）：

| test 名稱 | 操作 | 判定 | main 上 |
|---|---|---|---|
| 英文首頁 CTA 與跳過按鈕播放與中文相同方向的過場 | `/en` 點 `en.home.tourCta` → `/en/tour`，清紀錄後點 `en.tour.skip` | 網址依序 `/en/tour`、`/en/#court` 或 `/en#court`；依序 `nav-forward`、`nav-back`（同一次嘗試內兩者皆成立） | 紅 |

文案一律取自 `messages/*.json`（不寫死字面量）。propose 在複本以等價探針實測：`main` 上述紅燈 test 全部 0 次；修正後 dev 下各情境皆量到正確方向（漏播率見 D4），production 36／36。

**為什麼不用 CDP**：CDP `Animation` domain 只有 chromium 有；`startViewTransition` 包裝＋`getAnimations()` 在五個瀏覽器 project 都能用，且能直接讀到 React 傳入的 types。L1 的 CDP 腳本仍可作為人工對照。

**執行時間**：新增 31 條（五個 project × 6、i18n × 1），每條成功時約 3～6 秒；以 gate 的平行 worker 計，各 project 增加約 20～30 秒。

### Decision D6: TDD——E2E 為真紅燈；紅燈證據採 propose 實測，綠燈於合併前 gate 與 preview 確認

- `app/site-document.tsx` 屬 `nextjs-pickball/CLAUDE.md` TDD 例外層（入口與配置），`globals.css` 為純樣式；本 change 沒有可抽成純函式的行為邏輯（方向在各呼叫端是常數，判定由 React 與 CSS 完成），**不新增單元測試**。
- 行為的唯一可測證據是 E2E。紅燈證據採 propose 實測（D1 表，六個操作皆 0 次）；依此預期未修正程式上（每個瀏覽器 project；以 chromium 為例）specs 5 failed／1 passed（「瀏覽器上一頁不播放過場」為 regression guard）、i18n 1 failed，失敗訊息為 helper 的「3 次嘗試皆未量到預期的過場」，不是逾時或選擇器錯誤。GREEN 由合併前 gate 與 preview 確認（原稿要求 apply 實跑，已依下列裁決撤銷）。
- ~~這是對「實作期間不執行 E2E」的限定例外~~ **coordinator 裁決（2026-12-07）不同意例外**：「E2E 只在合併前 gate 跑」是使用者規則。apply 期間不執行任何 E2E（`--list` 除外）。RED 證明＝propose 在 `/tmp/pickball-vt`（`main@74f09d80` APFS 複本，已刪除）以等價探針實跑的結果（D1 表：六個操作皆 0 次）；apply 只 commit RED 檔案並跑 `--list`，不聲稱自己看過紅燈。GREEN 由 coordinator 在合併前 gate（tasks 3.6）與 preview（3.7）確認。
- **與 propose 實跑檔案的差異**：environment.md 記載 propose 跑的是「等價探針（臨時 spec，未進 repo）」，複本已刪除，apply 無從取得原檔逐字比對；2.1 commit 的三個檔案是依本檔 D5 重新撰寫，**與 propose 所跑內容不是同一份**。因此「這三個檔案在未修正程式上會紅」並未經任何人實跑，僅由 D1 的 0 次結果（React 根本不呼叫 `startViewTransition`，任何以其紀錄為判定的探針皆無法成立）推論。tasks 2.1 紀錄同樣寫明。（其後已於合併前 gate 階段實跑確認，見「Verify 處置紀錄」。）
- **不得以 mutation（例如暫時拿掉 `update` 再加回、改斷言）製造紅燈**；RED 的證據就是在未修正的程式上實跑。

### Decision D7: 不影響 404、兩語系與靜態產出

- `global-not-found.tsx` 也經由 `SiteDocument` 輸出；從 404 離開是整頁載入（L1 已確認，`ReloadOnPathnameChange` 守住），不會走 soft navigation 的 transition，`update` 對應不影響它。gate 的 `site-not-found.spec.ts`、`tests/e2e/i18n/routing.spec.ts` 照常跑。
- 兩語系共用同一外殼與同一組 type，英文由新 i18n spec 驗收；`i18n/navigation.test.tsx` 的轉傳契約不變。
- 只改 client 元件 prop，路由表不變：propose 在複本加上 `update` 後 `next build`，● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`…/data`、`…/history`、`…/players`、`…/stats`、`/[locale]/quiz`、`/[locale]/tour`；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與 V2（`guide-rule-errata`）封存 tasks 3.4 紀錄相同。apply 3.4 在主 repo 重測。
- `next.config.ts` 不改，所以不影響 OpenNext 設定；但外殼行為只有 production 模式才完全反映（D4），preview 列為必跑（tasks 3.7）。

### Decision D8: 不新增使用者可見文案

沒有新增或修改任何翻譯 key、按鈕、標題；中文可見文字預期逐字不變（tasks 3.6 比對）。術語表不追加。

## 既有測試檔變動清單

**既有測試檔零修改。** 新增 3 個測試檔：

| 檔案 | 類型 | 內容 |
|---|---|---|
| `nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts` | 新增 helper | D5 的探針、方向判定、重試與支援偵測 |
| `nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts` | 新增 spec | D5 表列 6 條（五個瀏覽器 project） |
| `nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts` | 新增 spec | D5 表列 1 條（i18n project） |

`playwright test --list`：1027 tests in 51 files → **1058 tests in 53 files**（chromium、firefox、webkit、mobile-chrome、mobile-safari 各 176 → 182，i18n 85 → 86，user-data 50、recording 12 不變）。前端、後端、核心單元測試數不變。

## Risks / Trade-offs

- **[dev 漏播使 E2E 偶發失敗]** → 每條最多 3 次（propose 量得單次漏播最高約 15%，三次皆漏約 0.3%）；gate 若仍因「3 次嘗試皆未量到預期的過場」失敗，照 runbook 教訓 26 對失敗段重跑，並檢查 annotation 的嘗試次數分布；若連 preview 也漏播，視為產品問題停下回報。
- **[既有 E2E 因過場期間的覆蓋層而變慢]** → 過場約 400ms（`vt-slide` 400ms，淡入 150ms 延遲＋210ms），期間點擊目標會被 `::view-transition` 覆蓋；Playwright 的 actionability 會等待元素可接收事件，預期只增加數百毫秒。gate 若出現與導覽後立即點擊相關的新失敗，先比對 `main`（教訓 26）。
- **[正式站慢速網路時漏播]** → D4 的競態在「目標頁尚未 prefetch 完成就點擊」時理論上也可能發生；導覽列連結與首頁 CTA 都在視口內會被 prefetch，影響有限，且漏播時只是沒有動畫、導覽正常。記為已知限制，不在本 change 處理。
- **[`history.state.__NA` 是 Next 內部旗標]** → 只用在測試等 hydration；若日後 Next 改名，探針會在等待處逾時、訊息明確，改 helper 一處即可。

## Migration Plan

無資料或設定遷移。回滾＝移除 `update` prop（動畫回到不播放），測試檔一併移除。

## Verify 處置紀錄

- 合併前紅綠確認（coordinator，2026-12-07，雙鎖、chromium＋i18n 兩個新 spec）：HEAD 副本只把 `site-document.tsx` 還原為 main 版——6 failed／1 passed（失敗訊息皆「3 次嘗試皆未量到預期的過場」，通過者為 regression guard「瀏覽器上一頁不播放過場」）；HEAD——7 passed。commit 進來的 E2E 檔在未修正程式上的真紅燈由此實跑確認
- 第 1 輪（HEAD `80206d5a`）：0 CRITICAL／0 WARNING／3 SUGGESTION，全部處理——S1 site-navbar「連結點擊帶 view transition」的「完整體驗」未測：驗收行註明與計分板同屬 `NAV_LINKS` 迴圈與同一 type 運算式、以計分板代表；S2 reduced motion Requirement「方向判定 SHALL NOT 改變」測試只驗 types：本文改為「transition type SHALL NOT 改變」與測試範圍一致；S3 D6 預期紅燈數字補 project 限定
- 第 2 輪（HEAD `f76c24dc`）：0 CRITICAL／0 WARNING／3 SUGGESTION，全部處理——S1 刪除重複的「Verify 處置紀錄」標題與佔位；S2 D3 reduced motion Requirement 字數更新為 230；S3 D6 加註紅燈已於合併前 gate 實跑確認
- 第 3 輪（HEAD `642bfcb0`）：0 CRITICAL／0 WARNING／0 SUGGESTION，收斂

## Open Questions

1. **dev 漏播的處理方式**（D4）：**已裁決（coordinator，2026-12-07）：接受 propose 作法**——每條最多 3 次並記 annotation、方向錯誤立即失敗、產品不繞道、preview 必跑且每條第 1 次就通過。原問題：propose 選擇「產品不繞道、E2E 有上限重試、preview 單次必過」。若 coordinator 認為 E2E 不應重試，替代方案是改用自建方向 state（改 7 個呼叫端與 `HeroTourCta`），需另行裁決。
2. **apply 期間跑新 spec 取得紅綠證據**（D6）：**已裁決（coordinator，2026-12-07）：不同意例外**——apply 不執行 E2E（`--list` 除外）；紅燈證據以 propose 實測（D1 表）為準，apply 只 commit RED 與檢查 `--list`；綠燈由 coordinator 在 3.6 gate 與 3.7 preview 確認。tasks 檔頭、2.1、2.2，execution-plan、environment、test-plan 的對應文字已依此改寫（原文要求 apply 實跑兩個新 spec，與裁決衝突）。原問題：是否同意這個對「實作期間不執行 E2E」的限定例外；不同意時，2.1 的紅燈證據改以 propose 實測（本檔 D1 表）為準，E2E 紅綠只在合併前 gate 以 `main` 與 HEAD 對照呈現。
