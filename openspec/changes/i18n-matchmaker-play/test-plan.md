# Test Plan: i18n-matchmaker-play

<!--
  RED-phase commitment document. Do NOT describe implementation logic —
  only "what to test, expected outcome, why first".
  Apply reads this repeatedly as the source of "what to RED next".

  The `Tier` column is REQUIRED for every row (values: unit | integration | e2e).
-->

> **Test name 欄**：寫的是 it／test 的**中文名稱**。專案慣例以 it 名稱作為 spec 驗收錨點，名稱必須與 spec 的「驗收」逐字一致。路徑皆在 `nextjs-pickball/` 下。
>
> **Why first 欄的紅燈來源**：
> - `TDD（真紅）`：實作前必紅。來源有三種：英文語系的斷言、新模組不存在、允許清單收窄後的守門。
> - `regression guard`：加入或沿用時即為綠，只守中文逐字不變。不得宣稱看過紅燈。
> - `E2E 驗收（合併前 gate）`：實作期間不執行，由 coordinator 在合併前跑，不得宣稱看過紅燈。
>
> **英文測試的寫法**：一律 `setTestLocale("en")`。期望值從 `@/messages/en.json` 取，不寫死英文字面量。「不含中日韓字元」以 `@/tests/cjk` 的 `CJK_PATTERN` 判定。帶參數的期望值以 `createTranslator({ locale: "en", messages: en, namespace })` 渲染後比對，與 L3 的 `core-error-messages.test.ts` 相同。

## i18n

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

> 本節以 L4 封存後的主 spec 形狀撰寫（Wave 3 裁定：本文只寫原則，範圍清單在 Scenario「登記的範圍」）。L4 建立的 `client-namespaces-scoreboard.test.ts` 與 `tests/e2e/i18n/scoreboard.spec.ts` 在本棒是既有檔，零修改。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors（`i18n/client-namespaces.test.ts`）；scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace（`i18n/client-namespaces-scoreboard.test.ts`，L4 建立） | 登記的範圍 | `matchmaker`、`scoreboard` 的成員由兩個 it 鎖定（見下一列與 L4 的 it）；範圍總數為 4、`shell`／`login` 的成員與傳入位置以 tasks 7.4 的閱讀紀錄確認 | `matchmaker` 部分同下一列（TDD 真紅）；`scoreboard` 部分為 regression guard（既有、零修改） | unit |
| 只保留指定的 namespace，未列出的不會出現在結果；未指定任何 namespace 時回傳空物件（`i18n/pick-messages.test.ts`） | pickMessages 只保留指定的 namespace | 既有斷言不變 | regression guard（既有，零修改） | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔（`messages/messages.test.ts`） | 登記表的 namespace 都存在 | `CLIENT_NAMESPACES.matchmaker` 新增五項後，每項都是兩個翻譯檔的頂層 key | regression guard（既有、零修改；GREEN 若漏加翻譯檔 namespace 會轉紅） | unit |
| 頁面 HTML 不含其他路由的翻譯文案（`tests/e2e/i18n/routing.spec.ts`） | 頁面 HTML 不含其他路由的翻譯 | 既有斷言不變 | E2E 驗收（合併前 gate）；既有 | e2e |
| 首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案（`tests/e2e/i18n/namespaces.spec.ts`） | 首頁不含登入頁與同步提示的翻譯 | 既有斷言不變 | E2E 驗收（合併前 gate）；既有 | e2e |
| matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors（`i18n/client-namespaces.test.ts`） | errors 只登記在對戰分配範圍 | `CLIENT_NAMESPACES.matchmaker` `toEqual(["sync","errors","matchmakerNav","matchmakerLabels","matchStage","roundStore","players"])`（完整比對成員與順序）；`shell`、`login`、`scoreboard` 不含 `"errors"` | TDD（真紅：既有檔改期望值與 it 名稱，見 design「既有測試檔變動清單」第 1 項；改完時 `matchmaker` 仍為兩項，斷言失敗而非型別錯誤） | unit |
| errors 翻譯只序列化進對戰分配區段的頁面（`tests/e2e/i18n/core-errors.spec.ts`） | errors 翻譯只進入對戰分配區段的頁面 | 既有斷言不變 | E2E 驗收（合併前 gate）；既有 | e2e |
| scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace（`i18n/client-namespaces-scoreboard.test.ts`，L4 建立） | 計分板範圍含計分板與錄影的翻譯 | 既有斷言不變；本棒新增的五個 namespace 不是 `scoreboard`／`recording` | regression guard（既有、零修改） | unit |
| 計分板與錄影的翻譯只序列化進計分板頁（`tests/e2e/i18n/scoreboard.spec.ts`，L4 建立） | 計分板與錄影的翻譯只進入計分板頁 | 既有斷言不變 | E2E 驗收（合併前 gate）；既有 | e2e |
| 對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面（`tests/e2e/i18n/matchmaker-play.spec.ts`） | 對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面 | `request.get` 取 HTML：`/en` 不含 `en.matchStage.page.description`、`en.roundStore.cloudNotReady`；`/en/matchmaker`、`/en/matchmaker/players` 皆含兩者 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 實力分級的英文資料模組與中文版結構一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文實力分級與中文版筆數相同且逐筆 level 一致（`data/guide/skillLevels.en.test.ts`） | 英文與中文實力分級逐筆結構一致 | `skillLevelsEn.length === skillLevels.length === 10`；`skillLevelsEn.map(l => l.level)` `toEqual` `skillLevels.map(l => l.level)` | TDD（真紅：`./skillLevels.en` 不存在，匯入失敗） | unit |
| 英文實力分級的名稱與說明皆為非空且不含中日韓字元（`data/guide/skillLevels.en.test.ts`） | 英文實力分級文字完整且不含中日韓字元 | 每筆 `name.trim()`、`description.trim()` 非空，且 `CJK_PATTERN.test(...)` 為 false；違規以 level 列出 | TDD（真紅：同上） | unit |
| 英文實力分級只以型別匯入中文模組（`data/guide/skillLevels.en.test.ts`） | 英文模組只以型別匯入中文模組 | 以 TypeScript 編譯器 API 解析 `data/guide/skillLevels.en.ts`：指向 `./skillLevels` 的匯入皆 `isTypeOnly`；無 `export … from`；檔案存在 | TDD（真紅：檔案不存在，讀檔失敗） | unit |

### Requirement: 對戰分配區段的邏輯模組只回傳翻譯 key

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| matchmakerSectionTabs 回傳 matchmakerNav 的 key 且兩個翻譯檔皆有（`lib/matchmaker/section-nav.keys.test.ts`） | 區段導覽分頁回傳翻譯 key | `matchmakerSectionTabs("/matchmaker").map(t => t.labelKey)` `toEqual(["play","players","history","data","stats"])`；每個 key 在 `zhTW.matchmakerNav.tabs` 與 `en.matchmakerNav.tabs` 皆存在；每筆 `"label" in tab` 為 false | TDD（真紅：`labelKey` 為 `undefined`；`zhTW.matchmakerNav` 不存在） | unit |
| 對戰分配區段的四個邏輯模組只以型別匯入翻譯檔且不匯入 next-intl（`lib/matchmaker/round-store-failure.keys.test.ts`） | 四個邏輯模組不匯入 next-intl 與翻譯檔的值 | 以 TypeScript 編譯器 API 解析 `lib/matchmaker/section-nav.ts`、`lib/matchmaker/round-store-failure.ts`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`：無 `next-intl` 開頭的匯入；`messages/` 的匯入皆 type-only；無指向 `messages/` 的 `export … from`；四檔皆存在 | TDD（真紅：`round-store-failure.ts` 不存在，讀檔失敗。其餘三檔的匯入規則在變更前即成立，屬同一 it 內的守門） | unit |

### Requirement: 對戰頁與參賽者頁不在寫死漢字的允許清單內

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案（`i18n/hardcoded-han-matchmaker.test.ts`） | 本 change 翻譯的檔案不被允許清單涵蓋 | 對 spec 列出的 20 個路徑，逐一檢查 `HARDCODED_HAN_ALLOWLIST` 沒有任何項目涵蓋它（目錄前綴或同路徑）；違規以路徑與項目列出 | TDD（真紅：`page.tsx`、`players/page.tsx` 兩個逐檔項目與兩個目錄項目仍涵蓋；兩支 hook 的逐檔項目已於 A 組移除） | unit |
| matchmaker 目錄項目已收窄且 round-storage、storage 與 scoreboard-binding 為永久逐檔項目（`i18n/hardcoded-han-matchmaker.test.ts`） | matchmaker 目錄項目已收窄且三個例外檔為永久項目 | 沒有 `path` 為 `nextjs-pickball/components/matchmaker/` 或 `nextjs-pickball/lib/matchmaker/` 的項目；`lib/matchmaker/round-storage.ts`、`lib/matchmaker/storage.ts`、`lib/matchmaker/scoreboard-binding.ts` 各恰一項，`removeIn === null` | TDD（真紅：目錄項目仍在、三個逐檔項目不存在） | unit |
| 原始碼中寫死的漢字都在允許清單內（`i18n/hardcodedHan.test.ts`） | 對戰頁與參賽者頁範圍掃描不到寫死的漢字 | 收窄後，本棒檔案仍含漢字者會被列出；全部搬完後綠 | TDD（真紅：既有守門、檔案零修改。tasks 5.4 先收窄允許清單並單檔跑本測試，貼出轉紅輸出，列出的應恰為尚未翻譯的純呈現檔：`page.tsx`、`players/page.tsx`、`EmptyStage`、`EmptyMatches`、`EmptyRoster`、`ResetRosterDialog`；同一 GREEN 搬完後轉綠） | unit |

## round-lifecycle

### Requirement: 回合操作的失敗訊息依語系呈現（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下產生本輪與重排的失敗顯示英文訊息（`app/[locale]/matchmaker/page.errors.test.tsx`） | 英文語系下產生本輪與重排的失敗顯示英文 | 既有斷言不變 | regression guard（既有、零修改；page 改走 `describeRoundFailure` 後須維持綠） | unit |
| 英文語系下送出比分與換人的失敗訊息為英文（同檔） | 英文語系下送出比分與換人的失敗訊息為英文 | 既有斷言不變 | regression guard（既有） | unit |
| 中文語系下四種失敗訊息與核心 message 逐字相同（同檔） | 中文語系下的失敗訊息與核心 message 逐字相同 | 既有斷言不變 | regression guard（既有） | unit |
| 沒有錯誤碼的失敗在英文語系仍顯示原訊息（同檔） | 沒有錯誤碼的失敗原樣顯示 message | 既有斷言不變（無 `messageKey` 時仍走 `describeError` 的退回路徑） | regression guard（既有；殺「有 message 也當 messageKey 查」變異） | unit |
| 英文對戰頁送出空白比分顯示英文錯誤，中文對戰頁不變（`tests/e2e/i18n/core-errors.spec.ts`） | 英文對戰頁送出空白比分顯示英文錯誤 | 既有斷言不變 | E2E 驗收（合併前 gate）；既有 | e2e |
| 沒有回合時的失敗回傳 roundStore 的 noActiveRound key 而非中文訊息（`hooks/useRoundStore.test.tsx`，新增 it） | 本機回合 store 沒有回合時的失敗回傳 roundStore 的 key | `useRoundStore({ players: [], updatePlayer })`（訪客、無回合）下呼叫 `submitScore`、`setTargetScore(15)`、`setTimerDuration(10)`、`startTimer()`、`swapMatchPlayer(...)`：五個結果 `ok === false`、`code` 依序為 `SUBMIT_SCORE_FAILURE_CODE.MATCH_NOT_FOUND`、`SET_TARGET_SCORE_FAILURE_CODE.SCORING_STARTED`、`SET_TIMER_DURATION_FAILURE_CODE.SCORING_STARTED`、`START_TIMER_FAILURE_CODE.NOT_CONFIGURED`、`SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_FOUND`；`messageKey === "noActiveRound"`；`"message" in result` 為 false；`Object.keys(zhTW.roundStore)` 含 `noActiveRound` | TDD（真紅：現為 `message` 中文、無 `messageKey`） | unit |
| 雲端回合 store 自組的失敗回傳 roundStore 的 key 而非中文訊息（`hooks/useRemoteRoundStore.test.tsx`，新增 it） | 雲端回合 store 自組的失敗回傳 roundStore 的 key | 沿用同檔 harness：① GET 未回應時 `generateRound` → `messageKey === "cloudNotReady"`；② `mountSynced(round, …, { rosterSyncStatus: "loading" })` 下 `submitScore` → `"rosterNotReady"`；③ `onDeferred` 的送出在途時再送同場 → `"submitInProgress"`；④ `mountSynced(null, …)` 下 `submitScore` → `"noActiveRound"`。四者皆 `"message" in result` 為 false，`code` 與既有測試斷言相同 | TDD（真紅：同上） | unit |
| hooks 自組的失敗依語系顯示 roundStore 的文案（`page.errors.test.tsx`，新增 it） | hooks 自組的失敗依語系顯示 | `generateOverride = { ok: false, code: "empty-roster", messageKey: "cloudNotReady" }`；`en` 下觸發產生本輪後 `role="alert"` 文字 `toBe(en.roundStore.cloudNotReady)` 且不命中 `CJK_PATTERN`；`setTestLocale("zh-TW")` 重新渲染後為「雲端資料尚未載入完成，請稍後再試。」 | TDD（真紅：page 仍以 `describeError` 退回 `message`，`message` 為 `undefined`，畫面無文字） | unit |

## match-stage

### Requirement: 計時器顯示與時間到提示（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 已設定計時長度且尚未開始時顯示可點擊的開始計時按鈕；不計時或計時已開始時不顯示開始計時按鈕；點擊開始計時會呼叫注入的 startTimer 一次（`components/matchmaker/RoundControls.test.tsx`） | 已設定計時長度且尚未開始時顯示開始計時按鈕；不計時或已開始時不顯示開始計時按鈕；點擊開始計時委派 startTimer | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 倒數期間顯示 mm:ss 格式的剩餘時間且每秒遞減；時間到時顯示帶 role alert 的時間到大字與繁體中文提示文案；時間到提示文案說明同分可直接送出平手而非再打一球；時間到時播放提示音，同一次到期不因重新渲染而重複播放（`components/matchmaker/RoundTimerBanner.test.tsx`） | 倒數期間顯示剩餘時間且每秒遞減；時間到顯示大字時間到與提示；提示文案說明同分可直接送出平手；時間到播放提示音且只播一次（zh-TW 文案逐字不變，此 MODIFIED 只改文案來源的敘述） | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 計時到期不自動結束任何場次，仍可手動送出比分；開始計時後快轉至到期會顯示時間到並觸發一次提示音（`tests/e2e/specs/round-timer.spec.ts`） | 計時到期不自動結束任何場次；開始計時後快轉至到期會顯示時間到並觸發一次提示音 | 既有斷言不變 | regression guard（既有、零修改；E2E 合併前 gate） | e2e |

### Requirement: 對戰頁路由與 matchmaker 區段動線（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 目前路徑對應的分頁為 active，其餘分頁為非 active（`lib/matchmaker/section-nav.test.ts`） | 區段導覽標示目前所在頁 | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 對戰頁可經 /matchmaker 開啟並顯示場次舞台；區段導覽可在對戰頁與參賽者名單頁之間來回切換；可由對戰頁的區段導覽點擊進入統計頁（`tests/e2e/specs/match-stage.spec.ts`） | 對戰頁可經路由開啟；兩頁可互相切換；統計分頁納入區段導覽並可點擊進入 | 既有斷言不變 | regression guard（既有、零修改；E2E 合併前 gate） | e2e |

### Requirement: 目標分數選擇器（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 目標分數選項為 11／15／21 且預設選中 11；本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因；回合存在但尚未開始計分時目標分數選擇器 enabled 且變更委派 setTargetScore（`components/matchmaker/RoundControls.test.tsx`） | 選項為 11／15／21 且預設 11；本輪已開始計分時鎖定；回合存在但尚未開始計分時仍可更改（鎖定原因文字取自 `matchStage.controls.targetScoreLocked`，zh-TW 值與變更前逐字相同） | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 目標分數 radiogroup 支援方向鍵導覽與 roving tabindex（`tests/e2e/specs/match-stage.spec.ts`） | 方向鍵導覽與 roving tabindex（C1 加 `flex-wrap` 的是計時 radiogroup，目標分數 radiogroup 不動） | 既有斷言不變 | regression guard（既有、零修改；E2E 合併前 gate） | e2e |

### Requirement: 對戰頁與區段導覽依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下區段導覽的可及名稱與五個分頁名稱為英文（`components/matchmaker/MatchmakerTabs.en.test.tsx`） | 英文語系的區段導覽 | `usePathname` 替身回 `/matchmaker`；`getByRole("navigation", { name: en.matchmakerNav.ariaLabel })`；五個 link 的文字依序等於 `en.matchmakerNav.tabs.{play,players,history,data,stats}`；第一個 `aria-current="page"`；`nav.textContent` 不命中 `CJK_PATTERN` | TDD（真紅：`matchmakerNav` 不存在，文字為中文） | unit |
| 英文語系下區段導覽帶不隨語系變動的列印隱藏標記（`components/matchmaker/MatchmakerTabs.en.test.tsx`） | 英文語系的區段導覽（apply 期追加：主 spec `visual-export` 列印隱藏全站導覽） | 英文渲染 `MatchmakerTabs`，nav 的 `data-section-nav` 為 `matchmaker` | TDD（真紅，apply 期追加，見 design Open Questions 8） | unit |
| 列印樣式以不隨語系變動的標記隱藏區段導覽（`components/matchmaker/MatchmakerTabs.en.test.tsx`） | 同上 | `app/globals.css` 含 `nav[data-section-nav="matchmaker"]`，且沒有任何 `aria-label="` 後接漢字的選擇器 | TDD（真紅，apply 期追加） | unit |
| 目前路徑對應的分頁為 active，其餘分頁為非 active；分頁清單依序為對戰、參賽者、歷史、資料與統計五筆；統計頁路徑下只有統計分頁為 active（`lib/matchmaker/section-nav.test.ts`） | 中文分頁清單與 active 判定不變 | 既有斷言不變；只改 import 為 `@/tests/zh-text/section-nav`（design 變動清單第 2 項） | regression guard（既有） | unit |
| 英文對戰頁的標題、區段導覽與空白球場為英文（`tests/e2e/i18n/matchmaker-play.spec.ts`） | 英文對戰頁的標題與空白球場 | 空名單下開 `/en/matchmaker`：`h1` 為 `en.matchStage.page.title`；說明、`en.matchStage.emptyStage.noPlayersTitle`、`noPlayersDescription`、`addPlayers` 連結可見；`main` 標題區、空白球場區、區段導覽的 `innerText` 不命中 `CJK_PATTERN` | E2E 驗收（合併前 gate） | e2e |

### Requirement: 本輪設定控制項依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下本輪設定的群組標籤、選項與操作按鈕為英文（`components/matchmaker/RoundControls.en.test.tsx`） | 英文語系下本輪設定的標籤與選項 | 三個 `radiogroup` 的可及名稱依序為 `en.matchStage.controls.{format,targetScore,timer}`；場地數標籤文字 `courtCount` 可見，加減按鈕名稱為 `decreaseCourts`／`increaseCourts`；對戰方式選項為 `en.matchmakerLabels.format.{singles,doubles}`；計時選項為 `timerOff` 與以 `minutes` 10／15／20 渲染的 `timerOption`；產生按鈕為 `generate`；`container.textContent` 不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 英文語系下人數不足說明依對戰方式與人數呈現英文單複數（同檔） | 英文語系下人數不足說明的單複數 | 單打、可出場 1 人：說明 `toBe` 以 `{format:"singles",required:2,available:1}` 渲染的 `insufficientPlayers`；雙打、可出場 3 人：以 `{format:"doubles",required:4,available:3}` 渲染；兩者不同（單複數分支不同）且皆不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 英文語系下計分已開始時目標分數與計時的鎖定原因為英文（同檔） | 英文語系下的鎖定原因 | 回合含一場已完成場次：`getByText(en.matchStage.controls.targetScoreLocked)`、`getByText(en.matchStage.controls.timerLocked)` 皆存在 | TDD（真紅） | unit |
| 計時選項為不計時／10／15／20 分鐘且預設選中不計時；可出場人數不足一場時產生按鈕 disabled 並顯示繁體中文原因；本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因；本輪已開始計分時計時控制項 disabled 並顯示鎖定原因（`RoundControls.test.tsx`） | 中文本輪設定逐字不變 | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 中文語系下 RoundControls 的人數不足說明各分支與變更前逐字相同（`components/matchmaker/RoundControls.en.test.tsx`） | 中文本輪設定逐字不變 | 雙打可出場 3 人、單打 1 人、單打 0 人三種情境的人數不足說明整句 `toBe` `main` 上的中文字面量（`format` select 兩支皆渲染） | regression guard（apply 期追加：L4 verify 教訓「select／plural 每個分支都要渲染斷言」，既有測試只以正規式比對部分字串；加入即綠） | unit |

### Requirement: 場地卡依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下場地標題、隊名、勝與平手標籤為英文（`components/matchmaker/CourtCard.en.test.tsx`） | 英文語系下場地標題、隊名與勝負標籤 | 已完成單打（teamA 勝）：標題為以 `{number}` 渲染的 `court.title`；兩隊名為 `matchmakerLabels.team.{teamA,teamB}`；`court.win` 可見；平手場次可見 `matchmakerLabels.draw`；卡片文字移除球員姓名後不命中 `CJK_PATTERN`（球員姓名用英文） | TDD（真紅） | unit |
| 英文語系下雙打組成標示為英文（同檔） | 英文語系下雙打組成標示 | 依序以 `mixed`、`mens`、`womens`、`general` 渲染，可見文字依序為 `matchmakerLabels.doublesComposition.*` 的英文值 | TDD（真紅） | unit |
| 英文語系下計分板入口、計分中標示與換人操作為英文（同檔） | 英文語系下計分板入口、計分中標示與換人操作 | 有槽：`court.scoring` 與 `court.continueScoring`；無槽：`court.openScoreboard`；休息名單無 active 時換人 combobox 的 `aria-label` `toBe` 以 `{name}` 渲染的 `court.swapTriggerNoCandidate` | TDD（真紅） | unit |
| 英文語系下比分輸入與球員格的性別、強度與觸頂標示為英文（同檔） | 英文語系下比分輸入與球員格 | 兩個比分欄 label 依序為以 `{team:"teamA"}`、`{team:"teamB"}` 渲染的 `scoreEntry.teamScore`（各自分別斷言，能抓到兩隊對調）；送出按鈕 `scoreEntry.submit`；強度 8.00 的球員格含以 `{gender:<該員列舉值>, rating:"8.00"}` 渲染的 `matchmakerLabels.playerSummary` 與 `matchStage.tile.atUpperBound` | TDD（真紅） | unit |
| 雙打場次顯示男雙女雙混雙或一般雙打的組成標示；休息名單無 active 球員可換時換人操作停用並顯示無可換之人（`CourtCard.test.tsx`） | 中文場地卡逐字不變 | 既有斷言不變 | regression guard（既有、零修改） | unit |
| 中文語系下 CourtCard 的球員格與比分欄位各分支與變更前逐字相同（`components/matchmaker/CourtCard.en.test.tsx`） | 中文場地卡逐字不變 | 「男 · 強度 8.00」「女 · 強度 1.00」「其他 · 強度 4.50」（`playerSummary` select 三支）、「第 2 場地」「第 2 場地比分」、兩隊比分欄位標籤逐字 | regression guard（apply 期追加，理由同上；加入即綠） | unit |
| 中文語系下 CourtCard 的計分板入口與換人觸發器各分支與變更前逐字相同（`components/matchmaker/CourtCard.en.test.tsx`） | 中文場地卡逐字不變 | 計分中、繼續計分、進入計分板、有可換之人時的換人可及名稱與「換人」逐字 | regression guard（apply 期追加，理由同上；加入即綠） | unit |

### Requirement: 休息名單與計時提示依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下休息次數以英文單複數呈現（`components/matchmaker/RestingPanel.en.test.tsx`） | 英文語系下休息次數的單複數 | 兩人休息 1、3 次：各自 `getByText` 以 `{count}` 1、3 渲染的 `matchStage.resting.restCount`；兩字串的英文名詞形式不同 | TDD（真紅） | unit |
| 英文語系下休息名單為空時區分全員出場與全員暫停出場的英文文案（同檔） | 英文語系下休息名單為空的兩種文案 | `hasActivePlayers` true → `resting.allPlaying`；false → `resting.allPaused` | TDD（真紅） | unit |
| 英文語系下時間到大字與提示為英文（`components/matchmaker/RoundTimerBanner.en.test.tsx`） | 英文語系下時間到提示 | 已到期：`getByRole("alert")` 內含 `timer.expiredTitle` 與 `timer.expiredMessage`，`textContent` 不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 休息名單顯示姓名顏色標記與累計休息次數；休息名單為空時區分本輪全員出場與全員暫停出場兩種文案（`RestingPanel.test.tsx`）；時間到時顯示帶 role alert 的時間到大字與繁體中文提示文案（`RoundTimerBanner.test.tsx`） | 中文休息名單與計時提示逐字不變 | 既有斷言不變 | regression guard（既有、零修改） | unit |

### Requirement: 英文對戰頁在手機寬度不溢出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文對戰頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出（`tests/e2e/i18n/matchmaker-play.spec.ts`） | 英文對戰頁在窄螢幕不溢出 | `addInitScript` 種 5 位英文姓名名單＋一場雙打 pending 回合（一人休息）；`setViewportSize` 320 與 375 各一次：`documentElement.scrollWidth <= clientWidth`；本輪設定區、場地卡內每個 `button`、`a` 與 `[role=combobox]` 的 `scrollWidth <= clientWidth`（失敗訊息列出元素文字；行內連結的 scrollWidth／clientWidth 恆為 0，不會被判溢出） | E2E 驗收（合併前 gate） | e2e |
| 英文對戰頁的本輪設定、場地卡與休息名單為英文（同檔） | 英文對戰頁的場地卡與本輪設定不含中日韓字元 | 同名單、桌面寬度：區段導覽、標題區、本輪設定區、場地卡、休息名單的 `innerText` 不命中 `CJK_PATTERN`（匯出／列印區塊排除） | E2E 驗收（合併前 gate） | e2e |

## player-roster

### Requirement: 參賽者頁依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下參賽者卡片的性別、強度與操作按鈕為英文（`components/matchmaker/PlayerCard.en.test.tsx`） | 英文語系下參賽者卡片 | 暫停出場、female、3.25：含以 `{gender:"female", rating:"3.25"}` 渲染的 `playerSummary`，且含 `en.matchmakerLabels.gender.female` 的值；`players.card.sittingOut` 可見；按鈕 `bringBack`、`edit`、`delete`；卡片文字移除姓名後不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 英文語系下刪除確認對話框為英文並帶入參賽者姓名（`components/matchmaker/PlayerList.en.test.tsx`） | 英文語系下刪除確認對話框 | 點 `Alex` 的刪除按鈕後 `alertdialog` 標題 `players.list.deleteTitle`、說明為以 `{name:"Alex"}` 渲染的 `deleteConfirm`、按鈕 `cancel`／`confirmDelete`；對話框文字不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 英文語系下性別摘要三種性別各自為英文（`components/matchmaker/PlayerCard.en.test.tsx`） | 英文語系下參賽者卡片 | male／female／other 三位參賽者各自渲染：摘要 `toBe` 以 `{gender:<列舉值>, rating}` 渲染的 `playerSummary`，且以 `en.matchmakerLabels.gender.<值>` 開頭 | TDD（真紅，apply 期追加：L4 verify 教訓「select 每個分支都要渲染斷言」） | unit |
| 中文語系下參賽者卡片的性別摘要與操作按鈕各分支與變更前逐字相同（`components/matchmaker/PlayerRoster.zh.test.tsx`） | 英文語系下參賽者卡片（中文對照） | 「男／女／其他 · 強度 x.xx」逐字；暫停出場與出場中兩種狀態的「恢復出場」「設為暫停」、「暫停出場」標示、「編輯」「刪除」逐字 | regression guard（apply 期追加：既有測試沒有 PlayerCard 的中文斷言；加入即綠） | unit |
| 中文語系下刪除確認對話框與變更前逐字相同（`components/matchmaker/PlayerRoster.zh.test.tsx`） | 英文語系下刪除確認對話框（中文對照） | 標題「刪除參賽者」、說明「確定要刪除「<姓名>」嗎？此操作無法復原。」、按鈕「取消」「確定刪除」逐字 | regression guard（apply 期追加；加入即綠） | unit |
| 英文參賽者頁的標題、人數、新增與重置對話框為英文（`tests/e2e/i18n/matchmaker-play.spec.ts`） | 英文參賽者頁 | 1 位英文姓名參賽者：`h1` 為 `players.page.title`；人數為 `count`=1 的英文單數形；開新增 Dialog 標題／說明為 `players.dialog.addTitle`／`addDescription`；開重置對話框標題 `players.reset.title`；`main` 與兩個對話框 `innerText` 不命中 `CJK_PATTERN` | E2E 驗收（合併前 gate） | e2e |
| 英文參賽者頁的空名單狀態為英文（同檔） | 英文空名單 | 空名單：`players.empty.title`、`description`、`addFirst` 可見；人數為 `count`=0 的英文 | E2E 驗收（合併前 gate） | e2e |
| 英文參賽者頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出（同檔） | 英文參賽者頁在窄螢幕不溢出 | 320、375 各一次：頁面無水平捲動；參賽者卡片與 Dialog 內的 `button`、`a`、`[role=combobox]`（含三顆快速帶入按鈕）`scrollWidth <= clientWidth`（行內連結的 scrollWidth／clientWidth 恆為 0，不會被判溢出） | E2E 驗收（合併前 gate） | e2e |

### Requirement: 參賽者表單依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下表單欄位、性別選項與送出按鈕為英文（`components/matchmaker/PlayerForm.en.test.tsx`） | 英文語系下表單欄位與按鈕 | `getByLabelText` 以 `players.form.{name,gender,colorFrom,colorTo,rating}` 找得到欄位；placeholder `namePlaceholder`；展開性別選單後三個 option 為 `matchmakerLabels.gender.*`；`cancel`、`submitAdd` 按鈕；edit 模式為 `submitEdit` | TDD（真紅） | unit |
| 英文語系下驗證錯誤訊息為英文（同檔） | 英文語系下驗證錯誤訊息 | 依序送出空姓名、強度 9、非數字強度：`role="alert"`（或既有錯誤區）文字依序為 `errorName`、`errorRatingRange`、`errorRatingNotNumber`，不命中 `CJK_PATTERN` | TDD（真紅） | unit |
| 英文語系下新增模式的分級表提示與連結為英文且另開分頁（同檔） | 英文語系下分級表提示與連結 | 提示段落 `textContent` 不命中 `CJK_PATTERN`；連結可及名稱以 `levelsHint` 中 `<link>` 與 `<srOnly>` 之間的文字開頭、含 `<srOnly>` 內文字；`href="/#levels"`、`target="_blank"`、`rel` 含 `noopener` | TDD（真紅） | unit |
| 新增模式在強度分數下方提示參考實力分級表並另開分頁；編輯模式不顯示實力分級表提示；表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕（`PlayerForm.test.tsx`） | 中文表單與提示逐字不變 | 既有斷言不變（`t.rich` 產出的 DOM 與現況相同） | regression guard（既有、零修改） | unit |
| 中文語系下表單欄位、性別選項與驗證錯誤各分支與變更前逐字相同（`components/matchmaker/PlayerRoster.zh.test.tsx`） | 中文表單與提示逐字不變 | 欄位標籤、placeholder、性別三個選項、可由 UI 觸發的三則驗證錯誤（空姓名、強度超出範圍、非數字）逐字 | regression guard（apply 期追加：既有測試未涵蓋這些中文分支；加入即綠） | unit |
| 中文語系下編輯模式的送出按鈕為儲存變更（`components/matchmaker/PlayerRoster.zh.test.tsx`） | 中文表單與提示逐字不變 | edit 模式送出按鈕「儲存變更」逐字 | regression guard（apply 期追加；加入即綠） | unit |
| 英文語系的實力分級表連結帶 /en 前綴（`tests/e2e/i18n/routing.spec.ts`） | 英文參賽者頁的分級表連結帶語系前綴 | 查詢改用 `en.json` 的值（design 變動清單第 6 項）；href、target 斷言不變 | E2E 驗收（合併前 gate）；既有 test 改查詢 | e2e |

### Requirement: 英文快速帶入名稱與英文實力分級表一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下快速帶入的級別名稱與英文實力分級表同分數的分類名稱一致（`components/matchmaker/PlayerForm.en.test.tsx`） | 英文快速帶入名稱與英文分級表同分數的名稱一致 | 三顆快速帶入按鈕以 `/^(.*) (\d\.\d{2})$/` 拆解：分數依序 `1.00`、`3.00`、`5.00`；名稱 `toBe(skillLevelsEn.find(l => l.level === Number(score).toFixed(1))?.name)`；文字不命中 `CJK_PATTERN` | TDD（真紅：按鈕仍為中文、`skillLevelsEn` 不存在） | unit |
| 快速帶入的級別名稱與實力分級表同分數的分類名稱一致（`PlayerForm.test.tsx`） | 中文快速帶入名稱仍與中文分級表一致 | 既有斷言不變 | regression guard（既有、零修改） | unit |

---

## 指令驗收（不屬單一 Scenario）

| 項目 | 指令／檢查 | Tier |
|---|---|---|
| 翻譯檔一致 | `messages/messages.test.ts` 全綠：key 集合、ICU 參數、深度、en 無中日韓字元、無 TODO | unit |
| 中文值逐字 | tasks 7.4 的 zh 值機械核對：五個新 namespace 的 zh 值為 `git show main:` 原字面量（含 `labels.ts`）的子字串；含參數或標籤者逐條渲染對照 | unit |
| 登記的範圍 | tasks 7.4 閱讀紀錄：範圍總數 4，`shell`／`login` 成員與傳入位置與 Scenario「登記的範圍」相同 | unit |
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0（含所有前端測試檔，驗證 design 變動清單第 3 項的 import 替換足夠） | unit |
| 靜態產出 | build 後 `/[locale]/matchmaker`（含 players 等五頁）兩語系仍為 ● | integration |
| preview 矩陣 | 最終 HEAD 跑 tasks 7.6 ① 的 curl 矩陣 | integration |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
