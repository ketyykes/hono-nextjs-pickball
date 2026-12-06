# Specification: i18n

## ADDED Requirements

### Requirement: 語系切換鈕的目標網址

語系切換鈕的目標網址 SHALL 由 `nextjs-pickball/i18n/locale-switch.ts` 的純函式計算：`switchTargetLocale(locale)` 回傳 `routing.locales` 中另一個語系；`localeSwitchHref(currentPath, target)` 收目前網址的「路徑＋查詢字串＋錨點」（可帶或不帶語系前綴），先以 `splitLocalePrefix` 去掉前綴，再依 `target` 加上前綴（預設語系不加、其他語系加 `/<locale>`，首頁為 `/<locale>` 而非 `/<locale>/`），查詢字串與錨點原樣保留。本模組 SHALL NOT 匯入 next-intl 或 React。

#### Scenario: 中文網址切換到英文

- **WHEN** 以 `en` 為目標，分別以 `/`、`/scoreboard?match=m1#top`、`/?x=1`、`/#levels`、`/english` 呼叫 `localeSwitchHref`
- **THEN** 依序回傳 `/en`、`/en/scoreboard?match=m1#top`、`/en?x=1`、`/en#levels`、`/en/english`
- **驗收**：`nextjs-pickball/i18n/locale-switch.test.ts`，it 名稱「中文網址切換到英文時加上 /en 前綴並保留查詢字串與錨點」

#### Scenario: 英文網址切換到中文

- **WHEN** 以 `zh-TW` 為目標，分別以 `/en`、`/en/matchmaker/players?x=1#a`、`/en?x=1#a`、`/en/no-such-page` 呼叫 `localeSwitchHref`
- **THEN** 依序回傳 `/`、`/matchmaker/players?x=1#a`、`/?x=1#a`、`/no-such-page`
- **驗收**：`nextjs-pickball/i18n/locale-switch.test.ts`，it 名稱「英文網址切換到中文時去掉 /en 前綴並保留查詢字串與錨點」

#### Scenario: 切換目標為另一個語系

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `switchTargetLocale`
- **THEN** 依序回傳 `en` 與 `zh-TW`
- **驗收**：`nextjs-pickball/i18n/locale-switch.test.ts`，it 名稱「切換目標為另一個語系」

### Requirement: 語系切換以整頁載入前往另一語系並保留資料

按下 navbar 的語系切換鈕 SHALL 以整頁載入（原生連結導覽，不經 client router）前往另一語系的同一路徑，保留查詢字串與錨點。初始渲染（含伺服器輸出、JavaScript 未載入或停用時）的 `href` MUST 已是另一語系的同一路徑（不含查詢字串與錨點）；切換鈕在 pointerdown、focus、keydown、滑鼠移入時 MUST 以 `window.location` 重新計算 `href`，讓滑鼠、觸控與鍵盤操作都帶上查詢字串與錨點。切換後 LocalStorage 與雲端資料 SHALL 與切換前相同（兩語系同 origin、同一支 API）。`/scoreboard` 錄影中或影片未存檔時，切換鈕 MUST 被既有離開保護（`useLeaveConfirm`）攔下，確認後才前往另一語系。

#### Scenario: 中文頁切換到英文版同一頁

- **GIVEN** 前後端 dev server 皆已啟動，已開啟 `/quiz?x=1#top`
- **WHEN** 點 navbar 的語系切換鈕（可及名稱「English」）
- **THEN** 網址的路徑、查詢字串、錨點依序為 `/en/quiz`、`?x=1`、`#top`；`<html lang>` 為 `en`
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-locale-switcher.spec.ts`，test 名稱「中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點」（E2E 驗收，合併前 gate）

#### Scenario: 英文頁切換到中文版同一頁

- **GIVEN** 前後端 dev server 皆已啟動，已開啟 `/en/matchmaker/players?x=1#a`
- **WHEN** 點語系切換鈕（可及名稱「繁體中文」）
- **THEN** 網址為 `/matchmaker/players?x=1#a`（不經 `/zh-TW` 前綴）；`<html lang>` 為 `zh-Hant`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「英文頁的語系切換鈕前往中文版同一路徑並保留查詢字串與錨點」（E2E 驗收，合併前 gate）

#### Scenario: 關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 分別開啟 `/quiz`、`/en/matchmaker/players?x=1`、`/en/no-such-page`
- **THEN** 切換鈕（`[data-locale-switcher]`）的 `href` 依序為 `/en/quiz`、`/matchmaker/players`、`/no-such-page`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑」（E2E 驗收，合併前 gate）

#### Scenario: 以鍵盤操作切換鈕也保留查詢字串與錨點

- **GIVEN** 前後端 dev server 皆已啟動，已開啟 `/en/matchmaker/players?x=1#a`
- **WHEN** 以 Tab 鍵逐一移動焦點到切換鈕後按 Enter
- **THEN** 網址為 `/matchmaker/players?x=1#a`；`<html lang>` 為 `zh-Hant`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「以鍵盤操作切換鈕也保留查詢字串與錨點」（E2E 驗收，合併前 gate）

#### Scenario: 從 404 頁切換語系

- **GIVEN** 已開啟 `/en/no-such-page`
- **WHEN** 點語系切換鈕；再於 `/no-such-page` 點語系切換鈕
- **THEN** 先到 `/no-such-page`，`<html lang>` 為 `zh-Hant`、h1 為「找不到這個頁面」；再回到 `/en/no-such-page`，h1 為英文 404 標題
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「從 404 頁切換語系後顯示另一語系的 404 頁」（E2E 驗收，合併前 gate）

#### Scenario: 切換語系後本機資料仍在

- **GIVEN** 訪客，以 `page.evaluate` 在 LocalStorage 只寫入一次名單（參賽者名稱為英文字母；SHALL NOT 用 `addInitScript`，它每次導覽都重寫，會掩蓋遺失）
- **WHEN** 開啟 `/matchmaker/players` 後點語系切換鈕，再切回中文
- **THEN** `/en/matchmaker/players` 與切回後的 `/matchmaker/players` 都列出同樣的參賽者；名單的 LocalStorage 值與切換前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「切換語系後本機資料仍在」（E2E 驗收，合併前 gate）

#### Scenario: 切換語系後雲端資料仍在

- **GIVEN** 以測試帳號登入，雲端名單有參賽者
- **WHEN** 開啟 `/matchmaker/players` 後點語系切換鈕
- **THEN** `/en/matchmaker/players` 列出同樣的參賽者，且雲端名單 API 回傳內容與切換前相同
- **驗收**：`nextjs-pickball/tests/e2e/user-data/locale-switch.spec.ts`，test 名稱「登入後切換語系雲端資料仍在」（E2E 驗收，合併前 gate）

#### Scenario: 錄影中切換語系先確認

- **GIVEN** 已開啟 `/en/scoreboard?x=1` 並開始錄影
- **WHEN** 點語系切換鈕，在離開確認框先按留下的按鈕，再點一次並按確認離開的按鈕（按鈕與對話框名稱以 `import en from "@/messages/en.json"` 取得，不寫死文案）
- **THEN** 按留下後網址仍為 `/en/scoreboard?x=1` 且錄影仍在進行；確認離開後網址為 `/scoreboard?x=1`（離開保護攔到的是操作時更新過、含查詢字串的 `href`），`<html lang>` 為 `zh-Hant`，頁面不是 404
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-locale-switch.spec.ts`，test 名稱「錄影中按語系切換鈕先確認，確認離開後前往另一語系」（E2E 驗收，合併前 gate）

#### Scenario: 離開確認後前往另一語系的連結以該語系導覽

- **GIVEN** 錄影有未存檔的成果；測試語系分別為 `zh-TW` 與 `en`
- **WHEN** 分別點 `href` 為 `/en/quiz` 與 `/quiz` 的連結，在離開確認框按「仍要離開」
- **THEN** router 的 `push` 依序收到 `("/quiz", { locale: "en" })` 與 `("/quiz", { locale: "zh-TW" })`
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.locale-switch.test.tsx`，it 名稱「錄影離開確認後前往另一語系的連結以該語系導覽」（regression guard）

### Requirement: 離開 404 頁的跨語系導覽整頁重新載入

`nextjs-pickball/components/layout/ReloadOnPathnameChange.tsx` SHALL 以 `next/navigation` 原始的 `usePathname`（含語系前綴）判斷網址是否改變，SHALL NOT 使用 `@/i18n/navigation` 的 `usePathname`：後者去掉語系前綴，`/en/x` 與 `/x` 會被視為相同，從 404 頁跨語系導覽時畫面會停在舊的 404。實際網址未改變時 SHALL NOT 重新載入。

#### Scenario: 只差語系前綴的網址改變也重新載入

- **GIVEN** 解除 `@/i18n/navigation` 的測試替身、測試語系為 `en`，原始 pathname 為 `/en/no-such-page`
- **WHEN** 原始 pathname 改為 `/no-such-page` 後重新渲染
- **THEN** `window.location.reload` 被呼叫一次
- **驗收**：`nextjs-pickball/components/layout/ReloadOnPathnameChange.locale.test.tsx`，it 名稱「去掉語系前綴後相同但實際網址不同的 pathname 改變也會整頁重新載入」

#### Scenario: 實際網址未改變時不重新載入

- **GIVEN** 同上，原始 pathname 為 `/en/no-such-page`
- **WHEN** 以相同 pathname 重新渲染
- **THEN** `window.location.reload` 未被呼叫
- **驗收**：`nextjs-pickball/components/layout/ReloadOnPathnameChange.locale.test.tsx`，it 名稱「實際網址未改變時不重新載入」

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

兩個語系的公開頁 SHALL 都可被搜尋引擎索引：`app/[locale]/layout.tsx` 的 `generateMetadata` SHALL NOT 輸出 `robots`；`/login`、`/health` 兩語系照常 noindex。layout MUST 以 `nextjs-pickball/i18n/seo.ts` 的 `openGraphFor(locale)` 輸出 `openGraph`：`zh-TW` 為 `{ locale: "zh_TW", alternateLocale: ["en_US"] }`，`en` 為 `{ locale: "en_US", alternateLocale: ["zh_TW"] }`；各頁 `generateMetadata` SHALL NOT 回傳 `openGraph`（淺層合併會整個蓋掉）。hreflang 由 next-intl 中間件的 `Link` 回應標頭提供，`routing` SHALL NOT 設 `alternateLinks: false`。

#### Scenario: Open Graph 語系對照

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `openGraphFor`
- **THEN** 依序回傳 `{ locale: "zh_TW", alternateLocale: ["en_US"] }` 與 `{ locale: "en_US", alternateLocale: ["zh_TW"] }`
- **驗收**：`nextjs-pickball/i18n/seo.test.ts`，it 名稱「中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系」與「英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系」

#### Scenario: 全站預設 metadata 不設 robots 並帶 Open Graph 語系

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `app/[locale]/layout.tsx` 的 `generateMetadata`
- **THEN** 兩者皆不含 `robots` 鍵；`openGraph` 等於 `openGraphFor(locale)`；`title`、`description`、`icons` 與變更前相同
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系」

#### Scenario: 各頁不覆蓋 Open Graph

- **WHEN** 以兩個語系呼叫 `app/[locale]/` 下每個匯出 `generateMetadata` 的頁面與 `not-found.tsx`
- **THEN** 回傳值皆不含 `openGraph` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「各頁 generateMetadata 不回傳 openGraph」（regression guard）

#### Scenario: 中間件回應帶 hreflang

- **WHEN** 以 `http://localhost:3005/en/quiz` 與 `http://localhost:3005/quiz` 呼叫 `nextjs-pickball/middleware.ts` 的預設匯出
- **THEN** 回應的 `link` 標頭含 `hreflang="zh-TW"`、`hreflang="en"`、`hreflang="x-default"` 三筆，分別指向 `/quiz`、`/en/quiz`、`/quiz`
- **驗收**：`nextjs-pickball/i18n/hreflang.test.ts`，it 名稱「中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭」（regression guard）

#### Scenario: 端到端的索引與語系宣告

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`、`/quiz`、`/tour`、`/scoreboard`、`/matchmaker` 與各自的 `/en` 版本；再開啟兩語系的 `/login`、`/health`
- **THEN** 前十頁皆回 200 且不存在含 `noindex` 的 `meta[name="robots"]`，`meta[property="og:locale"]` 依語系為 `zh_TW`／`en_US`；後四頁仍帶 `noindex`；`/`、`/en`、`/en/matchmaker` 的回應 `link` 標頭含三筆 hreflang
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶」「頁面依語系輸出 og:locale 與替代語系」「回應帶兩個語系與 x-default 的 hreflang Link 標頭」（E2E 驗收，合併前 gate）

### Requirement: 英文版各路由不含中日韓字元

`/en` 下每個路由在初始渲染完成後，`<body>` 的可見文字與可見元素的 `aria-label`、`title`、`placeholder`、`alt` SHALL NOT 含中日韓字元（`tests/cjk.ts` 的 `CJK_PATTERN`），`document.title` 亦同。檢查前只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`，header 與 navbar 仍在檢查範圍內；使用者資料以英文字母種入，因此不需排除。路由清單 MUST 涵蓋首頁、互動體驗、測驗、計分板（獨立與綁定場次）、對戰分配五個子頁（帶本機名單、回合與歷史）、登入、健康檢查與 404。

#### Scenario: 英文版每個路由不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動；訪客（`/api/session` 回啟用且未登入）；LocalStorage 種入英文名稱的名單、一輪未完成的回合與歷史
- **WHEN** 依序開啟路由清單中的每個 `/en` 網址並等待主要內容出現
- **THEN** 每個路由的可見文字、上述屬性與 `document.title` 皆不含中日韓字元；失敗訊息列出路由與命中的文字片段
- **驗收**：`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`，test 名稱「英文版 <路由> 的可見文字與可及名稱不含中日韓字元」（每個路由一條；E2E 驗收，合併前 gate）

### Requirement: 允許清單的最終狀態

雙語系批次完成後，`hardcoded-han-allowlist.ts` 的每一項 `removeIn` SHALL 為 `null`、`path` SHALL NOT 以 `/` 結尾（只剩逐檔項目），且項目恰為三類：`packages/pickball-core/src` 的 9 個逐檔項目、change `i18n-scoreboard`～`i18n-quiz` 各自定下的逐檔永久項目、`nextjs-pickball/i18n/locale-names.ts`。完整路徑清單由守門測試逐字列出；日後新增介面文字 MUST 進翻譯檔，SHALL NOT 新增允許項目。

#### Scenario: 允許清單只剩永久項目

- **WHEN** 讀取允許清單
- **THEN** 每一項 `removeIn` 皆為 `null`、`path` 皆不以 `/` 結尾；`path` 集合與測試內列出的最終清單完全相同（含 `nextjs-pickball/i18n/locale-names.ts`）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-final.test.ts`，it 名稱「允許清單只剩永久項目且與最終清單完全相同」

## MODIFIED Requirements

### Requirement: 寫死漢字的允許清單只減不增

允許清單為 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 匯出的陣列，每項為 `{ path, removeIn, reason }`：`path` 為 repo root 相對路徑（以 `/` 結尾為目錄前綴，否則為單一檔案）；`removeIn` 為負責移除的後續 change id，永久保留者為 `null`；`reason` 非空。初始清單為 change `i18n-routing-foundation` 開始時所有含漢字介面文字的路徑，該 change 已翻譯的三個檔 SHALL NOT 列入。清單 SHALL 只減不增，以涵蓋範圍判定：不得擴大或放寬；目錄項目換成其範圍內的逐檔項目屬於收窄，負責的 change 可在 design 寫明理由後設為永久。`packages/pickball-core/src` 下的項目 MUST 以單一檔案為單位。唯一例外為 change `i18n-launch` 新增的永久項目 `nextjs-pickball/i18n/locale-names.ts`（語系切換鈕上的語言名稱）。

#### Scenario: 允許清單沒有過期項目

- **WHEN** 檢查允許清單的每一項
- **THEN** 每一項都至少涵蓋一個仍含漢字介面文字的檔案；不涵蓋者列出並失敗
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的每一項都還涵蓋含漢字的原始碼」

#### Scenario: 路徑不重複且永久項目寫明理由

- **WHEN** 檢查允許清單
- **THEN** `path` 不重複；每項 `reason` 為非空字串；`removeIn` 為 `null` 或 `i18n-site-shell`、`core-error-codes`、`i18n-scoreboard`、`i18n-matchmaker-play`、`i18n-matchmaker-data`、`i18n-guide-tour`、`i18n-quiz`、`i18n-launch` 之一
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」

#### Scenario: 本 change 已翻譯的檔案不在清單內

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `nextjs-pickball/app/[locale]/layout.tsx`、`nextjs-pickball/app/[locale]/not-found.tsx`、`nextjs-pickball/app/[locale]/health/page.tsx`
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」（三個檔含漢字時即失敗）與 tasks.md 指令驗收 C13 的允許清單閱讀紀錄

#### Scenario: 核心套件的項目為逐檔永久項目

- **WHEN** 讀取允許清單中 `path` 以 `packages/pickball-core/src/` 開頭的項目
- **THEN** 沒有任何一項以 `/` 結尾；每項的 `removeIn` 皆為 `null`；項目恰為 `api/{import,history,players}.ts` 與 `matchmaker/{round,round-types,allocation,rating,transfer-types,labels}.ts` 共 9 個檔；整份清單沒有 `removeIn` 為 `core-error-codes` 的項目
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-core.test.ts`，it 名稱「核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目」

## REMOVED Requirements

### Requirement: 英文版上線前不進搜尋索引

**Reason**：這是 D3 在英文版翻譯期間的保險。L1～L8 已完成全站翻譯、本棒開放 navbar 入口，英文版正式上線，不再需要對搜尋引擎隱藏。由 ADDED「兩個語系的公開頁開放搜尋索引並宣告語系對應」取代。

**Migration**：刪除 `nextjs-pickball/i18n/seo.ts` 的 `robotsForLocale` 與 `LocaleRobots`，`app/[locale]/layout.tsx` 的 `generateMetadata` 不再輸出 `robots`；`i18n/seo.test.ts` 的兩條 robots 測試改為 Open Graph 測試；E2E「英文版頁面帶 noindex，中文版公開頁不帶」自 `tests/e2e/i18n/routing.spec.ts` 移除，改由 `tests/e2e/i18n/seo.spec.ts` 驗兩語系皆不帶。`/login`、`/health` 的頁面自有 noindex 不受影響。
