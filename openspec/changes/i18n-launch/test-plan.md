# Test Plan: i18n-launch

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest／Playwright 的 it／test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **E2E 只寫、只做 `playwright test --list` 載入檢查，不執行**；執行集中在合併前由 coordinator 跑的全瀏覽器 gate，標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
> 真紅燈只來自單元測試。若某列在實作前執行就綠燈，誠實改標 regression guard，**不得用 mutation check（改斷言看紅再改回）偽造紅燈**。
> 本棒在 L4～L8 合併封存後才 apply：標「§1 寫定」的數值（允許清單最終路徑、metadata 頁面清單、E2E 路由清單、按鈕文案 key）以 tasks §1 盤點結果為準。

單檔指令（`--run` 前不可加 `--`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
E2E 載入檢查：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`

## i18n

### Requirement: 語系切換鈕的目標網址

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文網址切換到英文時加上 /en 前綴並保留查詢字串與錨點 | 中文網址切換到英文 | `localeSwitchHref(x, "en")`：`/`→`/en`、`/scoreboard?match=m1#top`→`/en/scoreboard?match=m1#top`、`/?x=1`→`/en?x=1`、`/#levels`→`/en#levels`、`/english`→`/en/english` → 模組不存在即紅 | golden path：切換鈕與所有 E2E 的網址都以此為準 | unit |
| 英文網址切換到中文時去掉 /en 前綴並保留查詢字串與錨點 | 英文網址切換到中文 | `localeSwitchHref(x, "zh-TW")`：`/en`→`/`、`/en/matchmaker/players?x=1#a`→`/matchmaker/players?x=1#a`、`/en?x=1#a`→`/?x=1#a`、`/en/no-such-page`→`/no-such-page`；任何結果都不以 `/zh-TW` 開頭 → 紅 | edge case：首頁與只有查詢字串／錨點的邊界 | unit |
| 切換目標為另一個語系 | 切換目標為另一個語系 | `switchTargetLocale("zh-TW")`→`"en"`、`switchTargetLocale("en")`→`"zh-TW"` → 紅 | golden path | unit |

### Requirement: 語系切換以整頁載入前往另一語系並保留資料

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點 | 中文頁切換到英文版同一頁 | 開 `/quiz?x=1#top`，點名稱「English」的連結 → `pathname` `/en/quiz`、`search` `?x=1`、`hash` `#top`、`html[lang=en]`（`tests/e2e/specs/navbar-locale-switcher.spec.ts`） | E2E 驗收（合併前 gate） | e2e |
| 英文頁的語系切換鈕前往中文版同一路徑並保留查詢字串與錨點 | 英文頁切換到中文版同一頁 | 開 `/en/matchmaker/players?x=1#a`，點名稱「繁體中文」→ URL 為 `/matchmaker/players?x=1#a`、`html[lang=zh-Hant]`；過程中沒有任何回應的 URL 含 `/zh-TW`（`tests/e2e/i18n/locale-switcher.spec.ts`） | E2E 驗收（合併前 gate） | e2e |
| 關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑 | 關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑 | `test.use({ javaScriptEnabled: false })`（寫法照 `tests/e2e/i18n/sync.spec.ts`）；`/quiz`、`/en/matchmaker/players?x=1`、`/en/no-such-page` → `[data-locale-switcher]` 的 `href` 依序 `/en/quiz`、`/matchmaker/players`、`/no-such-page` | E2E 驗收（合併前 gate）：伺服器輸出的 `href` 至少保留路徑（Decision 4 ①） | e2e |
| 以鍵盤操作切換鈕也保留查詢字串與錨點 | 以鍵盤操作切換鈕也保留查詢字串與錨點 | 開 `/en/matchmaker/players?x=1#a`，逐次按 Tab（上限次數內，寫法照 `match-stage.spec.ts` 的 `tabUntilFocused`，不用 `locator.focus()`）直到切換鈕取得焦點 → 按 Enter → URL 為 `/matchmaker/players?x=1#a`、`lang=zh-Hant` | E2E 驗收（合併前 gate）：Decision 4 ② | e2e |
| 從 404 頁切換語系後顯示另一語系的 404 頁 | 從 404 頁切換語系 | `/en/no-such-page` → 切換 → `/no-such-page`、`lang=zh-Hant`、h1「找不到這個頁面」；再切換 → `/en/no-such-page`、h1 為 `en.json` 的 404 標題 | E2E 驗收（合併前 gate）：L1 交接的 404 跨語系情境 | e2e |
| 切換語系後本機資料仍在 | 切換語系後本機資料仍在 | `page.evaluate` 只種一次英文名稱名單（不可用 `addInitScript`）→ reload → 切到英文再切回 → 兩頁都列出同樣名稱；`localStorage` 名單值與切換前逐字相同 | E2E 驗收（合併前 gate） | e2e |
| 登入後切換語系雲端資料仍在 | 切換語系後雲端資料仍在 | `user-data` project：API 種雲端名單 → `/matchmaker/players` 等到 synced → 切換 → `/en/matchmaker/players` 列出同樣名稱、synced；`GET /api/matchmaker/players` 前後內容相同（`tests/e2e/user-data/locale-switch.spec.ts`） | E2E 驗收（合併前 gate） | e2e |
| 錄影中按語系切換鈕先確認，確認離開後前往另一語系 | 錄影中切換語系先確認 | `recording` project：`/en/scoreboard?x=1` 開始錄影 → 點切換鈕 → alertdialog 出現；按留下 → URL 仍 `/en/scoreboard?x=1`、錄影計時仍走；再點 → 確認離開 → `pathname` `/scoreboard`、`search` `?x=1`（離開保護攔到操作時更新過的 `href`，Decision 4 ③）、`lang=zh-Hant`、無兩語系 404 標題（文案以 `import en from "@/messages/en.json"` 取，key §1.2 ⑥ 寫定：對話框名稱 `en.recording.leave.title`、留下 `en.recording.leave.stay`、確認離開 `en.recording.leave.leave`；啟動錄影沿用 `i18n-leave.spec.ts` 的 `en.recording.entry.label`、`en.recording.panel.region`、`en.recording.panel.start`；`tests/e2e/recording/i18n-locale-switch.spec.ts`） | E2E 驗收（合併前 gate） | e2e |
| 錄影離開確認後前往另一語系的連結以該語系導覽 | 離開確認後前往另一語系的連結以該語系導覽 | 沿用 `Scoreboard.test.tsx` 的替身（`next/navigation` `useRouter`、錄影快照為保護狀態）；`setTestLocale("zh-TW")` 點 `<a href="/en/quiz">` → 確認 → `push` 收到 `("/quiz", { locale: "en" })`；`setTestLocale("en")` 點 `<a href="/quiz">` → `("/quiz", { locale: "zh-TW" })`（新檔 `components/scoreboard/Scoreboard.locale-switch.test.tsx`） | **regression guard**：L1 已實作此分支，加入即綠 | unit |

### Requirement: 離開 404 頁的跨語系導覽整頁重新載入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 去掉語系前綴後相同但實際網址不同的 pathname 改變也會整頁重新載入 | 只差語系前綴的網址改變也重新載入 | `vi.unmock("next-intl")`、`vi.unmock("@/i18n/navigation")`、`NextIntlClientProvider locale="en"`；`next/navigation` 替身 `usePathname` 先回 `/en/no-such-page`、rerender 改回 `/no-such-page`；`window.location.reload` 替換為 spy → 呼叫 1 次。改前真實 next-intl 去前綴後兩者相同 → 0 次，**真紅燈** | golden path：L1 交接 | unit |
| 實際網址未改變時不重新載入 | 實際網址未改變時不重新載入 | 同上設定，以相同 `/en/no-such-page` rerender → `reload` 0 次 | edge case（改前即綠，與上一列同檔，誠實標 regression guard） | unit |

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系 | Open Graph 語系對照 | `openGraphFor("zh-TW")` `toEqual({ locale: "zh_TW", alternateLocale: ["en_US"] })` → 函式不存在即紅（`i18n/seo.test.ts` 改寫） | golden path | unit |
| 英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系 | Open Graph 語系對照 | `openGraphFor("en")` `toEqual({ locale: "en_US", alternateLocale: ["zh_TW"] })` → 紅 | golden path | unit |
| 全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系 | 全站預設 metadata 不設 robots 並帶 Open Graph 語系 | `vi.mock("../site-document")` 隔離字型；兩語系呼叫 layout `generateMetadata` → `"robots" in m` 為 `false`、`m.openGraph` 等於 `openGraphFor(locale)`、`title`／`description` 為 `site.metaTitle`／`site.metaDescription`、`icons` 為 `{ icon: "/icon.svg" }` → 改前 `en` 帶 robots、無 openGraph，**真紅燈**（新檔 `app/[locale]/layout.metadata.test.ts`） | golden path：D3 保險移除的單元證據 | unit |
| 各頁 generateMetadata 不回傳 openGraph | 各頁不覆蓋 Open Graph | §1 寫定的頁面清單（propose 時為 login、scoreboard、tour、quiz、health、not-found）× 兩語系 → `"openGraph" in m` 皆為 `false` | **regression guard**：守淺層合併邊界 | unit |
| 中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭 | 中間件回應帶 hreflang | `// @vitest-environment node`；`middleware(new NextRequest("http://localhost:3005/en/quiz"))` 與 `/quiz` → `link` 標頭各含 `<http://localhost:3005/quiz>; rel="alternate"; hreflang="zh-TW"`、`<…/en/quiz>; …hreflang="en"`、`<…/quiz>; …hreflang="x-default"`（新檔 `i18n/hreflang.test.ts`） | **regression guard**：next-intl 預設行為 | unit |
| 兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶 | 端到端的索引與語系宣告 | 10 個公開頁先確認 200 再查 `meta[name="robots"][content*="noindex"]` 數量 0；`/login`、`/en/login`、`/health`、`/en/health` 的 robots 含 `noindex`（`tests/e2e/i18n/seo.spec.ts`） | E2E 驗收（合併前 gate） | e2e |
| 頁面依語系輸出 og:locale 與替代語系 | 端到端的索引與語系宣告 | 同 10 頁：`meta[property="og:locale"]` 中文 `zh_TW`、英文 `en_US`；`og:locale:alternate` 為另一個 | E2E 驗收（合併前 gate） | e2e |
| 回應帶兩個語系與 x-default 的 hreflang Link 標頭 | 端到端的索引與語系宣告 | `request.get("/")`、`/en`、`/en/matchmaker` → `link` 標頭含三筆 hreflang，網址依序對應中文、英文、中文 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 英文版各路由不含中日韓字元

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文版 <路由> 的可見文字與可及名稱不含中日韓字元 | 英文版每個路由不含中日韓字元 | 每個路由一條（§1 寫定清單；propose 時 13 條：`/en`、`/en/tour`、`/en/quiz`、`/en/scoreboard`、`/en/scoreboard?match=<id>`、`/en/matchmaker`、`/players`、`/history`、`/stats`、`/data`、`/en/login`、`/en/health`、`/en/no-such-page`）；訪客 session、ASCII 名稱種資料；只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`（裁定③的例外，header／navbar 仍逐路由檢查）後 `body.innerText`、可見元素的 `aria-label`／`title`／`placeholder`／`alt`、`document.title` 皆不符 `CJK_PATTERN`；失敗訊息列路由與命中片段（`tests/e2e/i18n/no-cjk.spec.ts`） | E2E 驗收（合併前 gate）：整批完成判準 1 | e2e |

### Requirement: 允許清單的最終狀態

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單只剩永久項目且與最終清單完全相同 | 允許清單只剩永久項目 | 每項 `removeIn === null`、`path` 不以 `/` 結尾；`path` 排序後 `toEqual(FINAL_PATHS)`（§1 寫定，含 `nextjs-pickball/i18n/locale-names.ts`）→ 清單尚無 `locale-names.ts`，**真紅燈**（新檔 `i18n/hardcoded-han-final.test.ts`） | golden path：整批完成判準 2，並堵住上層目錄漏洞 | unit |

### Requirement: 寫死漢字的允許清單只減不增（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單的每一項都還涵蓋含漢字的原始碼（既有，不改檔） | 允許清單沒有過期項目 | `locale-names.ts` 含「繁體中文」→ 綠 | regression guard | unit |
| 允許清單的路徑不重複且永久項目寫明理由（既有，不改檔） | 路徑不重複且永久項目寫明理由 | 新項目 `reason` 非空、`removeIn: null` → 綠 | regression guard | unit |
| 原始碼中寫死的漢字都在允許清單內（既有，不改檔） | 本 change 已翻譯的檔案不在清單內 | 加入切換鈕後，`LocaleSwitcher.tsx` 不含漢字、`locale-names.ts` 被涵蓋 → 綠；**先加 `locale-names.ts` 檔、後加允許項目時此 it 應轉紅**（核對用，不另計 TDD 循環）；另以 C13 讀清單確認三個 L1 檔不被涵蓋 | regression guard | unit |
| 核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目（既有，不改檔） | 核心套件的項目為逐檔永久項目 | 核心 9 項不變 → 綠 | regression guard | unit |

## site-navbar

### Requirement: navbar 語系切換鈕

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文語系的切換鈕指向英文版同一路徑且以英文書寫語言名稱 | 中文語系的切換鈕 | `setTestLocale("zh-TW")`、`next/navigation` 替身 `usePathname` 回 `/quiz` → `getByRole("link", { name: "English" })` 的 `href` `/en/quiz`、`hreflang` `en`、`lang` `en`、有 `data-locale-switcher`、無 `aria-current`；內含 1 個 `svg[aria-hidden="true"]`；名稱 span class 含 `sr-only`、`lg:not-sr-only` → 元件不存在即紅（新檔 `components/layout/LocaleSwitcher.test.tsx`） | golden path | unit |
| 英文語系的切換鈕指向中文版同一路徑且以繁體中文書寫語言名稱 | 英文語系的切換鈕 | `setTestLocale("en")`、`usePathname` 回 `/quiz` → 名稱「繁體中文」、`href` `/quiz`、`hreflang` `zh-TW`、`lang` `zh-Hant` → 紅 | golden path | unit |
| 操作切換鈕時以目前網址的查詢字串與錨點更新目標網址 | 操作時依目前網址更新目標網址 | `history.pushState` 到 `/scoreboard?match=m1#top`、`usePathname` 回 `/scoreboard` → 初始 `href` `/en/scoreboard`；`fireEvent.pointerDown` 後 `/en/scoreboard?match=m1#top`；重新渲染後分別以 `focus`、`keyDown` 觸發得到同值 → 紅 | edge case：Decision 4 的核心 | unit |
| 英文語系下操作切換鈕時以目前網址的查詢字串與錨點更新目標網址 | 操作時依目前網址更新目標網址 | `setTestLocale("en")`、`usePathname` 回 `/scoreboard`、`history.pushState` 到 `/en/scoreboard?match=m1#top` → 初始 `href` `/scoreboard`；`fireEvent.pointerDown` 後 `/scoreboard?match=m1#top`（守 operated 以 `usePathname` 而非 `window.location.pathname` 記錄換頁依據） | **regression guard**：Stage 2 審查補列，現行實作即綠 | unit |
| 換頁後不沿用前一頁操作時算出的目標網址 | 操作時依目前網址更新目標網址 | 中文語系；`/scoreboard?match=m1#top` 下 pointerDown 得 `/en/scoreboard?match=m1#top` → 替身改回 `/quiz`、`history.pushState` 到 `/quiz` 後 rerender → `href` `/en/quiz` | **regression guard**：Stage 2 審查補列，現行實作即綠 | unit |
| 切換鈕是原生連結且不攔截點擊 | 點擊交給瀏覽器整頁導覽 | `fireEvent.click(link)` 回傳 `true`（未 `preventDefault`）；`next/navigation` 替身 `useRouter` 的 `push`／`replace` 皆未被呼叫 → 紅（元件不存在） | edge case：Decision 3 | unit |
| 切換鈕共用導航項目的版面 class 且不帶 aria-current | 切換鈕共用導航項目的版面 | `solid` 為 `true`／`false` 各一次：class token 含 `inline-flex`、`shrink-0`、`items-center`、`whitespace-nowrap`、`NAV_ITEM_BASE.split(" ")` 全部與 `navItemTone(solid).split(" ")` 全部 → 紅 | golden path：與連結同一內距階梯 | unit |
| 語系切換鈕位於帳號入口之後且在導航連結區塊之外 | 切換鈕位於帳號入口之後 | 渲染 `SiteNavbar`（`useSession` 替身為 loading）→ `header > div` 的 `lastElementChild` 有 `data-locale-switcher`，其 `previousElementSibling` 為帳號入口根元素（`<nav>` 的下一個兄弟）；`<nav>` 內無 `[data-locale-switcher]`、連結數 5 → 紅（新檔 `components/layout/SiteNavbar.locale-switcher.test.tsx`） | golden path | unit |
| 語系切換鈕在各寬度完整落在視口內且導航列不溢出 | 中文頁各寬度皆放得下切換鈕 | 五個瀏覽器 project；`/` 在 8 個寬度：五連結、帳號入口、切換鈕 `toBeInViewport({ ratio: 1 })`；切換鈕右緣 ≤ 容器內容框右緣＋1；連結高度 ≤ 1280 下＋4；`scrollWidth <= clientWidth`（`tests/e2e/specs/navbar-locale-switcher.spec.ts`） | E2E 驗收（合併前 gate）：webkit 版面競態 | e2e |
| 英文 navbar 含語系切換鈕在各寬度皆單行且完整落在視口內 | 英文頁各寬度皆放得下切換鈕 | 同上，`/en`、`i18n` project；640、700 兩個寬度在改動前會失敗（既有溢出） | E2E 驗收（合併前 gate） | e2e |

### Requirement: 窄螢幕導航呈現（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 窄螢幕下 logo 與導航連結皆不換行（既有） | 窄螢幕下 logo 與導航連結皆不換行 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |
| 窄螢幕下四個導航連結全部可見（既有） | 窄螢幕下四個連結全部可見 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |
| 窄螢幕下對戰分配連結亦全部可見（既有） | 窄螢幕下對戰分配連結亦可見 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |
| 寬螢幕顯示 logo 文字，窄螢幕收合只留圖示（既有） | logo 文字依斷點收合 | 1280 可見、390 隱藏，不變 | E2E 驗收（合併前 gate，既有） | e2e |
| logo 文字在中文語系自 md、英文語系自 lg 起顯示 | logo 文字依斷點收合 | 中文：logo 內品牌 span class 含 `hidden`、`md:inline`，不含 `sm:inline`；`setTestLocale("en")`：含 `hidden`、`lg:inline`，不含 `sm:inline`、`md:inline` → 紅 | golden path：Decision 7 | unit |
| 窄螢幕下導航列內容不橫向溢出（既有） | 窄螢幕下不橫向溢出 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |
| 320px 下五個導航連結完整落在視口內（既有） | 320px 下五個導航連結完整落在視口內 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |
| 小於 375px 時隱藏 logo、375px 起恢復（既有） | 小於 375px 時隱藏 logo、375px 起恢復 | 不變（品牌名在 375 仍隱藏） | E2E 驗收（合併前 gate，既有） | e2e |
| 窄螢幕下導航連結內距與容器間距依斷點遞減（既有，改期望值） | 窄螢幕導航呈現：連結內距與容器間距依斷點遞減 | 五連結含 `px-1`、`max-[375px]:px-0.5`、`sm:px-3`，不含 `px-1.5`、`px-2`、`max-[375px]:px-1`；容器斷言不變 → 改期望值後 `NAV_ITEM_BASE` 未改，**真紅燈** | golden path | unit |
| 窄螢幕下導航連結之間不留間距 | 窄螢幕下導航連結之間不留間距 | `<nav>` class 含 `gap-0`、`sm:gap-1`，不含 `gap-0.5` → 紅 | golden path | unit |

### Requirement: 英文語系的 navbar 與帳號入口（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的 navbar 顯示英文品牌與五個英文連結（既有，改最後一個斷言） | 英文語系的 navbar 文案 | 複製 header、移除 `[data-locale-switcher]` 後 `textContent` 不含 CJK；其餘不變 → 配合改動（非 RED），與加入切換鈕同一 task | 配合改動 | unit |
| 中文語系的導航連結不套用英文專用的窄螢幕字級（既有） | 中文語系的連結不加英文專用的字級 | 不變 | regression guard | unit |
| 英文語系的登入連結與登出按鈕可及名稱為英文且 title 含使用者名稱（既有） | 英文語系的帳號入口 | 不變 | regression guard | unit |
| 英文語系的 navbar 與帳號入口為英文且不含中日韓字元（既有，改 innerText 斷言） | 英文 navbar 端到端 | 排除切換鈕後 `banner.innerText` 不含 CJK | E2E 驗收（合併前 gate） | e2e |
| 英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內（既有） | 英文 navbar 在窄螢幕不換行也不切出視口 | 不變 | E2E 驗收（合併前 gate，既有） | e2e |

## dev-workflow

### Requirement: 部署前檢查清單涵蓋英文版

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| C7 README 檢查清單 | 檢查清單寫明兩個語系的確認 | 指令驗收：`grep` 第 7 步含「`/`、`/en` 皆 200」、第 8 步含 `Populating Workers static assets...` 與正式站 `/`、`/en` 200；編號步驟仍為 8 | 設定層（非 RED） | integration |

### Requirement: 多語系的開發慣例記載於 CLAUDE.md

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| C8 CLAUDE.md 多語系慣例 | CLAUDE.md 記載上線後的多語系慣例 | 指令驗收：root `CLAUDE.md` 有「新增使用者可見文案」標題與五點（術語表位置寫 `docs/i18n-runbook-l1-l9.md`）、結構圖含三路徑；`nextjs-pickball/CLAUDE.md` 對 `/en` 不再出現「上線前」「noindex」，含切換鈕、允許清單最終狀態、`ReloadOnPathnameChange` 例外、`openGraph` 規則 | 設定層（非 RED） | integration |

### Requirement: 站內導覽 API 一律經 @/i18n/navigation（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| C12 lint 擋下 next/link | 直接匯入 next/link 會被 lint 擋下 | `eslint --stdin --stdin-filename components/Probe.tsx` 餵 `import Link from "next/link";` → 1 個 `no-restricted-imports`；改 `notFound` → 0 | 設定層（regression guard） | integration |
| C3 產品原始碼只有一處原始 usePathname | 產品原始碼沒有直接匯入 | `grep` 非測試檔：唯一命中 `components/layout/ReloadOnPathnameChange.tsx`，上一行為帶理由的 `eslint-disable-next-line no-restricted-imports`；C2 lint 0 error | 設定層 | integration |

### Requirement: 英文 E2E 以 i18n project 執行（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| C4 playwright 清單 | 英文 spec 只在 i18n project 執行 | `playwright test --list`：`tests/e2e/i18n/` 只在 `[i18n]`；相對 §1.1 基線，五個瀏覽器各多 `navbar-locale-switcher.spec.ts` 的條數、recording 多 1、user-data 多 1、i18n 多出新三檔的條數減去刪除的 1 條 | 設定層 | integration |
| C5 playwright 設定不變 | 既有 project 設定不變 | `git diff main -- nextjs-pickball/playwright.config.ts` 為空 | 設定層 | integration |

---

## 指令驗收（tasks §10，非 RED）

| 編號 | 檢查 | 預期 |
|---|---|---|
| C1 | `pnpm --dir <repo> -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` | 皆 exit 0 |
| C2 | `pnpm --dir <repo>/nextjs-pickball lint`（雙鎖） | 0 errors；warnings ≤ §1.1 基線 |
| C3 | 見上 | 唯一命中 `ReloadOnPathnameChange.tsx` |
| C4 | 見上 | 條數如上 |
| C5 | 見上 | 無差異 |
| C6 | `git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 中的**既有**檔 | 恰為 design「既有測試檔變動清單」的 7 檔（第 7 項 Q6 已核可），各檔 diff 只在授權處 |
| C7 | 見上 | README 兩步已更新 |
| C8 | 見上 | 兩份 CLAUDE.md 已更新 |
| C9 | `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；前端檔數＝§1.1 基線＋8 個新檔 |
| C10 | 停 dev server、清 `.next` 後 `pnpm --dir <repo> build`（雙鎖） | 前端路由表與 §1.1 基線相同（`/[locale]` 等兩語系 ●，不新增 ƒ）；後端 dry-run 成功 |
| C11 | `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| C12 | 見上 | 如上 |
| C13 | 讀 `hardcoded-han-allowlist.ts` | 沒有項目涵蓋 `app/[locale]/layout.tsx`、`not-found.tsx`、`health/page.tsx`、`components/layout/LocaleSwitcher.tsx`；清單與 `FINAL_PATHS` 一致 |
| C14 | `DO_NOT_TRACK=1 openspec validate i18n-launch --strict` | 通過 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致；指令驗收以 C 編號為名）
