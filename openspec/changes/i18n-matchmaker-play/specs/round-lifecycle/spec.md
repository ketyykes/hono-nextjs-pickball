# Specification: round-lifecycle

## MODIFIED Requirements

### Requirement: 回合操作的失敗訊息依語系呈現

對戰頁（`nextjs-pickball/app/[locale]/matchmaker/page.tsx`）顯示產生本輪、重排、送出比分與換人四種操作的失敗訊息時，MUST 經 `describeError`（見 `i18n`「錯誤訊息依錯誤碼取當前語系文案」）以失敗結果的 `errorCode` 取目前語系的文案：`/en` 顯示英文，`/` 顯示與核心 `message` 逐字相同的中文。`useRoundStore`、`useRemoteRoundStore` 自行組成的失敗（例如雲端資料尚未載入）SHALL NOT 帶中文 `message`，改帶 `messageKey`（`roundStore` namespace 的 key），`code` 不變；對戰頁 MUST 以 `useTranslations("roundStore")` 呈現。其餘沒有 `errorCode` 的失敗 SHALL 原樣顯示其 `message`。訊息的顯示位置、`role="alert"` 與清除時機不變。

#### Scenario: 英文語系下產生本輪與重排的失敗顯示英文

- **GIVEN** 測試語系為 `en`；`useRoundStore` 的替身令 `generateRound` 回傳核心 `createRound` 以空名單產生的失敗結果、`resetIncompleteMatches` 回傳核心 `resetIncompleteMatches(null, …)` 的失敗結果
- **WHEN** 渲染對戰頁並依序觸發產生本輪與重排
- **THEN** `role="alert"` 的文字依序為 `en.json` 的 `errors.round.emptyRoster` 與 `errors.round.noRoundToReset`，皆不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，it 名稱「英文語系下產生本輪與重排的失敗顯示英文訊息」

#### Scenario: 英文語系下送出比分與換人的失敗訊息為英文

- **GIVEN** 測試語系為 `en`；`useRoundStore` 的替身令 `submitScore` 回傳核心 `submitScore` 以空白比分產生的失敗結果、`swapMatchPlayer` 回傳核心 `swapMatchPlayer` 以不存在的場次產生的失敗結果
- **WHEN** 渲染對戰頁並依序觸發送出比分與換人
- **THEN** 對戰頁交給場次舞台的 `submitError.message` 與 `swapError.message` 依序為 `errors.score.emptyField` 與 `errors.swap.matchNotFound` 的英文值
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，it 名稱「英文語系下送出比分與換人的失敗訊息為英文」

#### Scenario: 中文語系下的失敗訊息與核心 message 逐字相同

- **GIVEN** 測試語系為 `zh-TW`，替身同上兩個 Scenario
- **WHEN** 依序觸發四種操作
- **THEN** 四則顯示的訊息各自與該失敗結果的 `message` 逐字相同
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，it 名稱「中文語系下四種失敗訊息與核心 message 逐字相同」

#### Scenario: 沒有錯誤碼的失敗原樣顯示 message

- **GIVEN** 測試語系為 `en`；替身的 `generateRound` 回傳 `{ ok: false, code: "empty-roster", message: "雲端資料尚未載入完成，請稍後再試。" }`（沒有 `errorCode`）
- **WHEN** 觸發產生本輪
- **THEN** `role="alert"` 的文字恰為「雲端資料尚未載入完成，請稍後再試。」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，it 名稱「沒有錯誤碼的失敗在英文語系仍顯示原訊息」

#### Scenario: 英文對戰頁送出空白比分顯示英文錯誤

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 2 位參賽者，本機回合含一場單打未完成場次
- **WHEN** 開啟 `/en/matchmaker`，在該場的比分輸入區（`data-testid="court-<id>-score-entry"`）不填比分直接送出；再開啟 `/matchmaker` 做同樣操作
- **THEN** 前者該區的 `role="alert"` 為「Enter scores for both teams, then try again.」；後者為「兩隊比分皆須填寫，請輸入完整比分後再試一次。」
- **驗收**：`nextjs-pickball/tests/e2e/i18n/core-errors.spec.ts`，test 名稱「英文對戰頁送出空白比分顯示英文錯誤，中文對戰頁不變」（E2E 驗收，合併前 gate）

#### Scenario: 本機回合 store 沒有回合時的失敗回傳 roundStore 的 key

- **GIVEN** 本機回合為 `null`
- **WHEN** 呼叫本機回合 store 的 `submitScore`、`setTargetScore`、`setTimerDuration`、`startTimer`、`swapMatchPlayer`
- **THEN** 五個結果的 `ok` 皆為 `false`、`code` 與變更前相同，`messageKey` 皆為 `noActiveRound`，且結果物件沒有 `message` 欄位
- **驗收**：`nextjs-pickball/hooks/useRoundStore.test.tsx`，it 名稱「沒有回合時的失敗回傳 roundStore 的 noActiveRound key 而非中文訊息」

#### Scenario: 雲端回合 store 自組的失敗回傳 roundStore 的 key

- **GIVEN** 雲端回合 store 依序處於：雲端資料載入中；已同步但名單同步狀態為 `loading`；同一場次的送出仍在途；已同步但沒有回合
- **WHEN** 依序呼叫 `generateRound`、`submitScore`、再次 `submitScore` 同一場次、`submitScore`
- **THEN** 四個結果的 `messageKey` 依序為 `cloudNotReady`、`rosterNotReady`、`submitInProgress`、`noActiveRound`，結果物件皆沒有 `message` 欄位，`code` 與變更前相同
- **驗收**：`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`，it 名稱「雲端回合 store 自組的失敗回傳 roundStore 的 key 而非中文訊息」

#### Scenario: hooks 自組的失敗依語系顯示

- **GIVEN** `useRoundStore` 的替身令 `generateRound` 回傳 `{ ok: false, code: "empty-roster", messageKey: "cloudNotReady" }`
- **WHEN** 測試語系為 `en` 時觸發產生本輪；再以 `zh-TW` 重新渲染並觸發
- **THEN** 前者 `role="alert"` 的文字恰為 `en.json` 的 `roundStore.cloudNotReady` 且不含中日韓字元；後者恰為「雲端資料尚未載入完成，請稍後再試。」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx`，it 名稱「hooks 自組的失敗依語系顯示 roundStore 的文案」
