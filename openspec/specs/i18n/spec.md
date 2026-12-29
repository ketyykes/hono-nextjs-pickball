# i18n Specification

## Purpose
定義全站繁體中文（預設）與英文雙語系的共通規則：網址分語系與語系路由的排除範圍、`<html lang>` 與各頁 metadata 依語系產生、翻譯檔的命名與中英一致性、client 元件的 namespace 範圍、站內導覽保留目前語系、語系切換鈕的行為，以及兩個語系的搜尋索引與語系對應宣告。本 capability 也定義防止退化的守門：原始碼寫死漢字的檢查與只減不增的允許清單、非 React 模組與核心錯誤以翻譯 key／錯誤碼回傳文案、英文版各路由不含中日韓字元。各頁面自身的英文呈現由該頁所屬的 capability 規範。

## Requirements

### Requirement: 網址分語系

前端 SHALL 支援 `zh-TW`（預設）與 `en` 兩個語系，語系只由網址決定：中文網址不帶前綴且與變更前完全相同；英文網址以 `/en` 開頭；帶 `/zh-TW` 前綴的網址 MUST 轉址到不帶前綴的同一路徑（保留查詢字串）。SHALL NOT 依 `Accept-Language` 或 cookie 自動導向，語系路由 SHALL NOT 寫入任何 cookie。

設定的唯一來源為 `nextjs-pickball/i18n/routing.ts`（`defineRouting` 除兩個語系外另設 `localePrefix: "as-needed"`、`localeDetection: false`、`localeCookie: false`）；請求攔截為 `nextjs-pickball/middleware.ts`。所有頁面與 layout 位於 `nextjs-pickball/app/[locale]/` 之下。

#### Scenario: 兩個語系的首頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 分別開啟 `/` 與 `/en`
- **THEN** 兩者皆回應 200；`/` 的 `<html lang>` 為 `zh-Hant`、`/en` 為 `en`；`/` 首頁的中文標題文字與變更前相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant」

#### Scenario: 帶預設語系前綴的網址轉址

- **WHEN** 以不跟隨轉址的 HTTP 請求取得 `/zh-TW` 與 `/zh-TW/matchmaker?tab=x`
- **THEN** 回應為 3xx，`Location` 的路徑與查詢字串分別為 `/` 與 `/matchmaker?tab=x`（可為絕對網址）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「/zh-TW 前綴的網址轉址到不帶前綴的中文網址」

#### Scenario: 不依瀏覽器語言自動導向

- **GIVEN** 瀏覽器 context 的語言設為 `en-US`（請求帶 `Accept-Language: en-US`）
- **WHEN** 開啟 `/`
- **THEN** 回應 200、未發生轉址，`<html lang>` 為 `zh-Hant`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「瀏覽器語言為英文時造訪 / 仍顯示中文且不轉址」

#### Scenario: 語系路由不寫入 cookie

- **WHEN** 以 HTTP 請求取得 `/`、`/en`、`/en/matchmaker`
- **THEN** 三個回應皆不含 `Set-Cookie` 標頭
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「語系路由不寫入 cookie」

### Requirement: 語系路由排除 API、Next 內部路徑與靜態檔

`nextjs-pickball/middleware.ts` 的 `config.matcher` MUST 為 `"/((?!api|_next|_vercel|.*\\..*).*)"`，排除 `/api`、`/_next`、`/_vercel` 開頭與帶副檔名的路徑。理由：`/api/*`（含 better-auth 的 OAuth callback）由 `app/api/[[...route]]/route.ts` 經 service binding 原樣轉發給後端，被改寫或轉址會讓登入與 API 失效。`app/api/[[...route]]/route.ts` SHALL 留在原位，不提供 `/en/api/*`。

#### Scenario: API 與靜態檔不經語系路由

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/api/health` 與 `/icon.svg`
- **THEN** `/api/health` 回應 200 且 JSON 的 `service` 為後端名稱（與變更前相同）；`/icon.svg` 回應 200 且 `Content-Type` 含 `image/svg+xml`；兩者皆未轉址
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「API 與靜態檔不經語系路由」

### Requirement: `<html lang>` 依語系

`<html>` 的 `lang` 屬性 SHALL 由語系對照而來：`zh-TW` → `zh-Hant`（沿用既有值）、`en` → `en`。對照 MUST 集中在 `nextjs-pickball/i18n/html-lang.ts` 的純函式 `htmlLangOf(locale)`，`app/site-document.tsx` 一律經由它取得，SHALL NOT 直接把 locale 字串當作 `lang`。

#### Scenario: 語系對照 html lang

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `htmlLangOf`
- **THEN** 依序回傳 `zh-Hant` 與 `en`
- **驗收**：`nextjs-pickball/i18n/html-lang.test.ts`，it 名稱「zh-TW 對應 html lang zh-Hant，en 對應 en」

### Requirement: 全站預設 metadata 依語系產生

`nextjs-pickball/app/[locale]/layout.tsx` SHALL 以 `generateMetadata` 依語系產生全站預設的 `title` 與 `description`（翻譯檔的 `site.metaTitle`、`site.metaDescription`），並保留 `icons.icon` 為 `/icon.svg`。中文值 MUST 與變更前逐字相同。各頁自有的 `metadata` 照常覆蓋 `title`。

#### Scenario: 首頁標題與描述依語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 分別開啟 `/` 與 `/en`
- **THEN** `/` 的 `<title>` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」、`meta[name="description"]` 為「規則與球拍選購一次搞懂的匹克球新手完整指南」；`/en` 的兩者為 `messages/en.json` 的 `site.metaTitle`、`site.metaDescription`，且不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁的標題與描述為英文，中文首頁維持原文」

### Requirement: 頁面維持靜態產出

語系化 SHALL NOT 讓既有的靜態頁面變成每次請求渲染：`app/[locale]/layout.tsx` MUST 匯出回傳 `routing.locales` 每個語系的 `generateStaticParams`；`app/[locale]/` 下每個 server component 的 `layout.tsx`、`page.tsx` MUST 在呼叫任何 next-intl API 前以 `setRequestLocale(locale)` 設定語系；`nextjs-pickball/i18n/request.ts` 的 `getRequestConfig` SHALL NOT 讀取 cookie 或 header，語系一律取自 `requestLocale`，不屬於 `routing.locales` 時退回預設語系。

#### Scenario: build 路由表的兩個語系皆為靜態

- **WHEN** 清除 `nextjs-pickball/.next` 後執行 `pnpm --filter ./nextjs-pickball build`
- **THEN** 路由表中 `/[locale]` 以及 `/[locale]/{login,matchmaker,matchmaker/data,matchmaker/history,matchmaker/players,matchmaker/stats,quiz,tour}` 皆標示 ●，且預產路徑同時含 zh-TW 與 en；ƒ 只有 `/[locale]/health`、`/[locale]/scoreboard`（變更前即為 ƒ）、`/_not-found`（未知網址依請求的語系渲染；路由表若以其他名稱列出 global-not-found 的項目，視為同一項並記錄實際名稱）、`/api/[[...route]]` 與 `Proxy (Middleware)`
- **驗收**：tasks.md 指令驗收 C4 紀錄

### Requirement: 翻譯檔的命名與型別

翻譯檔為 `nextjs-pickball/messages/zh-TW.json` 與 `en.json`，`zh-TW.json` 是 key 的唯一定義：`nextjs-pickball/global.d.ts` MUST 以 next-intl 的 `AppConfig` 宣告 `Locale` 與 `Messages`（`typeof` 該檔），讓 namespace 與 key 受型別檢查。頂層 key 為 namespace，以使用該文案的路由（`notFound`、`health`）或共用區塊（`site`，後續如 `navbar`、`errors`）命名；各層 key 一律 camelCase，深度不超過 3 層。中文值 MUST 與搬移前的字面量逐字相同（含全形標點與空白）。

#### Scenario: key 命名與深度

- **WHEN** 走訪 `zh-TW.json` 的每一層 key
- **THEN** 每個 key 皆符合 `/^[a-z][a-zA-Z0-9]*$/`，且最深不超過 3 層
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「namespace 與各層 key 皆為 camelCase 且深度不超過 3 層」

### Requirement: 中英翻譯一致

兩個翻譯檔 SHALL 有完全相同的 key 集合，且同一 key 的 ICU 參數名稱集合 MUST 相同；英文值 SHALL NOT 含中日韓字元（漢字、假名、諺文、CJK 標點與全形符號）；兩個語系的值皆 SHALL NOT 為空字串或含 `TODO`。英文單複數用 ICU `plural`，SHALL NOT 以字串相加拼句子。ICU 參數名稱由 `nextjs-pickball/i18n/icu-arguments.ts` 的純函式 `icuArgumentNames(message)` 取出（不新增相依）。

#### Scenario: 中英 key 集合相同

- **WHEN** 把兩個翻譯檔各自攤平成以 `.` 連接的 key 路徑集合
- **THEN** 兩個集合完全相同；不相同時失敗訊息列出各自多出的 key
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「zh-TW 與 en 的 key 集合完全相同」

#### Scenario: 中英 ICU 參數名稱相同

- **WHEN** 對每個 key 以 `icuArgumentNames` 分別取出兩個語系的參數名稱集合
- **THEN** 每個 key 的兩個集合相同
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「每個 key 在兩個語系的 ICU 參數名稱相同」

#### Scenario: ICU 參數抽取

- **WHEN** 以 `"service：{service}"`、`"{count, plural, one {# player} other {# players on {court}}}"`、`"'{literal}' {name}"` 呼叫 `icuArgumentNames`
- **THEN** 依序回傳 `{service}`、`{count, court}`、`{name}`（`plural`／`select`／`selectordinal` 子訊息內的參數也取出，`#` 與單引號跳脫的大括號不是參數）
- **驗收**：`nextjs-pickball/i18n/icu-arguments.test.ts`，it 名稱「取出簡單參數名稱」「plural 子訊息內的參數也會取出且 # 不視為參數」「單引號跳脫的大括號不視為參數」

#### Scenario: 英文翻譯不含中日韓字元

- **WHEN** 走訪 `en.json` 的每個字串值
- **THEN** 沒有任何值命中中日韓字元 pattern
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「en 翻譯不含中日韓字元」

#### Scenario: 值非空且無佔位字串

- **WHEN** 走訪兩個翻譯檔的每個值
- **THEN** 每個值都是非空字串，且不含 `TODO`
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「每個值都是非空字串且不含 TODO」

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`，各範圍及其 namespace 見 Scenario「登記的範圍」。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由各頁 `page.tsx` 或區段 `layout.tsx` 以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace（含 `nextjs-pickball/components/ui/dialog.tsx` 用的 `ui`）；server 專用的 namespace SHALL NOT 列入。

#### Scenario: 登記的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** 恰有八個範圍：`shell`（`navbar`、`account`、`localFallback`、`errorPage`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`，登入頁）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`、`ui`，`app/[locale]/matchmaker/layout.tsx`）、`scoreboard`（`sync`、`scoreboard`、`recording`、`ui`，計分板頁 `app/[locale]/scoreboard/page.tsx`）、`home`（`home`，`app/[locale]/page.tsx`）、`tour`（`tour`，`app/[locale]/tour/page.tsx`）、`quiz`（`quiz`，`app/[locale]/quiz/` 下的每個 `page.tsx`）、`live`（`liveBoard`，`app/[locale]/live/page.tsx`）；`guide` 為 server 專用，不在任何範圍內
- **驗收**：以閱讀 `nextjs-pickball/i18n/client-namespaces.ts` 對照確認範圍總數、各範圍成員與傳入位置，閱讀紀錄記在該 change 的指令驗收；部分範圍的成員另由本 Requirement 其他 Scenario 的單元測試鎖定（後續 change 合併後範圍會增加，不以單元測試寫死總數）

#### Scenario: pickMessages 只保留指定的 namespace

- **GIVEN** messages 為 `{ site: {...}, notFound: {...}, health: {...} }`
- **WHEN** 以 `["notFound"]` 呼叫 `nextjs-pickball/i18n/pick-messages.ts` 的 `pickMessages`；再以空陣列呼叫
- **THEN** 第一次回傳的物件只有 `notFound` 一個 key 且值與輸入相同；第二次回傳空物件
- **驗收**：`nextjs-pickball/i18n/pick-messages.test.ts`，it 名稱「只保留指定的 namespace，未列出的不會出現在結果」與「未指定任何 namespace 時回傳空物件」

#### Scenario: 登記表的 namespace 都存在

- **WHEN** 走訪 `CLIENT_NAMESPACES` 的每個範圍與每個 namespace
- **THEN** 每個 namespace 都是兩個翻譯檔的頂層 key
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「client namespace 登記表列出的 namespace 都存在於翻譯檔」

#### Scenario: 頁面 HTML 不含其他路由的翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/` 與 `/en` 的 HTML
- **THEN** 兩者都不含 `health` namespace 中的值（例如「API 連線狀態」「API connection status」）。`notFound` 的文案不列入此檢查：`app/[locale]/layout.tsx` 的 not-found boundary 由 Next 預先渲染並內嵌在每一頁的 RSC payload（`main` 的 root `not-found.tsx` 即如此），那是框架輸出的元件內容，不是 `NextIntlClientProvider` 序列化的 messages
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「頁面 HTML 不含其他路由的翻譯文案」

#### Scenario: 首頁不含登入頁與同步提示的翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/`、`/en` 與 `/en/login` 的 HTML
- **THEN** `/` 與 `/en` 的 HTML 都不含 `login.googleSignIn` 與 `sync.loading` 在兩個語系的值（例如「使用 Google 登入」「Sign in with Google」「正在載入雲端資料…」「Loading cloud data…」）；`/en/login` 的 HTML 含「Sign in with Google」（登入頁範圍確實送出，檢查不是空轉）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/namespaces.spec.ts`，test 名稱「首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案」

#### Scenario: errors 只登記在對戰分配範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `matchmaker` 含 `sync`、`errors` 與對戰分配各頁的 namespace（成員與順序見 Scenario「登記的範圍」）；`shell`、`login`、`scoreboard` 皆不含 `errors`
- **驗收**：`nextjs-pickball/i18n/client-namespaces.test.ts`，it 名稱「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」

#### Scenario: errors 翻譯只進入對戰分配區段的頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en` 與 `/en/matchmaker` 的 HTML
- **THEN** `/en` 不含 `errors.score.emptyField` 的英文值；`/en/matchmaker` 含該值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/core-errors.spec.ts`，test 名稱「errors 翻譯只序列化進對戰分配區段的頁面」（E2E 驗收，合併前 gate）

#### Scenario: 計分板範圍含計分板與錄影的翻譯

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `scoreboard` 恰為 `["sync", "scoreboard", "recording", "ui"]`；其他所有範圍皆不含 `scoreboard` 與 `recording`
- **驗收**：`nextjs-pickball/i18n/client-namespaces-scoreboard.test.ts`，it 名稱「scoreboard 範圍恰為 sync、scoreboard、recording 與 ui，其他範圍不含 scoreboard 與 recording」

#### Scenario: 計分板與錄影的翻譯只進入計分板頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en`、`/en/matchmaker` 與 `/en/scoreboard` 的 HTML
- **THEN** `/en` 與 `/en/matchmaker` 都不含 `scoreboard.resetDialog.description` 與 `recording.leave.title` 的英文值；`/en/scoreboard` 兩者皆含
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「計分板與錄影的翻譯只序列化進計分板頁」（E2E 驗收，合併前 gate）

#### Scenario: 對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en`、`/en/matchmaker` 與 `/en/matchmaker/players` 的 HTML，樣本為 `matchStage.page.description` 與 `roundStore.cloudNotReady` 的英文值（兩者皆不含引號、撇號、角括號與 `&`）
- **THEN** `/en` 不含兩個樣本；`/en/matchmaker` 與 `/en/matchmaker/players` 都含兩個樣本
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面」（E2E 驗收，合併前 gate）

#### Scenario: 歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en` 與 `/en/matchmaker/history` 的 HTML
- **THEN** `/en` 不含 `matchmakerData` 的區塊標題「Full JSON backup」與 `matchmakerHistory` 的區間名稱「Last month」；`/en/matchmaker/history` 兩者皆含
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面」（E2E 驗收，合併前 gate）

#### Scenario: 首頁與互動體驗頁的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES.home` 與 `CLIENT_NAMESPACES.tour`
- **THEN** `home` 恰為 `["home"]`、`tour` 恰為 `["tour"]`；兩者都不含 `guide`、`errors`、`sync`；任何範圍都不含 `guide`
- **驗收**：`nextjs-pickball/i18n/client-namespaces-guide-tour.test.ts`，it 名稱「首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide」與「guide namespace 不登記在任何範圍」

#### Scenario: 首頁與互動體驗頁的 HTML 只含該頁的翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/`、`/en`、`/tour`、`/en/tour` 的 HTML
- **THEN** `/` 與 `/en` 不含 `tour.closingTitle` 的純文字部分（兩語系各自的值）；`/tour` 與 `/en/tour` 不含 `guide.court.p1` 的開頭片段（兩語系各自的值）；`/en` 不含任何中文資料模組的獨有字串（例如 `shotTerms` 第一則的中文說明），`/` 不含英文資料模組的獨有字串（例如英文 `shotTerms` 第一則的說明）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文」（E2E 驗收，合併前 gate）

#### Scenario: quiz 範圍只含 quiz namespace

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `quiz` 恰為 `["quiz"]`（不含 `errors`、`sync`）
- **驗收**：`nextjs-pickball/i18n/client-namespaces-quiz.test.ts`，it 名稱「quiz 範圍恰為 quiz namespace」

#### Scenario: 測驗翻譯只進入測驗頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en` 與 `/en/quiz` 的 HTML
- **THEN** `/en` 不含 `quiz.result.encouragementHigh` 的英文值；`/en/quiz` 含該值（測驗頁範圍確實送出，檢查不是空轉）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/quiz.spec.ts`，test 名稱「測驗翻譯只序列化進測驗頁」（E2E 驗收，合併前 gate）

#### Scenario: 文件外殼範圍含錯誤頁的翻譯

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `shell` 恰為 `["navbar", "account", "localFallback", "errorPage"]`；其他所有範圍皆不含 `errorPage`（錯誤頁渲染在文件外殼的 provider 之下、各頁自己的 provider 之外）
- **驗收**：`nextjs-pickball/i18n/client-namespaces-shell.test.ts`，it 名稱「shell 範圍恰為 navbar、account、localFallback 與 errorPage，其他範圍不含 errorPage」

### Requirement: 站內導覽保留目前語系

站內連結與程式導覽 SHALL 保留目前語系（在 `/en/...` 導覽後仍在 `/en/...`，中文頁與變更前相同），一律使用 `nextjs-pickball/i18n/navigation.ts` 由 `createNavigation(routing)` 產生的 `Link`、`useRouter`、`usePathname`、`redirect`、`permanentRedirect`、`getPathname`。`Link` 與 `router.push`／`router.replace` MUST 原樣轉傳 `transitionTypes` 等選項。`usePathname` 回傳去除語系前綴的路徑，`lib/navActive.ts` 與 `lib/matchmaker/section-nav.ts` 的 active 判定因此不需修改。

#### Scenario: Link 與 router 帶語系前綴並轉傳過場類型

- **GIVEN** 解除測試替身、以真實 next-intl 在 `en` 語系渲染
- **WHEN** 渲染 `<Link href="/tour" transitionTypes={["nav-forward"]}>`；另以 `useRouter().push("/", { transitionTypes: ["nav-back"] })` 導覽
- **THEN** 交給 `next/link` 的 `href` 為 `/en/tour` 且 `transitionTypes` 為 `["nav-forward"]`；交給 `next/navigation` router 的 `push` 收到 `/en` 與含 `transitionTypes: ["nav-back"]` 的選項
- **驗收**：`nextjs-pickball/i18n/navigation.test.tsx`，it 名稱「Link 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」與「useRouter().push 在英文語系帶 /en 前綴並原樣轉傳 transitionTypes」

#### Scenario: 英文語系下 navbar 導覽

- **GIVEN** 前後端 dev server 皆已啟動，已開啟 `/en`
- **WHEN** 點 navbar 的計分板連結；再開啟 `/en/matchmaker/players`
- **THEN** 網址變為 `/en/scoreboard`、`<html lang>` 維持 `en`；在 `/en/matchmaker/players` 時 navbar 的對戰分配連結帶 `aria-current="page"`，其 `href` 為 `/en/matchmaker`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文語系下 navbar 導覽維持 /en 前綴且 active 判定正確」

### Requirement: 從 DOM 取得的站內網址拆出語系再導覽

從 DOM 取得的站內網址（已帶語系前綴，例如錄影離開確認攔下的 `<a href>`）SHALL NOT 直接交給 `@/i18n/navigation` 的 `router.push`（會重複加前綴）；MUST 先以 `nextjs-pickball/i18n/locale-path.ts` 的純函式 `splitLocalePrefix(path)` 拆成 `{ locale, href }` 再導覽：`locale` 等於目前語系時以 `router.push(href)` 導覽（只傳一個參數，next-intl 會補上目前語系前綴；既有 `Scoreboard.test.tsx` 斷言 `push` 只收到路徑），不同時以 `router.push(href, { locale })` 導覽。`splitLocalePrefix` 只辨識非預設語系的完整路徑段（`/en`、`/en/…`、`/en?…`、`/en#…`），前綴相似的路徑（`/english`）視為預設語系。`hooks/useLeaveConfirm.ts` 不需修改。

#### Scenario: 拆解帶語系前綴的站內路徑

- **WHEN** 以 `/en/matchmaker?x=1#a`、`/en`、`/en?x=1` 呼叫 `splitLocalePrefix`
- **THEN** 依序回傳 `{ locale: "en", href: "/matchmaker?x=1#a" }`、`{ locale: "en", href: "/" }`、`{ locale: "en", href: "/?x=1" }`
- **驗收**：`nextjs-pickball/i18n/locale-path.test.ts`，it 名稱「帶 /en 前綴的站內路徑拆出 en 語系與去前綴路徑」

#### Scenario: 不帶前綴的路徑視為預設語系

- **WHEN** 以 `/matchmaker`、`/english`、`/` 呼叫 `splitLocalePrefix`
- **THEN** 依序回傳 `{ locale: "zh-TW", href: "/matchmaker" }`、`{ locale: "zh-TW", href: "/english" }`、`{ locale: "zh-TW", href: "/" }`
- **驗收**：`nextjs-pickball/i18n/locale-path.test.ts`，it 名稱「不帶前綴的路徑視為預設語系且路徑不變」

#### Scenario: 英文語系下錄影離開確認後保留語系

- **GIVEN** 已開啟 `/en/scoreboard`，開啟錄影並開始錄影
- **WHEN** 點 navbar 的對戰分配連結，在離開確認框按「仍要離開」
- **THEN** 網址變為 `/en/matchmaker`（不是 `/en/en/matchmaker`），頁面不是 404
- **驗收**：`nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts`，test 名稱「英文語系下錄影中確認離開後導向帶 /en 前綴的頁面」

### Requirement: 寫死站內路徑的原生連結改用 Link

以原生 `<a>` 寫死站內路徑的連結 SHALL 改用 `@/i18n/navigation` 的 `Link`，讓網址帶目前語系前綴。本 change 盤點到的唯一一處為 `components/matchmaker/PlayerForm.tsx` 的「實力分級表」（`/#levels`，新分頁開啟），MUST 保留 `target="_blank"`、`rel="noopener noreferrer"` 與既有文字；中文語系的 `href` 維持 `/#levels`。

#### Scenario: 英文語系的實力分級表連結

- **GIVEN** 已開啟 `/en/matchmaker/players` 並打開新增參賽者表單
- **WHEN** 讀取「實力分級表」連結
- **THEN** `href` 為 `/en#levels` 或 `/en/#levels`，且 `target="_blank"`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文語系的實力分級表連結帶 /en 前綴」

### Requirement: 原始碼寫死漢字的守門

前端原始碼中會出現在介面上的文字 SHALL NOT 含寫死的漢字，允許清單內的路徑除外；守門測試為 `nextjs-pickball/i18n/hardcodedHan.test.ts`。掃描範圍：`nextjs-pickball/` 的 `app`、`components`、`data`、`lib`、`hooks`、`i18n` 與 `middleware.ts`，以及 `packages/pickball-core/src` 的非測試 `.ts`／`.tsx`（不含 `*.d.ts`）；後端不掃描（內部錯誤與 log 不翻譯）。判定比照 `emoji-free-ui`：以 TypeScript 編譯器 API 走訪字串常值、樣板字串各段與 JSX 文字，註解不列入，pattern 為 `\p{Script=Han}`。

#### Scenario: 註解中的漢字不列入

- **GIVEN** 一段原始碼片段，漢字只出現在 `//`、`/* */` 與 JSX 的 `{/* */}` 註解中
- **WHEN** 以掃描函式檢查該片段
- **THEN** 命中清單為空陣列
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「註解中的漢字不列入」

#### Scenario: 字串、樣板字串、JSX 文字與 JSX 屬性中的漢字會被找出

- **GIVEN** 一段原始碼片段，第 1 行字串常值、第 2 行樣板字串、第 3 行 JSX 文字、第 4 行 JSX 屬性字串各含漢字，第 5 行只有英文字串，第 6～8 行為漢字只在樣板字串中段、只在尾段、無插值的樣板字串
- **WHEN** 以掃描函式檢查該片段
- **THEN** 命中清單恰為第 1～4、6～8 行
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「字串、樣板字串、JSX 文字與 JSX 屬性中的漢字會被找出」

#### Scenario: 寫死的漢字都在允許清單內

- **WHEN** 掃描全部範圍
- **THEN** 每個命中檔案都落在某個允許項目的路徑內；不在者以 `檔案:行號` 列出並失敗；掃描檔案數大於 0
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」

### Requirement: 寫死漢字的允許清單只減不增

允許清單為 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 匯出的陣列，每項為 `{ path, removeIn, reason }`：`path` 為 repo root 相對路徑（以 `/` 結尾為目錄前綴，否則為單一檔案）；`removeIn` 一律為 `null`（負責移除的 change 皆已封存）；`reason` 非空。初始清單為 change `i18n-routing-foundation` 開始時所有含漢字介面文字的路徑，該 change 已翻譯的三個檔 SHALL NOT 列入。清單 SHALL 只減不增，以涵蓋範圍判定：不得擴大或放寬；目錄項目換成其範圍內的逐檔項目屬於收窄，負責的 change 可在 design 寫明理由後設為永久。`packages/pickball-core/src` 下的項目 MUST 以單一檔案為單位。唯一例外為 change `i18n-launch` 新增的永久項目 `nextjs-pickball/i18n/locale-names.ts`（語系切換鈕上的語言名稱）。

#### Scenario: 允許清單沒有過期項目

- **WHEN** 檢查允許清單的每一項
- **THEN** 每一項都至少涵蓋一個仍含漢字介面文字的檔案；不涵蓋者列出並失敗
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的每一項都還涵蓋含漢字的原始碼」

#### Scenario: 路徑不重複且永久項目寫明理由

- **WHEN** 檢查允許清單
- **THEN** `path` 不重複；每項 `reason` 為非空字串；`removeIn` 為 `null`
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」

#### Scenario: 本 change 已翻譯的檔案不在清單內

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `nextjs-pickball/app/[locale]/layout.tsx`、`nextjs-pickball/app/[locale]/not-found.tsx`、`nextjs-pickball/app/[locale]/health/page.tsx`
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」（三個檔含漢字時即失敗）與 tasks.md 指令驗收 C13 的允許清單閱讀紀錄

#### Scenario: 核心套件的項目為逐檔永久項目

- **WHEN** 讀取允許清單中 `path` 以 `packages/pickball-core/src/` 開頭的項目
- **THEN** 沒有任何一項以 `/` 結尾；每項的 `removeIn` 皆為 `null`；項目恰為 `api/{import,history,players}.ts` 與 `matchmaker/{round,round-types,allocation,rating,transfer-types,labels}.ts` 共 9 個檔；整份清單沒有 `removeIn` 為 `core-error-codes` 的項目
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-core.test.ts`，it 名稱「核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目」

### Requirement: 各頁 metadata 依語系產生

`nextjs-pickball/app/[locale]/` 下有自有 metadata 的頁面與 `not-found.tsx` SHALL 匯出 `generateMetadata`，以 `params` 的語系（not-found 拿不到時改用 `getLocale()`）呼叫 `nextjs-pickball/i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra)`：`title` 取該 namespace 的 `metaTitle`；namespace 有 `metaDescription` 時才輸出 `description`；`extra`（`robots`、`alternates`）原樣併入；有自己預覽圖的 namespace 另輸出 `openGraph`；沒有值的欄位 SHALL NOT 以 `undefined` 出現。首頁的標題與描述沿用 layout，只回傳 `alternates`。SHALL NOT 匯入整份翻譯檔取靜態 metadata。

#### Scenario: helper 依語系取標題與描述

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `("en", "players")` 與 `("zh-TW", "login", { robots: { index: false, follow: false } })` 呼叫 `pageMetadata`
- **THEN** 前者回傳 `{ title: <en 的 players.metaTitle>, description: <en 的 players.metaDescription> }` 且沒有其他 key；後者回傳 `{ title: "登入 | 匹克球指南", robots: { index: false, follow: false } }`，不含 `description` key
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「依語系回傳 namespace 的 metaTitle 與 metaDescription」與「namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入」

#### Scenario: 各頁 generateMetadata 依語系回傳

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 分別呼叫 `login`、`scoreboard`、`tour`、`quiz`、`health` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 中文的 `title`、`description` 與測試中寫死的定稿值逐字相同（`scoreboard` 的描述見該 capability，其餘與多語系上線前相同）；英文依序為「Sign In | Pickleball Guide」「Scoreboard | Pickleball Guide」「Pickleball for Beginners · Interactive Tour | Pickleball Guide」「Rules Quiz | Pickleball Guide」「API Connection Status | Pickleball Guide」「Page Not Found | Pickleball Guide」，且不含中日韓字元；`scoreboard`、`tour`、`quiz` 的回傳值不含 `robots` key，`login`、`health` 的 `robots.index` 為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」「各頁 generateMetadata 在英文語系回傳英文標題與描述」「公開內容頁的 generateMetadata 不設定 robots」

#### Scenario: 英文各頁的文件標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟 `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health`，再開啟對應的中文網址
- **THEN** 英文頁的 `<title>` 等於 `messages/en.json` 對應 namespace 的 `metaTitle` 且不含中日韓字元；有 `metaDescription` 的頁面 `meta[name="description"]` 亦同；中文頁的 `<title>` 與變更前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」

### Requirement: 非 React 模組以翻譯 key 回傳使用者文案

不在 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 內的 `nextjs-pickball/lib/**` 與 `hooks/**` 非 React 模組 SHALL NOT 匯出或回傳使用者可見的文案字串，也 SHALL NOT 匯入 `next-intl`（含型別）或以值匯入翻譯檔；改為回傳翻譯檔的 key，key 的型別以 `import type` 自 `nextjs-pickball/messages/zh-TW.json` 推導（編譯後消失，不進 bundle），需要參數時回傳 `{ key, params }`。由元件層以 `useTranslations(<namespace>)` 呈現。仍在允許清單者由負責移除該項的 change 依此改寫。本 change 的案例為 `nextjs-pickball/lib/sync/sync-status.ts` 的 `syncStatusMessageKey`。

#### Scenario: 同步狀態回傳 key 而非文案

- **WHEN** 以 `SyncStatus` 的八個值逐一呼叫 `syncStatusMessageKey`
- **THEN** `local`、`synced`、`saving` 回 `null`；`loading`、`retrying`、`conflict`、`load-failed`、`rejected` 依序回 `loading`、`retrying`、`conflict`、`loadFailed`、`rejected`，且每個 key 都存在於兩個翻譯檔的 `sync` namespace
- **驗收**：`nextjs-pickball/lib/sync/sync-status.keys.test.ts`，it 名稱「syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null」

#### Scenario: 非 React 模組不匯入 next-intl 與翻譯檔的值

- **WHEN** 讀取 `nextjs-pickball/lib/sync/sync-status.ts` 的原始碼
- **THEN** 沒有自 `next-intl` 開頭的模組匯入；對 `messages/` 的匯入皆為 `import type`
- **驗收**：`nextjs-pickball/lib/sync/sync-status.keys.test.ts`，it 名稱「sync-status 只以型別匯入翻譯檔且不匯入 next-intl」

#### Scenario: 同步模組不在寫死漢字的允許清單內

- **WHEN** 執行 `hardcodedHan` 守門
- **THEN** 允許清單沒有涵蓋 `nextjs-pickball/lib/sync/` 的項目，且掃描不到該目錄的漢字
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」

### Requirement: 預產頁在 workerd 下由靜態資源快取回應

`nextjs-pickball/open-next.config.ts` MUST 以 `@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache` 作為 `incrementalCache`，並設定 `enableCacheInterception: true`，讓 build 預產的頁面在 OpenNext（workerd）下由 Workers 靜態資源內的快取直接回應。`nextjs-pickball/app/[locale]/layout.tsx` 的 `dynamicParams = false` SHALL 保留（帶副檔名的未知網址靠它回完整 404）。此快取為唯讀，SHALL NOT 搭配 revalidate／ISR；本設定不需 R2、KV、D1 等遠端資源，也不改 `wrangler.jsonc`。

#### Scenario: OpenNext 設定使用靜態資源快取

- **WHEN** 匯入 `nextjs-pickball/open-next.config.ts` 的預設匯出
- **THEN** `default.override.incrementalCache` 解析出的快取實作 `name` 為 `cf-static-assets-incremental-cache`，`middleware.override.incrementalCache` 亦同；`dangerous.enableCacheInterception` 為 `true`
- **驗收**：`nextjs-pickball/open-next.config.test.ts`，it 名稱「預產頁使用 Workers 靜態資源快取並啟用快取攔截」

#### Scenario: preview 下預產頁回 200、未知網址回完整 404

- **GIVEN** 清除 `nextjs-pickball/.next` 後執行 `opennextjs-cloudflare build`，後端 wrangler dev 已在 :8787 啟動，再執行 `opennextjs-cloudflare preview`
- **WHEN** 以不跟隨轉址的 HTTP 請求取得預產頁（`/`、`/en`、`/login`、`/en/login`、`/tour`、`/en/tour`、`/quiz`、`/matchmaker`、`/en/matchmaker`、`/matchmaker/history`、`/en/matchmaker/stats`）、動態頁（`/scoreboard?match=m1`、`/en/scoreboard`、`/health`、`/en/health`）、`/zh-TW` 與 `/zh-TW/matchmaker`、未知網址（`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz`、`/foo.txt`）、`/api/health` 與 `/icon.svg`
- **THEN** 預產頁與動態頁皆 200，`<html lang>` 與 `<title>` 符合該網址的語系；`/zh-TW` 開頭的兩者為 307；未知網址皆 404，且 HTML 為完整的 404 頁（不含 `__next_error__`）；`/api/health` 與 `/icon.svg` 為 200；所有回應皆不含 `Set-Cookie`
- **驗收**：tasks.md 指令驗收 C15 紀錄

### Requirement: 錯誤訊息依錯誤碼取當前語系文案

前端顯示可能來自核心套件的錯誤時 SHALL 經單一入口 `nextjs-pickball/i18n/describe-error.ts` 的 `describeError(t, error)`：`t` 為 `errors` namespace 的翻譯函式，`error` 為帶 `message` 與可選 `errorCode`、`errorParams` 的物件。有 `errorCode` 且 `t.has(errorCode)` 為真時 MUST 回傳 `t(errorCode, errorParams)`；否則 MUST 回傳 `message`。`lib/**`、`hooks/**` 與核心套件 SHALL NOT 自行翻譯錯誤，也 SHALL NOT 匯入 next-intl。

#### Scenario: 有錯誤碼時回傳目前語系的文案

- **GIVEN** 以 next-intl 的 `createTranslator` 載入 `en.json` 的 `errors` namespace
- **WHEN** 以 `{ errorCode: "round.emptyRoster", message: "目前名單尚無任何參賽者，請先新增參賽者後再產生本輪對戰。" }` 呼叫 `describeError`
- **THEN** 回傳 `en.json` 的 `errors.round.emptyRoster`，不含中日韓字元
- **驗收**：`nextjs-pickball/i18n/describe-error.test.ts`，it 名稱「有錯誤碼時回傳目前語系的文案」

#### Scenario: 帶參數的錯誤碼以參數渲染且英文單複數正確

- **GIVEN** 同上的英文翻譯函式
- **WHEN** 以 `errorCode: "round.insufficientPlayers"` 分別搭配 `errorParams` `{ format: "singles", required: 2 }` 與 `{ format: "doubles", required: 4 }` 呼叫
- **THEN** 前者含「a singles match」與「at least 2 players」，後者含「a doubles match」與「at least 4 players」
- **驗收**：`nextjs-pickball/i18n/describe-error.test.ts`，it 名稱「帶參數的錯誤碼以參數渲染且英文單複數正確」

#### Scenario: 沒有錯誤碼時回傳 message

- **WHEN** 以 `{ message: "雲端資料尚未載入完成，請稍後再試。" }`（沒有 `errorCode`）呼叫 `describeError`
- **THEN** 回傳值恰為該 `message`
- **驗收**：`nextjs-pickball/i18n/describe-error.test.ts`，it 名稱「沒有錯誤碼時回傳 message」

#### Scenario: 翻譯檔查不到錯誤碼時回傳 message

- **GIVEN** 以 `createTranslator` 載入 `{ errors: {} }`（不含任何錯誤碼）的翻譯函式
- **WHEN** 以 `{ errorCode: "score.tie", message: "<任一中文訊息>" }` 呼叫 `describeError`
- **THEN** 回傳值恰為該 `message`，且不拋出例外
- **驗收**：`nextjs-pickball/i18n/describe-error.test.ts`，it 名稱「翻譯檔查不到錯誤碼時回傳 message」

### Requirement: 核心錯誤碼與 errors 翻譯一致

兩個翻譯檔的 `errors` namespace SHALL 恰好涵蓋 `@pickball/core/api/errors` 的 `CORE_ERROR_CODES`：每個錯誤碼 `<領域>.<原因>` 對應 key `errors.<領域>.<原因>`，兩檔皆 SHALL NOT 缺漏，也 SHALL NOT 有對不到錯誤碼的 key。`zh-TW` 的值以失敗結果的 `errorParams` 渲染後 MUST 與核心 `message` 逐字相同（含全形標點）；ICU 參數名稱 MUST 與 `errorParams` 的鍵一致。英文譯名依 runbook 術語表。

#### Scenario: 每個核心錯誤碼都有翻譯且沒有多餘的 key

- **WHEN** 比對 `CORE_ERROR_CODES` 與兩個翻譯檔 `errors` 底下攤平後的 key 路徑
- **THEN** 三個集合完全相同
- **驗收**：`nextjs-pickball/i18n/core-error-messages.test.ts`，it 名稱「每個核心錯誤碼在兩個翻譯檔都有 key 且沒有多餘的 key」

#### Scenario: 中文翻譯以參數渲染後與核心訊息逐字相同

- **GIVEN** 呼叫核心純函式取得 23 條失敗路徑的失敗結果（`round.insufficientPlayers` 單打與雙打各取一則，共 24 則），另以 `TRANSFER_MESSAGES`、`TRANSFER_ERROR_CODE` 與 `missingRosterCsvHeadersParams(["名稱", "性別"])` 組成 6 則匯入匯出錯誤；樣本涵蓋的錯誤碼集合等於 `CORE_ERROR_CODES`
- **WHEN** 以 `zh-TW.json` 的翻譯函式對每則樣本呼叫 `describeError`
- **THEN** 每則回傳值與樣本的 `message` 逐字相同，且皆取自翻譯檔（`t.has` 為真）而非退回
- **驗收**：`nextjs-pickball/i18n/core-error-messages.test.ts`，it 名稱「中文翻譯以參數渲染後與核心訊息逐字相同」

#### Scenario: 英文翻譯以參數渲染後不含中日韓字元

- **GIVEN** 同上的樣本，但 `transfer.missingRosterCsvHeaders` 的參數改為 `{ headers: "Name" }`
- **WHEN** 以 `en.json` 的翻譯函式對每則樣本呼叫 `describeError`
- **THEN** 每則回傳值都不含中日韓字元，且不等於樣本的 `message`
- **驗收**：`nextjs-pickball/i18n/core-error-messages.test.ts`，it 名稱「英文翻譯以參數渲染後不含中日韓字元」

### Requirement: 實力分級的英文資料模組與中文版結構一致

`nextjs-pickball/data/guide/skillLevels.en.ts` SHALL 匯出 `skillLevelsEn: readonly SkillLevel[]`，型別以 `import type` 自 `./skillLevels` 取得，SHALL NOT 以值匯入中文模組。英文版 MUST 與 `skillLevels` 逐筆結構一致：筆數相同、同一索引的 `level` 相同；每筆 `name`、`description` 去除前後空白後非空，且不含中日韓字元。本模組由 change `i18n-matchmaker-play` 建立，供參賽者表單的英文快速帶入對照；首頁實力分級段落改依語系取用屬 change `i18n-guide-tour`。

#### Scenario: 英文與中文實力分級逐筆結構一致

- **WHEN** 逐筆比對 `skillLevels` 與 `skillLevelsEn`
- **THEN** 兩者長度皆為 10；同一索引的 `level` 相同
- **驗收**：`nextjs-pickball/data/guide/skillLevels.en.test.ts`，it 名稱「英文實力分級與中文版筆數相同且逐筆 level 一致」

#### Scenario: 英文實力分級文字完整且不含中日韓字元

- **WHEN** 走訪 `skillLevelsEn` 每筆的 `name` 與 `description`
- **THEN** 每個值去除前後空白後非空，且不命中 `nextjs-pickball/tests/cjk.ts` 的 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/data/guide/skillLevels.en.test.ts`，it 名稱「英文實力分級的名稱與說明皆為非空且不含中日韓字元」

#### Scenario: 英文模組只以型別匯入中文模組

- **WHEN** 以 TypeScript 編譯器 API 解析 `nextjs-pickball/data/guide/skillLevels.en.ts` 的匯入與 `export … from` 宣告
- **THEN** 指向 `./skillLevels` 的宣告都是 `import type`；沒有任何 `export … from`
- **驗收**：`nextjs-pickball/data/guide/skillLevels.en.test.ts`，it 名稱「英文實力分級只以型別匯入中文模組」

### Requirement: 對戰分配區段的邏輯模組只回傳翻譯 key

`nextjs-pickball/lib/matchmaker/section-nav.ts`、`lib/matchmaker/round-store-failure.ts`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts` SHALL 依「非 React 模組以翻譯 key 回傳使用者文案」的範式改寫：不回傳中文文案，不匯入 `next-intl`（含型別），對 `messages/` 只以 `import type` 推導 key 型別。`section-nav` 的分頁回傳 `matchmakerNav` namespace 的 key（`labelKey`）；兩支 hook 自組的失敗回傳 `roundStore` namespace 的 key（見 `round-lifecycle`「回合操作的失敗訊息依語系呈現」）。

#### Scenario: 區段導覽分頁回傳翻譯 key

- **WHEN** 以 `/matchmaker` 呼叫 `matchmakerSectionTabs`
- **THEN** 五筆分頁的 `labelKey` 依序為 `play`、`players`、`history`、`data`、`stats`，且每個 key 都存在於兩個翻譯檔的 `matchmakerNav.tabs`；回傳物件沒有 `label` 欄位
- **驗收**：`nextjs-pickball/lib/matchmaker/section-nav.keys.test.ts`，it 名稱「matchmakerSectionTabs 回傳 matchmakerNav 的 key 且兩個翻譯檔皆有」

#### Scenario: 四個邏輯模組不匯入 next-intl 與翻譯檔的值

- **WHEN** 以 TypeScript 編譯器 API 解析上述四個檔案的匯入與 `export … from` 宣告
- **THEN** 沒有自 `next-intl` 開頭的模組匯入；對 `messages/` 的匯入皆為 `import type`；四個檔案皆存在
- **驗收**：`nextjs-pickball/lib/matchmaker/round-store-failure.keys.test.ts`，it 名稱「對戰分配區段的四個邏輯模組只以型別匯入翻譯檔且不匯入 next-intl」

### Requirement: 對戰分配區段的允許項目只剩永久逐檔項目

`HARDCODED_HAN_ALLOWLIST` SHALL NOT 有 `removeIn` 為 `"i18n-matchmaker-data"` 的項目；路徑落在 `nextjs-pickball/` 下 `components/matchmaker/`、`lib/matchmaker/`、`app/[locale]/matchmaker/` 三個前綴（或其上層目錄）的項目 SHALL 全為 `removeIn: null` 的逐檔項目。本 change 新增永久項目 `nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts`：中文 CSV 的檔案格式詞彙，匯入在任何介面語系都要辨識，與 `labels.ts` 同屬中文參考資料。
CSV 詞彙模組 SHALL 只含資料、不匯入 next-intl；兩語系詞彙欄位集合相同，`en` 儲存格標籤等於 `messages/en.json` 的 `matchmakerLabels` 對應值。

#### Scenario: 對戰分配區段的允許項目收窄

- **WHEN** 讀取允許清單
- **THEN** 沒有 `removeIn` 為 `"i18n-matchmaker-data"` 的項目；路徑落在上述三個前綴（或其上層目錄）的項目皆不以 `/` 結尾且 `removeIn` 為 `null`；其中含 `nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts`，`reason` 非空
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker-data.test.ts`，it 名稱「對戰分配區段沒有待本棒移除的允許項目且 CSV 中文詞彙為永久逐檔項目」

#### Scenario: 移除本棒的允許項目後原始碼沒有未涵蓋的漢字

- **WHEN** 執行既有的寫死漢字守門
- **THEN** 「原始碼中寫死的漢字都在允許清單內」與「允許清單的每一項都還涵蓋含漢字的原始碼」皆通過
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」「允許清單的每一項都還涵蓋含漢字的原始碼」

#### Scenario: CSV 詞彙兩語系一致

- **WHEN** 走訪 `lib/matchmaker/csv-vocabulary.ts` 的 `CSV_VOCABULARY`
- **THEN** 語系集合等於 `routing.locales`；兩語系的名單標題 5 欄、歷史標題 11 欄、性別寫法與儲存格標籤的鍵集合相同；`en` 的對戰方式、雙打組成、隊名、平手等於 `messages/en.json` 的 `matchmakerLabels` 對應值，比分分隔符為 en dash `–`（U+2013），所有字串不含中日韓字元；`zh-TW` 的儲存格標籤等於 `labels.ts`，比分分隔符為全形「：」
- **驗收**：`nextjs-pickball/lib/matchmaker/csv-vocabulary.test.ts`，it 名稱「兩個語系的 CSV 詞彙欄位齊全且英文標籤與翻譯檔一致」

### Requirement: 指南的中文資料模組為逐檔永久允許項目

`nextjs-pickball/data/guide/` 下 10 個中文資料模組（`brands`、`courtComparison`、`kitchenMyths`、`paddleMaterials`、`paddleWeights`、`playHabits`、`shotTerms`、`skillLevels`、`tocItems`、`twMarketPrices` 的 `.ts`）是中文版內容的來源，SHALL 以逐檔項目列在 `hardcodedHan` 允許清單、`removeIn` 為 `null`、`reason` 說明其為中文版資料模組。`data/guide/` 的目錄項目 SHALL NOT 保留；英文資料模組 `data/guide/*.en.ts` 與 `data/guide/guide-data.ts` SHALL NOT 被任何允許項目涵蓋。change `i18n-guide-tour` 完成後，允許清單 SHALL NOT 有 `removeIn` 為 `i18n-guide-tour` 的項目。

#### Scenario: 中文資料模組為 10 個逐檔永久項目

- **WHEN** 讀取允許清單中 `path` 以 `nextjs-pickball/data/guide/` 開頭的項目
- **THEN** 恰為上述 10 個檔案、沒有任何一項以 `/` 結尾、每項 `removeIn` 皆為 `null`；沒有任何項目涵蓋 `nextjs-pickball/data/guide/` 下任何 `.en.ts` 檔或 `nextjs-pickball/data/guide/guide-data.ts`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-guide.test.ts`，it 名稱「指南的中文資料模組為 10 個逐檔永久允許項目」

#### Scenario: 沒有待本 change 移除的項目

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目的 `removeIn` 為 `i18n-guide-tour`；`nextjs-pickball/app/[locale]/page.tsx`、`components/guide/`、`components/tour/` 下的檔案皆不被任何項目涵蓋
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-guide.test.ts`，it 名稱「允許清單沒有待 i18n-guide-tour 移除的項目」

### Requirement: 翻譯的 rich text 標籤兩語系一致

翻譯值可用 XML 風格標籤（例如 `<strong>`、`<accent>`）標出要由元件以 `t.rich` 包裝的片段。同一個 key 在 `messages/zh-TW.json` 與 `messages/en.json` 使用的標籤名稱集合 SHALL 相同，避免某一語系少了強調或多出元件沒有提供處理函式的標籤。

#### Scenario: 每個 key 的標籤集合相同

- **WHEN** 走訪兩個翻譯檔的每個葉節點，取出各值的標籤名稱集合
- **THEN** 每個 key 在兩語系的集合相同；不同者以 `key：zh-TW {…} / en {…}` 列出並失敗；`home.heroTitle` 在兩語系都存在且都含 `accent` 標籤（檢查不是空轉，且不依賴其他棒已加入的含標籤值）
- **驗收**：`nextjs-pickball/messages/rich-tags.test.ts`，it 名稱「每個 key 在兩個語系使用相同的 rich text 標籤」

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

兩個語系的公開頁 SHALL 都可被搜尋引擎索引：`app/[locale]/layout.tsx` 的 `generateMetadata` SHALL NOT 輸出 `robots`；`/login`、`/health`、`/live` 兩語系照常 noindex。layout MUST 以 `nextjs-pickball/i18n/seo.ts` 的 `openGraphFor(locale, text)` 輸出 `openGraph`，語系欄位為 `zh_TW`／`en_US` 並把另一語系列為 `alternateLocale`，其餘欄位見「分享預覽圖與網站資訊由 layout 統一提供」；各頁的 `openGraph` SHALL 只有預覽圖不同（見「各頁自己的分享預覽圖」）。hreflang 由 next-intl 中間件的 `Link` 回應標頭提供，`routing` SHALL NOT 設 `alternateLinks: false`。

#### Scenario: Open Graph 語系對照

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `openGraphFor`
- **THEN** 回傳值依序含 `{ locale: "zh_TW", alternateLocale: ["en_US"] }` 與 `{ locale: "en_US", alternateLocale: ["zh_TW"] }`
- **驗收**：`nextjs-pickball/i18n/seo.test.ts`，it 名稱「中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系」與「英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系」

#### Scenario: 全站預設 metadata 不設 robots 並帶 Open Graph 語系

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `app/[locale]/layout.tsx` 的 `generateMetadata`
- **THEN** 兩者皆不含 `robots` 鍵；`openGraph` 等於以該語系 `navbar.brand`、`site.shareImageAlt` 呼叫 `openGraphFor` 的結果；`title`、`description`、`icons` 與變更前相同
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系」

#### Scenario: 各頁不覆蓋 Open Graph

- **WHEN** 以兩個語系呼叫 `app/[locale]/` 下每個匯出 `generateMetadata` 的頁面（含首頁）與 `not-found.tsx`
- **THEN** 有自己預覽圖的頁面回傳完整的 `openGraph`，除 `images` 外與 layout 的相同；首頁、登入、健康檢查、404、即時看板與對戰分配的四個子頁不含 `openGraph` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「各頁的 openGraph 只有預覽圖與 layout 不同」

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

`/en` 下每個路由在初始渲染完成後，`<body>` 的可見文字與可見元素的 `aria-label`、`title`、`placeholder`、`alt` SHALL NOT 含中日韓字元（`tests/cjk.ts` 的 `CJK_PATTERN`），`document.title` 亦同。檢查前只移除 `[data-locale-switcher]`、`script`、`style`、`noscript`，header 與 navbar 仍在檢查範圍內；使用者資料以英文字母種入，因此不需排除。路由清單 MUST 涵蓋首頁、互動體驗、測驗、每日規則挑戰、球友類型測驗與其結果頁（一型）、報分練習、規則速查表、常見爭議頁、練習菜單頁、暖身頁、賓果頁、新手常見問題頁、第一次去臨打頁、從其他球類轉打匹克球頁、場地貼線教學頁、臨打告示頁、握把與重量換算頁、術語表頁、工具總覽頁、隊伍抽籤頁、隊名靈感頁、獎狀產生器頁、雙打輪轉表、比賽賽程表、開團文產生器、計分板（獨立與綁定場次）、對戰分配五個子頁（帶本機名單、回合與歷史）、登入、健康檢查與 404。

#### Scenario: 英文版每個路由不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動；訪客（`/api/session` 回啟用且未登入）；LocalStorage 種入英文名稱的名單、一輪未完成的回合與歷史
- **WHEN** 依序開啟路由清單中的每個 `/en` 網址並等待主要內容出現
- **THEN** 每個路由的可見文字、上述屬性與 `document.title` 皆不含中日韓字元；失敗訊息列出路由與命中的文字片段
- **驗收**：`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`，test 名稱「英文版 <路由> 的可見文字與可及名稱不含中日韓字元」（每個路由一條；E2E 驗收，合併前 gate）

### Requirement: 允許清單的最終狀態

雙語系批次完成後，`hardcoded-han-allowlist.ts` 的每一項 `removeIn` SHALL 為 `null`、`path` SHALL NOT 以 `/` 結尾（只剩逐檔項目），且項目恰為三類：`packages/pickball-core/src` 的 9 個逐檔項目、change `i18n-scoreboard`～`i18n-quiz` 各自定下的逐檔永久項目、`nextjs-pickball/i18n/locale-names.ts`。完整路徑清單由守門測試逐字列出；日後新增介面文字 MUST 進翻譯檔，SHALL NOT 新增允許項目。負責移除的 change 皆已封存，`removeIn` 的型別 MUST 只允許 `null`，型別與守門測試 SHALL NOT 再以 change id 篩選項目或保留有效 change id 清單（主 spec 以名稱引用的既有 it 名稱沿用）。

#### Scenario: 允許清單只剩永久項目

- **WHEN** 讀取允許清單
- **THEN** 每一項 `removeIn` 皆為 `null`、`path` 皆不以 `/` 結尾；`path` 集合與測試內列出的最終清單完全相同（含 `nextjs-pickball/i18n/locale-names.ts`）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-final.test.ts`，it 名稱「允許清單只剩永久項目且與最終清單完全相同」

#### Scenario: 允許清單不再列舉待移除的 change id

- **WHEN** 檢查 `hardcoded-han-allowlist.ts` 的型別與守門測試
- **THEN** `HardcodedHanAllowance` 的 `removeIn` 型別為 `null`，檔內沒有 change id 的聯集型別；守門測試對每一項斷言 `removeIn` 為 `null`，不再保留有效 change id 清單；`pnpm -r exec tsc --noEmit` exit 0
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」，以及 tasks.md 的指令驗收紀錄（grep 與 tsc）

### Requirement: 英文文案與中文原意及站內稱呼一致

下列與各 Scenario 所列的英文文案 SHALL 忠於中文原意，不得弱化或漏譯：拉力計分在部分賽事「不得採用」，`guide.scoring.tip` SHALL 寫成明確的禁止（`not allowed`），SHALL NOT 用有歧義的 `may not`；測驗 `score-04` 開局「輸一球即換邊發球」與附加匯入規則「與雲端名稱完全相同或已在雲端」，英文 SHALL 一併寫出。互動體驗材質卡的價位描述與品牌段標題 SHALL 標示 `Taiwan`。英文指稱或前往參賽者分頁時 SHALL 寫 the Players page，按鈕為 `Go to Players`，`en.json` 的值 SHALL NOT 出現 `roster page`。指南台灣市場段、實力分級段與結論的標題（`guide.twMarket.title`、`guide.levels.title`、`guide.conclusion.title`）SHALL 用 sentence case，`Taiwan`、`NT$` 照原樣。

#### Scenario: 名單頁的英文稱呼統一為 the Players page

- **WHEN** 讀取 `en.json` 的 `matchStage.controls.insufficientPlayers`、`matchStage.emptyStage.noPlayersDescription`、`matchStage.emptyMatches.description`、`matchStage.emptyMatches.goToRoster`，並走訪 `en.json` 的所有字串值
- **THEN** 前兩者含 `on the Players page`，第三者含 `Go to the Players page`，按鈕文字為 `Go to Players`；沒有任何值含 `roster page`（不分大小寫）
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「名單頁的英文稱呼統一為 the Players page」

#### Scenario: 台灣在地價位與全球品牌的英文描述與中文一致

- **WHEN** 讀取 `en.json` 的 `tour.carbonDesc`、`tour.fiberglassDesc` 與 `guide.brands.title`
- **THEN** `tour.carbonDesc` 為 `Responsive, great control, mid-to-high price in Taiwan`；`tour.fiberglassDesc` 為 `Affordable in Taiwan, durable, powerful`；`guide.brands.title` 為 `Well-known global brands, each with its own strengths (stars show Taiwan price levels)`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「台灣在地價位與全球品牌的英文描述與中文一致」

#### Scenario: 指南段落標題使用 sentence case

- **WHEN** 讀取 `en.json` 的 `guide.twMarket.title`、`guide.levels.title` 與 `guide.conclusion.title`
- **THEN** 依序為 `Where to buy in Taiwan: Taiwan market prices (NT$)`、`Skill level guide (for self-assessment)` 與 `Conclusion: key decisions from rules to gear`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「指南段落標題使用 sentence case」

#### Scenario: 指南與測驗的英文敘述不弱化或漏譯中文原意

- **WHEN** 讀取 `en.json` 的 `guide.serve.p1`、`guide.scoring.tip`、`guide.twMarket.p1`，以及英文題庫 `score-04` 的解說
- **THEN** `serve.p1` 含 `You get only one serve attempt; unlike tennis, there is no second attempt.`、不含 `(unlike tennis)`；`scoring.tip` 含 `though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).`、不含 `may not`；`twMarket.p1` 含 `<strong>Decathlon</strong> (the most convenient option)`、不含 `the easiest way to get started` 與 `the most convenient place to buy`；`score-04` 解說含 `so the score is called 0-0-2, and losing one rally is a side out.`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「指南與測驗的英文敘述不弱化或漏譯中文原意」

#### Scenario: 資料工具的英文說明與錯誤訊息符合中文所述條件

- **WHEN** 讀取 `en.json` 的 `matchmakerData.appendRuleSamePerson`、`errors.transfer.invalidJson`、`errors.transfer.localStorageUnavailable` 與 `errors.transfer.unsupportedVersion`
- **THEN** `appendRuleSamePerson` 以 `A player whose name exactly matches a cloud player's, or who is already in the cloud, is treated as the same person: they are not added again and the cloud data is not overwritten.` 開頭、不含 `whose name matches one already in the cloud exactly`；`invalidJson` 含 `It may have been damaged or edited by hand, so no data was imported.`、不含 `It may be damaged`；`localStorageUnavailable` 與 `unsupportedVersion` 皆含 `, so no data was imported.`、不含 `, and no data was imported`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「資料工具的英文說明與錯誤訊息符合中文所述條件」

### Requirement: 對話框關閉鈕的可及名稱依語系

`nextjs-pickball/components/ui/dialog.tsx` 的 `DialogContent` 右上角關閉鈕（`data-slot="dialog-close"`，文字為 sr-only）與 `DialogFooter` 在 `showCloseButton` 時輸出的關閉按鈕 SHALL 以 next-intl 取翻譯檔 `ui.dialog.close` 作為文字：`zh-TW` 為「關閉」、`en` 為 `Close`。該檔 SHALL NOT 寫死任何語系的關閉文字。`ui` namespace MUST 登記在每個含對話框的 client 範圍（見 Requirement「client 元件只收到所需的 namespace」），使頁面不出現 `MISSING_MESSAGE`。

#### Scenario: 單元測試下兩個語系的關閉鈕名稱

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `zh-TW` 與 `en` 各渲染一個開啟的 `Dialog`，`DialogContent` 內含 `DialogTitle`、`DialogDescription` 與 `showCloseButton` 的 `DialogFooter`
- **THEN** 中文時對話框內名稱為「關閉」的按鈕恰有兩個（右上角 `data-slot="dialog-close"` 那顆與頁尾那顆），沒有名稱為 `Close` 的按鈕；英文時名稱為 `Close` 的按鈕恰有兩個，對話框文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/ui/dialog.test.tsx`，it 名稱「中文語系的對話框關閉鈕名稱為關閉」與「英文語系的對話框關閉鈕名稱為 Close」

#### Scenario: 參賽者頁對話框的關閉鈕依語系命名

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 分別開啟 `/en/matchmaker/players` 與 `/matchmaker/players`，按名稱為各自語系 `players.page.add` 的按鈕開啟新增對話框
- **THEN** 對話框內 `data-slot="dialog-close"` 按鈕的可及名稱依序為 `messages/en.json` 與 `messages/zh-TW.json` 的 `ui.dialog.close`；兩頁的 console 都沒有 `MISSING_MESSAGE`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`，test 名稱「參賽者頁對話框右上角的關閉鈕依語系命名」（E2E 驗收，合併前 gate）

#### Scenario: 英文計分板結束對話框的關閉鈕

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/scoreboard`，為 Us 連贏 11 球使比賽結束
- **THEN** 結束對話框內 `data-slot="dialog-close"` 按鈕的可及名稱為 `messages/en.json` 的 `ui.dialog.close`；console 沒有 `MISSING_MESSAGE`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`，test 名稱「英文計分板結束對話框右上角的關閉鈕為英文」（E2E 驗收，合併前 gate）

### Requirement: 對戰分配五頁各有依語系的頁面標題

對戰分配的 `/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` SHALL 依語系輸出自己的 `<title>` 與描述，取 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 的 `metaTitle`、`metaDescription`，標題格式同既有頁（`<頁名> | 匹克球指南`）。`generateMetadata` MUST 位於 server component：client page 由該區段的 `layout.tsx` 匯出（`/matchmaker` 用 `app/[locale]/matchmaker/layout.tsx`），並經 `pageMetadata` 取值；回傳值恰含這兩者與 `alternates`，`/matchmaker` 另含 `openGraph`。五頁兩語系 MUST 維持靜態產出。

#### Scenario: 五頁 generateMetadata 依語系回傳標題

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `app/[locale]/matchmaker/layout.tsx`、`players/layout.tsx`、`history/page.tsx`、`stats/layout.tsx`、`data/page.tsx` 的 `generateMetadata`
- **THEN** 中文依序為「對戰分配 | 匹克球指南」「參賽者名單 | 匹克球指南」「對戰歷史 | 匹克球指南」「球員統計 | 匹克球指南」「資料匯入匯出 | 匹克球指南」；英文依序為「Matchmaker | Pickleball Guide」「Player Roster | Pickleball Guide」「Match History | Pickleball Guide」「Player Stats | Pickleball Guide」「Data Import & Export | Pickleball Guide」且不含中日韓字元；回傳物件的 key 恰為 `title`、`description`、`alternates`，`matchmaker/layout.tsx` 另有 `openGraph`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」

#### Scenario: 五頁 generateMetadata 依語系回傳描述

- **WHEN** 以 `zh-TW` 與 `en` 呼叫上述五個檔案的 `generateMetadata`
- **THEN** 中文 `description` 與測試中寫死的定稿值逐字相同，五頁互不相同，也都不同於全站預設的描述；英文等於 `messages/en.json` 對應 namespace 的 `metaDescription` 且不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面描述」

#### Scenario: 瀏覽器中的對戰分配頁面標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟五頁的 `/en` 網址與中文網址
- **THEN** 英文頁的 `<title>` 與 `meta[name="description"]` 等於 `messages/en.json` 對應 namespace 的 `metaTitle`、`metaDescription` 且不含中日韓字元；中文頁的 `<title>` 等於上述的中文值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」（`PAGE_CASES` 含五頁；E2E 驗收，合併前 gate）

#### Scenario: 加上頁面標題後五頁仍為靜態

- **WHEN** 清除 `nextjs-pickball/.next` 後執行 `pnpm --filter ./nextjs-pickball build`
- **THEN** 路由表中 `/[locale]/matchmaker`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/stats`、`/[locale]/matchmaker/data` 皆為 ●，預產路徑含 zh-TW 與 en
- **驗收**：tasks.md 指令驗收紀錄

### Requirement: 英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤

`/en` 與 `/en/tour` 的 E2E 在載入、hydration 並把頁面內容捲到底的過程中，SHALL NOT 出現任何 console error 或未捕捉的例外（`pageerror`），不只限於 next-intl 的 `MISSING_MESSAGE`；開發模式下才出現的 React 警告（例如陣列元素缺 key）同樣算錯誤。測試 SHALL 收集全部錯誤後斷言為空；確屬環境雜訊而非產品錯誤者，只能以測試檔內寫明理由的白名單逐條排除，SHALL NOT 改回只篩 `MISSING_MESSAGE`。

#### Scenario: 英文首頁捲到頁尾時 console 沒有錯誤

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en`，等 Hero hydration 後捲到頁尾
- **THEN** 收集到的 console error 與 `pageerror` 訊息（扣除測試檔內寫明理由的白名單）為空陣列
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 英文互動體驗逐一捲過六個 stage 時 console 沒有錯誤

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等 hydration 後逐一把六個 stage 捲進視窗
- **THEN** 收集到的 console error 與 `pageerror` 訊息（扣除測試檔內寫明理由的白名單）為空陣列
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內

change `i18n-matchmaker-play` 完成後，`HARDCODED_HAN_ALLOWLIST` SHALL NOT 有任何項目涵蓋本 change 翻譯的檔案（清單見下方 Scenario）。`components/matchmaker/` 與 `lib/matchmaker/` 兩個目錄項目 MUST 收窄為逐檔項目，只涵蓋其他 change 範圍內仍含漢字的檔案，各項的 `removeIn` 沿用原目錄項目的值。以下兩檔例外，MUST 列為 `removeIn: null` 的永久逐檔項目：`lib/matchmaker/round-storage.ts` 與 `lib/matchmaker/storage.ts` 只剩給開發者看的 `console.warn`。`lib/matchmaker/scoreboard-binding.ts` 原為第三個例外（鎖定原因的 zh-TW 參考值）；`isTargetScoreLocked` 不再回傳原因後該檔已無寫死的漢字，允許清單 SHALL NOT 有涵蓋它的項目。

#### Scenario: 本 change 翻譯的檔案不被允許清單涵蓋

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `app/[locale]/matchmaker/page.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`、`lib/matchmaker/section-nav.ts`，以及 `components/matchmaker/` 下的 `MatchStage`、`CourtCard`、`RoundControls`、`RoundTimerBanner`、`RestingPanel`、`ScoreEntry`、`MatchmakerTabs`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`PlayerForm`、`PlayerList`、`PlayerCard`、`PlayerTile`、`ResetRosterDialog`（皆為 `.tsx`，路徑皆在 `nextjs-pickball/` 下）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案」

#### Scenario: matchmaker 目錄項目已收窄且只剩兩個例外檔為永久項目

- **WHEN** 讀取允許清單
- **THEN** 沒有 `path` 為 `nextjs-pickball/components/matchmaker/` 或 `nextjs-pickball/lib/matchmaker/` 的目錄項目；`nextjs-pickball/lib/matchmaker/round-storage.ts` 與 `nextjs-pickball/lib/matchmaker/storage.ts` 各有一個 `removeIn` 為 `null` 的逐檔項目；沒有任何項目的 `path` 為 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內」

#### Scenario: 對戰頁與參賽者頁範圍掃描不到寫死的漢字

- **WHEN** 執行 `hardcodedHan` 守門
- **THEN** 上述檔案掃描不到字串、樣板字串、JSX 文字與 JSX 屬性中的漢字
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」

### Requirement: 看板頁的翻譯範圍

`CLIENT_NAMESPACES.live` SHALL 恰為 `["liveBoard"]`，由 `nextjs-pickball/app/[locale]/live/page.tsx` 以巢狀 `NextIntlClientProvider` 傳入；其他範圍 SHALL NOT 含 `liveBoard`。`liveBoard` 同時是看板頁 metadata 的 namespace：`nextjs-pickball/i18n/page-metadata.ts` 的 `PageNamespace` MUST 加入 `"liveBoard"`，`app/[locale]/layout.metadata.test.ts` 的 `PAGE_GENERATORS` MUST 加入看板頁，使「各頁不覆蓋 Open Graph」涵蓋它。主持人端的分享文案放在 `matchStage.liveShare`，沿用既有 `matchmaker` 範圍，該範圍不變。

#### Scenario: 看板頁的翻譯範圍只有 liveBoard

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `live` 恰為 `["liveBoard"]`；其他每個範圍皆不含 `liveBoard`；`matchmaker` 範圍與變更前相同
- **驗收**：`nextjs-pickball/i18n/client-namespaces-live.test.ts`，it 名稱「live 範圍恰為 liveBoard，其他範圍不含 liveBoard」

### Requirement: 分享預覽圖與網站資訊由 layout 統一提供

每個經過 `app/[locale]/layout.tsx` 的頁面分享到社群時 SHALL 有對應語系的預覽圖、網站名稱與頁面自己的標題和描述。沒有自己預覽圖的頁面，圖片為 `nextjs-pickball/public/share-preview-<語系>.png`，MUST 為 1200×630 的 PNG 且不超過 300 KB；網站名稱取 `navbar.brand`，替代文字取 `site.shareImageAlt`。

正式站網址的唯一來源 SHALL 是 `nextjs-pickball/lib/site-origin.ts` 的 `SITE_ORIGIN`，layout MUST 以它設定 `metadataBase`。預覽圖 SHALL 能以 `nextjs-pickball/scripts/build-share-images.mjs` 重新產生，圖上文字取自翻譯檔，任一語系的字型沒有載入時 MUST 以錯誤結束，兩張圖都不輸出。

#### Scenario: 正式站網址的格式與來源

- **WHEN** 讀取 `SITE_ORIGIN` 與 repo root `README.md`
- **THEN** 它是 `https` 的 origin，沒有路徑與尾斜線；`README.md` 中 `BETTER_AUTH_URL` 要輸入的網址與它相同
- **驗收**：`nextjs-pickball/lib/site-origin.test.ts`，it 名稱「正式站網址為 https 且不帶路徑與尾斜線」與「README 記載的正式站網址與設定相同」

#### Scenario: 依語系輸出預覽圖、網站名稱與類型

- **WHEN** 以 `zh-TW`、`en` 與各自的網站名稱、替代文字呼叫 `openGraphFor`
- **THEN** `type` 為 `website`、`siteName` 為傳入的名稱；`images` 恰一張，`url` 為 `/share-preview-<語系>.png`、寬 1200、高 630、`type` 為 `image/png`、`alt` 為傳入的文字
- **驗收**：`nextjs-pickball/i18n/seo.test.ts`，it 名稱「依語系輸出分享預覽圖、網站名稱與類型」

#### Scenario: layout 設定基準網址

- **WHEN** 以兩個語系呼叫 `app/[locale]/layout.tsx` 的 `generateMetadata`
- **THEN** `metadataBase` 為 `SITE_ORIGIN` 的 `URL`
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 以正式站網址為基準網址」

#### Scenario: 預覽圖檔案的格式與大小

- **WHEN** 讀取兩個語系 `openGraphFor` 指向的 `public/` 檔案
- **THEN** 皆為 PNG，寬高為 1200×630，檔案不超過 300 KB
- **驗收**：`nextjs-pickball/i18n/share-image.test.ts`，it 名稱「兩語系的分享預覽圖為 1200×630 的 PNG 且不超過 300 KB」

#### Scenario: 預覽圖可重新產生且文字正確

- **WHEN** 在 `nextjs-pickball/` 執行 `node scripts/build-share-images.mjs`
- **THEN** exit 0 並輸出全站的兩張圖與各頁的圖；目視全站的兩張圖的站名與說明文字完整、使用 Noto Sans TC（中文）與 Outfit（英文），沒有缺字、截斷或與球重疊
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: 社群爬蟲取得完整的分享標籤

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以社群爬蟲的 User-Agent 且關閉 JavaScript 開啟 `/`、`/en`、`/scoreboard`、`/en/bingo`、`/quiz/type/head-chef`、`/en/matchmaker/players`、`/en/live`
- **THEN** 每頁 `head` 內的 `og:image`、`twitter:image` 為正式站網址下該頁該語系的預覽圖（沒有自己的圖時為全站的，對戰分配的子頁為對戰分配的），`twitter:card` 為 `summary_large_image`，`og:site_name`、`og:type`、`og:title`、`og:description` 皆為該頁該語系的值；圖片路徑回應 200，全站的為 `image/png`、各頁的為 `image/jpeg`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」（E2E 驗收，合併前 gate）

### Requirement: 公開頁宣告自己語系的主要網址

`nextjs-pickball/i18n/seo.ts` 的 `PUBLIC_PATHS` SHALL 是公開頁的唯一清單，涵蓋 `app/[locale]/` 下除 `/login`、`/health`、`/live` 以外的每個頁面。每個公開頁的 `generateMetadata` MUST 以 `canonicalFor(locale, path)` 回傳 `alternates.canonical`，值為 `SITE_ORIGIN` 下該語系的絕對網址，不帶查詢字串，英文頁指向自己的 `/en` 網址，SHALL NOT 出現 `/zh-TW`。

layout SHALL NOT 設定主要網址，否則沒有自行宣告的頁面會繼承錯誤的網址。`/login`、`/health`、`/live` 與找不到頁面 SHALL NOT 宣告。新增頁面時 MUST 歸入公開頁或不索引的頁面；不索引的頁面 MUST 設定 noindex，且 SHALL NOT 放在 `/matchmaker` 之下（會繼承該區段的主要網址）。

#### Scenario: 公開頁指向同語系的正式網址

- **WHEN** 以兩個語系呼叫 `PUBLIC_PATHS` 每一頁的 `generateMetadata`
- **THEN** 主要網址為正式站的絕對網址，例如 `/quiz` 的中文為 `<SITE_ORIGIN>/quiz`、英文為 `<SITE_ORIGIN>/en/quiz`；首頁為 `<SITE_ORIGIN>/` 與 `<SITE_ORIGIN>/en`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「公開頁的主要網址指向同語系的正式網址」

#### Scenario: 不公開的頁面不宣告主要網址

- **WHEN** 以兩個語系呼叫 `layout.tsx`、`login`、`health`、`live` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 回傳值皆不含 `alternates` 鍵，且不索引的頁面都不在 `/matchmaker/` 之下
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不公開的頁面、找不到頁面與 layout 不宣告主要網址」（regression guard）

#### Scenario: 不索引的頁面設定 noindex

- **WHEN** 以兩個語系呼叫 `login`、`health`、`live` 頁的 `generateMetadata`
- **THEN** `robots` 的 `index` 皆為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不索引的頁面都設定 noindex」（regression guard）

#### Scenario: 每個頁面檔都已歸類

- **WHEN** 列出 `nextjs-pickball/app/[locale]/` 下所有 `page.tsx` 對應的路由
- **THEN** 恰為 `PUBLIC_PATHS` 加上 `/health`、`/live`、`/login`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」

#### Scenario: 帶參數的計分板仍指向原頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`、`/en`、`/en/matchmaker/players`、`/scoreboard?match=m1`、`/en/scoreboard?match=m1`、`/login`
- **THEN** 前五頁各有一個 `link[rel="canonical"]`，依序指向正式站的 `/`、`/en`、`/en/matchmaker/players`、`/scoreboard`、`/en/scoreboard`；`/login` 沒有
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「公開頁的主要網址指向自己語系的正式網址且不帶參數」（E2E 驗收，合併前 gate）

### Requirement: 提供網站地圖與 robots

`nextjs-pickball/app/sitemap.ts` SHALL 由 `PUBLIC_PATHS` 與 `routing.locales` 產生 `/sitemap.xml`，列出每個公開頁兩個語系的絕對網址，與該頁的主要網址相同；每個項目只有網址，SHALL NOT 標示 priority、更新頻率或更新時間（前兩者 Google 不採用，後者沒有可靠來源）。

`nextjs-pickball/app/robots.ts` SHALL 產生 `/robots.txt`，允許所有爬蟲並指向網站地圖。SHALL NOT 以 `Disallow` 擋下 `/login`、`/health`、`/live`：爬蟲讀不到頁面就看不到 `noindex`。

#### Scenario: 網站地圖恰為公開頁

- **WHEN** 呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 網址不重複，恰為每個公開頁的中文與英文正式網址（本 change 完成時為九頁、18 個網址，期望清單寫死在測試中），每個項目的鍵只有 `url`
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

#### Scenario: 網站地圖不含不索引的頁面

- **WHEN** 呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 沒有任何網址的路徑以 `/login`、`/health`、`/live` 結尾，也沒有網址含 `/zh-TW`
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖不列出不索引的頁面與內部語系路徑」

#### Scenario: robots 允許抓取並指向網站地圖

- **WHEN** 呼叫 `app/robots.ts` 的預設匯出
- **THEN** 回傳 `{ rules: { userAgent: "*", allow: "/" }, sitemap: "<SITE_ORIGIN>/sitemap.xml" }`
- **驗收**：`nextjs-pickball/app/robots.test.ts`，it 名稱「允許所有爬蟲抓取並指向網站地圖」

#### Scenario: 兩個檔案可直接取得

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以不跟隨轉址的 HTTP 請求取得 `/sitemap.xml` 與 `/robots.txt`
- **THEN** 皆為 200；前者為 XML，`<loc>` 都在正式站網址下，含首頁與計分板的中英文網址，不含 `/login`、`/live`；後者為純文字且含 `Sitemap: <SITE_ORIGIN>/sitemap.xml`，不含 `Disallow`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「網站地圖與 robots 可直接取得且不經語系路由」（E2E 驗收，合併前 gate）

#### Scenario: Workers 環境下可取得

- **GIVEN** 已執行 `pnpm --filter ./nextjs-pickball preview`
- **WHEN** 以 `curl` 取得 `/sitemap.xml`、`/robots.txt`、兩張預覽圖，以社群爬蟲的 User-Agent 取得 `/` 與 `/scoreboard`，並以 Googlebot 的 User-Agent 取得 `/en/scoreboard?match=m1`
- **THEN** 皆為 200；網站地圖的 `<loc>` 數等於 `PUBLIC_PATHS` 筆數乘以語系數；圖片為 `image/png`；`/` 與 `/scoreboard` 的 `og:image` 都在 `</head>` 之前；`/en/scoreboard?match=m1` 在 `</head>` 之前恰有一個主要網址，指向正式站的 `/en/scoreboard`
- **驗收**：tasks.md 指令驗收 C3 紀錄

### Requirement: 各頁自己的分享預覽圖

工具總覽頁、它列出的每一頁與每一種球友類型，SHALL 各有中英文的預覽圖 `nextjs-pickball/public/share/<頁面>-<語系>.jpg`，MUST 為 1200×630 的 JPEG 且不超過 120 KB。圖上 SHALL 有該頁的名稱、一句說明與網站名稱，文字取自翻譯檔；球友類型的圖另 SHALL 標明是測驗的結果，六種的底色各不相同。頁面的 `openGraph` SHALL 由 `pageMetadata` 產生，除預覽圖外 MUST 與 layout 的完全相同。圖片由腳本產生並 commit，圖上的文字與翻譯檔不同時，單元測試 MUST 失敗。

#### Scenario: 清單完整

- **WHEN** 比對預覽圖的清單與工具總覽、球友類型
- **THEN** 每一頁與每一型恰有一筆，檔名不重複
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「工具總覽列出的每一頁與每一種球友類型都有」

#### Scenario: 站名與底色

- **WHEN** 讀取一頁的圖上文字與六種球友類型的底色
- **THEN** 文字含網站名稱；六種底色各不相同
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上有網站名稱，六種球友類型的底色各不相同」

#### Scenario: 檔案的格式與數量

- **WHEN** 讀取 `public/share/`
- **THEN** 恰為清單中每一頁兩個語系的檔案，皆為 1200×630 的 JPEG 且不超過 120 KB
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「每一張都是 1200×630 的 JPEG，沒有多餘或缺少的檔案」

#### Scenario: 圖文相符

- **WHEN** 比對產生時記下的文字與目前的翻譯檔
- **THEN** 完全相同；不同時訊息列出重新產生的指令
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上的文字與目前的翻譯檔相同」

#### Scenario: 翻譯 key 不存在

- **WHEN** 清單指向不存在的 key
- **THEN** 丟出含該 key 的錯誤，不產生空白的圖
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「讀不到的翻譯 key 會丟出錯誤」

#### Scenario: 頁面的 openGraph

- **WHEN** 以 `en` 產生小火慢燉型的 metadata
- **THEN** `openGraph` 含網站名稱、語系、替代語系，圖片為該型英文版的檔案，替代文字為圖上的名稱與標語
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「有自己預覽圖的頁面回傳完整的 openGraph，替代文字為圖上的文字」

#### Scenario: 圖片可重新產生

- **WHEN** 在 `nextjs-pickball/` 執行 `node scripts/build-share-images.mjs`
- **THEN** exit 0；目視每一張的文字完整，沒有缺字、截斷或與球重疊
- **驗收**：tasks.md 指令驗收 4.5 紀錄
