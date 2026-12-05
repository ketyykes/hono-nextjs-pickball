# Specification: i18n

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`，各範圍及其 namespace 見 Scenario「登記的範圍」。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由各頁 `page.tsx` 或區段 `layout.tsx` 以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace；server 專用的 namespace SHALL NOT 列入。

#### Scenario: 登記的範圍

- **WHEN** 讀取 `CLIENT_NAMESPACES`
- **THEN** 恰有四個範圍：`shell`（`navbar`、`account`、`localFallback`，由 `app/site-document.tsx` 傳）、`login`（`account`、`login`，登入頁）、`matchmaker`（`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`，`app/[locale]/matchmaker/layout.tsx`）、`scoreboard`（`sync`、`scoreboard`、`recording`，計分板頁 `app/[locale]/scoreboard/page.tsx`）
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

## ADDED Requirements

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

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內

change `i18n-matchmaker-play` 完成後，`HARDCODED_HAN_ALLOWLIST` SHALL NOT 有任何項目涵蓋本 change 翻譯的檔案（清單見下方 Scenario）。`components/matchmaker/` 與 `lib/matchmaker/` 兩個目錄項目 MUST 收窄為逐檔項目，只涵蓋其他 change 範圍內仍含漢字的檔案，各項的 `removeIn` 沿用原目錄項目的值。以下三檔例外，MUST 改列為 `removeIn: null` 的永久逐檔項目：`lib/matchmaker/round-storage.ts` 與 `lib/matchmaker/storage.ts` 只剩給開發者看的 `console.warn`；`lib/matchmaker/scoreboard-binding.ts` 的鎖定原因是 `round-lifecycle` 規定 `isTargetScoreLocked` 回傳的 zh-TW 參考值。

#### Scenario: 本 change 翻譯的檔案不被允許清單涵蓋

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `app/[locale]/matchmaker/page.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`、`lib/matchmaker/section-nav.ts`，以及 `components/matchmaker/` 下的 `MatchStage`、`CourtCard`、`RoundControls`、`RoundTimerBanner`、`RestingPanel`、`ScoreEntry`、`MatchmakerTabs`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`PlayerForm`、`PlayerList`、`PlayerCard`、`PlayerTile`、`ResetRosterDialog`（皆為 `.tsx`，路徑皆在 `nextjs-pickball/` 下）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案」

#### Scenario: matchmaker 目錄項目已收窄且三個例外檔為永久項目

- **WHEN** 讀取允許清單
- **THEN** 沒有 `path` 為 `nextjs-pickball/components/matchmaker/` 或 `nextjs-pickball/lib/matchmaker/` 的目錄項目；`nextjs-pickball/lib/matchmaker/round-storage.ts`、`nextjs-pickball/lib/matchmaker/storage.ts` 與 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 各有一個 `removeIn` 為 `null` 的逐檔項目
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，it 名稱「matchmaker 目錄項目已收窄且 round-storage、storage 與 scoreboard-binding 為永久逐檔項目」

#### Scenario: 對戰頁與參賽者頁範圍掃描不到寫死的漢字

- **WHEN** 執行 `hardcodedHan` 守門
- **THEN** 上述檔案掃描不到字串、樣板字串、JSX 文字與 JSX 屬性中的漢字
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」
