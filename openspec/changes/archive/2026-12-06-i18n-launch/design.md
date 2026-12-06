# Design: i18n-launch

## Context

雙語系批次（runbook `i18n-runbook-l1-l9.md`）的最後一棒。L1 建好語系路由（中文不帶前綴、英文 `/en`，next-intl 4.16.3 + `middleware.ts`）、L2 翻譯外殼與 navbar、L3 核心錯誤碼，
L4～L8 分別翻譯計分板、對戰分配兩區、指南與互動體驗、測驗。英文版目前有兩道保險（D3）：沒有任何入口、全部 `noindex`。本棒拆掉保險、開放入口並收尾。

**前提**：本棒在 L4～L8 全部合併封存後才 apply。propose 時（2026-12-05，`main@56dcc98`）L4～L8 的 artifact 尚在產出中，
因此本文件凡涉及「L4～L8 之後的狀態」（允許清單、主 spec 原文、`/en` 路由的可見文字、metadata 頁面清單）都以 tasks §1 重新盤點的結果為準。

現況要點（propose 時實際讀碼）：

- `components/layout/SiteNavbar.tsx`（client）：header 內層容器 `mx-auto flex h-full max-w-[1200px] items-center gap-1 px-4 max-[375px]:px-3 sm:gap-6 sm:px-6`，
  子元素依序為 logo（`max-[375px]:hidden`，品牌名 `hidden sm:inline`）、`<nav className="ml-auto flex items-center gap-0.5 sm:gap-1">`（5 個連結）、`AccountEntry`。
  英文連結在 `< sm` 加 `max-sm:text-xs max-sm:tracking-tight`。內距統一來自 `navItemStyles.ts` 的 `NAV_ITEM_BASE`。
- `app/[locale]/layout.tsx` 的 `generateMetadata` 回傳 `{ title, description, icons, robots: robotsForLocale(locale) }`；`i18n/seo.ts` 的 `robotsForLocale("en")` 為 `{ index: false, follow: false }`。
- `middleware.ts` 為 `createMiddleware(routing)`；next-intl 預設 `alternateLinks: true`，回應帶 `Link` 標頭（`hreflang="zh-TW"`、`"en"`、`"x-default"`），S0 已在 workerd 實證。
- `hooks/useLeaveConfirm.ts` 在 document capture 階段攔截所有 `a[href]` 的點擊（讀 `getAttribute("href")`，略過修飾鍵、非左鍵、`target=_blank`、`download`、跨源）；
  `Scoreboard.tsx` 的 `onNavigate` 以 `splitLocalePrefix` 拆語系：同語系 `router.push(href)`，跨語系 `router.push(href, { locale })`——**跨語系分支目前沒有任何測試**。
- `components/layout/ReloadOnPathnameChange.tsx` 只掛在 `app/global-not-found.tsx`，用 `@/i18n/navigation` 的 `usePathname`（去語系前綴），L1 交接指出跨語系時判斷不到變化。
- `i18n/hardcoded-han-allowlist.ts` 的 `I18nChangeId` 聯集有 8 個 id；`hardcodedHan.test.ts` 的 `VALID_REMOVE_IN` 同步列出；過期檢查只看「每一項是否還涵蓋含漢字的檔案」。

## Goals

- navbar 在桌機與手機都有語系切換鈕，前往另一語系的同一路徑並保留查詢字串與錨點；錄影保護期間被離開確認攔下。
- `/en` 開放搜尋索引；兩語系輸出 `og:locale`；hreflang 有測試守住。
- 允許清單收斂成最終狀態並以完整清單比對釘住。
- 「`/en` 每個路由不含中日韓字元」成為合併前 gate 的一部分。
- 收齊 L1～L3 指派給本棒的對齊項目與文件（README、兩份 CLAUDE.md）。
- 修正英文 navbar 640～719px 的既有溢出。

## Non-Goals

- 不新增語系、不做語系自動偵測或 cookie 記憶（`localeDetection: false`、`localeCookie: false` 不變）。
- 不提供 `sitemap.xml`／`robots.ts`；不引入 `metadataBase`、`alternates.languages`（理由見 Decision 8）。
- 不新增翻譯 key、不改 `messages/*.json`、不改術語表。
- 不改 `useLeaveConfirm`、`navigation-guard.ts`、`Scoreboard.tsx`、`middleware.ts`、`i18n/routing.ts`、`playwright.config.ts`。
- 不清理 `I18nChangeId`／`VALID_REMOVE_IN`（coordinator 已裁決，見 Decision 12）。
- 不 push、不做任何遠端 CF 操作（push 由使用者在 S1 後決定）。

## navbar 空間實測（propose 時，dev server，Desktop Chrome 字型）

量法：`/tmp` 下的一次性 Playwright 腳本（不在 repo 內）量 header 內層容器的內容寬減去所有子元素自然寬度與 gap 的「剩餘空間」，帳號入口為未登入的「登入」。

| 寬度 | 中文剩餘 | 英文剩餘 | 備註 |
|---|---|---|---|
| 320 | 10 | 6 | logo 隱藏（`max-[375px]:hidden`） |
| 375 | 13 | 9 | |
| 390 | 28 | 24 | |
| 640 | 56 | **−79** | `sm`：品牌名出現、內距變 `px-3`、間距變 `gap-6` |
| 700 | 116 | **−19** | |
| 768 | 184 | 49 | |
| 1024 | 440 | 305 | |
| 1280 | 616 | 481 | |

- 320px 連結寬：中文 [36, 64, 50, 36, 64]、英文 [41, 33, 71, 33, 76]；品牌名：中文 80px、英文 164px（另加 6px 間距）；`>= sm` 帳號入口 40px。
- **既有缺陷**：英文在 640～約 719px 右緣溢出（−79px 於 640），`navbar-account-entry.spec.ts` 只在中文頁量 640，`tests/e2e/i18n/navbar.spec.ts` 只量 320／375／390，因此沒被抓到。本棒一併修正。
- 切換鈕自然寬：`< 375` 為 16＋4＝20px、`375～639` 為 16＋8＝24px、`sm～lg` 為 16＋24＝40px；`>= lg` 另加名稱（「English」約 50px、「繁體中文」約 56px）與 6px 間距。

依 Decision 7 調整後的估算剩餘空間（apply 時由 E2E 寬度矩陣實證）：

| 寬度 | 中文 | 英文 |
|---|---|---|
| 320 | 約 18 | 約 14 |
| 375 | 約 17 | 約 13 |
| 640 | 約 78 | 約 27 |
| 768 | 約 120 | 約 155 |
| 1024 | 約 318 | 約 179 |

## Decisions

### Decision 1: 切換鈕為獨立 client 元件，放在帳號入口之後

**Choice**：新增 `components/layout/LocaleSwitcher.tsx`（`"use client"`，props `{ solid: boolean }`），由 `SiteNavbar` 渲染在 `<AccountEntry />` 之後，成為 header 內層容器最後一個子元素；不進 `<nav>`、不列入 `NAV_LINKS`、不帶 `aria-current`。
外觀：`lucide-react` 的 `Languages` 圖示（`size-4`、`aria-hidden="true"`）＋`<span className="sr-only lg:not-sr-only">{語言名稱}</span>`；根元素 class 為 `inline-flex shrink-0 items-center gap-1.5`＋`NAV_ITEM_BASE`＋`navItemTone(solid)`。
可及名稱即語言名稱（以目標語言自身書寫：中文頁「English」、英文頁「繁體中文」），不另加 `aria-label`；`lang`＝`htmlLangOf(target)`、`hrefLang`＝目標語系代碼、`data-locale-switcher` 供測試與 CJK 排除定位。
語言名稱放新模組 `i18n/locale-names.ts`：`export const LOCALE_NATIVE_NAMES: Record<Locale, string> = { "zh-TW": "繁體中文", en: "English" }`。

**Rationale**：
- 放 `<nav>` 外、帳號入口後：既有 `navbar-account-entry.spec.ts` 以 `header > div > nav ~ *` 的第一個符合元素取帳號入口、`SiteNavbar.test.tsx` 斷言 `<nav>` 內恰 5 個連結、`navbar-rwd.spec.ts` 以 `header > div > a` 的第一個取 logo——放最後一個才不會讓這些選擇器取錯元素，既有測試零修改。
- 圖示＋`sr-only` 名稱：手機寬度沒有空間放文字（實測剩 6～28px），桌機（`>= lg`）有 300px 以上，顯示名稱較易辨識。名稱以目標語言書寫是業界慣例，術語表已定（「語系切換鈕上的語言名稱｜繁體中文／English｜各自以該語言書寫，不翻譯」），因此**不新增翻譯 key**，也不需要動 `CLIENT_NAMESPACES`。
- 名稱獨立成 `i18n/locale-names.ts`：「繁體中文」是 runbook 整批完成判準 2 明列的唯一例外，要有一個檔案承載永久允許項目，且不能讓 `LocaleSwitcher.tsx` 本身被允許清單涵蓋（否則元件內日後寫死的漢字會被放過）。
- 共用 `NAV_ITEM_BASE`：與連結、帳號入口同一個內距階梯（`navItemStyles.ts` 註解的單一來源原則），也自動帶 `whitespace-nowrap`（`SiteNavbar.test.tsx`「logo 與所有導航連結皆套用 whitespace-nowrap」會掃到它）。

**Alternatives considered**：
- 下拉選單（`<select>` 或 shadcn DropdownMenu）：只有兩個語系，多一次點擊；DropdownMenu 需新 Radix 相依或 portal，與 navbar 的 `z-index`／專注模式隱藏互動複雜。不採。
- 放在 `<nav>` 內或 logo 旁：會改變既有測試的選擇器結果（見上），且語意上切換鈕不是「站內區塊導覽」。不採。
- 只顯示「EN／中」縮寫：「中」本身是漢字、縮寫可及名稱不清楚；術語表已定全名。不採。
- 加 `aria-label="Switch language"`：需新增翻譯 key 並在兩語系各給一個名稱，與術語表「語言名稱即標籤」衝突，且可及名稱不再是語言名稱。不採。

### Decision 2: 目標網址由純函式計算

**Choice**：新增 `i18n/locale-switch.ts`：
`switchTargetLocale(locale: Locale): Locale`（`routing.locales` 中的另一個）；
`localeSwitchHref(currentPath: string, target: Locale): string`＝`splitLocalePrefix(currentPath).href` 去前綴後，`target` 為預設語系時原樣回傳，否則加 `/<target>`（`/`→`/en`、`/?x=1`→`/en?x=1`、`/#a`→`/en#a`，其餘 `/p`→`/en/p`）。
不匯入 next-intl 與 React，只依賴 `i18n/routing.ts`（型別與 `routing.locales`／`defaultLocale`）與 `i18n/locale-path.ts`。

**Rationale**：純函式可單元測試出真紅燈（spec 列舉的 9 個網址）；`splitLocalePrefix` 已是 L1 定案的「從 DOM 網址拆語系」唯一實作，重用即可保證與離開確認的拆法一致。`currentPath` 可帶或不帶前綴：
next-intl 的 `usePathname` 回傳去前綴的路徑、`window.location` 回傳帶前綴的路徑，兩者都會先經 `splitLocalePrefix`；中文語系下不可能出現 `/en` 開頭的去前綴路徑（那是英文語系的網址），因此不會誤拆。

**Alternatives considered**：
- next-intl 的 `getPathname({ href, locale })`：`localePrefix: "as-needed"` 下對預設語系回傳不帶前綴的網址，但它只接受路徑名、查詢字串須以物件傳入，錨點不處理；要先自己拆 query 與 hash，反而比純字串處理複雜。不採。
- 直接字串取代 `/en` 前綴：`/english`、`/en?x`、`/en#a` 等邊界要重寫一次，與 `splitLocalePrefix` 重複。不採。

### Decision 3: 切換以原生連結整頁載入

**Choice**：切換鈕是原生 `<a href={目標網址}>`，**不攔截點擊**，交給瀏覽器整頁載入。

**Rationale**（Context7 查證 next-intl 4.16.3，結論見 Open Questions Q1）：
- next-intl 的 `Link` 帶 `locale` prop 時一律輸出帶前綴的 `href`，中文目標會是 `/zh-TW/...`（中間件再 307 到 `/...`）。`useLeaveConfirm` 讀的是 `href` 屬性，`splitLocalePrefix` 不認得 `/zh-TW`，錄影保護下確認離開會被當成同語系 `push("/zh-TW/...")`，前綴重複。所以**不能**用 next-intl `Link`＋`locale`。
- next-intl 文件建議的 `useRouter().push(pathname, { locale })` 是 soft navigation：根 layout `app/[locale]/layout.tsx` 的參數改變，整棵頁面樹會重新掛載，狀態本來就不會保留；
  soft navigation 還要讓 `ReloadOnPathnameChange`、`NextIntlClientProvider` 的 messages 切換、`<html lang>` 更新都正確，從 404 頁切換時更會踩到 L1 記錄的 Next 16.2.9 global-not-found soft navigation 缺陷。整頁載入一次避開以上所有風險，代價只是重新下載一次頁面（切換語系是低頻操作）。
- 原生 `<a>` 在任何情況都可用（中鍵、右鍵另開分頁、JS 尚未 hydrate 時），且 `useLeaveConfirm` 原本就攔所有 `a[href]`，離開保護自動生效（Decision 5）。
- ESLint `@next/next/no-html-link-for-pages`：propose 時以 `eslint --stdin` 實測，`href` 為字面量 `"/en/quiz"` 時 error、為變數 `{href}` 時 0 error。本元件的 `href` 一定是變數，不需要 lint 例外；若 apply 時規則行為不同，停下回報，不得加 disable 註解。

**Alternatives considered**：
- `onClick` 裡 `preventDefault` 後 `router.push(href, { locale })`（propose 初稿）：見上，soft navigation 的風險比收益大。不採；若合併前 gate 發現整頁載入有問題（例如 view transition 閃爍不可接受），再回報 coordinator 改走此路。
- `window.location.assign`：與原生連結效果相同，但需要攔截點擊，且會繞過 `useLeaveConfirm`（它只攔 `a[href]` 的點擊）。不採。

### Decision 4: 查詢字串與錨點在操作時以 `window.location` 補上

**Choice**：渲染時以 next-intl 的 `usePathname()`（`@/i18n/navigation`）計算 `href`（只有路徑）；切換鈕的 `onPointerDown`、`onFocus`、`onKeyDown`、`onMouseEnter` 以
`window.location.pathname + window.location.search + window.location.hash` 重新計算並 `setState`。**不使用 `useSearchParams`**、不在 mount 時讀 `window.location`。

**Rationale**：
- `useSearchParams` 會讓所有用到 navbar 的靜態頁在 build 時要求 Suspense boundary（否則整頁退為 client rendering），且 `SiteNavbar.test.tsx` 的 `next/navigation` 替身只有 `usePathname`，會讓該檔既有測試全部因替身缺少匯出而失敗。
- 錨點根本沒有 hook 可讀（`hashchange` 不涵蓋 `history.replaceState`）。在操作當下讀 `window.location` 是唯一完整的來源；React 對離散事件（pointerdown、keydown、focus）的狀態更新以同步優先度在該事件派送結束後的 microtask 提交，早於瀏覽器的預設動作與之後的 `click`，因此 `click` 發生時 DOM 上的 `href` 已更新，`useLeaveConfirm` 讀到的也是新值。
- 不在 mount 時讀：SSR 與 hydration 的 `href` 一致、沒有 hydration mismatch；寬度只由圖示與名稱決定，hydration 前後不變，不會重演 webkit 的 navbar 位移競態（Decision 15）。給爬蟲看的 `href` 是不帶查詢字串的乾淨路徑，正好符合 hreflang 的對應。
- **三種情境的保證**（coordinator 審查要求）：① **無 JS／SSR**：`usePathname` 在伺服器輸出時即有值（SSG 頁、ƒ 頁與 global-not-found 皆然），`href` 至少是另一語系的同一路徑，以 E2E「關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑」與 preview curl（tasks 11.4 ⑥）守住；② **鍵盤**：Tab 聚焦觸發 `focus`、Enter 觸發 `keydown`，兩者都在瀏覽器合成 `click` 之前更新 `href`（React 19 對離散事件的同步更新在 microtask 提交，先於 keydown 的預設動作），以單元測試與 E2E「以鍵盤操作切換鈕也保留查詢字串與錨點」守住；③ **錄影離開保護**：`useLeaveConfirm` 在 document capture 階段讀 `getAttribute("href")`，此時 `pointerdown`／`keydown` 已更新完畢，攔到的是含查詢字串的網址，以 recording E2E（`/en/scoreboard?x=1` → `/scoreboard?x=1`）守住。
- 退化情境：只派送 `click`、不經 pointer／focus／keydown 的操作（部分輔助技術的啟用指令、程式化 `.click()`）會用到初始 `href`，仍前往另一語系的同一頁，只是少了查詢字串與錨點（見 Risks）。

**Alternatives considered**：
- `useSearchParams`＋`useEffect` 監聽 `hashchange`：見上，Suspense 與既有替身成本高，且仍漏 `replaceState` 改的 hash。不採。
- `useEffect` 每次 pathname 變化讀 `window.location`：client 端 `router.replace` 只改查詢字串時 pathname 不變，效果不全；且讓單元測試的初始 `href` 取決於 happy-dom 的 `window.location`。不採。

### Decision 5: 離開保護不需要新接線

**Choice**：不改 `useLeaveConfirm`、`navigation-guard.ts`、`Scoreboard.tsx`。切換鈕的點擊在 capture 階段被攔下 → 確認框 → 「仍要離開」呼叫 `Scoreboard` 的 `onNavigate(url)` → `splitLocalePrefix(url)` 判定跨語系 → `router.push(href, { locale })`。
為跨語系分支補 `components/scoreboard/Scoreboard.locale-switch.test.tsx`（regression guard，新檔不改既有 `Scoreboard.test.tsx`）與 recording project 的 E2E。

**Rationale**：runbook 要求「接上離開保護」。實際讀碼後，保護是 document 層的 capture 攔截，任何 `a[href]` 都受保護，接線早已存在；缺的只是證據。確認離開後走的是 `Scoreboard` 既有的 soft navigation（`push` 帶 `locale`），這條路徑 L1 寫了但沒有測試，本棒以單元測試釘住呼叫參數、以 E2E 釘住實際落地頁（`/scoreboard`、`lang="zh-Hant"`、不是 404）。

**Alternatives considered**：
- 在切換鈕內自行讀錄影狀態決定是否確認：重複 `useLeaveConfirm` 的責任且讓 navbar 依賴 scoreboard 狀態（違反 site-navbar「專注模式下隱藏」同款的解耦原則）。不採。
- 確認離開後改為整頁載入（`window.location.assign`）以與切換鈕一致：要改 `Scoreboard.tsx`，L4 也在改此檔，衝突風險高；soft navigation 若有問題 E2E 會抓到。不採（列為 gate 失敗時的備案，需 coordinator 裁決）。

### Decision 6: `ReloadOnPathnameChange` 改用原始 `usePathname`

**Choice**：`import { usePathname } from "next/navigation"`，上一行 `// eslint-disable-next-line no-restricted-imports -- 需要含語系前綴的實際網址：去前綴後 /en/x 與 /x 相同，跨語系離開 404 時不會重新載入`。
新測試檔 `components/layout/ReloadOnPathnameChange.locale.test.tsx` 依 `i18n/navigation.test.tsx` 的做法 `vi.unmock("next-intl")`、`vi.unmock("@/i18n/navigation")`，以 `NextIntlClientProvider locale="en"` 包住、`next/navigation` 替身的 `usePathname` 先回 `/en/no-such-page` 再回 `/no-such-page`，斷言 `window.location.reload` 被呼叫——改前真實 next-intl 去前綴後兩者皆為 `/no-such-page`，**真紅燈**。

**Rationale**：L1 交接指定。雖然切換鈕本身是整頁載入（不經此元件），但任何日後的跨語系 soft navigation（例如 `Scoreboard` 的 `push(href, { locale })` 在 404 情境、或外部連結）都需要它判斷正確；`dev-workflow` MODIFIED 寫明這是唯一例外。
既有 `ReloadOnPathnameChange.test.tsx` 替身 `next/navigation` 的 `usePathname`，在全域替身下 `@/i18n/navigation` 的 `usePathname` 直接轉接它，改用原始 API 後同樣讀到替身值，既有測試不受影響。

**Alternatives considered**：
- 改 lint 設定豁免此檔：設定層改動影響面大且不明顯，行內註解讓理由貼著程式碼。不採。
- 用 `window.location.pathname` 輪詢：無法在 React 渲染週期內得知變化。不採。

### Decision 7: navbar 讓出空間的斷點階梯

**Choice**：
- `NAV_ITEM_BASE`：`px-1.5 … max-[375px]:px-1 sm:px-3` → `px-1 … max-[375px]:px-0.5 sm:px-3`（連結、帳號入口、切換鈕共用）。
- `<nav>`：`gap-0.5 sm:gap-1` → `gap-0 sm:gap-1`。
- 品牌名：`hidden sm:inline` → 中文 `hidden md:inline`、英文 `hidden lg:inline`（`locale === "en"` 時換 class，與既有 `EN_NARROW_LINK_CLASS` 同一種寫法）。
- header 內層容器不變（`gap-1 px-4 max-[375px]:px-3 sm:gap-6 sm:px-6`）。
- spec：site-navbar「窄螢幕導航呈現」主 spec 本文 1967 字（含歷次引言），MODIFIED 時改寫為只陳述現行規則的 486 字，歷次實測與取捨改以「見 change `navbar-narrow-viewport-fit` 與 `i18n-launch` 的 design」指向；8 個既有 Scenario 全數保留，只改斷點與內距數值，另 ADDED 一條「窄螢幕下導航連結之間不留間距」。

**Rationale**：實測（見上表）手機寬度只剩 6～28px，放不下切換鈕（連同容器間距 `gap-1`：`< 375` 需 24px、`375～639` 需 28px）；每個既有項目左右內距各少 2px（5 連結＋帳號入口共 24px）＋連結間距歸零（4 個間隙共 8px）讓出約 32px，即上表 320／375 的估算來源。
640～767px 的英文溢出來自品牌名（170px）在 `sm` 就出現；改到 `lg` 後英文 640 剩約 27px。中文品牌名較短，改到 `md` 即可在 640 留約 78px。觸控目標：連結高度 36px（`py-2`）不變，寬度最小 `20＋1`px，與現況 `max-[375px]:px-1` 的 24px 同級，略低於 WCAG 2.5.8 的 24×24；列為 Risk。

**Alternatives considered**：
- 手機收進漢堡選單：主 spec「窄螢幕導航呈現」明定 SHALL NOT 收合為漢堡選單。不採。
- 縮小字級（全語系 `text-xs`）：中文 `text-xs` 可讀性差，L2 只對英文用了此法。不採。
- 只在 `< sm` 隱藏切換鈕、改放頁尾：runbook 要求「桌機與手機版面」都有。不採。

### Decision 8: hreflang 沿用中間件的 `Link` 回應標頭

**Choice**：不在 metadata 加 `alternates.languages`、不設 `metadataBase`；`routing` 維持預設 `alternateLinks: true`。以 `i18n/hreflang.test.ts`（`// @vitest-environment node`，直接呼叫 `middleware.ts` 的預設匯出並讀回應的 `link` 標頭，regression guard）與 E2E `tests/e2e/i18n/seo.spec.ts` 守住；coordinator 在最終 HEAD 的 preview（workerd）以 curl 再驗一次。

**Rationale**：Google 支援以 HTTP `Link` 標頭宣告 hreflang（next-intl 原始碼 `getAlternateLinksHeaderValue.js` 註明依據 Google 文件），且 next-intl 依請求的 host 產生**絕對網址**，正式站與 preview 都正確。
相對地，metadata 的 `alternates` 要絕對網址就得設 `metadataBase`（沒設時 Next 對相對網址會在 build 報錯），而本專案的正式網域只存在 CF Dashboard（root `CLAUDE.md`「CF Dashboard 側設定」），寫死網域會讓 preview 與 workers.dev 子網域不一致。原始碼確認：只有在 `!hasRedirected` 且語系數 > 1 時設定標頭，`/zh-TW/...` 轉址回應不帶，正常頁都帶；`x-default` 指向預設語系（不帶前綴）。

**Alternatives considered**：
- `alternates.languages`＋`metadataBase`（讀環境變數）：多一個部署設定、preview 與正式站不同值，且與 Link 標頭重複宣告。不採；coordinator 已裁決不加 HTML `<link rel="alternate">`（Open Questions Q2）。
- 不做測試只靠 S0 實證：next-intl 升級或 `routing` 被改 `alternateLinks: false` 時無人察覺。不採。

### Decision 9: `og:locale` 由 layout 輸出，各頁不得回傳 `openGraph`

**Choice**：`i18n/seo.ts` 刪除 `robotsForLocale`／`LocaleRobots`，改為 `openGraphFor(locale)`：`zh-TW` → `{ locale: "zh_TW", alternateLocale: ["en_US"] }`、`en` → `{ locale: "en_US", alternateLocale: ["zh_TW"] }`。
`app/[locale]/layout.tsx` 的 `generateMetadata` 回傳 `{ title, description, icons, openGraph: openGraphFor(locale) }`（不再有 `robots`）。
`i18n/page-metadata.ts` 與 `nextjs-pickball/CLAUDE.md` 的淺層合併註解改為「`openGraph` 只能由 layout 提供」。

**Rationale**：Context7 查證 Next.js 16 文件：metadata 在 segment 間**淺層合併**，頁面一設 `openGraph` 就整個取代 layout 的（`og:locale` 會消失）；Next 16.2.9 型別有 `openGraph.locale` 與 `alternateLocale`，渲染端（`next/dist/lib/metadata/metadata.js`）輸出 `og:locale` 與逐筆 `og:locale:alternate`。
因此規則是「layout 給、頁面不給」，以 `app/[locale]/layout.metadata.test.ts` 對 §1 盤點出的所有 `generateMetadata` 頁面斷言不含 `openGraph` 鍵。
**頁面清單（tasks §1.2 ④ 寫定，2026-12-06）**：`grep -rl generateMetadata app/[locale]` 的非測試檔扣除 `layout.tsx` 為 `health/page.tsx`、`login/page.tsx`、`not-found.tsx`、`quiz/page.tsx`、`scoreboard/page.tsx`、`tour/page.tsx` 共 6 個，與 propose 時相同；`app/` 下沒有任何 `export const metadata` 或 `openGraph`。
`en_US`：Open Graph 的語系值格式為 `language_TERRITORY`，英文文案依術語表以美式 USA Pickleball 用語為準。

**Alternatives considered**：
- 每頁自己給 `openGraph`：每頁都要記得帶 locale，漏一頁就不一致。不採。
- 不做 `og:locale`：runbook 範圍明列。不採。

### Decision 10: 移除 `/en` 的 noindex，`/login`、`/health` 維持

**Choice**：REMOVED「英文版上線前不進搜尋索引」，以 ADDED「兩個語系的公開頁開放搜尋索引並宣告語系對應」取代。`/login`、`/health` 的 noindex 由各頁 `pageMetadata(locale, ns, { robots })` 提供，與 layout 無關，不動。
E2E「英文版頁面帶 noindex，中文版公開頁不帶」自 `routing.spec.ts` 刪除，新 `seo.spec.ts` 驗兩語系公開頁皆不帶、`/login`、`/health` 兩語系仍帶。

**Rationale**：D3 的保險在翻譯完成、入口開放後不再需要。新 E2E 沿用舊測試的教訓：先確認 200 再查 meta（Next 對 404 自動加 noindex，沒先確認頁面存在會誤判通過）。

**Alternatives considered**：保留 `robotsForLocale` 改為一律回 `undefined`：留下沒有用途的函式與測試。不採。

### Decision 11: 允許清單最終狀態以完整清單比對釘住

**Choice**：
- 允許清單新增永久項目 `{ path: "nextjs-pickball/i18n/locale-names.ts", removeIn: null, reason: "Locale switcher label: each language name is written in that language itself, so the zh-TW name stays in Chinese; not translated per the glossary" }`（apply 時更正：`reason` 改為英文，理由見 Open Questions 10）。
- 新守門測試 `i18n/hardcoded-han-final.test.ts`：① 每項 `removeIn === null`；② 每項 `path` 不以 `/` 結尾；③ `path` 集合（排序後）與檔內 `FINAL_PATHS` 常數**完全相同**。`FINAL_PATHS` 由 tasks §1.2 ② 在 L4～L8 封存後盤點寫定。依 Wave 3 裁定的預估為 **28 項**：
  - 核心 9 項：`packages/pickball-core/src/api/{import,history,players}.ts`、`packages/pickball-core/src/matchmaker/{round,round-types,allocation,rating,transfer-types,labels}.ts`（`labels.ts` 已在清單內，L3 起為永久項目）
  - L4 3 項：`nextjs-pickball/lib/scoreboard/{storage,match-slots,missing-player}.ts`
  - L5 3 項：`nextjs-pickball/lib/matchmaker/{round-storage,storage,scoreboard-binding}.ts`
  - L6 1 項：`nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts`
  - L7 10 項：`nextjs-pickball/data/guide/{brands,courtComparison,kitchenMyths,paddleMaterials,paddleWeights,playHabits,shotTerms,skillLevels,tocItems,twMarketPrices}.ts`
  - L8 1 項：`nextjs-pickball/data/quiz/questions.ts`
  - 本棒 1 項：`nextjs-pickball/i18n/locale-names.ts`
  §1.2 盤點與此預估不同（多或少任何一項）時照實寫定並記入 Open Questions，不得為了吻合預估而改他棒的項目。
- **`FINAL_PATHS`（tasks §1.2 ② 寫定，2026-12-06，`main@8dd5d1ce`）**：讀當時允許清單共 27 項，全部 `removeIn: null`、無以 `/` 結尾的項目；加上 `locale-names.ts` 排序後 28 項，與上方預估完全一致：
  ```
  nextjs-pickball/data/guide/brands.ts
  nextjs-pickball/data/guide/courtComparison.ts
  nextjs-pickball/data/guide/kitchenMyths.ts
  nextjs-pickball/data/guide/paddleMaterials.ts
  nextjs-pickball/data/guide/paddleWeights.ts
  nextjs-pickball/data/guide/playHabits.ts
  nextjs-pickball/data/guide/shotTerms.ts
  nextjs-pickball/data/guide/skillLevels.ts
  nextjs-pickball/data/guide/tocItems.ts
  nextjs-pickball/data/guide/twMarketPrices.ts
  nextjs-pickball/data/quiz/questions.ts
  nextjs-pickball/i18n/locale-names.ts
  nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts
  nextjs-pickball/lib/matchmaker/round-storage.ts
  nextjs-pickball/lib/matchmaker/scoreboard-binding.ts
  nextjs-pickball/lib/matchmaker/storage.ts
  nextjs-pickball/lib/scoreboard/match-slots.ts
  nextjs-pickball/lib/scoreboard/missing-player.ts
  nextjs-pickball/lib/scoreboard/storage.ts
  packages/pickball-core/src/api/history.ts
  packages/pickball-core/src/api/import.ts
  packages/pickball-core/src/api/players.ts
  packages/pickball-core/src/matchmaker/allocation.ts
  packages/pickball-core/src/matchmaker/labels.ts
  packages/pickball-core/src/matchmaker/rating.ts
  packages/pickball-core/src/matchmaker/round-types.ts
  packages/pickball-core/src/matchmaker/round.ts
  packages/pickball-core/src/matchmaker/transfer-types.ts
  ```
  （以 JavaScript 預設的字串排序 `[...].sort()` 為準；上列即該排序結果。）
- 主 spec MODIFIED「寫死漢字的允許清單只減不增」加一句唯一例外（`locale-names.ts`）。主 spec 本文 470 字，加例外後超過 strict 的 500 字上限，因此同時精簡兩處而不改語意：刪去初始清單粒度的括註「（`app/` 以檔案為單位，其餘以第二層目錄或單一檔案為單位）」（屬 L1 的歷史描述，最終狀態已全為逐檔項目）、把「不得擴大涵蓋範圍，也不得放寬既有項目；…屬於收窄，允許，…將收窄後的項目設為永久」縮寫為同義短句並去粗體。§1.2 ① 以當時原文重貼時沿用同一精簡方式。

**Rationale**：
- runbook 整批完成判準 2：允許清單只剩永久項目，唯一新增例外是語言名稱。完整清單比對是最強的形式——日後任何人加項目或放寬都會紅，且一眼看出最終狀態。
- **上層目錄漏洞**（L3 記錄）：既有過期檢查只問「這一項是否還涵蓋含漢字的檔案」，若有人加一個上層目錄項目（例如 `nextjs-pickball/components/`），只要其下仍有任何含漢字的永久檔，它永遠不會被判過期，等於整個目錄被放行。完整清單比對＋禁止目錄項目一次堵住，**不必改 `hardcodedHan.test.ts`**。
- RED 來源真實：§1 時清單尚無 `locale-names.ts`，集合比對必紅。

**Alternatives considered**：
- 在 `hardcodedHan.test.ts` 加「項目不得涵蓋其他項目」的檢查：要改既有測試檔，且只堵住重疊、不釘住最終狀態。不採。
- 把「繁體中文」放進 `messages/zh-TW.json` 與 `en.json` 同一個 key：英文頁的切換鈕要顯示「繁體中文」，`en.json` 會出現漢字，違反「`en.json` 不得殘留中文」（runbook 派工單規則）。不採。

### Decision 12: `I18nChangeId`／`VALID_REMOVE_IN` 不在本棒清理（coordinator 已裁決）

**Choice**：保留 `I18nChangeId` 聯集與 `hardcodedHan.test.ts` 的 `VALID_REMOVE_IN` 不動。

**Rationale**：最終狀態下沒有任何項目用到非 `null` 的 `removeIn`，這兩處只剩「型別允許、測試允許」的作用，不影響行為；清理要改既有測試檔與主 spec Scenario「路徑不重複且永久項目寫明理由」（列舉了 8 個 id），擴大本棒的既有檔改動面，而 `hardcoded-han-final.test.ts` 已讓它們失去實際作用。
清理列入 runbook「後續候選」（既有條目）。

**Alternatives considered**：本棒直接清理（見上，改動面大、收益小）；把 `removeIn` 欄位整個刪掉（同上，且讓日後要再開翻譯批次時少一個機制）。

### Decision 13: 「`/en` 不含中日韓字元」E2E 的範圍

**Choice**：`tests/e2e/i18n/no-cjk.spec.ts`，每個路由一條 test（失敗訊息才看得出是哪頁）：
`/en`、`/en/tour`、`/en/quiz`、`/en/scoreboard`、`/en/scoreboard?match=<種入的場次 id>`、`/en/matchmaker`、`/en/matchmaker/players`、`/en/matchmaker/history`、`/en/matchmaker/stats`、`/en/matchmaker/data`、`/en/login`、`/en/health`、`/en/no-such-page`。
`beforeEach` 以 `page.route("**/api/session")` 回「啟用且未登入」（訪客），並以 `addInitScript` 種 LocalStorage：英文字母名稱的名單、一輪含已綁定計分板場次的回合、兩筆歷史（key 見 `lib/matchmaker/storage-keys.ts`，做法沿用 `tests/e2e/i18n/core-errors.spec.ts`）。
每頁等主要內容（`main` 可見且同步狀態不是 pending）後於頁內執行：只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`（**Wave 3 裁定③的例外**，理由：L9 是加切換鈕的棒，可以精確排除切換鈕，保留 header／navbar／帳號入口的逐路由覆蓋），收集 `document.body.innerText`、所有可見元素的 `aria-label`／`title`／`placeholder`／`alt` 與 `document.title`，逐項比對 `CJK_PATTERN`，命中時訊息列出路由與片段（前後 20 字）。

**Rationale**：`innerText` 只含渲染可見的文字，`sr-only` 文字也會計入（`clip` 不影響 `innerText`），正好涵蓋可及名稱；屬性另收是因為按鈕名稱常只在 `aria-label`。
種資料讓對戰分配各頁呈現非空狀態（空狀態只驗到一半文案）。本 E2E 是整批的總驗收，命中的文案多半屬 L4～L8 的範圍：gate 失敗時 coordinator 判斷歸屬，屬本棒者修、屬他棒者回報（Risk）。
對話框、Toast 等互動後才出現的文字不在本測試範圍（由各棒的 E2E 負責），spec 寫明「初始渲染完成後」。
**路由清單與種資料（tasks §1.2 ⑤ 寫定，2026-12-06）**：`app/[locale]/**/page.tsx` 共 11 個（首頁、tour、quiz、scoreboard、matchmaker 與其 players／history／stats／data、login、health），加上綁定場次的 `/en/scoreboard?match=<id>` 與 404，恰為上列 13 條，無增減。LocalStorage key（`lib/matchmaker/storage-keys.ts`）：名單 `matchmaker:roster:v1`、回合 `matchmaker:round:v1`、歷史 `matchmaker:history:v1`；種資料的值結構與等待條件沿用 `tests/e2e/i18n/core-errors.spec.ts`、`matchmaker-play.spec.ts`、`matchmaker-data.spec.ts` 的既有寫法（E 組讀檔取用，不另發明）。

**Alternatives considered**：
- 只查 `main`：漏 navbar、頁尾、404 外殼。不採。
- 以 HTML 原始碼比對：會掃到 RSC payload 內的 `zh-TW` 名稱與 `<script>`，雜訊大。不採。

### Decision 14: 切換後資料仍在的 E2E

**Choice**：
- 本機：`tests/e2e/i18n/locale-switcher.spec.ts`「切換語系後本機資料仍在」：訪客，以 `page.evaluate` **只種一次**名單（**不可用 `addInitScript`**——它在每次導覽都重跑，會把切換後遺失的資料重新種回而掩蓋問題），reload 後點切換鈕兩次，斷言兩語系頁面都列出相同名稱、`localStorage.getItem(ROSTER_KEY)` 與切換前逐字相同。
- 雲端：`tests/e2e/user-data/locale-switch.spec.ts`「登入後切換語系雲端資料仍在」：沿用 `roster-sync.spec.ts` 的 `storageState`、`clearTestAccountUserData`、`seedCloudPlayers`（API 種資料）做法，等 `[data-sync-status="synced"]` 後點切換鈕，斷言英文頁列出相同名稱且 `GET /api/matchmaker/players` 內容不變。

**Rationale**：兩語系同 origin、同 LocalStorage key、同一支 API，理論上不會掉資料；但整頁載入會重跑同步流程，訪客與登入是兩條不同的載入路徑，各驗一次。登入態只能放 `user-data` project（`storageState` 與測試帳號只在該 project）。

### Decision 15: E2E 的 project 分配與 webkit 寬度競態

**Choice**：
- 中文頁的切換鈕版面與導覽（`tests/e2e/specs/navbar-locale-switcher.spec.ts`）放在 `specs/`，由五個瀏覽器 project 執行：寬度矩陣 320、375、390、640、700、768、1024、1280 逐一斷言五連結＋帳號入口＋切換鈕 `toBeInViewport({ ratio: 1 })`、切換鈕右緣不超出內容框、連結高度不高於 1280 下＋4px、容器不橫向溢出；另一條驗點擊後前往 `/en/quiz?x=1#top`。
- 英文頁的同款寬度矩陣與其他英文情境放 `tests/e2e/i18n/`（只 chromium）。寬度矩陣的 640、700 落在既有英文溢出區間（640～719px，L2 起），改動前必失敗、改動後為修正的驗收；768、1024 分別是中文品牌名（`md`）與英文品牌名（`lg`）出現的斷點。
- 合併前 gate 的五瀏覽器範圍：所有 navbar 相關 spec（`navbar-rwd`、`navbar-account-entry`、`navbar-active`、`navbar-locale-switcher`）全過；另對 webkit 與 mobile-safari 以 `--repeat-each=30` 跑歷史上的競態測試 `quiz.spec.ts`「點 navbar 測驗」、`scoreboard.spec.ts`「點 navbar 計分板」與 `navbar-locale-switcher.spec.ts`「中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點」（行號以當時為準，以 `-g` 指定 test 名稱）。

**Rationale**：runbook 指出 navbar 在 webkit 有既有的寬度競態（B 批次 `quiz.spec.ts:49`、`scoreboard.spec.ts:22`：`AccountEntry` 載入後 navbar 位移，點擊落空；`site-navbar-account-entry` 以預留寬度修掉，repeat 60/60）。
切換鈕沒有載入狀態、hydration 前後寬度不變（Decision 4），理論上不重新引入位移；`navbar-account-entry.spec.ts` 既有的「載入中與放行後連結位置不變」斷言在新版面下仍會量到，加上 repeat-each 實證。版面與引擎相關，所以中文頁的版面 spec 要五個瀏覽器跑；英文只差字串寬度，chromium 足夠（dev-workflow「英文 E2E 以 i18n project 執行」的理由）。

### Decision 16: 文件

**Choice**（設定層，以指令驗收 C7、C8）：
- `README.md`「部署前手動檢查清單」：第 7 步註解改為「workerd runtime 整合驗證：`/`、`/en` 皆 200」並在 code block 後補一行 curl 範例；第 8 步加「push 後確認 `nextjs-pickball` 的 deploy log 有 `Populating Workers static assets...`、正式站 `/`、`/en` 皆 200」。步數仍為 8。
- root `CLAUDE.md`：結構圖在 `nextjs-pickball/` 下補 `messages/`、`i18n/`、`middleware.ts` 三行；新增「新增使用者可見文案」一節（五點：同 key 進兩份翻譯檔、元件以 next-intl 取用、測試取文案方式、不得新增允許清單項目、英文依術語表）。術語表位置寫 **`docs/i18n-runbook-l1-l9.md` 的「術語表」節**（coordinator 裁決 Q7：術語表留在 runbook，S1 隨 runbook 歸檔至 `docs/`；本棒合併到 S1 歸檔之間該檔仍在 repo root，S1 第 5 步搬移後路徑即成立）。
- `nextjs-pickball/CLAUDE.md`「多語系（i18n）」段：刪去 `/en` noindex 的描述與「`robots: undefined` 會蓋掉 layout 給 `/en` 的 noindex」，改為 `openGraph` 規則；補語系切換鈕、允許清單最終狀態（只剩逐檔永久項目、新文案一律進翻譯檔）、`ReloadOnPathnameChange` 的導覽 API 例外；「目錄約定」與「測試架構」補 `i18n/locale-switch.ts`、`locale-names.ts` 與新測試檔位置。

**Rationale**：runbook L9 範圍與 L1／L2 交接項目。README 第 7、8 步的內容來自 L2 的教訓（OpenNext 靜態資產快取沒填入時，兩語系所有預產頁皆 404，CF Dashboard 的 deploy 設定只能在 push 後從 deploy log 確認；`/` 經中間件改寫到 `/zh-TW`、`/en` 不改寫，兩個首頁各驗一條路徑）。

### Decision 17: TDD 紅燈來源

| 測試檔 | 性質 | 紅燈理由 |
|---|---|---|
| `i18n/locale-switch.test.ts` | **TDD 真紅燈** | 模組不存在 |
| `components/layout/LocaleSwitcher.test.tsx` | **TDD 真紅燈** | 元件不存在 |
| `components/layout/SiteNavbar.locale-switcher.test.tsx` | **TDD 真紅燈** | navbar 尚未渲染切換鈕；`<nav>` 仍為 `gap-0.5`；品牌名仍為 `sm:inline` |
| `components/layout/SiteNavbar.test.tsx`（既有，改期望值） | **TDD 真紅燈** | `NAV_ITEM_BASE` 仍為 `px-1.5` |
| `components/layout/ReloadOnPathnameChange.locale.test.tsx` | **TDD 真紅燈** | 去前綴後判斷不到變化 |
| `i18n/seo.test.ts`（既有，改寫） | **TDD 真紅燈** | `openGraphFor` 不存在 |
| `app/[locale]/layout.metadata.test.ts` 第 1 條 | **TDD 真紅燈** | `en` 仍回傳 `robots`、沒有 `openGraph` |
| `app/[locale]/layout.metadata.test.ts` 第 2 條 | regression guard | 目前沒有頁面回傳 `openGraph` |
| `i18n/hardcoded-han-final.test.ts` | **TDD 真紅燈** | 清單尚無 `locale-names.ts` |
| `components/scoreboard/Scoreboard.locale-switch.test.tsx` | regression guard | 跨語系分支 L1 已實作 |
| `i18n/hreflang.test.ts` | regression guard | 中間件預設行為 |
| `components/layout/SiteNavbar.en.test.tsx`、`tests/e2e/i18n/navbar.spec.ts`（既有，排除切換鈕） | 配合改動（非 RED） | 改的是「排除切換鈕」的前置處理，切換鈕加入前改完仍為綠；與加入切換鈕的 GREEN 放同一個 task，不宣稱紅燈 |

E2E 6 檔一律「E2E 驗收（合併前 gate）」，實作期間只跑 tsc 與 `playwright test --list`。

## 新增翻譯用語

**無**。本棒不新增翻譯 key；切換鈕上的語言名稱「繁體中文」「English」已在術語表（「語系切換鈕上的語言名稱｜繁體中文／English｜各自以該語言書寫，不翻譯」，L1 預先列入），以 `i18n/locale-names.ts` 承載。
切換鈕不加 `aria-label`／`title`（Decision 1），因此沒有「切換語言」之類的新文案需要翻譯。

## 既有測試檔變動清單

盤點方法（propose 時，`main@56dcc98`；§1 於 L4～L8 封存後重跑同一組搜尋）：
① 斷言中文文案或數量：搜尋 `CJK_PATTERN`、`textContent`、`innerText`、`toHaveLength`、`toHaveCount` 與 navbar／header／banner 相關選擇器；
② 完整比對：搜尋 `toEqual`、`toStrictEqual`、`Object.keys(...).sort()` 中涉及 navbar 連結、`NAV_ITEM_BASE`、`seo`、layout metadata、允許清單者；
③ 斷言 noindex：搜尋 `noindex`、`robots`、`robotsForLocale`。

| # | 檔案 | 類別 | 變動 | 理由 |
|---|---|---|---|---|
| 1 | `nextjs-pickball/components/layout/SiteNavbar.test.tsx` | ① | 只改 it「窄螢幕下導航連結內距與容器間距依斷點遞減」的 token 期望：含 `px-1`、`max-[375px]:px-0.5`、`sm:px-3`，不含 `px-1.5`、`px-2`、`max-[375px]:px-1`；同 it 的容器斷言、`toHaveLength(5)` 與其他 it 不動；第 190 行註解的舉例跟著換成新 token | spec MODIFIED「窄螢幕導航呈現」的同名 Scenario 改值；此 it 以精確 token 釘住舊內距 |
| 2 | `nextjs-pickball/components/layout/SiteNavbar.en.test.tsx` | ① | 只改 it「英文語系的 navbar 顯示英文品牌與五個英文連結」最後一個斷言：比對前複製 header 並移除 `[data-locale-switcher]`，再查 `textContent` 不含中日韓字元；it 名稱與其他斷言不動 | 切換鈕的 `sr-only` 名稱「繁體中文」在 `textContent` 內；spec MODIFIED「英文語系的 navbar 與帳號入口」寫明切換鈕為唯一例外 |
| 3 | `nextjs-pickball/tests/e2e/i18n/navbar.spec.ts` | ① | 只改 test「英文語系的 navbar 與帳號入口為英文且不含中日韓字元」的 `banner.innerText()` 斷言：改為在頁內移除（或排除）`[data-locale-switcher]` 後取 `innerText`；其他 test 不動 | 同上 |
| 4 | `nextjs-pickball/tests/e2e/i18n/routing.spec.ts` | ③ | 刪除 test「英文版頁面帶 noindex，中文版公開頁不帶」整條（約第 104～121 行）；第 127 行註解「navbar 文案在 L1 仍為中文（翻譯屬後續 change），以 href 定位連結，避免綁定文案語言」改為「以 href 定位連結，不綁定 navbar 文案」；其他 test 不動 | REMOVED「英文版上線前不進搜尋索引」，其 E2E 驗收隨之移除，改由新 `seo.spec.ts` 驗相反行為；註解自 L2 翻譯 navbar 後即過時（L1 交接） |
| 5 | `nextjs-pickball/i18n/seo.test.ts` | ②③ | 整檔改寫：刪兩條 `robotsForLocale` it（「英文語系在上線前回傳 noindex 與 nofollow」「預設語系不設定 robots」），新增兩條 `openGraphFor` it（名稱見 spec） | 受測函式刪除；兩條舊 it 是 REMOVED Requirement 的驗收 |
| 6 | `nextjs-pickball/app/[locale]/metadata.test.ts` | ③ | 只改第 97～98 行註解，合併為一行「公開內容頁不得回傳 robots key：兩個語系的公開頁都要可被索引（noindex 只給 login、health）；openGraph 只能由 layout 給。此條守的是邊界，屬 guard 性質。」；斷言不動 | 註解描述的 layout robots 不再存在；it「公開內容頁的 generateMetadata 不設定 robots」本身仍成立（login／health 以外不得帶 robots） |
| 7 | `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts` | 註解 | 只改第 259～260 行註解（「入口靠 nav 的 ml-auto 貼齊容器內容框右緣…」改為說明入口之後還有語系切換鈕、右緣不超出內容框仍是溢出的偵測點）；斷言、test 名稱與其他行不動 | 切換鈕加入後入口不再是最後一個元素，註解不精確（斷言仍成立）；coordinator 2026-12-05 核可（Open Questions Q6） |

**逐檔確認不受影響**（零修改）：
- `components/layout/AccountEntry.test.tsx`：以 `NAV_ITEM_BASE.split(" ")` 動態比對，跟著新值走；斷言不含 `sm:inline-flex` 不變。
- `components/layout/AccountEntry.en.test.tsx`、`ReloadOnPathnameChange.test.tsx`（替身 `next/navigation` 的 `usePathname`，改用原始 API 後讀到同一個替身值）。
- `SiteNavbar.test.tsx` 其他 it：`<nav>` 內 5 個連結（切換鈕在 `<nav>` 外）；`header [aria-current]` 恰 1 個（切換鈕不帶）；logo 以 `href === "/" && !nav.contains` 尋找（中文頁切換鈕 `href` 為 `/en`）；「logo 與所有導航連結皆套用 whitespace-nowrap」掃全部連結（切換鈕含 `NAV_ITEM_BASE`）；`next/navigation` 替身只有 `usePathname`（切換鈕不用 `useSearchParams`）。
- `SiteNavbar.en.test.tsx` 其他 it：logo 以「第一個不在 `<nav>` 內的連結」尋找，logo 在 DOM 中先於切換鈕。
- `i18n/page-metadata.test.ts`、`app/[locale]/login/page.test.ts`、`app/[locale]/health/page.test.ts`：只驗兩頁自帶的 noindex，不變。
- `i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts` 與 L4～L8 新增的 `hardcoded-han-*.test.ts`：新項目 `locale-names.ts` 含漢字（涵蓋檢查綠）、`removeIn: null`、不涉核心與各棒範圍。
- `tests/e2e/specs/navbar-rwd.spec.ts`：品牌名只量 1280（`md`／`lg` 以上皆可見）與 390／375／320（皆隱藏）；`header > div > a` 的第一個仍是 logo。
- `tests/e2e/specs/navbar-account-entry.spec.ts` 的斷言：入口以 `nav ~ *` 第一個取得仍是帳號入口；「入口右緣不超出內容框」在入口不再是最後一個元素時依然成立（只改註解，見上表第 7 項）。
- `tests/e2e/specs/navbar-active.spec.ts`、`auth-session.spec.ts`、`site-not-found.spec.ts`、`scoreboard.spec.ts:481`：以名稱（「對戰分配」「登入」「登出」）或 `header` 可見性查找，切換鈕名稱「English」不衝突。
- `tests/e2e/recording/i18n-leave.spec.ts`、`routing.spec.ts` 第 128、133 行：英文頁以 `a[href="/en/..."]` 定位 navbar 連結，英文頁切換鈕的 `href` 為不帶前綴的中文網址，不會被選到。
- `tests/e2e/i18n/{login,metadata,core-errors,sync,namespaces}.spec.ts`、`routing.spec.ts` 其餘 test：中日韓字元斷言只對 `main`、`document.title` 或翻譯檔值，不含 header。
- 以 Tab 走訪的 E2E（`match-stage.spec.ts` 的 `tabUntilFocused`〔上限 40〕與「停用按鈕不會取得 focus」40 次迴圈、`visual-export.spec.ts` 的 `tabUntilFocused`〔上限 50〕）：navbar 多一個可聚焦連結只多一次 Tab，未寫死次數；§1.2 ⑦ 重跑時確認目標前的可聚焦元素數仍低於上限。
- **L4～L8 新增、合併後成為既有的 E2E**：L7 propose 的 `tests/e2e/i18n/guide.spec.ts`「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」與 `tests/e2e/i18n/tour.spec.ts`「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」依 Wave 3 裁定③已改為先移除 `header`、`[role="banner"]`、`script`、`style`、`noscript` 再取 `body` 文字（L8 測驗 E2E 同），切換鈕上的「繁體中文」不影響；§1.2 ⑦ 以封存後的 L7 原文核對，若仍斷言整個 body 而未排除 header，停下回報（需新增既有測試檔變動並 MODIFIED L7 的 Scenario，屬範圍變更）。

## 與 L4～L8 重疊的檔案

| 檔案 | 他棒的改動（依 propose 時的 artifact） | 本棒的改動 | §1 對齊方式 |
|---|---|---|---|
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | L4～L8 各刪自己的項目、加逐檔永久項目 | 加 `locale-names.ts`；若仍有非 `null` 項目，停下回報 | 讀當時清單，寫定 `FINAL_PATHS` |
| `openspec/specs/i18n/spec.md`（archive 時） | L4～L8 各 ADDED 數條（含多棒同名的「client 元件只收到所需的 namespace」） | MODIFIED「寫死漢字的允許清單只減不增」、REMOVED「英文版上線前不進搜尋索引」 | 以當時主 spec 原文重貼 MODIFIED，腳本逐段比對 |
| `openspec/specs/{quiz,scoreboard,tour-experience,api-connectivity}/spec.md` | L4、L7、L8 修改前三者的其他 Requirement；`api-connectivity` 無他棒改動 | MODIFIED 只改括註（Open Questions Q3） | 封存後讀「之 metadata」三條與 `/health` 一條的原文 |
| `nextjs-pickball/CLAUDE.md` 多語系段 | L4、L7、L8 補各自的慣例（L8 新增「長篇資料每語系一個資料模組」） | 刪 noindex 描述、補上線後狀態 | 以當時內容為底，只改本棒相關句 |
| root `CLAUDE.md` | L8 提及 | 結構圖、新增文案流程 | 同上 |
| `tests/e2e/i18n/routing.spec.ts` | L5 修正一條以中文查元素的 test | 刪 noindex test、改第 127 行註解 | 以當時行號為準 |
| `nextjs-pickball/app/[locale]/metadata.test.ts` | L4、L7、L8 可能加 `PAGE_CASES` | 只改第 97～98 行註解 | 以當時行號為準 |
| `components/scoreboard/Scoreboard.tsx`、`tests/e2e/recording/` | L4 翻譯計分板、改 `i18n-leave.spec.ts` | 不改 `Scoreboard.tsx`；新增 `i18n-locale-switch.spec.ts` | 讀 L4 後的對話框與按鈕 key，E2E 以 `en.json` 取 |
| `nextjs-pickball/i18n/page-metadata.ts` | L4、L8 明示不改 | 只改註解 | — |
| `tests/e2e/i18n/{guide,tour}.spec.ts`（L7 新增）與 `pickleball-guide-page`、`tour-experience` 主 spec 的對應 Scenario | L7 先移除 `header` 等元素後以 `body` 文字斷言英文頁不含中日韓字元（Wave 3 裁定③） | 不改（前提：L7 已排除 `header`） | §1.2 ⑦ 核對；仍為整個 body 則停下回報 |
| `app/[locale]/` 下的 `generateMetadata` 頁面 | L5～L7 可能新增（首頁、對戰分配各頁） | `layout.metadata.test.ts` 的頁面清單 | `grep -l "generateMetadata" app/[locale]` 寫定清單 |

`components/layout/**`、`i18n/seo.ts`、`i18n/locale-path.ts`、`middleware.ts`、`README.md` 在 L4～L8 的 artifact 中都沒有被列為改動對象。

## Risks / Trade-offs

- [Risk] `/en` no-CJK E2E 在 gate 發現 L4～L8 漏翻的文字 → Mitigation：coordinator 依路由判斷歸屬；屬本棒（navbar、layout、404 外殼）者本棒修，屬他棒者記入 runbook「後續候選」並決定是否在本棒以追加 task 補翻譯（需 coordinator 授權，因為會新增翻譯 key）。
- [Risk] 只派送 `click`、不經 pointer／focus／keydown 的啟用方式（部分輔助技術、程式化 `.click()`）拿到的是初始 `href`（只有路徑）→ Mitigation：仍前往另一語系的同一頁，只少查詢字串與錨點；`useLeaveConfirm` 在 capture 階段先於任何元件層 click 處理器執行，無法在 click 當下補值，不再加機制。
- [Risk] 其他棒的 E2E 以整個 `body` 文字斷言無中日韓字元，與切換鈕的「繁體中文」衝突 → Mitigation：Wave 3 裁定③要求一律先排除 `header`，L7、L8 的 delta 已照做；§1.2 ⑦ 核對，不符則停下回報。
- [Risk] 觸控目標在 `< 375px` 只有約 21×36px，略低於 WCAG 2.5.8 的 24px → Mitigation：與現況 `max-[375px]:px-1` 同級（既有取捨，見 change `navbar-narrow-viewport-fit`）；記入後續候選，不在本棒擴大。
- [Risk] 整頁載入會中斷 view transition 動畫、重新下載頁面 → Mitigation：切換語系是低頻操作；根 layout 參數改變時 soft navigation 本來就整樹重掛，可見差異只有載入時間。
- [Risk] 錄影保護下確認離開後走 soft navigation 跨語系（`Scoreboard` 既有分支），未曾在瀏覽器實測；next-intl 帶 `locale` 時強制加前綴，實際經 `/zh-TW/...` 307 到無前綴網址 → Mitigation：recording project E2E 驗落地頁 URL、`lang` 與非 404；失敗時備案為改 `Scoreboard.tsx` 整頁載入（需 coordinator 裁決，與 L4 協調）。
- [Risk] `i18n/hreflang.test.ts` 在 node 環境載入 `tests/setup.ts`（全域替身與 jest-dom）可能失敗 → Mitigation：先嘗試 `// @vitest-environment node`；不行則以 happy-dom 環境並自行建 `NextRequest`；兩者皆不可行時停下回報，hreflang 改由 E2E 與 preview curl 守（需 coordinator 同意刪去該單元測試的 Scenario 驗收）。
- [Risk] `app/[locale]/layout.tsx` 匯入 `site-document.tsx` → `./fonts`（`next/font/google`）與 `globals.css`，vitest 無法載入 → Mitigation：`layout.metadata.test.ts` 以 `vi.mock("../site-document", () => ({ SiteDocument: () => null }))` 隔離；`generateMetadata` 只用 `getTranslations`（全域替身已涵蓋）。
- [Risk] 品牌名在 `sm～md`（中文）與 `sm～lg`（英文）不再顯示，品牌辨識度下降 → Mitigation：`LogoMark` 仍在；實測顯示不這樣做英文版在 640～719 溢出。
- [Risk] Google 對 `Link` 標頭 hreflang 的支援度不如 HTML `<link>` 普及（其他搜尋引擎） → Mitigation：coordinator 已裁決沿用 `Link` 標頭、不加 HTML 版（Open Questions Q2）；日後要加需先決定正式網域來源（`metadataBase`），屬後續候選「sitemap、robots、Open Graph 圖片與 `metadataBase`」。
- [Risk] 多棒同時 ADDED 同名 Requirement「client 元件只收到所需的 namespace」到 i18n 主 spec，封存順序可能讓本棒 MODIFIED 時主 spec 結構已變 → Mitigation：§1 以當時主 spec 原文重貼，validate strict 後才開工。

## Migration Plan

無資料 migration、無相依變動。合併後部署時（使用者決定 push 後）：先 `hono-pickball` 後 `nextjs-pickball`（本棒後端零變動，順序照舊）；部署後依新 README 第 8 步確認 deploy log 與正式站 `/`、`/en` 200。
回滾：revert 本棒合併 commit 即恢復 `/en` noindex 與無入口狀態（搜尋引擎已索引的 `/en` 頁會在下次爬取時因 noindex 移除）。

## Open Questions

1. **Context7 查證（propose 時已做、審查時抽查一次，apply §1.3 再確認）**：next-intl——`Link` 帶 `locale` prop 時一律強制加前綴（`forcePrefix`），`localePrefix: "as-needed"` 下預設語系也是 `/zh-TW/...`（2026-12-05 審查以 Context7 `/amannn/next-intl` 再確認）；切換語系建議用 `useRouter().push(pathname, { locale })`；中間件預設附加 hreflang `Link` 標頭（`alternateLinks`），含 `x-default`。
   Next.js 16——metadata 淺層合併、`openGraph.locale` 輸出 `og:locale`；本機 `next@16.2.9` 型別含 `alternateLocale` 且渲染 `og:locale:alternate`。apply 時若 Context7 回傳的行為與此不同，停下回報。
   **apply §1.3 再確認（2026-12-06）**：Context7（`/amannn/next-intl`、`/vercel/next.js`）與本機原始碼皆與上述一致，ESLint 兩個探針結果亦同；細節見第 8 點。
2. **（已裁決 2026-12-05）hreflang 不加 HTML `<link rel="alternate">`**：沿用 next-intl 中間件的 `Link` 回應標頭（Decision 8）。
3. **（已裁決 2026-12-05：照提案）其他 capability 的過時括註**：§1.2 ③ 在 L4、L7、L8 封存後，以當時主 spec 原文為底各補一條 MODIFIED，只改括註，不動其他文字。範圍：`quiz`「`/quiz` 之 metadata」、`scoreboard`「`/scoreboard` 之 metadata」、`tour-experience`「`/tour` 之 metadata」（三者括註「英文版上線前的 noindex 由 layout 依語系提供」；`tour-experience` 更引用本棒 REMOVED 的 Requirement 名稱）。
   **審查追加**：`api-connectivity`「`/health` 為內部診斷路由」本文同樣有「（英文版上線前的語系層 noindex 見 `i18n`，與此無關）」，上線後失效，一併納入 §1.2 ③（L4～L8 都不改該 capability，但為與另三條同一時點、同一腳本處理，仍在 §1.2 寫）。本文長度（propose 時主 spec）：`quiz` 425、`scoreboard` 441、`tour-experience` 506、`api-connectivity` 710 字——後兩者超過 strict 的 500 字上限，MODIFIED 時須在不改語意的前提下精簡（例如把歷史說明改為指向 design），精簡內容逐條寫進本點，Scenario 一條都不得少。
4. **（已裁決 2026-12-05：不清）`I18nChangeId`／`VALID_REMOVE_IN`**：見 Decision 12。
5. **（已裁決 2026-12-05）上層目錄漏洞**：以 `hardcoded-han-final.test.ts` 的完整清單比對＋禁止目錄項目堵住（Decision 11），不改 `hardcodedHan.test.ts`。
6. **（已裁決 2026-12-05：核可）`navbar-account-entry.spec.ts` 第 259～260 行註解**：只改註解，列為「既有測試檔變動清單」第 7 項。
7. **（已裁決 2026-12-05）術語表位置**：留在 runbook；S1 隨 runbook 歸檔至 `docs/`；root `CLAUDE.md`「新增使用者可見文案」指向 `docs/i18n-runbook-l1-l9.md` 的「術語表」節（Decision 16）。不獨立成 `nextjs-pickball/i18n/` 下的文件。
8. **apply 對齊紀錄（tasks §1.2、§1.3，2026-12-06，`main@8dd5d1ce`）**：
   - **前提**：`git log main` 與 `openspec/changes/archive/` 確認 L4～L8 五棒皆已合併封存（`2026-12-05-i18n-scoreboard`、`2026-12-05-i18n-matchmaker-play`、`2026-12-05-i18n-matchmaker-data`、`2026-12-06-i18n-guide-tour`、`2026-12-06-i18n-quiz`）；其後另有 R1（`guide-quiz-rules-corrections`）封存，未觸及本棒檔案。
   - **① 主 spec 重貼**：以 `/tmp` 腳本逐段比對，`i18n`「寫死漢字的允許清單只減不增」、`site-navbar`「窄螢幕導航呈現」「英文語系的 navbar 與帳號入口」、`dev-workflow`「站內導覽 API 一律經 @/i18n/navigation」「英文 E2E 以 i18n project 執行」的 MODIFIED 除本棒增修外與當時主 spec 逐字相同（主 spec 自 propose 後未變動），Scenario 無缺漏；本文字數依序 499、486、481、466、422，ADDED 各條皆 ≤ 500；REMOVED「英文版上線前不進搜尋索引」名稱仍在主 spec。delta 不需重寫。
   - **② 允許清單**：27 項全為 `removeIn: null`、無目錄項目；`FINAL_PATHS` 28 項寫入 Decision 11，與預估一致。
   - **③ 其他 capability 的括註**：新增 `specs/{quiz,scoreboard,tour-experience,api-connectivity}/spec.md` 各一條 MODIFIED，以當時主 spec 原文為底，Scenario 數（1、1、2、3）與名稱逐一相同。精簡紀錄見下方 9。
   - **④ metadata 頁面清單**：6 頁，寫入 Decision 9。
   - **⑤ E2E 路由**：13 條無增減、storage key 寫入 Decision 13。
   - **⑥ 離開確認文案**：`en.recording.leave.title`（"Recording not saved"）、`.stay`（"Stay on this page"）、`.leave`（"Leave anyway"），寫入 test-plan 該列；英文 404 標題為 `en.notFound.title`（"Page not found"）。
   - **⑦ 既有測試盤點重跑**：三類搜尋（中文／數量、完整比對、noindex）結果與「既有測試檔變動清單」相同，無新增受影響檔；行號未漂移（`metadata.test.ts` 97～98、`routing.spec.ts` 104～121 與 127、`navbar-account-entry.spec.ts` 259～260、`SiteNavbar.test.tsx` 190）。L7／L8 的 `tests/e2e/i18n/{guide,tour,quiz}.spec.ts` 中日韓檢查皆先移除 `header, [role='banner'], script, style, noscript`；`guide`／`tour` 對整個 `body.innerText` 的斷言只比對缺漏翻譯的 key 路徑樣式（不涉中日韓）；`i18n/scoreboard.spec.ts` 以 `closest("header")` 排除；其餘 i18n spec 只掃 `main` 或特定區塊。以 Tab 走訪的 E2E 仍只有 `match-stage.spec.ts`（2 處）與 `visual-export.spec.ts`（1 處），皆以上限迴圈而非寫死次數。裁定前提成立。
   - **⑧ 重疊檔案**：自 propose（`56dcc98`）至今 `components/layout/**`、`i18n/seo.ts`、`i18n/locale-path.ts`、`middleware.ts`、`README.md` 無任何 commit；表格無須更新。
   - **⑨ navbar 空間實測**：L4～L8 未改 navbar 文案與 `AccountEntry`（同上），不重量。
   - **§1.3 Context7**（`/amannn/next-intl`，Context7 無 4.16.3 版索引、回傳現行文件；另以本機 `node_modules/next-intl@4.16.3` 原始碼對照）：`Link` 帶 `locale` prop 時 `forcePrefix`，`as-needed` 下預設語系也帶前綴——與 Decision 3 相同；切換語系建議 `useRouter().replace/push(pathname, { locale })`；`usePathname` 回傳去前綴路徑（`/en` → `/`）；中間件 `alternateLinks` 預設 `true`（`routing/config.js`：`input.alternateLinks ?? true`），`Link` 標頭格式 `<url>; rel="alternate"; hreflang="…"`，`as-needed` 下預設語系不帶前綴、另附 `x-default`。`/vercel/next.js`（v16 文件）：metadata 於 segment 間淺層合併，頁面設 `openGraph` 會整個取代 layout 的；`openGraph.locale` 輸出 `og:locale`；`alternateLocale` 文件未列，本機 `next@16.2.9` 型別含 `alternateLocale` 且 `dist/lib/metadata/metadata.js` 輸出 `og:locale:alternate`。ESLint 探針：`<a href="/en/quiz">` 報 1 個 `@next/next/no-html-link-for-pages` error、`<a href={href}>` 0 error。**全部與 design 相同，無需回報。**
9. **§1.2 ③ 精簡紀錄（Q3）**：`quiz`、`scoreboard` 只把 Scenario 內括註改為「（layout 兩語系皆不設定 robots，見 `i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」）」，本文 425、441 字未動。`tour-experience` 括註改為「（兩個語系皆同，layout 亦不設定 robots，見 `i18n`；本頁 SHALL NOT 自行設定 robots）」，本文 506 → 477 字，未另精簡。`api-connectivity` 刪去「（英文版上線前的語系層 noindex 見 `i18n`，與此無關）」後仍 676 字，為降到 500 字做了以下不改語意的精簡：
   - 刪 build 期預渲染的理由括註「（屆時無 binding 的 runtime context）」，並把 `export const dynamic = …` 寫成「宣告 `dynamic = "force-dynamic"`」（Scenario「不於 build 期預渲染」仍逐字斷言 `dynamic === "force-dynamic"`）；
   - 獨立段落「`/health` SHALL NOT 列入 `SiteNavbar` 的 `NAV_LINKS`」併入第一段；
   - noindex 段刪去理由長句「—— 這是內部診斷頁，不應進搜尋索引」改為括註「（內部診斷頁）」，刪去與後句重複的「此 noindex 要求只對 `/health` 成立」，保留「公開內容頁（`/quiz`、`/scoreboard`、`/tour`）不得比照」；
   - `title` 段併入 noindex 段，`nextjs-pickball/i18n/page-metadata.ts` 寫為 `i18n/page-metadata.ts`，「原始碼 SHALL NOT 寫死，也 SHALL NOT 以匯入整份翻譯檔的方式取靜態值」改為「SHALL NOT 寫死或匯入整份翻譯檔」；中英文 title 值逐字保留；
   - 末段「頁面 MUST 在後端不可用時仍正常 render」改為「後端不可用時 MUST 仍正常 render」、「E2E 依賴的對外契約」改為「E2E 依賴的契約」。
   精簡後 500 字；3 個 Scenario 原文逐字保留。
10. **apply 發現（2026-12-06，leader 依 tasks 1.2 判定為不改設計意圖的更正）**：Decision 11 原寫的 `reason` 是中文字串，但 `hardcodedHan.test.ts` 的掃描範圍含 `nextjs-pickball/i18n/`，`hardcoded-han-allowlist.ts` 本身不在允許清單內——`reason` 字串含漢字會讓「原始碼中寫死的漢字都在允許清單內」轉紅（既有 27 項的 `reason` 全為英文即此故）。因此 `locale-names.ts` 項目的 `reason` 改為英文 "Locale switcher label: each language name is written in that language itself, so the zh-TW name stays in Chinese; not translated per the glossary"，語意與原文相同；tasks 3.2 的「`reason: <design Decision 11 原文>`」即指此更正後的英文值。不影響 spec 與其他 task。

11. **apply 中途停止狀態（2026-12-06，leader 脈絡將盡，於派 E 組之前乾淨停止）**：
   - **已完成並通過兩階段審查**：A 組（§2、§3）、B 組（§4）、C 組（§5、§7）、D 組（§6）；各組 commit、RED 機械複驗、審查結論與存活變異判斷記於 tasks.md 各節前的「審查紀錄」引言區塊。
   - **B 組審查中的追加**：Stage 1 退回一次（`SiteNavbar.test.tsx` 第 190 行註解舉例新舊混用，已改為「px-1 與 max-[375px]:px-1」）；Stage 2 退回一次，補兩條 regression guard（英文語系操作更新、換頁不沿用舊目標網址）並在 test-plan 補列兩列，另移除多餘的 `as Locale` 轉型、`navItemStyles.ts` 註解列入 LocaleSwitcher。均未逾越授權範圍。
   - **事件時序補充（B 組 Stage 2，不改結論）**：React 19.2.4 離散事件的 SyncLane 更新在監聽器返回後的 microtask 提交，不是派送內同步；真實使用者操作時 pointerdown／keydown 與 click 分屬不同 task，`useLeaveConfirm` 讀得到新 `href`。只有程式化同步連發（pointerdown 後立刻 `el.click()`）會讀到舊值，等同已接受的「只派送 click」退化。Decision 4 結論成立。
   - **C 組偏離判定**：7.1 沿用 `Scoreboard.test.tsx` 既有的「場次失效」替身（binding `missing`，不渲染錄影面板）＋保護快照；兩階段審查判定為沿用、非偏離。完整計分板替身會噴 `MISSING_MESSAGE: recording.stopReason.undefined`，原因是既有替身快照缺 `stopReason`（真實型別必填），非產品 bug。
   - **尚未進行**：E 組（§8 E2E 六檔與既有 E2E 第 3、4、7 項，只寫、只 `--list`）、F 組（§9 文件）、§10 leader 指令驗收 C1～C14（前端測試檔數應為 245＋8＝253；目前 A～D 已新增 8 個單元測試檔：`locale-switch`、`hardcoded-han-final`、`LocaleSwitcher`、`SiteNavbar.locale-switcher`、`ReloadOnPathnameChange.locale`、`Scoreboard.locale-switch`、`layout.metadata`、`hreflang`）、Final Code Review（opus）。全套 vitest、全套 eslint、build 尚未在本分支跑過。
   - **E 組 gate 注意事項（C 組 Stage 2 提出）**：8.2「從 404 頁切換語系」需確認停留在 `/no-such-page`、`/en/no-such-page` 時沒有 reload 迴圈；8.6 錄影確認離開後的跨 `[locale]` soft navigation（`router.push(href, { locale })`）仍是 Risks 所列未經瀏覽器實測的路徑，以落地網址與 `<html lang>` 為準。
   - **接手方式**：下一位 leader 從 `change/i18n-launch` 目前 HEAD 依 execution-plan 自 E 組續派（派工單必帶 a～p、硬規則與術語表原樣貼入）；E 組依賴 B～D 已完成的 `LocaleSwitcher.tsx`（`data-locale-switcher`）、`ReloadOnPathnameChange.tsx`、`seo.ts`。
   - **Q7 提醒**：runbook（`i18n-runbook-l1-l9.md`）由 coordinator 在 S1 歸檔至 `docs/`；本輪未移動、未編輯該檔，F 組寫 root `CLAUDE.md` 時指向 `docs/i18n-runbook-l1-l9.md`「術語表」節（Decision 16）。

12. **apply 完成狀態與交 coordinator 事項（2026-12-06，接手 leader）**：
   - **已完成**：E 組（§8，E2E 6 檔＋既有 E2E 第 3、4、7 項；只寫、只 `--list`，未執行）、F 組（§9 文件）、§10 指令驗收 C1～C14、Final Code Review（opus）；各組審查紀錄見 tasks.md §8、§9 前與 10.5。合併前 gate（11.1～11.5）留給 coordinator。
   - **leader 追加（非 tasks 明列）**：F 組依 runbook「前一棒提醒」L9 條在 `nextjs-pickball/CLAUDE.md` 的 server→client props 規則補「陣列元素帶穩定 key」一句（L7 verify S1 指派 L9 的文件收尾），規則與 `comparison-table-keys.test.tsx` 實際守門範圍（只檢查元素儲存格帶 key）分開寫；Final Code Review 採納 W1、S1、S2、S4（見 tasks 10.5）。`LocaleSwitcher.tsx` 只改註解兩行。
   - **交 coordinator 裁決**：
     ① **delta spec 理由句事實錯誤**：`specs/dev-workflow/spec.md`「部署前檢查清單涵蓋英文版」本文「理由：`/en` 由中間件改寫到預先產生的頁面，靜態資產沒上傳或中間件沒生效時，中文首頁照常而英文版整組 404」與 Decision 16 Rationale 寫反——next-intl 4.16.3 是 `/` 改寫到 `/zh-TW`、`/en` 走 `NextResponse.next()`；靜態資產沒填入時兩語系所有預產頁皆 404；中間件沒生效時是 `/` 404、`/en` 200。README 已更正（F 組 Stage 2），delta 會在 archive 時逐字進主 spec，建議 verify 時一併修正。
     ② 主 spec `site-navbar`「帳號入口：session 回應前後導航連結位置不變」的「header 內層容器中 `<nav>` 之後的元素」在切換鈕加入後有兩個，可補 MODIFIED 改為「第一個」（Final Code Review S3，不影響行為）。
     ③ `proposal.md` Capabilities 段仍寫 quiz／scoreboard／tour-experience／api-connectivity「暫不放 delta」，§1.2 ③ 已補（Final S5）。
     ④ root `CLAUDE.md`「新增使用者可見文案」五點未提 client 元件新 namespace 須登記 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`（F 組 Stage 2 建議，超出 spec 五點，未改）；第 5 點「表內沒有的新術語先補表再寫」在 runbook 歸檔到 `docs/` 後等於要求編輯歷史紀錄目錄，S1 歸檔時可一併說明術語表是 `docs/` 中仍可追加的段落。
     ⑤ `nextjs-pickball/CLAUDE.md` i18n project 句尾「既有五個瀏覽器 project 維持中文」與 `specs/navbar-locale-switcher.spec.ts` 點切換鈕前往英文頁略有出入，可改「以中文頁為主」（不擋）。
     ⑥ runbook L9 提醒「移除 `/en` noindex 後，L7 tasks 10.8 矩陣的 noindex 斷言要跟著改」：屬已封存 change 的紀錄，本棒不改；tasks 11.4 ② 的 preview 矩陣已改為 `/en` 公開頁不含 noindex。
   - **後續**：上列 ①③④⑤⑥ 與下列 E2E gate 注意事項的 hydration、時間預算、repeat-each 三項已於 verify 第 1 輪處置；② 延後，不在本棒補 MODIFIED。見「Verify 處置紀錄」。
   - **E2E gate 注意事項**（E 組 Stage 2，詳見 tasks §8 審查紀錄）：點切換鈕前未等 hydration 訊號；webkit／mobile-safari 的 `navbar-locale-switcher.spec.ts` 第 2 條建議納入 `--repeat-each` 競態清單；`seo.spec.ts` 第 1 條 14 次 `goto` 的時間預算；404 test 的 `load` 計數可能因 dev server 整頁 reload 多 1；8.6 錄影確認離開後的跨 `[locale]` soft navigation 以落地網址、`<html lang>` 與中文計分板按鈕為準。


## Verify 處置紀錄

### 第 1 輪（2026-12-06）：CRITICAL 0／WARNING 3／SUGGESTION 8，全部處置

處置方式由 coordinator 裁定；leader 依原流程派工（Implementer sonnet → Stage 1 sonnet → Stage 2 opus → Final opus）。

| 項目 | 處置 | commit |
|---|---|---|
| W1 | delta `specs/dev-workflow/spec.md`「部署前檢查清單涵蓋英文版」的理由句改正（`/` 經中間件改寫到 `/zh-TW`、`/en` 不改寫；中間件沒生效時只有 `/` 404；靜態資產快取沒填入時兩語系預產頁全部 404）；Decision 16 Rationale 括註同步改正 | `ffb1fbc9` |
| W2 | `i18n/locale-switcher.spec.ts` 兩條、`specs/navbar-locale-switcher.spec.ts` 一條，點切換鈕或按 Tab 前先等 banner 內的登入連結可見（hydration 與 session 都完成的訊號） | `3dd256c6` |
| W3 | tasks 11.5 改寫：`validate --all` 全過、`--strict` 無 ERROR 且 WARNING 不多於封存前 168 則、python 逐標題計數只針對本棒觸及的 7 個 capability | `ffb1fbc9`、`3eb71cc4`（補回 Stage 1 抓到漏掉的 `→`） |
| S1 | **延後**：本棒不補 `site-navbar` MODIFIED。最終文字交 coordinator 寫入 runbook 後續候選：括註改為「（header 內層容器中緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列）」 | — |
| S2 | `proposal.md` Capabilities 段四個 capability 改為已有 MODIFIED 的敘述 | `ffb1fbc9` |
| S3 | root `CLAUDE.md`「新增使用者可見文案」第 2 點補 `CLIENT_NAMESPACES` 登記、第 5 點改為新術語先列在 design「新增翻譯用語」、合併時追加到術語表；runbook 未動 | `158f620f` |
| S4 | `nextjs-pickball/CLAUDE.md` 第 96 行 i18n project 句：`specs/` 例外寫為「中文頁的切換鈕版面與導覽」，五個瀏覽器 project 改「以中文頁為主」 | `158f620f` |
| S5 | `seo.spec.ts` 兩條逐頁測試加 `test.setTimeout(120_000)` | `55c528b2` |
| S6 | `no-cjk.spec.ts` 在 `waitReady` 後等 banner 登入連結可見再掃描 | `55c528b2` |
| S7 | Risks 的 soft navigation 項補一句：帶 `locale` 時強制加前綴，實際經 `/zh-TW/...` 307 到無前綴網址 | `ffb1fbc9` |
| S8 | `app/[locale]/metadata.test.ts` 第 97～98 行註解改正；兩行合併為一行，Stage 1 判定可接受，斷言未動 | `dab201dd` |
| 其他 | tasks 11.3 的 repeat-each 清單加入 `navbar-locale-switcher.spec.ts` 第 2 條（webkit／mobile-safari） | `ffb1fbc9` |
| 其他 | runbook L7 10.8：已封存 change 的紀錄，11.4 ② 已改為 `/en` 不含 noindex，不需處理 | — |

**審查結論**：Stage 1（sonnet）先退回一次（`ffb1fbc9` 把 11.5 的 `→` 刪掉了，`3eb71cc4` 補回），之後 APPROVED；Stage 2（opus）APPROVED；Final（opus）APPROVED，五項不擋的建議如下：

1. delta `dev-workflow` 第 45 行「版面」可改「版面與切換鈕導覽」，與 S4 用語一致。涉及 delta spec，**交 coordinator**，第 2 輪 S-1 採納。
2. Decision 15 的 repeat-each 清單未同步 11.3。**已採納**，與本紀錄同一個 commit。
3. 「既有測試檔變動清單」第 6 項的目標註解文字與 S8 後的實際註解不符。**已採納**，與本紀錄同一個 commit。
4. root `CLAUDE.md` 第 5 點「runbook 已歸檔」與結構圖 `docs/` 那行，在 runbook 實際歸檔前並不成立。**交 coordinator**，於 S1 歸檔時一併確認。
5. Open Questions 12 仍寫「交 coordinator」，且缺本紀錄與 11.1 的數字。本紀錄補上，Open Questions 12 已加「後續」一行；11.1 的各輪數字由 coordinator 記錄。

### 第 2 輪（2026-12-06）：CRITICAL 0／WARNING 0／SUGGESTION 1，全部處置

第 1 輪各項確認已落實，修正 commit 未引入新問題。

| 項目 | 處置 | commit |
|---|---|---|
| S-1 | delta `specs/dev-workflow/spec.md`「英文 E2E 以 i18n project 執行」末句改為「涉及 navbar 版面與切換鈕導覽（瀏覽器引擎相關）的中文頁情境放在 `tests/e2e/specs/`」，與 `nextjs-pickball/CLAUDE.md` S4 用語一致（即 Final 不擋建議 1）；coordinator 直接修改 | 本紀錄同一 commit |
| 裁定 | root `CLAUDE.md` 指向 `docs/i18n-runbook-l1-l9.md` 在 runbook 歸檔前懸空：可接受（Q7、Decision 16、tasks 9.2 明定寫歸檔後路徑；合併不 push）。S1 歸檔時確認檔案已搬、結構圖 `docs/` 說明列入此 runbook、`git grep` 路徑皆為 `docs/` | — |
