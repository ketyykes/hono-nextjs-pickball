# Specification: i18n

## ADDED Requirements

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

對戰分配的 `/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` SHALL 依語系輸出自己的 `<title>`，取 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 的 `metaTitle`，格式同既有頁（`<頁名> | 匹克球指南`）。`generateMetadata` MUST 位於 server component：client page 由該區段的 `layout.tsx` 匯出（`/matchmaker` 用 `app/[locale]/matchmaker/layout.tsx`），並經 `pageMetadata` 取值；回傳值只含 `title`。五頁兩語系 MUST 維持靜態產出。

#### Scenario: 五頁 generateMetadata 依語系回傳標題

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `app/[locale]/matchmaker/layout.tsx`、`players/layout.tsx`、`history/page.tsx`、`stats/layout.tsx`、`data/page.tsx` 的 `generateMetadata`
- **THEN** 中文依序為「對戰分配 | 匹克球指南」「參賽者名單 | 匹克球指南」「對戰歷史 | 匹克球指南」「球員統計 | 匹克球指南」「資料匯入匯出 | 匹克球指南」；英文依序為「Matchmaker | Pickleball Guide」「Player Roster | Pickleball Guide」「Match History | Pickleball Guide」「Player Stats | Pickleball Guide」「Data Import & Export | Pickleball Guide」且不含中日韓字元；回傳物件的 key 恰為 `title`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」

#### Scenario: 瀏覽器中的對戰分配頁面標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟五頁的 `/en` 網址與中文網址
- **THEN** 英文頁的 `<title>` 等於 `messages/en.json` 對應 namespace 的 `metaTitle` 且不含中日韓字元；中文頁的 `<title>` 等於上一個 Scenario 的中文值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」（`PAGE_CASES` 含五頁；E2E 驗收，合併前 gate）

#### Scenario: 加上頁面標題後五頁仍為靜態

- **WHEN** 清除 `nextjs-pickball/.next` 後執行 `pnpm --filter ./nextjs-pickball build`
- **THEN** 路由表中 `/[locale]/matchmaker`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/stats`、`/[locale]/matchmaker/data` 皆為 ●，預產路徑含 zh-TW 與 en
- **驗收**：tasks.md 指令驗收紀錄

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`，各範圍及其 namespace 見 Scenario「登記的範圍」。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由各頁 `page.tsx` 或區段 `layout.tsx` 以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace（含 `nextjs-pickball/components/ui/dialog.tsx` 用的 `ui`）；server 專用的 namespace SHALL NOT 列入。

#### Scenario: 登記的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** 恰有七個範圍：`shell`（`navbar`、`account`、`localFallback`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`，登入頁）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`、`ui`，`app/[locale]/matchmaker/layout.tsx`）、`scoreboard`（`sync`、`scoreboard`、`recording`、`ui`，計分板頁 `app/[locale]/scoreboard/page.tsx`）、`home`（`home`，`app/[locale]/page.tsx`）、`tour`（`tour`，`app/[locale]/tour/page.tsx`）、`quiz`（`quiz`，`app/[locale]/quiz/page.tsx`）；`guide` 為 server 專用，不在任何範圍內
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
