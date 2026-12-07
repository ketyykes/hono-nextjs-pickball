# Test Plan: route-view-transition

> RED 階段承諾文件。探針、方向判定、重試與等待的規則見 design D5；漏播與重試上限的理由見 design D4。
> **Why first** 標「真紅燈」者：在未修正的 HEAD 上，React 根本不呼叫 `document.startViewTransition`（propose 實測六個操作皆 0 次，design D1），三次嘗試必定全部落空。標「regression guard」者在 HEAD 上即為綠燈，照實記錄，不得偽造紅燈。
> 本 change **沒有單元測試**（design D6：`app/site-document.tsx` 屬 TDD 例外層、`globals.css` 為純樣式，沒有可抽出的行為邏輯）；前端、後端、核心單元測試數不變。
> apply 期間不執行 E2E（coordinator 裁決，design Open Questions 2）；紅燈證據為 propose 在 `main@74f09d80` 複本以等價探針實跑的結果，綠燈於合併前 gate 與 preview 確認。gate 中對應的單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test tests/e2e/specs/route-view-transition.spec.ts --project=chromium` 與 `… tests/e2e/i18n/route-view-transition.spec.ts --project=i18n`。

## tour-experience

### Requirement: 首頁 CTA 串接並觸發方向性過場

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `首頁 CTA 進入 /tour 播放前進過場`（`tests/e2e/specs/route-view-transition.spec.ts`，新增） | 首頁 CTA 點擊後導向 `/tour` | `/` 點 `zhTw.home.tourCta` → 網址 `/tour`；該次導覽有一筆紀錄，types 含 `nav-forward`，`::view-transition-new` 的 `vt-slide` offset 皆 `60px`、`-old` 皆 `-60px`（最多 3 次嘗試） | 真紅燈（HEAD 0 次） | e2e |
| `首頁有 CTA 並能導向 /tour`（`tests/e2e/specs/tour.spec.ts`，既有，不改） | 首頁 CTA 點擊後導向 `/tour` | 網址與第一個 stage 可見 | regression guard（不改，照綠） | e2e |
| `ClosingStage 返回按鈕回到首頁播放返回過場`（新增） | ClosingStage 返回按鈕導回 `/` | 經 CTA 進入 `/tour`、清紀錄、捲到底、等按鈕與祖先 opacity 為 1 後點 `zhTw.tour.backToGuide` → 網址 `/`；該次為 `nav-back`（new `-60px`、old `60px`） | 真紅燈（HEAD 0 次） | e2e |
| `跳過按鈕回到首頁播放返回過場`（新增） | Skip 按鈕導向 `/#court` | 經 CTA 進入 `/tour`、清紀錄後點 `zhTw.tour.skip` → 網址 `/#court`；該次為 `nav-back` | 真紅燈（HEAD 0 次） | e2e |
| `Skip 按鈕導向 /#court`（`tests/e2e/specs/tour.spec.ts`，既有，不改） | Skip 按鈕導向 `/#court` | 網址 `/#court`、`#court` 在視口內 | regression guard（不改，照綠） | e2e |
| `英文首頁 CTA 與跳過按鈕播放與中文相同方向的過場`（`tests/e2e/i18n/route-view-transition.spec.ts`，新增） | 英文語系下的入口同樣帶方向性過場 | `/en` 點 `en.home.tourCta` → `/en/tour` 且為 `nav-forward`；清紀錄後點 `en.tour.skip` → `/en/#court` 或 `/en#court` 且為 `nav-back`（同一次嘗試內兩者皆成立，最多 3 次） | 真紅燈（HEAD 0 次） | e2e |
| `Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`、`useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes`（`i18n/navigation.test.tsx`，既有，不改） | 英文語系下的入口同樣帶方向性過場 | 轉傳契約 | regression guard（不改，照綠） | unit |

### Requirement: 換頁過場依 transition type 播放方向性動畫

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `首頁 CTA 進入 /tour 播放前進過場`、`跳過按鈕回到首頁播放返回過場`（同上，新增） | 前進與返回播放相反方向的過場 | 前進與返回各一筆紀錄，types 依序含 `nav-forward`、`nav-back`，offset 方向相反 | 真紅燈（HEAD 0 次） | e2e |
| `瀏覽器上一頁不播放過場`（新增） | 沒有 transition type 的導覽不播放過場 | 經 CTA 進入 `/tour`、清紀錄後 `page.goBack()` → 網址 `/`、首頁 CTA 可見時紀錄為 0 筆（單次、不重試） | regression guard（HEAD 同樣 0 筆，加入即綠） | e2e |

### Requirement: 換頁過場尊重 prefers-reduced-motion

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `reduced motion 下換頁過場時長為 0`（新增） | reduced motion 下換頁不做位移動畫 | `reducedMotion: "reduce"` 新 context，`/` 點 CTA → 網址 `/tour`；有一筆 types 含 `nav-forward` 的紀錄，其 `timings` 非空且每個 duration 與 delay 皆為 0 | 真紅燈（HEAD 0 次，「至少一筆紀錄」不成立） | e2e |

## site-navbar

### Requirement: 全域導航列

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `導覽列的計分板與首頁連結播放對應方向的過場`（`tests/e2e/specs/route-view-transition.spec.ts`，新增） | 連結點擊帶 view transition | `/` 點 header `<nav>` 內 `zhTw.navbar.links.scoreboard` → `/scoreboard` 且為 `nav-forward`；再點 `zhTw.navbar.links.home` → `/` 且為 `nav-back`（同一次嘗試內兩者皆成立，最多 3 次） | 真紅燈（HEAD 0 次） | e2e |
| `navbar-active.spec.ts`、`navbar-rwd.spec.ts`、`navbar-account-entry.spec.ts`、`navbar-locale-switcher.spec.ts` 與 `components/layout/SiteNavbar*.test.tsx`（既有，不改） | 首頁捲動前樣式、首頁捲動後樣式、非首頁路由樣式、診斷路由不出現在導航列 | 同主 spec | regression guard（不改，照綠） | e2e |
| `components/layout/SiteNavbar.test.tsx` 等既有單元測試（不改） | 首頁捲動前樣式、首頁捲動後樣式、非首頁路由樣式、診斷路由不出現在導航列 | 同主 spec | regression guard（不改，照綠） | unit |

### 連帶守門（無 delta，GREEN 後須照綠）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `tests/e2e/specs/site-not-found.spec.ts`、`tests/e2e/i18n/routing.spec.ts`（既有） | （主 spec）404 與語系路由 | 404 外殼、從 404 離開、兩語系路由照舊 | regression guard（不改，照綠；design D7） | e2e |
| 全瀏覽器 E2E gate | （無 delta） | 各 project 全綠；中文可見文字逐字不變 | E2E 驗收（合併前 gate，coordinator） | e2e |
| preview（workerd）下兩個新 spec | （無 delta；design D4） | chromium 與 i18n 全過，且每條 `vt-attempts` annotation 皆為 1 | E2E 驗收（coordinator，tasks 3.7） | e2e |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 test 名稱的中文敘述句為慣例，與 delta「驗收」行逐字相同）
