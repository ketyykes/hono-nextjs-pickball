# Test Plan: i18n-site-shell

> **RED-phase 承諾書**。只寫「先寫哪些測試、斷言什麼、為什麼先寫」，不寫實作邏輯。
>
> Tier：`unit`（前端 Vitest＋happy-dom）；`e2e`（Playwright `i18n` project，Desktop Chrome）。
>
> **it／test 名稱 MUST 與 delta spec 的「驗收」錨點逐字一致。**
>
> **新模組的 RED**：同一個新測試檔的所有 it 在同一個 RED commit 寫完；匯入尚不存在的模組或匯出時以「無法解析 import／匯出不存在」紅燈（真紅；以 `git show <RED>^:<模組路徑>` 不存在佐證）。RED 是型別錯誤，主 repo 的 Stop hook 會擋：RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
>
> **英文渲染的 RED**：`setTestLocale("en")` 後元件仍輸出寫死的中文，斷言英文文案失敗（真紅，貼出 vitest 的期望／實際摘要）。
>
> **允許清單的 RED**：每組先刪除該組負責的 `removeIn: "i18n-site-shell"` 項目 → `i18n/hardcodedHan.test.ts` 的「原始碼中寫死的漢字都在允許清單內」紅（列出漢字所在檔案與行）；搬完字串 → 綠。刪項目與搬字串 MUST 在同一組任務內完成：只搬字串不刪項目會讓「允許清單的每一項都還涵蓋含漢字的原始碼」轉紅。
>
> **E2E 驗收（合併前 gate）**：本檔所有 `e2e` 列在實作期間**只**以 `tsc` 與 `playwright test --list` 確認可被收集、名稱正確；**實作期間不執行 `playwright test`**。實際執行在合併前 gate 由協調者統一跑（tasks §8）。因此 E2E 沒有實作前的紅燈證據，誠實標註為「gate 驗收」，不偽造紅燈。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」列出的 16 項（coordinator 2026-12-05 核可；第 16 項 apply 期追加）（3 個 metadata 測試改取值方式、10 個只改 import 來源、`tests/setup.ts`、`tests/i18n-mock.ts`、`LoginForm.locale.test.tsx` 一行按鈕查詢）。其他既有測試檔 0 行變動。
>
> **regression guard（加入即綠，誠實標註，不偽造紅燈）**：
> - `sync-status 只以型別匯入翻譯檔且不匯入 next-intl`：變更前的 `sync-status.ts` 本來就不匯入兩者，加入即綠；守的是 GREEN 不得以「匯入翻譯檔取字串」走捷徑
> - `中文語系的導航連結不套用英文專用的窄螢幕字級`：變更前沒有任何英文 class，加入即綠；守的是中文 class 0 變動
> - `公開內容頁的 generateMetadata 不設定 robots`：與「各頁 generateMetadata…」同檔同 commit，`generateMetadata` 不存在時同樣紅（匯出不存在），但它守的是「不得回傳 `robots` key」這個邊界，記為 guard 性質
> - 只改 import 來源的 10 個既有測試檔（`sync-status.test.ts` 等，見 design 清單）：import 改向與 `tests/zh-text/sync-status.ts` 同在 tasks 6.4 的 GREEN commit，前後皆綠
> - 既有中文行為的全部單元測試與 E2E（五個瀏覽器 project 各 173 條、`user-data` 49、`recording` 9、`i18n` 既有 17）：不改（或只改 import 來源），作為回歸
>
> **既有守衛**：`hooks/hooksInventory.test.ts` 不受影響（本 change 不新增 `hooks/use*.ts`）；`messages/messages.test.ts` 的 parity、camelCase、ICU 參數一致等既有 it 守住兩份翻譯檔，中文先加 key 而英文未加時會紅。

## dev-workflow

### Requirement: server 端翻譯 API 的測試替身

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `server 替身的 getTranslations 依指定語系回傳翻譯`（`tests/i18n-server-mock.test.ts`） | server 替身依語系回傳翻譯 | `getTranslations({ locale: "en", namespace: "notFound" })` 的 `t("title")` ＝ `en.json` 的 `notFound.title`；`getTranslations("notFound")` 的 `t("title")` ＝ `zh-TW.json` 的值 | 所有 metadata 測試的前提；真紅（`next-intl/server` 未被 mock，測試環境的真實 `getTranslations` 無 request config 可用） | unit |
| `server 替身的 getLocale 回傳目前的測試語系`（同檔） | server 替身依語系回傳翻譯 | `setTestLocale("en")` 後 `await getLocale()` ＝ `"en"` | not-found 的備案寫法依賴它；真紅（同上） | unit |

### Requirement: 翻譯替身遇缺少的翻譯即失敗

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `替身的翻譯函式在缺少 key 或 ICU 參數時丟出錯誤`（`tests/i18n-server-mock.test.ts`） | 缺少 key 或參數時丟錯 | `useTranslations("notFound")` 的 `t("noSuchKey")` 丟錯；`getTranslations("health")` 的 `t("service")`（不傳 `service`）丟錯；`t.has("title")` 為 `true`、`t.has("noSuchKey")` 為 `false` 且不丟錯 | 英文斷言大量出現前必須先有；真紅（L1 替身缺 key 時回傳 key 路徑、不丟錯） | unit |

### Requirement: 既有測試的中文比對來源

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `local、synced、saving 不顯示提示，其餘狀態各有固定文案`（`lib/sync/sync-status.test.ts`，既有，只改 import 來源） | 中文對照常數與搬移前逐字相同 | 斷言不變：八種狀態的中文文案逐字相同 | 守「`zh-TW.json` 的值＝搬移前字面值」；regression guard（import 改向與 `tests/zh-text/sync-status.ts` 建立在同一個 GREEN commit，前後皆綠，不宣稱紅燈） | unit |
| `unavailable 取代內容，按鈕與本機提示文案為固定值`（同檔，既有） | 中文對照常數與搬移前逐字相同 | 斷言不變 | 同上（regression guard） | unit |
| 指令驗收 C12 | 產品程式碼不匯入中文對照檔 | 見 C12 | 邊界檢查 | unit |

## i18n

### Requirement: 各頁 metadata 依語系產生

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `依語系回傳 namespace 的 metaTitle 與 metaDescription`（`i18n/page-metadata.test.ts`） | helper 依語系取標題與描述 | `pageMetadata("en", "scoreboard")` → `{ title: "Scoreboard \| Pickleball Guide", description: <en scoreboard.metaDescription> }`，`Object.keys` 恰為 `["title", "description"]` | golden path；真紅（模組不存在） | unit |
| `namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入`（同檔） | helper 依語系取標題與描述 | `pageMetadata("zh-TW", "login", { robots: { index: false, follow: false } })` → `title` 為「登入 \| 匹克球指南」、`robots` 原樣、`"description" in result` 為 `false` | 淺層合併的邊界（`undefined` 會蓋掉 layout）；真紅（同上） | unit |
| `各頁 generateMetadata 在中文語系回傳原有的標題與描述`（`app/[locale]/metadata.test.ts`） | 各頁 generateMetadata 依語系回傳 | `login`、`scoreboard`、`tour`、`quiz`、`health`、`not-found` 以 `{ locale: "zh-TW" }` 呼叫 → `title`／`description` 逐字等於變更前字面值（測試內寫死中文期望值） | 中文零差異的證據；真紅（`generateMetadata` 不存在） | unit |
| `各頁 generateMetadata 在英文語系回傳英文標題與描述`（同檔） | 各頁 generateMetadata 依語系回傳 | 以 `{ locale: "en" }` 呼叫 → 六頁 `title` 依序為 spec 列出的英文值，`title`／`description` 不符合 `CJK_PATTERN` | golden path；真紅 | unit |
| `公開內容頁的 generateMetadata 不設定 robots`（同檔） | 各頁 generateMetadata 依語系回傳 | `scoreboard`、`tour`、`quiz` 兩語系的回傳值 `"robots" in result` 為 `false`；`login`、`health` 的 `robots.index` 為 `false` | 邊界（見檔頭 guard 說明）；真紅 | unit |
| `英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文`（`tests/e2e/i18n/metadata.spec.ts`） | 英文各頁的文件標題 | `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health` 的 `<title>` ＝ `en.json` 對應 `metaTitle` 且無 CJK；有 description 者 `meta[name="description"]` 亦同；中文五頁 `<title>` 等於變更前字面值 | 整合驗證；E2E 驗收（合併前 gate） | e2e |

### Requirement: 非 React 模組以翻譯 key 回傳使用者文案

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null`（`lib/sync/sync-status.keys.test.ts`） | 同步狀態回傳 key 而非文案 | 八個狀態 → `null`×3 與 `loading`、`retrying`、`conflict`、`loadFailed`、`rejected`；每個非 null key 在 `zhTW.sync` 與 `en.sync` 都存在 | 範式的第一個案例；真紅（函式不存在） | unit |
| `sync-status 只以型別匯入翻譯檔且不匯入 next-intl`（同檔） | 非 React 模組不匯入 next-intl 與翻譯檔的值 | 以 TypeScript AST 檢查 `lib/sync/sync-status.ts` 的 import／`export … from`／動態 import 的模組路徑：不得為 `next-intl…`；指向 `messages/` 者必須是 `import type`（Final Review 後由逐行比對改為 AST，verify 第 1 輪 S1 同步） | regression guard（變更前即成立） | unit |
| `原始碼中寫死的漢字都在允許清單內`（`i18n/hardcodedHan.test.ts`，既有、0 行變動） | 同步模組不在寫死漢字的允許清單內 | 刪除 6 項後紅、搬完字串後綠；`lib/sync/` 無項目 | 允許清單的 RED／GREEN 機制 | unit |

### Requirement: client 元件只收到所需的 namespace

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `只保留指定的 namespace，未列出的不會出現在結果`、`未指定任何 namespace 時回傳空物件`（`i18n/pick-messages.test.ts`，既有） | pickMessages 只保留指定的 namespace | 不變 | regression guard | unit |
| `client namespace 登記表列出的 namespace 都存在於翻譯檔`（`messages/messages.test.ts`，既有） | 登記表的 namespace 都存在 | 不變；`CLIENT_NAMESPACES` 先加 namespace、翻譯檔未加時紅 | 既有機制即為本棒新範圍的紅燈來源 | unit |
| `頁面 HTML 不含其他路由的翻譯文案`（`tests/e2e/i18n/routing.spec.ts`，既有） | 頁面 HTML 不含其他路由的翻譯 | 不變 | regression guard | e2e |
| `首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案`（`tests/e2e/i18n/namespaces.spec.ts`） | 首頁不含登入頁與同步提示的翻譯 | `request.get("/")`、`("/en")` 的 HTML 不含 `login.googleSignIn`、`sync.loading` 兩語系的值；`/en/login` 的 HTML 含「Sign in with Google」 | 守 `sync` 不進 `shell`；E2E 驗收（合併前 gate） | e2e |

### Requirement: 預產頁在 workerd 下由靜態資源快取回應

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `預產頁使用 Workers 靜態資源快取並啟用快取攔截`（`open-next.config.test.ts`，新檔） | OpenNext 設定使用靜態資源快取 | 預設匯出的 `default.override.incrementalCache` 與 `middleware.override.incrementalCache` 皆為函式，解析出的實作 `name` 為 `cf-static-assets-incremental-cache`；`dangerous.enableCacheInterception` 為 `true` | 真紅（修改前 incrementalCache 為 `"dummy"`、攔截為 `false`）；設定屬例外層，守的是設定不被誤刪 | unit |
| C15（指令驗收） | preview 下預產頁回 200、未知網址回完整 404 | 見下方「指令驗收」C15 | 行為只有 workerd preview 驗得到；dev server 與 E2E 抓不到 | integration |

## site-navbar

### Requirement: 英文語系的 navbar 與帳號入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的 navbar 顯示英文品牌與五個英文連結`（`components/layout/SiteNavbar.en.test.tsx`） | 英文語系的 navbar 文案 | `setTestLocale("en")`、pathname `/` → `getAllByRole("link")` 中導航連結名稱依序為 Home／Tour／Scoreboard／Quiz／Matchmaker；logo 文字「Pickleball Guide」；五個連結 class 含 `max-sm:text-xs`、`max-sm:tracking-tight`；header `textContent` 無 CJK | golden path；真紅（寫死中文） | unit |
| `中文語系的導航連結不套用英文專用的窄螢幕字級`（同檔） | 中文語系的連結不加英文專用的字級 | 預設語系 → 五個連結 class 不含上述兩個 class | regression guard | unit |
| `英文語系的登入連結與登出按鈕可及名稱為英文且 title 含使用者名稱`（`components/layout/AccountEntry.en.test.tsx`） | 英文語系的帳號入口 | 未登入 → link「Sign in」、`href` 為 `/login`（替身不補前綴）；已登入（`name` 為 Tester）→ button「Sign out」、`title` 為「Signed in as Tester」 | golden path；真紅 | unit |
| `英文語系的 navbar 與帳號入口為英文且不含中日韓字元`（`tests/e2e/i18n/navbar.spec.ts`） | 英文 navbar 端到端 | `page.route` 攔 `/api/session`；`/en`、`/en/matchmaker` 的 banner 連結名稱與 href（`/en`、`/en/tour`…）；未登入「Sign in」、已登入「Sign out」；banner `innerText` 無 CJK | 整合驗證；E2E 驗收（合併前 gate） | e2e |
| `英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內`（同檔） | 英文 navbar 在窄螢幕不換行也不切出視口 | 三種寬度下五個連結與入口 `toBeInViewport({ ratio: 1 })`；連結高度 ≤ 1280px 寬時＋4px | design 的字寬估算只能由實測判定；E2E 驗收（合併前 gate） | e2e |

## auth

### Requirement: 英文語系的登入頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的登入表單欄位與按鈕為英文`（`components/auth/LoginForm.en.test.tsx`） | 英文語系的登入表單 | `signInMethods` 兩者皆啟用 → button「Sign in with Google」「Sign in」、label「Email」「Password」；`container.textContent` 無 CJK | golden path；真紅 | unit |
| `英文語系的錯誤訊息為英文`（同檔） | 英文語系的錯誤與狀態訊息 | `invalid-credentials`／`unavailable`／`failed`／Google `{ ok: false }` → `role="alert"` 依序為 spec 的四句英文 | 四個錯誤常數的搬移；真紅 | unit |
| `英文語系的未開放與已登入狀態為英文`（同檔） | 英文語系的錯誤與狀態訊息 | `authEnabled: false` → 「Sign-in is not available in this environment」；已登入 Tester → 「Signed in as Tester」、link「Back to home」、button「Sign out」 | ICU 參數 `{name}` 與共用 `account` 的驗證；真紅 | unit |
| `英文登入頁的標題、表單與按鈕為英文且不含中日韓字元`（`tests/e2e/i18n/login.spec.ts`） | 英文登入頁端到端 | `page.route` 回啟用、未登入、兩種方式皆開；`/en/login` 的 `lang="en"`、`<title>` 為「Sign In \| Pickleball Guide」、main 有 Google 按鈕與 Email 欄位、main `innerText` 無 CJK | 巢狀 provider 實際送出 `login`、`account` 的證據；E2E 驗收（合併前 gate） | e2e |

### Requirement: 本機測試帳號登入頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `/login 匯出 metadata 且 robots.index 為 false`（`app/[locale]/login/page.test.ts`，既有，改取值方式） | 登入頁不進搜尋索引 | `await generateMetadata({ params: Promise.resolve({ locale: "zh-TW" }) })` 的 `robots` 含 `index: false`、`title` 為非空字串（斷言不變） | 改取值後在 `generateMetadata` 實作前紅（匯出不存在） | unit |
| `components/auth/LoginForm.test.tsx` 全部既有 it | 其餘既有 Scenario（載入中、未啟用、已登入、登出、送出、錯誤、disabled、Google 各情境） | 不變（預設測試語系 `zh-TW`，中文值逐字不變） | regression guard；中文零差異的證據 | unit |
| `tests/e2e/specs/auth-session.spec.ts` 全部既有 test | 以測試帳號經由登入頁登入、錯誤密碼、重整、登出、窄螢幕、登入方式與後端一致 | 不變 | regression guard（gate 執行） | e2e |

## user-data-sync

### Requirement: 英文語系的同步提示與本機備援提示

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `英文語系的同步提示與先用這台裝置的資料按鈕為英文`（`components/sync/SyncStatusNotice.en.test.tsx`） | 英文語系的同步提示與按鈕 | `loading`／`pending`／`unavailable` → `role="status"` 依序為「Loading cloud data…」「Loading data…」「Couldn't load cloud data. Please refresh the page.」；`unavailable` 有 button「Use data on this device for now」 | golden path；真紅 | unit |
| `英文語系的本機備援提示為英文`（`components/sync/LocalFallbackBanner.en.test.tsx`） | 英文語系的本機備援提示 | 本機備援快照 → `role="status"` 文字 ＝ `en.localFallback.notice`、無 CJK | golden path；真紅 | unit |
| `英文語系在 JavaScript 載入前的等待中提示為英文`（`tests/e2e/i18n/sync.spec.ts`） | 英文語系在 JavaScript 載入前的等待中提示 | `javaScriptEnabled: false`；`/en/matchmaker`、`/en/scoreboard` 有 `[data-sync-status="pending"]` 且可見「Loading data…」 | 證明 matchmaker layout 與 scoreboard page 的巢狀 provider 在 SSR 就送出 `sync`；E2E 驗收（合併前 gate） | e2e |
| `英文語系在 session 無法確認時的提示、按鈕與本機備援提示為英文`（同檔） | 英文語系在 session 無法確認時的提示與本機備援 | `addInitScript` 寫上次登入提示、`/api/session` 回 500；`/en/matchmaker/players` 的 unavailable 文案為英文；按下「Use data on this device for now」後可見 `en.localFallback.notice` | 外殼 `localFallback` 與頁面 `sync` 兩個 provider 同時生效；E2E 驗收（合併前 gate） | e2e |

### Requirement: 同步狀態與提示

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `local、synced、saving 不顯示提示，其餘狀態各有固定文案`（`lib/sync/sync-status.test.ts`，既有，只改 import 來源） | 只有需要使用者注意的狀態才有文案 | 不變 | regression guard（見 dev-workflow） | unit |
| 該 Requirement 其餘既有 Scenario 的驗收（含「訪客的計分板不渲染同步元素」） | 訪客的計分板不渲染同步元素 | 不變 | regression guard | unit |

### Requirement: 資料來源確定前的等待中畫面

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `pending、loading、load-failed 取代內容，pending 的文案為正在載入資料`（`lib/sync/sync-status.test.ts`，既有，只改 import 來源） | pending 與 loading、load-failed 同樣取代內容且有獨立文案 | 不變 | regression guard | unit |
| 該 Requirement 其餘既有 Scenario 的驗收 it（`SyncStatusNotice.test.tsx`、`HistoryModeSwitch.test.tsx`、`JsonBackupSection.test.tsx`、`HistoryCsvSection.test.tsx`、`RosterCsvImportSection.test.tsx` 等只改 import 來源；hooks 測試 0 變動） | 同步提示在等待中顯示正在載入資料；等待中各選擇器、各頁、各區塊；本機讀入前為等待中 | 不變 | regression guard；中文零差異的證據 | unit |
| 該 Requirement 既有 E2E（`tests/e2e/specs/data-pending.spec.ts` 只改 import 來源、其餘 0 變動） | JavaScript 載入前各頁只顯示等待中提示；訪客／已登入者重新整理各情境 | 不變 | regression guard（gate 執行） | e2e |

### Requirement: session 無法確認時的阻擋畫面與本機備援

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `unavailable 取代內容，按鈕與本機提示文案為固定值`（`lib/sync/sync-status.test.ts`，既有，只改 import 來源） | 無法確認的顯示狀態取代內容且新文案為固定值 | 不變 | regression guard | unit |
| 該 Requirement 其餘既有 Scenario 的驗收 it（`SyncStatusNotice.test.tsx`、`LocalFallbackBanner.test.tsx`、四個 matchmaker 區塊測試與 `app/[locale]/matchmaker/page.test.tsx` 只改 import 來源；hooks 測試 0 變動） | 同步提示在無法確認時顯示載入失敗文案與按鈕；各選擇器、各區塊、對戰頁；本機提示只在本機備援時出現 | 不變 | regression guard | unit |
| 該 Requirement 既有 E2E（`data-pending.spec.ts` 兩條 session 失敗情境、`tests/e2e/user-data/roster-sync.spec.ts` 只改 import 來源） | 有上次登入提示而 session 請求失敗／網路中斷 | 不變 | regression guard（gate 執行） | e2e |

## api-connectivity

### Requirement: `/health` 為內部診斷路由

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `/health 匯出 metadata 且 robots.index 為 false`、`/health metadata 具備可辨識的 title`（`app/[locale]/health/page.test.ts`，既有，改取值方式） | 匯出 noindex metadata | 改呼叫 `generateMetadata`（zh-TW）；斷言不變 | 改取值後在實作前紅（匯出不存在） | unit |
| `/health 維持 dynamic = force-dynamic（不得於 build 期預渲染）`（同檔，既有、0 變動） | 不於 build 期預渲染 | 不變 | regression guard | unit |
| `tests/e2e/specs/api-health.spec.ts`（既有） | 端到端通路可用 | 不變 | regression guard（gate 執行） | e2e |

## site-not-found

### Requirement: 全站未匹配路由顯示中文 404 頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `404 頁匯出中文 metadata 標題`（`app/[locale]/not-found.test.tsx`，既有，改取值方式） | 404 頁匯出中文 metadata 標題 | `await generateMetadata({ params: Promise.resolve({ locale: "zh-TW" }) })` 的 `title` 為「找不到頁面 \| 匹克球指南」（斷言值不變） | 改取值後在實作前紅（匯出不存在） | unit |
| `404 頁顯示中文標題、說明與回首頁、前往對戰分配兩個連結`（同檔，既有、0 變動） | 404 頁顯示中文標題、說明與兩個導回連結 | 不變 | regression guard | unit |
| `tests/e2e/specs/site-not-found.spec.ts` 與 `tests/e2e/i18n/routing.spec.ts` 的既有 404 test | 造訪不存在的路徑回應 404；中文未知路徑的 SSR HTML 完整；非法語系網址回應完整 404；從 404 頁點擊回首頁；直接開啟或站內導覽進入 404 頁 | 不變 | regression guard（gate 執行） | e2e |
| `app、components、data、lib、hooks 的介面文字不含 emoji 或 emoji 類符號`、`messages 的中英文案不含 emoji 或 emoji 類符號`（`app/emojiFree.test.ts`，既有） | 404 頁文案不含 emoji | 不變（新增的翻譯值同樣受檢） | regression guard | unit |

### Requirement: 英文語系的 404 頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 既有 `app/[locale]/not-found.en.test.tsx` | 英文語系的 404 元件以英文呈現 | 不變 | regression guard | unit |
| 既有 `tests/e2e/i18n/routing.spec.ts` 的英文 404 test | 英文未知路徑的 SSR HTML 完整；英文 404 頁的導回連結保留語系 | 不變；navbar 變英文不影響其斷言（斷言限定在 `main` 與 `<title>`） | regression guard（gate 執行） | e2e |

## quiz

### Requirement: `/quiz` 之 metadata

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `各頁 generateMetadata 在中文語系回傳原有的標題與描述`、`公開內容頁的 generateMetadata 不設定 robots`（`app/[locale]/metadata.test.ts`） | `/quiz` 匯出 metadata 且開放索引 | quiz 的 zh-TW `title`／`description` 逐字等於原值；回傳值無 `robots` key | 原 Scenario 無單元驗收，本棒補上；真紅 | unit |

## scoreboard

### Requirement: `/scoreboard` 之 metadata

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `各頁 generateMetadata 在中文語系回傳原有的標題與描述`、`公開內容頁的 generateMetadata 不設定 robots`（`app/[locale]/metadata.test.ts`） | `/scoreboard` 匯出 metadata 且開放索引 | scoreboard 的 zh-TW `title`／`description` 逐字等於原值；回傳值無 `robots` key | 同上 | unit |

---

## 指令驗收

| 編號 | 指令與期望 |
|------|-----------|
| C1 | 三段 typecheck：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./hono-pickball typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball --filter ./packages/pickball-core typecheck` 皆 exit 0 |
| C2 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（雙鎖）0 errors、warning 數不多於基線（3） |
| C3 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（雙鎖）三組皆綠；前端檔數＝基線＋9（`tests/i18n-server-mock.test.ts`、`i18n/page-metadata.test.ts`、`app/[locale]/metadata.test.ts`、`lib/sync/sync-status.keys.test.ts`、`SiteNavbar.en`、`AccountEntry.en`、`LoginForm.en`、`SyncStatusNotice.en`、`LocalFallbackBanner.en`）、測試數＝基線＋18（server-mock 3、page-metadata 2、metadata 3、sync-status.keys 2、SiteNavbar.en 2、AccountEntry.en 1、LoginForm.en 3、SyncStatusNotice.en 1、LocalFallbackBanner.en 1；實際數字記入 tasks，與本表不符時說明差異）；後端與核心＝基線。tasks §9 追加 `open-next.config.test.ts`（1 檔 1 測試）後為＋10／＋19 |
| C4 | `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`（雙鎖）exit 0；前端路由表與 L1 相同（ƒ 只有 `/[locale]/health`、`/[locale]/scoreboard`、`/_not-found`、`/api/[[...route]]`、`Proxy (Middleware)`；其餘兩語系皆 ●）；建置後 `git status --porcelain` 為空 |
| C5 | 全瀏覽器 gate（協調者，八個 project，`NO_COLOR=1`，先清 `.next`）：五個瀏覽器 project 各 173、`user-data` 49 皆 0 failed；`recording` 9 passed；`i18n` 17＋本棒新增條數 passed |
| C6 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`：`[i18n]` ＝ 17＋本棒新增（metadata 1、navbar 2、login 1、sync 2、namespaces 1，共 7 → 24 條），新增者都來自 `tests/e2e/i18n/`；其餘七個 project 數量＝基線 |
| C7 | 實作期間未執行 `playwright test`（只 `--list`）：各組回報中 E2E 只列 `--list` 輸出 |
| C8 | 相依：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD -- '*package.json' pnpm-lock.yaml` 為空 |
| C9 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；`hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`app/site-document.tsx`、`middleware.ts`、`i18n/{routing,request}.ts` 無改動；`git diff main...HEAD --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 中既有檔只出現 design「既有測試檔變動清單」的 16 項；10 個只改 import 的檔案 `git diff` 只有 import 行（多行 import 會列出成員行，須人工判讀屬 import 區段；verify 第 1 輪 S1 補註；`git diff main...HEAD -U0 -- <檔> \| grep '^[+-][^+-]' \| grep -v import` 無輸出；多行 import 的成員行與 `} from` 行除外，人工判讀） |
| C10 | `DO_NOT_TRACK=1 openspec validate i18n-site-shell --strict` exit 0 |
| C11 | `i18n/hardcoded-han-allowlist.ts`：`removeIn: "i18n-site-shell"` 的項目數為 0；`git diff main...HEAD -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 只有刪除行（`removeIn` 型別聯集中的 `"i18n-site-shell"` 保留與否記入 tasks）；`app/[locale]/quiz/page.tsx` 項目仍在 |
| C12 | `grep -rn "tests/zh-text" nextjs-pickball/{app,components,hooks,lib,i18n,data} \| grep -v "\.test\."` 無命中；`grep -rn "import zhTW\|from \"@/messages/" nextjs-pickball/app` 只剩 `import type`（或無命中）；`grep -rnE "syncStatusMessage\b\|DATA_PENDING_MESSAGE\|LOCAL_FALLBACK_(ACTION_LABEL\|NOTICE)" nextjs-pickball/{app,components,hooks,lib} \| grep -v "\.test\."` 無命中 |
| C13 | `preview`（workerd；先清 `.next`、雙鎖、後端另起 :8787）以 curl 驗證：`/login`、`/scoreboard`、`/tour`、`/quiz`、`/health` 的 `<title>` 與變更前相同；`/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health` 的 `<title>` 為英文；`/en` 的 HTML 含「Pickleball Guide」「Matchmaker」，不含「Loading cloud data…」；`/en/scoreboard` 與 `/en/matchmaker` 的 HTML 含「Loading data…」（巢狀 provider 在 SSR 送出 `sync` 的證據）；`/en` 仍含 `noindex` |
| C14 | HTML 大小：C4 之後以 `gzip -9 -c <檔> \| wc -c` 量 `/` 與 `/matchmaker` 兩語系的預產 HTML，與 §1.1 基線比較並記錄；中文 `/` 的增量來自 `navbar`、`account`、`localFallback` 三個 namespace，預期數百 bytes 內 |
| C15 | OpenNext preview curl 矩陣（tasks §9；在最終 HEAD、repo 內，先停 dev server、清 `.next`、雙鎖）：後端 `pnpm dev:api`（:8787）；前端 `pnpm --filter ./nextjs-pickball exec opennextjs-cloudflare build` 後 `exec opennextjs-cloudflare preview --port 8790`。不跟隨轉址取得：`/`、`/en`、`/login`、`/en/login`、`/tour`、`/en/tour`、`/quiz`、`/matchmaker`、`/en/matchmaker`、`/matchmaker/history`、`/en/matchmaker/stats` 皆 200、`<html lang>` 與 `<title>` 符合語系；`/scoreboard?match=m1`、`/en/scoreboard`、`/health`、`/en/health` 200；`/zh-TW`、`/zh-TW/matchmaker` 307；`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz`、`/foo.txt` 404 且 HTML 不含 `__next_error__`；`/api/health` 200（service binding）；`/icon.svg` 200；所有回應無 `Set-Cookie`。結果記入 tasks 9.6 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（「產品程式碼不匯入中文對照檔」由 C12 覆蓋；MODIFIED Requirement 的既有 Scenario 以既有驗收 it／test 為 regression guard）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例：與 spec 驗收錨點逐字一致的中文 it／test 名稱）
