# Specification: i18n

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`，各範圍及其 namespace 見 Scenario「登記的範圍」。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由各頁 `page.tsx` 或區段 `layout.tsx` 以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace；server 專用的 namespace SHALL NOT 列入。

#### Scenario: 登記的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** 恰有六個範圍：`shell`（`navbar`、`account`、`localFallback`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`，登入頁）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`，`app/[locale]/matchmaker/layout.tsx`）、`scoreboard`（`sync`、`scoreboard`、`recording`，計分板頁 `app/[locale]/scoreboard/page.tsx`）、`home`（`home`，`app/[locale]/page.tsx`）、`tour`（`tour`，`app/[locale]/tour/page.tsx`）；`guide` 為 server 專用，不在任何範圍內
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
- **THEN** `scoreboard` 恰為 `["sync", "scoreboard", "recording"]`；其他所有範圍皆不含 `scoreboard` 與 `recording`
- **驗收**：`nextjs-pickball/i18n/client-namespaces-scoreboard.test.ts`，it 名稱「scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace」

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

## ADDED Requirements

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
