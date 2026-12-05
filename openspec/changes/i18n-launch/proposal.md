# Proposal: i18n-launch

## Why

L1～L8 已把全站翻成中英雙語，但英文版仍是「後門」：`/en` 只能手動輸入網址進入、全部帶 `noindex`（D3 的兩道保險），
`hardcodedHan` 允許清單也還沒收斂成最終狀態。本棒（L9，雙語系批次最後一棒）開放入口：navbar 加語系切換鈕、移除 `/en` 的 `noindex`、
補上 `og:locale` 並確認 hreflang，再以「`/en` 每個路由不含中日韓字元」E2E 與允許清單最終狀態守門，收齊 L1～L3 留給本棒的對齊項目與文件。

## What Changes

- **navbar 語系切換鈕**：新增 client 元件 `components/layout/LocaleSwitcher.tsx`，放在 `SiteNavbar` 帳號入口之後（header 內層容器最後一個子元素、`<nav>` 之外）。
  桌機與手機皆顯示：`< lg` 只顯示 `lucide-react` 的 `Languages` 圖示、`>= lg` 另顯示語言名稱；可及名稱一律為目標語言以自身書寫的名稱（「English」／「繁體中文」），
  連結帶 `lang` 與 `hrefLang`。點擊以**整頁載入**前往另一語系的同一路徑，保留查詢字串與錨點；目標網址由新純函式 `i18n/locale-switch.ts` 計算。
- **無 JS 與鍵盤**：伺服器輸出的 `href` 已是另一語系的同一路徑；查詢字串與錨點在 pointerdown／focus／keydown／滑鼠移入時以 `window.location` 補上，滑鼠、觸控與鍵盤（Tab＋Enter）皆適用。
- **接上離開保護**：切換鈕是原生 `<a href>`，`/scoreboard` 錄影中或影片未存檔時由既有 `useLeaveConfirm` 在 capture 階段攔下並確認（攔到的是操作時已更新、含查詢字串的 `href`；不改 `useLeaveConfirm`、不改 `Scoreboard.tsx`）；
  `Scoreboard` 既有的跨語系分支 `router.push(href, { locale })` 補單元測試（regression guard）與 E2E。
- **`ReloadOnPathnameChange` 改用 `next/navigation` 原始的 `usePathname`**（行內 lint 例外）：否則 `/en/x` ↔ `/x` 去語系後 pathname 相同、從 404 跨語系導覽不會重載（L1 交接）。
- **navbar 版面**：為多一顆按鈕讓出空間（實測基線見 design）：`NAV_ITEM_BASE` 的 `< sm` 內距由 `px-1.5`／`max-[375px]:px-1` 縮為 `px-1`／`max-[375px]:px-0.5`、
  `<nav>` 的 `< sm` 連結間距由 `gap-0.5` 縮為 `gap-0`；logo 文字（品牌名）的顯示斷點中文由 `sm` 改為 `md`、英文改為 `lg`——
  同時修正**既有缺陷**：英文 navbar 在 640～719px 寬度右緣溢出 79px（2026-12-05 propose 實測，L2 起即存在）。
- **搜尋索引**：**BREAKING（對 D3 保險）** 移除 `/en` 全部頁面的 `robots: noindex`（刪除 `robotsForLocale`）；`/login`、`/health` 兩語系仍 noindex。
  layout 依語系輸出 `og:locale`（`zh_TW`／`en_US`）與 `og:locale:alternate`；hreflang 沿用 next-intl 中間件自動附加的 `Link` 回應標頭（S0 已在 workerd 實證），以測試與 preview curl 守住，不引入 `metadataBase`。
- **允許清單最終狀態**：`hardcoded-han-allowlist.ts` 只剩 `removeIn: null` 的永久項目——核心 9 個檔、L4～L8 各自定下的逐檔永久項目（中文版資料模組、檔案格式詞彙、開發者訊息等）、本棒新增的 `i18n/locale-names.ts`（切換鈕上的「繁體中文」，runbook 整批完成判準 2 明列的唯一例外）；
  新守門測試以完整清單比對釘住最終狀態（順帶堵住「上層目錄項目」漏洞）。
- **E2E**：`i18n` project 新增「`/en` 每個路由可見文字與可及名稱不含中日韓字元」、切換鈕（保留路徑／查詢／錨點、關閉 JavaScript 時的 `href`、鍵盤操作、從 404 切換、切換後本機資料仍在、英文 navbar 寬度矩陣含既有溢出的 640／700px）、hreflang／`og:locale`／無 noindex；
  五個瀏覽器 project 新增中文頁切換鈕的版面與導覽 spec；`recording` 新增錄影中切換語系的離開確認；`user-data` 新增切換語系後雲端資料仍在。**實作期間不執行，只在合併前 gate 跑。**
- **文件**：root `CLAUDE.md`（結構圖、新增使用者可見文案的流程）、`nextjs-pickball/CLAUDE.md`（多語系段、目錄約定、測試架構）、`README.md`「部署前手動檢查清單」第 7 步（preview 下 `/`、`/en` 皆 200）與第 8 步（push 後 deploy log 與正式站 `/`、`/en` 200）。
- 順手：`tests/e2e/i18n/routing.spec.ts:127` 過時註解更正。
- 不新增或升級任何相依；不新增翻譯 key；不新增 `hooks/use*.ts`；不改 `playwright.config.ts`。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：REMOVED「英文版上線前不進搜尋索引」；MODIFIED「寫死漢字的允許清單只減不增」（最終狀態與 `locale-names.ts` 例外）；
  ADDED 語系切換的目標網址與行為、兩語系開放索引並宣告語系對應、`/en` 各路由不含中日韓字元、離開 404 的跨語系導覽整頁重載、允許清單最終狀態。
- `site-navbar`：ADDED「navbar 語系切換鈕」；MODIFIED「窄螢幕導航呈現」（內距、間距、logo 文字斷點與切換鈕的空間）、「英文語系的 navbar 與帳號入口」（品牌名斷點、切換鈕上的中文為唯一例外）。
- `dev-workflow`：MODIFIED「站內導覽 API 一律經 @/i18n/navigation」（`ReloadOnPathnameChange` 的唯一例外）、「英文 E2E 以 i18n project 執行」（需登入態的語系情境放 `user-data`）；
  ADDED 部署前檢查清單涵蓋英文版與部署後確認、多語系開發流程記載於 CLAUDE.md。
- `quiz`、`scoreboard`、`tour-experience`、`api-connectivity`：**本 propose 暫不放 delta**。前三者的「之 metadata」Requirement 與 `api-connectivity`「`/health` 為內部診斷路由」各有一段「英文版上線前的 noindex」的引用（`tour-experience` 還引用了本棒 REMOVED 的 Requirement 名稱），本棒上線後即失效；
  但 L4／L7／L8 可能在 apply 時改到前三者的同一條 Requirement，現在貼原文會在封存時蓋掉它們的變更。依 coordinator 裁決（design Open Questions Q3），由 tasks §1.2 ③ 在 L4～L8 封存後以當時主 spec 原文補 MODIFIED delta，只改括註；`api-connectivity` 為審查追加，同一時點處理。

## Impact

- **前端程式碼**（`nextjs-pickball/`）：
  - 新增：`components/layout/LocaleSwitcher.tsx`、`i18n/locale-switch.ts`、`i18n/locale-names.ts`
  - 修改：`components/layout/{SiteNavbar,navItemStyles,ReloadOnPathnameChange}.tsx|ts`、`app/[locale]/layout.tsx`、`i18n/seo.ts`、`i18n/page-metadata.ts`（只改註解）、`i18n/hardcoded-han-allowlist.ts`
  - 不改：`hooks/useLeaveConfirm.ts`、`lib/scoreboard/recording/navigation-guard.ts`、`components/scoreboard/Scoreboard.tsx`、`middleware.ts`、`i18n/routing.ts`、`messages/*.json`、`playwright.config.ts`
- **測試**：新增單元 8 檔、E2E 6 檔；既有測試檔變動 7 檔（逐檔理由見 design「既有測試檔變動清單」；第 7 項只改註解，coordinator 核可）。
- **文件**：root `CLAUDE.md`、`nextjs-pickball/CLAUDE.md`、`README.md`。
- **相依**：無新增、無升級；無 migration；後端與核心套件零變動。
- **部署**：本棒合併後 `/en` 即對搜尋引擎與一般使用者開放；整批仍不 push（D3），push 由使用者在 S1 後決定。
- **前提**：L4～L8 全部合併封存後才 apply；§1 以當時的 `main`、主 spec 與允許清單重新盤點。
