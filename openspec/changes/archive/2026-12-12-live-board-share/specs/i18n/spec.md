# Specification: i18n

## ADDED Requirements

### Requirement: 看板頁的翻譯範圍

`CLIENT_NAMESPACES.live` SHALL 恰為 `["liveBoard"]`，由 `nextjs-pickball/app/[locale]/live/page.tsx` 以巢狀 `NextIntlClientProvider` 傳入；其他範圍 SHALL NOT 含 `liveBoard`。`liveBoard` 同時是看板頁 metadata 的 namespace：`nextjs-pickball/i18n/page-metadata.ts` 的 `PageNamespace` MUST 加入 `"liveBoard"`，`app/[locale]/layout.metadata.test.ts` 的 `PAGE_GENERATORS` MUST 加入看板頁，使「各頁不覆蓋 Open Graph」涵蓋它。主持人端的分享文案放在 `matchStage.liveShare`，沿用既有 `matchmaker` 範圍，該範圍不變。

#### Scenario: 看板頁的翻譯範圍只有 liveBoard

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** `live` 恰為 `["liveBoard"]`；其他每個範圍皆不含 `liveBoard`；`matchmaker` 範圍與變更前相同
- **驗收**：`nextjs-pickball/i18n/client-namespaces-live.test.ts`，it 名稱「live 範圍恰為 liveBoard，其他範圍不含 liveBoard」

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`，各範圍及其 namespace 見 Scenario「登記的範圍」。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由各頁 `page.tsx` 或區段 `layout.tsx` 以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace（含 `nextjs-pickball/components/ui/dialog.tsx` 用的 `ui`）；server 專用的 namespace SHALL NOT 列入。

#### Scenario: 登記的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** 恰有八個範圍：`shell`（`navbar`、`account`、`localFallback`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`，登入頁）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`、`ui`，`app/[locale]/matchmaker/layout.tsx`）、`scoreboard`（`sync`、`scoreboard`、`recording`、`ui`，計分板頁 `app/[locale]/scoreboard/page.tsx`）、`home`（`home`，`app/[locale]/page.tsx`）、`tour`（`tour`，`app/[locale]/tour/page.tsx`）、`quiz`（`quiz`，`app/[locale]/quiz/page.tsx`）、`live`（`liveBoard`，`app/[locale]/live/page.tsx`）；`guide` 為 server 專用，不在任何範圍內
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

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

兩個語系的公開頁 SHALL 都可被搜尋引擎索引：`app/[locale]/layout.tsx` 的 `generateMetadata` SHALL NOT 輸出 `robots`；`/login`、`/health`、`/live` 兩語系照常 noindex。layout MUST 以 `nextjs-pickball/i18n/seo.ts` 的 `openGraphFor(locale)` 輸出 `openGraph`：`zh-TW` 為 `{ locale: "zh_TW", alternateLocale: ["en_US"] }`，`en` 為 `{ locale: "en_US", alternateLocale: ["zh_TW"] }`；各頁 `generateMetadata` SHALL NOT 回傳 `openGraph`（淺層合併會整個蓋掉）。hreflang 由 next-intl 中間件的 `Link` 回應標頭提供，`routing` SHALL NOT 設 `alternateLinks: false`。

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

