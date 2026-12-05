# Specification: i18n

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`：`shell`（`navbar`、`account`、`localFallback`）、`login`（`account`、`login`）、`matchmaker`（`sync`、`errors`）、`scoreboard`（`sync`）。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由登入頁、matchmaker layout、計分板頁以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace；server 專用的 namespace SHALL NOT 列入。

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
- **THEN** `matchmaker` 恰為 `["sync", "errors"]`；`shell`、`login`、`scoreboard` 皆不含 `errors`
- **驗收**：`nextjs-pickball/i18n/client-namespaces.test.ts`，it 名稱「matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors」

#### Scenario: errors 翻譯只進入對戰分配區段的頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/en` 與 `/en/matchmaker` 的 HTML
- **THEN** `/en` 不含 `errors.score.emptyField` 的英文值；`/en/matchmaker` 含該值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/core-errors.spec.ts`，test 名稱「errors 翻譯只序列化進對戰分配區段的頁面」（E2E 驗收，合併前 gate）

### Requirement: 寫死漢字的允許清單只減不增

允許清單為 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 匯出的陣列，每項為 `{ path, removeIn, reason }`：`path` 為 repo root 相對路徑（以 `/` 結尾為目錄前綴，否則為單一檔案）；`removeIn` 為負責移除的後續 change id，永久保留者為 `null`；`reason` 非空。初始清單為 change `i18n-routing-foundation` 開始時所有含漢字介面文字的路徑（`app/` 以檔案為單位，其餘以第二層目錄或單一檔案為單位），該 change 已翻譯的三個檔 SHALL NOT 列入。清單 SHALL 只減不增，以**涵蓋範圍**判定：不得擴大涵蓋範圍，也不得放寬既有項目；把目錄項目換成其範圍內的逐檔項目屬於收窄，允許，負責的 change 可在 design 寫明理由後將收窄後的項目設為永久。`packages/pickball-core/src` 下的項目 MUST 以單一檔案為單位。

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
