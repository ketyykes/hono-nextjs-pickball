# Design: i18n-matchmaker-play

## Context

雙語系第五棒（runbook L5），範圍是對戰頁（`/matchmaker`）與參賽者頁（`/matchmaker/players`）。

**前幾棒已完成的部分**

- L1 建好語系路由與測試替身：`tests/setup.ts` 以真實翻譯檔渲染，`setTestLocale("en")` 切語系，替身帶 `onError`，缺 key 或缺 ICU 參數時測試直接失敗。
- L2 建好 `app/[locale]/matchmaker/layout.tsx` 的巢狀 `NextIntlClientProvider`，以及 key 範式（`lib/sync/sync-status.ts`、`tests/zh-text/`）。
- L3 在對戰頁接上 `describeError(tErrors, result)` 顯示核心錯誤，`CLIENT_NAMESPACES.matchmaker` 為 `["sync", "errors"]`。

**目前的狀況**

- 兩頁的 15 個元件與 2 個 page 仍寫死中文。
- `useRoundStore`、`useRemoteRoundStore` 自組的失敗仍帶中文 `message`。
- `lib/matchmaker/section-nav.ts` 回傳中文 `label`。
- `CourtCard`、`RoundControls`、`RoundTimerBanner` 直接匯入 `@pickball/core/matchmaker/labels` 的中文標籤。`labels.ts` 是永久允許檔，所以守門擋不到這些匯入（L3 交接）。

**盤點基準**：`main@56dcc98`（propose 當下 HEAD）。

**限制**

- 中文文案逐字不變。
- 既有測試只能改「既有測試檔變動清單」列出的項目。
- 實作期間不執行 E2E。
- 不新增相依。

**利害關係人**：coordinator，以及同一波的其他棒：

- L4 `i18n-scoreboard`：`scoreboard-binding.ts`。
- L6 `i18n-matchmaker-data`：同一個 layout provider、允許清單的 matchmaker 目錄項目、`labels.ts` 其餘消費者。
- L7 `i18n-guide-tour`：`skillLevels`。
- L8 `i18n-quiz`：同一條 i18n MODIFIED。

### 盤點：檔案 → 含漢字行數 → namespace

盤點方式：以 TypeScript 編譯器 API 走訪 AST，收字串、樣板字串、JSX 文字，計算有漢字的「不重複行數」，註解不算。這和 `hardcodedHan` 守門的判定方式相同。指令見 tasks 1.2 ③。

| 檔案（皆在 `nextjs-pickball/` 下） | 總行數 | 含漢字行數 | 行號 | namespace | 說明 |
|---|---:|---:|---|---|---|
| `app/[locale]/matchmaker/page.tsx` | 327 | 2 | 238, 239 | `matchStage.page`、`roundStore` | 標題、說明。另把 hooks 失敗改為 `messageKey` 時翻譯 |
| `app/[locale]/matchmaker/players/page.tsx` | 151 | 8 | 79, 81, 85, 96, 114, 115, 135, 136 | `players.page`、`players.dialog` | 人數、損毀筆數用 ICU plural |
| `components/matchmaker/MatchStage.tsx` | 109 | 1 | 103 | `matchStage.resting` | 休息名單標題 |
| `components/matchmaker/CourtCard.tsx` | 363 | 8 | 103, 131, 144, 184, 228, 239, 261, 315 | `matchStage.court`、`matchmakerLabels` | 另移除 5 個 `labels.ts` 匯入 |
| `components/matchmaker/RoundControls.tsx` | 325 | 15 | 48, 185, 188, 208, 213, 226, 235, 238, 267, 270, 300, 307, 311, 312, 319 | `matchStage.controls`、`matchmakerLabels.format` | 另移除 3 個 `labels.ts` 匯入。`FORMAT_OPTIONS` 改由 `PLAYERS_PER_MATCH` 推導 |
| `components/matchmaker/RoundTimerBanner.tsx` | 87 | 1 | 75 | `matchStage.timer` | 另移除 `ROUND_TIMER_EXPIRED_MESSAGE` 匯入 |
| `components/matchmaker/RestingPanel.tsx` | 60 | 3 | 15, 16, 53 | `matchStage.resting` | 休息次數用 ICU plural |
| `components/matchmaker/ScoreEntry.tsx` | 96 | 3 | 61, 73, 85 | `matchStage.scoreEntry` | |
| `components/matchmaker/MatchmakerTabs.tsx` | 35 | 1 | 16 | `matchmakerNav` | 分頁名稱取自 section-nav 的 `labelKey` |
| `components/matchmaker/EmptyStage.tsx` | 49 | 6 | 7–10, 39, 43 | `matchStage.emptyStage` | |
| `components/matchmaker/EmptyMatches.tsx` | 31 | 3 | 7, 8, 26 | `matchStage.emptyMatches` | |
| `components/matchmaker/EmptyRoster.tsx` | 27 | 3 | 20, 21, 23 | `players.empty` | |
| `components/matchmaker/PlayerForm.tsx` | 294 | 27 | 58–60, 66–68, 79–88, 138, 190–289 | `players.form`、`matchmakerLabels.gender` | 分級表提示用 `t.rich` |
| `components/matchmaker/PlayerList.tsx` | 77 | 4 | 55, 57, 61, 69 | `players.list` | `{name}` 參數 |
| `components/matchmaker/PlayerCard.tsx` | 81 | 8 | 12–14, 52, 62, 68, 71, 74 | `players.card`、`matchmakerLabels` | |
| `components/matchmaker/PlayerTile.tsx` | 66 | 6 | 12–14, 20, 21, 47 | `matchStage.tile`、`matchmakerLabels` | 由 CourtCard 使用 |
| `components/matchmaker/ResetRosterDialog.tsx` | 48 | 5 | 29, 33, 35, 39, 41 | `players.reset` | |
| `lib/matchmaker/section-nav.ts` | 47 | 5 | 28–32 | `matchmakerNav.tabs`（回傳 key） | |
| `hooks/useRoundStore.ts` | 475 | 5 | 168, 175, 181, 188, 196 | `roundStore`（回傳 key） | 五個常數內容相同 |
| `hooks/useRemoteRoundStore.ts` | 587 | 4 | 144–147 | `roundStore`（回傳 key） | |
| `lib/matchmaker/round-storage.ts` | 166 | 4 | 28, 34, 49, 144 | 無，不翻譯 | 全為 `console.warn`，改為永久允許項目 |
| `lib/matchmaker/storage.ts` | 133 | 4 | 53, 72, 79, 94 | 無，不翻譯 | 同上 |
| `data/guide/skillLevels.ts` | 69 | 20 | 10–66 | 不動 | L7 目錄。本棒新增英文版 `skillLevels.en.ts` |
| `app/[locale]/matchmaker/layout.tsx` | — | 0 | — | — | 只改註解（L3 交接） |

小計：本棒要清空的 20 個檔共 **122** 行（不含 `round-storage`、`storage`、`skillLevels`）。

**範圍外但同目錄、仍含漢字的檔案**：收窄允許清單時改成逐檔項目。

- `components/matchmaker/`，共 18 檔，屬 L6：
  - `ClearLocalDataDialog` 6、`ClearLocalDataSection` 2、`EmptyHistory` 7、`ExportActions` 3、`HistoryCsvSection` 3、`HistoryRangeFilter` 6
  - `HistoryRecordCard` 3、`HistoryView` 1、`JsonBackupSection` 5、`LocalDataImportSection` 3、`LocalImportNotice` 2、`LocalStatsContent` 2
  - `PlayerStatsTable` 11、`PrintSheet` 1、`RemoteHistoryView` 1、`RemoteStatsContent` 2、`RosterCsvImportSection` 7（以上皆 `.tsx`）
  - `local-import-view.ts` 30
- `lib/matchmaker/`，L6 共 6 檔：`export-scene` 6、`history-csv` 11、`print-guard` 1、`remote-transfer` 8、`roster-csv` 12、`scene-canvas` 3。
- `lib/matchmaker/scoreboard-binding.ts` 1（第 233 行 `TARGET_SCORE_LOCKED_REASON`；propose 時另有第 14 行 `MISSING_PLAYER_NAME`，L4 已改為第 3 行匯入 `lib/scoreboard/missing-player.ts` 的同名常數，apply 1.2 實測）：第 233 行本棒不改，列為永久逐檔項目（Wave 3 裁定，見 Open Questions 2）。

## Goals

- `/en/matchmaker` 與 `/en/matchmaker/players` 中屬本棒範圍的介面全部顯示英文，`/` 與變更前逐字相同。
- hooks 自組的失敗、section-nav 改為 key 範式。對戰頁依語系翻譯這些 key。
- `skillLevelsEn` 建立並以測試綁住：結構與中文版一致，英文快速帶入名稱與它同名。
- 允許清單：刪除本棒的 4 項，兩個 matchmaker 目錄項目收窄為逐檔項目。
- 以 E2E 把關英文長字串在 320、375 寬度不溢出，以及新 namespace 確實序列化進 HTML。

## Non-Goals

- **歷史、統計、資料頁，匯出 JPG／列印 PDF**（`ExportActions`、`PrintSheet`、`export-scene`、`scene-canvas` 等）：屬 L6。
  - `/en/matchmaker` 上的匯出區塊在本棒後仍是中文。本棒的「不含中日韓字元」檢查只看本棒負責的區塊。
- **`labels.ts` 的內容**：不改。它仍是 zh-TW 參考值與永久允許檔。
- **核心錯誤的顯示**：L3 已接好，不重做。
- **改動 `scoreboard-binding.ts`**：本棒不改該檔（佔位常數的搬移屬 L4）。`TARGET_SCORE_LOCKED_REASON` 與 `reason` 欄位依主 spec 保留，該檔列為永久逐檔項目；`RoundControls` 改顯示自己的翻譯 key `controls.targetScoreLocked`。刪除 `reason` 列為後續候選（Wave 3 裁定）。
- **首頁實力分級段落改依語系取資料**：屬 L7。本棒只建 `skillLevelsEn` 與測試，**不建 `getSkillLevels`**：Wave 3 裁定由 L7 以 `data/guide/guide-data.ts` 的 `getGuideData(locale).skillLevels` 取用（單一選取入口）。
- **對戰分配區段的 `<title>`**：兩頁是 client component，現況就沿用全站標題，本棒不新增。
- **語系切換鈕**：屬 L9。
- **`useFormatter` 與 `timeZone`**：本棒不使用，理由見 Decision「格式化不引入 useFormatter」。

## Decisions

### Decision: namespace 切法與 `CLIENT_NAMESPACES.matchmaker`

**Choice**：新增五個頂層 namespace，依序追加進 `CLIENT_NAMESPACES.matchmaker`，並保留既有的 `sync`、`errors`：

```ts
matchmaker: ["sync", "errors", "matchmakerNav", "matchmakerLabels", "matchStage", "roundStore", "players"],
```

| namespace | 內容 | 使用者 |
|---|---|---|
| `matchmakerNav` | `ariaLabel`、`tabs.{play,players,history,data,stats}` | `MatchmakerTabs`（layout 內，五頁共用） |
| `matchmakerLabels` | `format.*`、`team.{teamA,teamB}`、`doublesComposition.*`、`draw`、`gender.*`、`playerSummary` | L5 的 CourtCard、RoundControls、PlayerTile、PlayerCard、PlayerForm。**L6 沿用**（HistoryRecordCard、PlayerStatsTable、PrintSheet 等） |
| `matchStage` | `page`、`controls`、`court`、`scoreEntry`、`tile`、`resting`、`timer`、`emptyStage`、`emptyMatches` | 對戰頁 |
| `roundStore` | `noActiveRound`、`cloudNotReady`、`rosterNotReady`、`submitInProgress` | 對戰頁翻譯 hooks 的 `messageKey` |
| `players` | `page`、`dialog`、`form`、`list`、`card`、`empty`、`reset` | 參賽者頁 |

**Rationale**

- **為什麼只能放在 layout 的 provider**：兩個 page 都是 client component，無法自己包 server 端的 provider，只能沿用 layout 那一層。
- **代價**：
  - 這個 provider 整包取代上層，送給 matchmaker 區段全部五頁。
  - history、data、stats 頁也會收到對戰頁與參賽者頁的翻譯，估計兩語系各約 6 KB 未壓縮。
  - 換來的是不必替每頁另建 server 外框，與 L2「scoreboard 範圍同名 namespace 一起送出，量小刻意接受」的取捨一致。
- **為什麼拆成五個頂層 namespace**：key 深度上限是 3 層，單一 `matchmaker` namespace 底下再分 stage／controls 會到第 4 層。
- **為什麼 `matchmakerLabels` 獨立成一個**：L5 與 L6 都要顯示隊名、對戰方式、組成、平手、性別。獨立出來，L6 就不必向 `matchStage` 借字。

**Alternatives considered**

- 每個 page 抽出 server 外框（`page.tsx` 改 server、內容移到 `*Client.tsx`），各自 `pickMessages`：
  - 改動面大，兩個 page 都要搬檔。
  - L2、L3 的 `page.errors.test.tsx`、`page.test.tsx` 以 `./page` 為測試對象，也會受影響。
  - 節省的 bundle 量很小。
- 合成單一 `matchmaker` namespace：違反深度上限。
- 隊名等共用標籤放在 `matchStage`，L6 跨 namespace 取用：歸屬不清，L6 也可能另建一份重複的。

### Decision: hooks 自組的失敗改帶 `messageKey`，型別以同名別名放寬

**Choice**

- 新增 `lib/matchmaker/round-store-failure.ts`：

  ```ts
  import type zhTW from "@/messages/zh-TW.json";
  import type * as Core from "@pickball/core/matchmaker/round";

  export type RoundStoreMessageKey = keyof (typeof zhTW)["roundStore"];
  export interface RoundStoreFailure<Code extends string> {
  	readonly ok: false;
  	readonly code: Code;
  	readonly messageKey: RoundStoreMessageKey;
  }
  type WithRoundStoreFailure<R extends { ok: boolean }> =
  	| R
  	| RoundStoreFailure<Extract<R, { ok: false }>["code"]>;
  export type CreateRoundResult = WithRoundStoreFailure<Core.CreateRoundResult>;
  // ResetIncompleteMatchesResult、SubmitScoreResult、SetTargetScoreResult、
  // SetTimerDurationResult、StartTimerResult、SwapMatchPlayerResult 同上，名稱與核心相同
  ```

- `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`：
  - 改從此模組取 7 個結果型別。
  - 刪除中文常數，改回傳 `{ ok: false, code: <原 code>, messageKey }`。
  - 本機 store 的 5 處皆為 `noActiveRound`。
  - 雲端 store：`NOT_READY` → `cloudNotReady`、`ROSTER_NOT_READY` → `rosterNotReady`、`DUPLICATE_SUBMIT` → `submitInProgress`、`NO_ROUND` → `noActiveRound`。
  - `code` 值不變，既有測試有斷言。
- `UseRoundStoreResult` 介面與 `RoundControls` 的 props 改用同名別名。
- `app/[locale]/matchmaker/page.tsx`：
  - 新增 `const tRoundStore = useTranslations("roundStore")`。
  - 新增頁內函式 `describeRoundFailure(result)`：`"messageKey" in result` 時回傳 `tRoundStore(result.messageKey)`，否則回傳 `describeError(tErrors, result)`。
  - 四個 handler 改呼叫這個函式。

**Rationale**

- **只能用 key**：
  - `errors` namespace 必須恰好等於 `CORE_ERROR_CODES`（`core-error-messages.test.ts`），hook 的訊息不能放進去。
  - hooks 依 runbook 不得匯入 next-intl。
  - 所以只能回傳 key，由元件層翻譯。
- **為什麼用同名別名**：
  - 型別故意不含 `message`：hook 失敗若仍帶 `message` 欄位，就會有一個「給誰看」都說不清的字串；若帶英文開發者訊息，中文語系漏判時又會顯示英文。
  - 但既有 `hooks/useRoundStore.test.tsx` 有 30 處以核心型別標注變數（例如 `let failResult: SubmitScoreResult | undefined`），直接放寬回傳型別會讓 tsc 在既有測試檔失敗。
  - 改用與核心同名的別名後，既有測試只需把 import 來源換成新模組，斷言與 it 名稱不動。這與 L2「`tests/zh-text/` 以同名提供、既有測試只改 import」是同一種處置。

**Alternatives considered**

- hook 失敗保留 `message`，填英文開發者訊息，另加 `messageKey`：型別相容、既有測試零修改。但兩個欄位語意重疊，日後顯示端忘了先看 `messageKey` 時，中文語系會冒出英文。
- hook 內用 `useTranslations` 直接回傳翻好的字串：違反「`hooks/**` 不得匯入 next-intl」，雲端 store 的命令佇列也會因語系切換而閉包舊的 `t`。
- 把四則訊息放進 `errors` 並擴充 `CORE_ERROR_CODES`：它們不是核心錯誤，會讓 L3 的「核心錯誤碼與 errors 翻譯一致」失真，還要改核心套件。
- 逐一改 30 處型別標注：既有測試的 diff 大，審查成本高，效果與只改 import 相同。

### Decision: section-nav 回傳 `labelKey`

**Choice**

- `MatchmakerSectionTab` 的 `label: string` 改為 `labelKey: MatchmakerNavTabKey`，型別為 `keyof (typeof zhTW)["matchmakerNav"]["tabs"]`，以 `import type` 推導。`MATCHMAKER_SECTION_LABELS` 改為 `MATCHMAKER_SECTION_LABEL_KEYS`。
- `MatchmakerTabs` 以 `useTranslations("matchmakerNav")` 呈現：`t(\`tabs.${tab.labelKey}\`)` 與 `t("ariaLabel")`。
- 新增 `tests/zh-text/section-nav.ts`，匯出同名的 `matchmakerSectionTabs(pathname)`：呼叫真函式後把 `labelKey` 換回 `zhTW.matchmakerNav.tabs[key]`，輸出 `{ label, href, active }`。既有 `section-nav.test.ts` 只改 import。

**Rationale**：照抄 L2 的 `sync-status` 範式。既有測試以 `toEqual` 比對 `{ label: "對戰", … }`，屬類別②，只改 import 即可保留中文驗收值。

**Alternatives considered**

- section-nav 同時回傳 `label`（中文）與 `labelKey`：中文仍留在 `lib/`，守門不會過。
- 讓 `MatchmakerTabs` 自己維護 href → key 對照：違反 match-stage 主 spec「分頁清單與 active 判定 MUST 抽為純函式」的分層要求。

### Decision: 元件不再匯入 `labels.ts` 的中文標籤

**Choice**：三個元件改為依列舉值向翻譯檔取字。

**CourtCard**

| 原本 | 改為 |
|---|---|
| `TEAM_LABELS[index]` | `tLabels(\`team.${winnerKey}\`)`，`winnerKey` 為 `teamA`／`teamB` |
| `DOUBLES_COMPOSITION_LABEL[c]` | `tLabels(\`doublesComposition.${c}\`)` |
| `DRAW_LABEL` | `tLabels("draw")` |
| `SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL` | `matchStage.court.swap`、`noCandidate`、`swapTrigger`、`swapTriggerNoCandidate` |

**RoundControls**

| 原本 | 改為 |
|---|---|
| `FORMAT_LABEL` | `tLabels(\`format.${f}\`)` |
| `ROUND_TIMER_OFF_LABEL` | `matchStage.controls.timerOff` |
| `ROUND_TIMER_LOCKED_REASON` | `matchStage.controls.timerLocked` |
| `FORMAT_OPTIONS` 由 `Object.keys(FORMAT_LABEL)` 推導 | 改由 `Object.keys(PLAYERS_PER_MATCH)` 推導，順序同為 singles、doubles |

**RoundTimerBanner**：`ROUND_TIMER_EXPIRED_MESSAGE` 改為 `matchStage.timer.expiredMessage`。

既有中文測試仍從 `labels.ts` 匯入比對值（`DRAW_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_EXPIRED_MESSAGE`），所以它們成為「zh-TW 翻譯值等於 `labels.ts`」的 regression guard，不必改。

**Rationale**：Wave 2 裁定 L5 處理這三個消費者。`labels.ts` 永久保留，因為核心訊息內嵌 `FORMAT_LABEL`，既有測試也以它為錨點。

**Alternatives considered**

- 加守門測試「前端元件不得匯入 `labels.ts`」：Wave 2 已裁定不加，由 L9 的 `/en` 無中日韓字元 E2E 兜底。本棒的 `*.en.test.tsx` 已能抓到這三個元件的殘留。

### Decision: 目標分數鎖定原因改取本棒的翻譯 key

**Choice**（依 Wave 3 裁定定案）

- `RoundControls` 只用 `isTargetScoreLocked(...).locked`。鎖定時顯示 `t("controls.targetScoreLocked")`，zh 值為「本輪已開始計分，目標分數不可更改。」，與 `TARGET_SCORE_LOCKED_REASON` 逐字相同。
- `scoreboard-binding.ts` 本棒不改：`isTargetScoreLocked` 的回傳形狀（含 `reason`）與 `TARGET_SCORE_LOCKED_REASON` 依主 spec 保留，該檔列為允許清單永久逐檔項目（見 Decision「允許清單的最終狀態」）。
- `scoreboard-binding.test.ts` 的 8 處 `result.reason` 斷言不動，不列入既有測試檔變動清單。

**Rationale**

- 主 spec `round-lifecycle`「開始計分後鎖定本輪目標分數」明文規定「輸出為布林值與鎖定原因」，Scenario 也斷言 `reason`。要刪欄位必須 MODIFIED 該 Requirement，屬於另一個 change 的規模（runbook 已列入後續候選）。openspec 1.17.0 只對 ADDED 檢查 500 字，MODIFIED 不檢查，字數不是障礙。
- `RoundControls` 對計時鎖定本來就只看 `locked`、自帶文案（見該檔第 294 行的註解），目標分數比照同一種做法。
- 顯示端改用自己的 key 後，`reason` 不再出現在畫面上；它和 `labels.ts` 一樣只是 zh-TW 參考值。

**Alternatives considered**

- 等 `reason` 改成 key 再接：要先改 `scoreboard-binding.ts` 的回傳形狀與主 spec，同上，不在本批範圍。
- 本棒刪除 `reason` 欄位與 `TARGET_SCORE_LOCKED_REASON`，讓該檔不再含漢字（L4 propose D6 的建議）：Wave 3 裁定不採用。理由只剩 `scoreboard-binding.test.ts` 有 8 處 `result.reason` 斷言要刪，違反「斷言不變」原則。

### Decision: 英文單複數與插值

**Choice**

- 以下五處英文用 ICU plural，zh 用同名的簡單參數，渲染後與原字面量逐字相同：
  - 計時選項 `{minutes, plural, …}`
  - 人數不足說明的 `required`、`available`
  - 休息次數 `{count, plural, …}`
  - 參賽者人數
  - 損毀筆數
- 人數不足說明的對戰方式用 `{format, select, singles {…} other {…}}`，參數只放語言中立值（L3 交接）。
- 場地編號 `{number}`、刪除確認 `{name}`、換人 `{name}` 用一般插值。
- 比分欄位標籤以 `{team, select, teamA {…} other {…}}` 取字，`team` 只傳列舉值 `teamA`／`teamB`。`ScoreEntry` 移除 `teamALabel`／`teamBLabel` 兩個 props（只有 `CourtCard` 使用、沒有獨立測試檔），由元件依欄位位置傳入列舉值。
- 強度一律以 `rating.toFixed(2)` 的**字串**傳給 `{rating}`，不讓 ICU 以數字格式化。若用 `{rating, number}`，`3.00` 會變成 `3`。
- 性別摘要 `matchmakerLabels.playerSummary` 為 `{gender, select, male {男} female {女} other {其他}} · 強度 {rating}`，PlayerCard 與 PlayerTile 共用，`gender` 只傳列舉值 `male`／`female`／`other`。
- 快速帶入按鈕的文字是「級別名稱＋半形空白＋兩位小數分數」，兩語系格式相同且由 spec 固定（既有 `PlayerForm.test.tsx` 以 `split(" ")` 解析）。這是標籤與數值並列，不是句子，元件以 `` `${t("form.presetBeginner")} ${value.toFixed(2)}` `` 組合，不另立含 `{rating}` 的 ICU key。

**Rationale**：runbook 規定英文單複數一律用 ICU、不得以字串相加拼句。zh 用簡單參數讓輸出不變，既有中文測試（例如 `getByText(/4 人/)`）照樣綠。

**apply 期修訂（2026-12-05，leader）**：`scoreEntry.teamScore` 與 `matchmakerLabels.playerSummary` 原定把已翻譯的隊名、性別當 `{team}`／`{gender}` 參數傳入，改為列舉值配 ICU `select`。依據是 L4 verify 第 1 輪的教訓（runbook「L4 留給後續各棒」：不要把已翻譯的字串當參數拼句，需要依列舉切換文字時傳列舉值配 `select`），coordinator 派工時要求預先避開。代價是隊名與性別在 `matchmakerLabels` 內各多一份（`team.*`／`gender.*` 給獨立顯示，`select` 分支給句中），兩者的一致性由英文測試以 `team.*`／`gender.*` 的值比對 `select` 渲染結果綁住。

**Alternatives considered**

- 以 `t("rating")` 與 JSX 空白組字：英文語序固定，但仍是拼字串，審查難以判斷。
- 隊名以已翻譯字串傳入 `{team}`（propose 時的原選擇）：apply 期依 L4 verify 教訓改採 `select`，見上方「apply 期修訂」。

### Decision: 分級表提示用 `t.rich`

**Choice**：`players.form.levelsHint`

- zh：`第一次不知道填多少？可參考<link>實力分級表<srOnly>（另開分頁）</srOnly></link>估個起點，之後會依比賽勝負自動調整`
- 呈現：`t.rich("form.levelsHint", { link: (chunks) => <Link href="/#levels" target="_blank" rel="noopener noreferrer" className=…>{chunks}</Link>, srOnly: (chunks) => <span className="sr-only">{chunks}</span> })`

產出的 DOM 與現況相同，所以既有 `PlayerForm.test.tsx` 的兩個正規式斷言照樣綠。

**Rationale**

- 英文語序與中文不同，連結位置必須留在同一則訊息內。
- 以 Context7 查證 next-intl（`/amannn/next-intl`）：`t.rich` 以自訂標籤對應 React 元件，標籤可巢狀，型別會推導出 `{ link: (chunks: ReactNode) => ReactNode }`。
- 測試替身用的是真的 `createTranslator`，已具備 `.rich`。

**Alternatives considered**

- 拆成「前段、連結文字、後段」三個 key：英文語序被綁死，屬拼句。

### Decision: 實力分級英文資料模組的形狀（給 L7）

**Choice**（依 Wave 3 裁定定案）

- 新增 `nextjs-pickball/data/guide/skillLevels.en.ts`：

  ```ts
  import type { SkillLevel } from "./skillLevels";

  export const skillLevelsEn: readonly SkillLevel[] = [
  	{ level: "1.0", name: "Beginner", description: "…" },
  	// 共 10 筆，level 與 skillLevels 逐筆相同
  ];
  ```

  - 命名照 Wave 3 的長篇資料慣例（與 L8 的 `questions.en.ts`／`QUESTION_BANK_EN`、L7 的 `<模組>.en.ts` 相同）：同目錄、`.en.ts` 後綴、匯出名加 `En`。
  - 只以 `import type` 取型別，不以值匯入中文模組，避免把中文打進英文 bundle。
- 中文模組 `skillLevels.ts`（`SkillLevel`、`skillLevels`）**不動**，仍屬 L7 目錄與允許清單。
- 結構一致性測試 `data/guide/skillLevels.en.test.ts`：筆數與 level 逐筆一致、文字非空且不含中日韓字元、只以型別匯入。
- **不建 `getSkillLevels`**。L7 的 server 端選取器 `data/guide/guide-data.ts` 以值匯入 `skillLevelsEn`，首頁經 `getGuideData(locale).skillLevels` 取用。L7 SHALL NOT 改 `skillLevelsEn` 的匯出名、`level` 序列與 `name`；改 `name` 時 `PlayerForm.en.test.tsx` 會轉紅，代表 `players.form.preset*` 要一起改。
- **說明文字的 Kitchen**：依術語表「Kitchen 全稱規則」，`skillLevelsEn` 整份是一個閱讀單位（可經 `/#levels` 直接抵達）：第一處提到 Kitchen 的 `description` 寫 `the Kitchen (Non-Volley Zone)`，其餘寫 `the Kitchen`；同時提到兩個名稱時 Kitchen 在前。`shotTerms.test.ts` 的「廚房（Kitchen）」掃描只看中文模組，不涵蓋英文版。

**PlayerForm 在 client 端如何取英文分級名稱（定案）**

- `PlayerForm` 不匯入任何 `data/guide/` 模組（現況也只有測試檔匯入 `skillLevels`）。
- 三顆快速帶入的級別名稱放在翻譯檔 `players.form.{presetBeginner,presetLowerIntermediate,presetSemiPro}`，隨 `matchmaker` 範圍的 provider 送到 client。
- 名稱與分級表的一致性由測試綁住，不在執行期查表：
  - zh：既有 `PlayerForm.test.tsx`「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」對 `skillLevels`。
  - en：新增 `PlayerForm.en.test.tsx`「英文語系下快速帶入的級別名稱與英文實力分級表同分數的分類名稱一致」對 `skillLevelsEn`。

**英文名稱**（已收錄於 runbook 術語表「Wave 3 追加」的實力分級名稱列；L7 沿用，不得改）：

| level | 中文 | 英文 |
|---|---|---|
| 1.0、1.5 | 新手 | Beginner |
| 2.0 | 初學者 | Novice |
| 2.5 | 入門級 | Advanced Beginner |
| 3.0 | 初中階 | Lower Intermediate |
| 3.5 | 中階 | Intermediate |
| 4.0 | 進階 | Advanced |
| 4.5 | 菁英 | Elite |
| 5.0 | 半職業 | Semi-Pro |
| 5.5+ | 職業選手 | Pro |

**Rationale**

- runbook 與 Wave 3 裁定指定本棒建立、L7 沿用。
- 快速帶入名稱放在 messages 而不是讓 `PlayerForm` 直接讀資料模組：`PlayerForm` 位於 client 端深處，直接讀資料模組會把整份分級說明打進 client bundle；若以值匯入兩語系模組，兩份分級表都會進 bundle。三個名稱只是短字串，放在翻譯檔最省。
- 改由 server 端以 props 傳入：參賽者頁是 client component，要先抽 server 外框，與 Decision「namespace 切法」不改 page 結構的取捨衝突。

**Alternatives considered**

- 匯出名沿用 `skillLevels`（兩個模組同名）：L7 在同一檔同時匯入兩者時要改名，也與 Wave 3 的命名慣例不一致。
- 本棒就建 `getSkillLevels(locale)`：Wave 3 裁定不建，由 L7 的 `getGuideData(locale)` 統一提供，避免兩個選取入口。

### Decision: 允許清單的最終狀態

**Choice**（依 Wave 3 裁定定案）

- **刪除四項**：`app/[locale]/matchmaker/page.tsx`、`players/page.tsx`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`。兩支 hook 的項目在 A 組翻完後即成為過期項目（既有守門會擋），apply 時於 A 組先刪，其餘兩項在 5.4 刪。
- **`nextjs-pickball/components/matchmaker/` 收窄**：改為上方盤點列出的 18 個逐檔項目，`removeIn: "i18n-matchmaker-data"`，reason 沿用原目錄項目的說法。
- **`nextjs-pickball/lib/matchmaker/` 收窄**，分三類：
  - L6 的 6 個逐檔項目：`removeIn: "i18n-matchmaker-data"`。
  - `round-storage.ts`、`storage.ts`：`removeIn: null`，reason 為 `Developer-facing console.warn diagnostics for corrupted localStorage data; never displayed`。
  - `scoreboard-binding.ts`：`removeIn: null`。L4（先合併）把「已離開名單」改為匯入 `lib/scoreboard/missing-player.ts` 後，它只剩 `TARGET_SCORE_LOCKED_REASON` 一行，而這行是主 spec 規定 `isTargetScoreLocked` 必須回傳的 zh-TW 參考值，畫面改顯示 `matchStage.controls.targetScoreLocked`，與 `labels.ts` 同理。reason 為 `zh-TW lock reason required by the round-lifecycle spec as isTargetScoreLocked output; the UI shows matchStage.controls.targetScoreLocked`。這一項由本棒負責，L6 不處理（L6 不得假設該檔已無漢字）。
- 新增 `i18n/hardcoded-han-matchmaker.test.ts` 守住上述結果，含三個永久逐檔項目（`round-storage.ts`、`storage.ts`、`scoreboard-binding.ts`）各一項且 `removeIn` 為 `null`。它是真紅燈的來源：收窄前目錄項目仍涵蓋本棒檔案。

**Rationale**

- 自 L3 起，允許清單以涵蓋範圍判定，目錄項目收窄為逐檔項目屬於允許的收窄。
- 開發者 log 比照 L3「只給開發者看的訊息不配碼」：核心的 zod refine 也以永久逐檔項目保留。Wave 3 裁定開發者 log（`console.warn`）維持中文，與 L4 的 `lib/scoreboard/{storage,match-slots}.ts` 同樣處理。

**Alternatives considered**

- 把兩檔的 `console.warn` 改成英文，從而不需要永久項目：清單較短，但改了既有診斷訊息，與 L3 先例及專案「說明一律繁體中文」的慣例不同。Wave 3 裁定不採用。
- 保留目錄項目不收窄：本棒檔案仍被涵蓋，守門形同虛設。

### Decision: 格式化不引入 `useFormatter`

**Choice**：以下格式與語系無關，維持手寫，不設 `i18n/request.ts` 的 `timeZone`：

- `CourtCard` 的完成時間（`getHours`／`getMinutes` 組成 24 小時制 `HH:mm`，裝置本地時區）。
- 強度兩位小數。
- 倒數 `mm:ss`。

**Rationale**

- runbook「日期數字格式化一律帶 locale」針對的是 `toLocale*`／`Intl` 這類會依語系改變輸出的寫法。這三處是語言中立的數字格式，英文介面顯示 `14:05`、`3.25`、`09:30` 是正確的。
- 若改用 `useFormatter().dateTime`：
  - 英文會變成 `2:05 PM`，與 match-stage 主 spec 的完成時間呈現不同。
  - 必須設 `timeZone`。若固定為 `Asia/Taipei`，會把現行「裝置本地時區」改成台灣時區，屬行為變更。
- 依「第一個用 `useFormatter` 的棒設 `timeZone`」的交接，本棒不用，所以不設，留給真正需要的棒。

**Alternatives considered**

- 本棒就設 `timeZone: "Asia/Taipei"`：沒有使用者，又改變了 SSR 的時區假設，不必要。

### Decision: delta 只落在四個 capability

**Choice**：delta 寫在 `i18n`、`round-lifecycle`、`match-stage`、`player-roster`（match-stage 另含三條 MODIFIED）。runbook 列的 `match-allocation`、`match-rating` 不寫 delta。

**Rationale**

- `match-allocation` 只規範配對引擎與標示的判定（`pairing.ts`），組成標示的**顯示**屬 `match-stage`「雙打場地的 2x2 色塊呈現」。
- `match-rating`「邊界 clamp 與觸界標示」明文寫「顯示本身不屬本 capability」，觸頂、觸底標示的顯示屬 `match-stage`「強度分數觸頂與觸底標示」。
- 兩者的英文呈現都寫在 `match-stage` 的 ADDED。
- delta 以 ADDED 為主，只在必須改原文時用 MODIFIED，共五條，各自理由：
  - i18n「client 元件只收到所需的 namespace」：matchmaker 範圍追加五個 namespace。
  - round-lifecycle「回合操作的失敗訊息依語系呈現」：hooks 自組失敗改帶 `roundStore` key。
  - match-stage「計時器顯示與時間到提示」：時間到文案來源由 `labels.ts` 的 `ROUND_TIMER_EXPIRED_MESSAGE` 改為翻譯檔，否則與本棒 ADDED 的 SHALL NOT 匯入互相矛盾。
  - match-stage「目標分數選擇器」：鎖定原因改取 `matchStage.controls.targetScoreLocked`（鎖定與否仍委派純函式）。
  - match-stage「對戰頁路由與 matchmaker 區段動線」：常數 `MATCHMAKER_SECTION_LABELS` 已改名 `MATCHMAKER_SECTION_LABEL_KEYS`。
- 五條 MODIFIED 一律以主 spec 原文為底、只改必要的句子，並以 python difflib 逐行比對。

**Alternatives considered**

- 為 `match-allocation`、`match-rating` 各加一條英文呈現 Requirement：與既有歸屬矛盾，同一行為會由兩份 spec 規範。

## 英文文案

英文以本表為準，Stage 1 逐條核對。zh 值為原字面量搬移，逐字不變。key 路徑省略 namespace 前綴時，以表頭為準。

### `matchmakerNav`

| key | zh-TW | en |
|---|---|---|
| `ariaLabel` | 對戰分配區段導覽 | Matchmaker sections |
| `tabs.play` | 對戰 | Matches |
| `tabs.players` | 參賽者 | Players |
| `tabs.history` | 歷史 | History |
| `tabs.data` | 資料 | Data |
| `tabs.stats` | 統計 | Stats |

### `matchmakerLabels`

| key | zh-TW | en |
|---|---|---|
| `format.singles`／`format.doubles` | 單打／雙打 | Singles／Doubles |
| `team.teamA`／`team.teamB` | 第一隊／第二隊 | Team 1／Team 2 |
| `doublesComposition.mixed` | 混雙 | Mixed doubles |
| `doublesComposition.mens` | 男雙 | Men's doubles |
| `doublesComposition.womens` | 女雙 | Women's doubles |
| `doublesComposition.general` | 一般雙打 | Open doubles |
| `draw` | 平手 | Draw |
| `gender.male`／`female`／`other` | 男／女／其他 | Male／Female／Other |
| `playerSummary` | `{gender, select, male {男} female {女} other {其他}} · 強度 {rating}` | `{gender, select, male {Male} female {Female} other {Other}} · Rating {rating}` |

### `matchStage`

| key | zh-TW | en |
|---|---|---|
| `page.title` | 對戰分配 | Matchmaker |
| `page.description` | 安排場地、產生本輪對戰並記錄比分。 | Set up courts, generate matches for this round, and record scores. |
| `controls.format` | 對戰方式 | Format |
| `controls.courtCount` | 場地數 | Courts |
| `controls.decreaseCourts`／`increaseCourts` | 減少場地數／增加場地數 | Fewer courts／More courts |
| `controls.targetScore` | 目標分數 | Target score |
| `controls.timer` | 計時 | Timer |
| `controls.timerOff` | 不計時 | No timer |
| `controls.timerOption` | `{minutes} 分鐘` | `{minutes, plural, one {# minute} other {# minutes}}` |
| `controls.startTimer` | 開始計時 | Start timer |
| `controls.generate` | 產生本輪對戰 | Generate round |
| `controls.reset` | 重設／再排 | Reset and reshuffle |
| `controls.insufficientPlayers` | `{format, select, singles {單打} other {雙打}}每場所需人數為 {required} 人，目前可出場人數為 {available} 人，請至名單頁調整暫停出場狀態或新增參賽者。` | `{format, select, singles {Singles} other {Doubles}} needs {required, plural, one {# player} other {# players}} per match, but {available, plural, =0 {no players are} one {only # player is} other {only # players are}} available. Change who is sitting out on the roster page or add players.` |
| `controls.targetScoreLocked` | 本輪已開始計分，目標分數不可更改。 | Scoring has started in this round, so the target score can't be changed. |
| `controls.timerLocked` | 本輪已開始計分，計時設定不可更改。 | Scoring has started in this round, so the timer can't be changed. |
| `court.title` | `第 {number} 場地` | `Court {number}` |
| `court.scoreGroup` | `第 {number} 場地比分` | `Court {number} score` |
| `court.win` | 勝 | Win |
| `court.scoring` | 計分中 | Scoring |
| `court.continueScoring` | 繼續計分 | Resume scoring |
| `court.openScoreboard` | 進入計分板 | Open scoreboard |
| `court.scoreboardFailed` | 無法建立計分板，請稍後再試 | Couldn't open the scoreboard. Please try again later. |
| `court.swap` | 換人 | Swap |
| `court.noCandidate` | 無可換之人 | No one to swap in |
| `court.swapTrigger` | `替 {name} 換人` | `Swap out {name}` |
| `court.swapTriggerNoCandidate` | `替 {name} 換人（無可換之人）` | `Swap out {name} (no one to swap in)` |
| `scoreEntry.teamScore` | `{team, select, teamA {第一隊} other {第二隊}}比分` | `{team, select, teamA {Team 1} other {Team 2}} score` |
| `scoreEntry.submit` | 送出比分 | Submit score |
| `tile.atUpperBound`／`atLowerBound` | 已達上限／已達下限 | At max／At min |
| `resting.title` | 休息名單 | Resting players |
| `resting.restCount` | `休息 {count} 次` | `{count, plural, one {Rested # time} other {Rested # times}}` |
| `resting.allPlaying` | 本輪全員出場 | Everyone is playing this round |
| `resting.allPaused` | 目前沒有任何可出場的參賽者（全員暫停出場） | No players available (everyone is sitting out) |
| `timer.expiredTitle` | 時間到 | Time's up |
| `timer.expiredMessage` | 時間到：領先者勝，同分可直接送出平手 | Time's up: the leading team wins. If tied, submit the score as a draw. |
| `emptyStage.noPlayersTitle` | 目前沒有可出場的參賽者 | No players available |
| `emptyStage.noPlayersDescription` | 請先前往參賽者名單新增或恢復出場，才能開始安排對戰。 | Add players or bring sitting-out players back on the roster page before arranging matches. |
| `emptyStage.readyTitle` | 尚未產生任何回合 | No rounds yet |
| `emptyStage.readyDescription` | 按下「建立第一輪」即可依目前設定產生本輪對戰。 | Press "Create first round" to generate matches with the current settings. |
| `emptyStage.createFirstRound` | 建立第一輪 | Create first round |
| `emptyStage.addPlayers` | 加入參賽者 | Add players |
| `emptyMatches.title` | 本輪目前沒有任何場次 | No matches this round |
| `emptyMatches.description` | 候選人數不足以組成任何一場比賽，請前往參賽者名單調整出場狀態或補充人數。 | Not enough players to form a match. Go to the roster page to change who is sitting out or add players. |
| `emptyMatches.goToRoster` | 前往參賽者名單 | Go to roster |

zh 的數量一律用簡單參數（`{count}`、`{minutes}`、`{required}`、`{available}`），英文用 plural。`icuArgumentNames` 對兩種寫法取出相同的參數名稱（`i18n/icu-arguments.test.ts` 已涵蓋 plural 與帶型別的參數），所以 `messages.test.ts` 的參數一致性檢查會通過。

### `roundStore`

| key | zh-TW | en |
|---|---|---|
| `noActiveRound` | 目前沒有進行中的回合，請重新整理頁面後再試一次。 | There is no round in progress. Refresh the page and try again. |
| `cloudNotReady` | 雲端資料尚未載入完成，請稍後再試。 | Cloud data is still loading. Please try again shortly. |
| `rosterNotReady` | 雲端名單尚未載入完成，請稍後再送出比分。 | The cloud roster is still loading. Please submit the score again shortly. |
| `submitInProgress` | 此場次的比分正在送出，請稍候。 | This match score is being submitted. Please wait. |

### `players`

| key | zh-TW | en |
|---|---|---|
| `page.title` | 參賽者名單 | Player Roster |
| `page.count` | `共 {count} 位參賽者` | `{count, plural, one {# player} other {# players}}` |
| `page.add` | 新增參賽者 | Add player |
| `page.droppedNotice` | `有 {count} 筆資料損毀已略過，其餘參賽者資料不受影響。如遺失重要參賽者，請重新新增。` | `{count, plural, one {# corrupted record was} other {# corrupted records were}} skipped. Other player data is unaffected. If an important player is missing, add them again.` |
| `dialog.addTitle` | 新增參賽者 | Add player |
| `dialog.addDescription` | 填寫姓名、性別、顏色與強度分數後送出。 | Enter a name, gender, colors, and rating, then submit. |
| `dialog.editTitle` | 編輯參賽者 | Edit player |
| `dialog.editDescription` | 修改參賽者的姓名、性別、顏色或強度分數。 | Change the player's name, gender, colors, or rating. |
| `form.name` | 姓名 | Name |
| `form.namePlaceholder` | 輸入參賽者姓名 | Enter player name |
| `form.gender` | 性別 | Gender |
| `form.colorFrom`／`colorTo` | 漸層起始色／漸層結束色 | Gradient start color／Gradient end color |
| `form.rating` | 強度分數 | Rating |
| `form.presetBeginner` | 新手 | Beginner |
| `form.presetLowerIntermediate` | 初中階 | Lower Intermediate |
| `form.presetSemiPro` | 半職業 | Semi-Pro |
| `form.levelsHint` | `第一次不知道填多少？可參考<link>實力分級表<srOnly>（另開分頁）</srOnly></link>估個起點，之後會依比賽勝負自動調整` | `Not sure what to enter? Use the <link>skill level chart<srOnly> (opens in a new tab)</srOnly></link> to pick a starting point. Your rating then adjusts automatically based on match results.` |
| `form.errorName` | 請輸入姓名，不可留空或僅有空白字元 | Enter a name. It can't be empty or only spaces. |
| `form.errorRatingRange` | 強度分數需介於 1.00 至 8.00 之間，請重新輸入 | Rating must be between 1.00 and 8.00. Please enter it again. |
| `form.errorRatingNotNumber` | 強度分數需為數字，請重新輸入 | Rating must be a number. Please enter it again. |
| `form.errorColor` | 顏色格式不正確，請重新選擇顏色 | Invalid color format. Please choose the color again. |
| `form.errorGender` | 請選擇性別 | Select a gender. |
| `form.errorInvalid` | 表單資料有誤，請確認後再試一次 | Something in the form is wrong. Check it and try again. |
| `form.cancel` | 取消 | Cancel |
| `form.submitAdd` | 新增參賽者 | Add player |
| `form.submitEdit` | 儲存變更 | Save changes |
| `list.deleteTitle` | 刪除參賽者 | Delete player |
| `list.deleteConfirm` | `確定要刪除「{name}」嗎？此操作無法復原。` | `Delete "{name}"? This can't be undone.` |
| `list.cancel` | 取消 | Cancel |
| `list.confirmDelete` | 確定刪除 | Delete |
| `card.sittingOut` | 暫停出場 | Sitting out |
| `card.sitOut` | 設為暫停 | Sit out |
| `card.bringBack` | 恢復出場 | Bring back |
| `card.edit` | 編輯 | Edit |
| `card.delete` | 刪除 | Delete |
| `empty.title` | 目前還沒有參賽者 | No players yet |
| `empty.description` | 新增參賽者後即可開始安排對戰。 | Add players to start arranging matches. |
| `empty.addFirst` | 新增第一位參賽者 | Add first player |
| `reset.trigger` | 重置名單 | Reset roster |
| `reset.title` | 重置參賽者名單 | Reset player roster |
| `reset.description` | 確定要重置參賽者名單嗎？這會清除全部參賽者、目前回合與歷史賽果，且無法復原。 | Reset the player roster? This clears all players, the current round, and match history, and can't be undone. |
| `reset.cancel` | 取消 | Cancel |
| `reset.confirm` | 確定重置 | Reset |

**zh 寫法的注意事項**

- zh 的數量用簡單參數，渲染結果與原字面量逐字相同。
- `{gender}`、`{team}` 為列舉值配 `select`（不傳已翻譯字串）；`{name}` 為使用者輸入的姓名；參數名稱兩語系相同。
- `form.levelsHint` 的標籤 `<link>`、`<srOnly>` 兩語系相同。

**E2E 樣本的選擇**：HTML 序列化樣本選 `matchStage.page.description` 與 `roundStore.cloudNotReady` 的英文值。兩者都不含引號、撇號、角括號與 `&`，序列化進 RSC payload 時不會被跳脫。

## 新譯名（已收錄）

下表各列已由 coordinator 於 2026-12-05 整合進 runbook 術語表「Wave 3 追加」（對戰分配、測驗與指南介面兩節）；術語整合裁定確認本棒譯名皆不需改。以術語表為唯一來源，本表僅保留來源紀錄。

| 中文 | 英文 | 備註 |
|---|---|---|
| 對戰（分頁） | Matches | 區段導覽分頁。navbar 的「對戰分配」仍為 Matchmaker |
| 參賽者（分頁）／參賽者名單 | Players／Player Roster | 分頁用 Players，頁面標題用 Player Roster |
| 第一隊／第二隊 | Team 1／Team 2 | |
| 混雙／男雙／女雙／一般雙打 | Mixed doubles／Men's doubles／Women's doubles／Open doubles | 一般雙打＝含「其他」性別而無法歸類 |
| 勝 | Win | 場地卡 Badge |
| 計分中 | Scoring | |
| 繼續計分／進入計分板 | Resume scoring／Open scoreboard | |
| 換人／無可換之人 | Swap／No one to swap in | 術語表已有「臨時換人 swap players」 |
| 時間到 | Time's up | |
| 不計時 | No timer | |
| 已達上限／已達下限 | At max／At min | 強度分數觸頂、觸底 |
| 休息名單 | Resting players | 術語表已有「休息 resting」 |
| 實力分級表 | skill level chart | 句中小寫 |
| 另開分頁 | opens in a new tab | 視覺隱藏文字 |
| 新手／初學者／入門級／初中階／中階／進階／菁英／半職業／職業選手 | Beginner／Novice／Advanced Beginner／Lower Intermediate／Intermediate／Advanced／Elite／Semi-Pro／Pro | 實力分級名稱。L7 的英文分級表必須沿用 |
| 漸層起始色／漸層結束色 | Gradient start color／Gradient end color | |
| 設為暫停／恢復出場 | Sit out／Bring back | 動作按鈕，狀態仍為 sitting out |
| 重置名單 | Reset roster | |

## 既有測試檔變動清單

本清單以三類盤點：

- ① 以中文文案查元素或斷言，且會受翻譯影響。重點是使用 `setTestLocale("en")` 的測試與 E2E 的 i18n project。
- ② `toEqual`／`toStrictEqual`／`Object.keys(…).sort()` 等完整比對，會因欄位變動而轉紅。
- ③ 匯入被移走或改名的常數。

**原則**：it／test 名稱與斷言不變。唯一的例外是第 1 項，該項的期望值本身就是本棒要改的事實。

| # | 檔案 | 類別 | 變動 | 理由 |
|---|---|---|---|---|
| 1 | `nextjs-pickball/i18n/client-namespaces.test.ts` | ② | it 名稱「matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors」改為「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」（Wave 3 裁定的名稱，不寫數量；L6 追加 namespace 時只改期望值、不再改名）。`toEqual(["sync", "errors"])` 改為依序 7 項的 `toEqual`（完整比對成員與順序）。「其他範圍不含 errors」的迴圈不動。L4 的 `client-namespaces-scoreboard.test.ts` 不動 | 本棒改變登記表內容，舊名稱與期望值都不再成立。主 spec 的 Scenario「errors 只登記在對戰分配範圍」與「登記的範圍」以 MODIFIED 同步（標題保留） |
| 2 | `nextjs-pickball/lib/matchmaker/section-nav.test.ts` | ② ③ | 只改 import：`from "./section-nav"` 改為 `from "@/tests/zh-text/section-nav"`。三個 it 的名稱與斷言零修改 | 兩個 it 以 `toEqual` 比對 `{ label: "對戰", href, active }`，`label` 改為 `labelKey` 後必紅。照 L2 範式由同名 helper 換回中文 |
| 3 | `nextjs-pickball/hooks/useRoundStore.test.tsx` | ③ | (a) 把 `CreateRoundResult`、`ResetIncompleteMatchesResult`、`SubmitScoreResult`、`SetTargetScoreResult`、`SetTimerDurationResult`、`StartTimerResult`、`SwapMatchPlayerResult` 七個型別，從 `@pickball/core/matchmaker/round` 的匯入中移出，改為 `import type { … } from "@/lib/matchmaker/round-store-failure"`。其餘匯入與 30 處型別標注不動。(b) 檔尾新增一個 it「沒有回合時的失敗回傳 roundStore 的 noActiveRound key 而非中文訊息」。既有 it 零修改 | hook 回傳型別放寬（Decision「hooks 自組的失敗改帶 `messageKey`」）。不改來源，tsc 會在 30 處把寬型別指派給核心型別而失敗。新 it 是本棒的 RED，放在同檔以沿用既有 `renderHook` 寫法 |
| 4 | `nextjs-pickball/hooks/useRemoteRoundStore.test.tsx` | — | 檔尾新增一個 it「雲端回合 store 自組的失敗回傳 roundStore 的 key 而非中文訊息」。既有 it 與 harness 零修改 | 雲端 store 的 fetch 替身與 `mountSynced`、`onDeferred` harness 共約 150 行，另開新檔要整段複製。本檔以 `ReturnType<…>` 標注型別，不受放寬影響 |
| 5 | `nextjs-pickball/app/[locale]/matchmaker/page.errors.test.tsx` | ② ③ | (a) `generateOverride` 的型別標注由 `null \| { ok: false; code: string; message: string }` 改為再聯集 `{ ok: false; code: string; messageKey: "cloudNotReady" \| … }`。(b) 新增一個 it「hooks 自組的失敗依語系顯示 roundStore 的文案」。既有四個 it 零修改（「沒有錯誤碼的失敗在英文語系仍顯示原訊息」仍以中文 message 驗證 `describeError` 的退回路徑，照樣綠） | 本檔已有 `setTestLocale("en")`，以 data-testid 操作替身，不依賴中文。但 override 的型別容不下 `messageKey`。新 it 沿用同檔替身，避免複製約 200 行 |
| 6 | `nextjs-pickball/tests/e2e/i18n/routing.spec.ts` | ① | test「英文語系的實力分級表連結帶 /en 前綴」（第 138～147 行）的三處中文查詢改用英文值：`getByRole("button", { name: en.players.page.add, exact: true })`、`getByRole("dialog", { name: en.players.dialog.addTitle })`，連結以 `en.players.form.levelsHint` 中 `<link>` 與 `<srOnly>` 之間的文字建立正規式查找。href、target 斷言與 test 名稱不動 | 該 test 在 `/en/matchmaker/players` 以「新增參賽者」「實力分級表」查元素，翻譯後必失敗（L2 交接提醒的同一類問題）。檔案已 `import en from "@/messages/en.json"` |
| 7 | `nextjs-pickball/tests/e2e/specs/visual-export.spec.ts` | ① | 列印 media 下的區段導覽斷言，改以 `nav[data-section-nav="matchmaker"]` 定位並先 `toHaveCount(1)` 再 `toBeHidden()`；其餘斷言與 test 名稱零修改 | 類別為定位方式。原先以會翻譯的 `aria-label`（中文）定位，英文化後選擇器對不到元素，`toBeHidden()` 會在元素不存在時空洞通過 |

**已檢查、確認不受影響**（zh 文案逐字不變，或不依賴文案）：

- **中文元件測試**：
  - `components/matchmaker/CourtCard.test.tsx`：匯入 `DRAW_LABEL`，值不變；換人可及名稱 `toEqual` 為 zh 字面量，渲染不變。
  - `RoundControls.test.tsx`：匯入 `ROUND_TIMER_LOCKED_REASON`；第 120 行 `toEqual(["單打","雙打"])`；第 164、191 行目標分數鎖定原因；`getByText(/4 人/)`。zh 渲染皆不變。
  - `RoundTimerBanner.test.tsx`：匯入 `ROUND_TIMER_EXPIRED_MESSAGE`。
  - `RestingPanel.test.tsx`。
  - `PlayerForm.test.tsx`：`split(" ")` 解析「新手 1.00」；分級表提示的兩個正規式。DOM 結構不變。
- **其他頁面與 hook 的測試**：
  - `app/[locale]/matchmaker/page.test.tsx`：zh 的空白狀態文案。
  - `RemoteStatsContent.test.tsx`、`HistoryView.test.tsx`：mock `useRoundStore`，回傳型別放寬後仍相容。
- **純邏輯與資料的測試**：
  - `lib/matchmaker/round-storage.test.ts`、`storage.test.ts`：不斷言 warn 文字。
  - `data/guide/skillLevels.test.ts`、`shotTerms.test.ts`：中文模組不動。
- **i18n 基礎建設的測試**：
  - `messages/messages.test.ts`、`i18n/pick-messages.test.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts`：泛用檢查，不列舉 namespace。
  - `i18n/core-error-messages.test.ts`：`errors` 不變。
- **E2E**：
  - `tests/e2e/i18n/sync.spec.ts`：只看 status 與 notice。
  - `core-errors.spec.ts`：以 data-testid 與 `button[type=submit]` 操作。
  - `navbar.spec.ts`：只看 banner。
  - `namespaces.spec.ts`：檢查 `/`、`/en` 不含 login／sync。
  - `metadata.spec.ts`。
  - `recording/i18n-leave.spec.ts`：點 banner 連結。
  - `tests/e2e/specs/**`：中文語系。
- **L4 合併後才存在的既有測試**（本棒 1.2 對齊時實況核對）：
  - `i18n/client-namespaces-scoreboard.test.ts`：斷言其他範圍不含 `scoreboard`、`recording`，本棒新增的五個 namespace 不在其中。
  - `lib/scoreboard/missing-player.test.ts`、`lib/matchmaker/scoreboard-binding.test.ts`：本棒不改 `scoreboard-binding.ts`，8 處 `result.reason` 斷言照舊。
  - `tests/e2e/i18n/scoreboard.spec.ts`：檢查 `/en/matchmaker` 不含計分板與錄影的翻譯，本棒新增的文案與其樣本不同。
- **使用 `setTestLocale` 的既有測試**：全專案 8 檔，範圍內只有 `page.errors.test.tsx`（第 5 項）。其餘 7 檔不在本棒範圍。

## 跨棒協調（可能重疊的檔案）

合併順序依 Wave 3 裁定固定為 **L4 → L5 → L6 → L7 → L8 → L9**：本棒以 L4 合併並封存後的 `main` 與主 spec 為底（tasks 1.2），L6 以本棒封存後的結果為底。

| 檔案 | 本棒動作 | 重疊的棒 | 處置 |
|---|---|---|---|
| `nextjs-pickball/i18n/client-namespaces.ts` 與 `client-namespaces.test.ts` | `matchmaker` 追加五項；it 改名為不寫數量的版本 | L4（先合併：`scoreboard` 範圍加 `scoreboard`、`recording`，另建 `client-namespaces-scoreboard.test.ts`）、L6（同一範圍再追加）、L7、L8（新增範圍） | 本棒不動 L4 的 `scoreboard` 範圍與其測試檔。L6 追加時只改 `client-namespaces.test.ts` 的期望值，**不再改 it 名稱**（Wave 3 裁定） |
| 主 spec `i18n`「client 元件只收到所需的 namespace」 | MODIFIED：以 L4 封存後的原文為底，只在 Scenario「登記的範圍」的 `matchmaker` 追加五個 namespace、改寫 Scenario「errors 只登記在對戰分配範圍」的 THEN 與驗收 it 名稱、新增 Scenario「對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面」 | L4（先合併，改本文結構）、L6、L7、L8（之後各自追加） | Wave 3 裁定全波採 L7 結構：本文只寫原則、不逐項列範圍，範圍清單在 Scenario「登記的範圍」。本棒不改本文。tasks 1.2 以 L4 封存後的主 spec 原文重寫 |
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | 刪 4 項。`components/matchmaker/`、`lib/matchmaker/` 收窄為逐檔項目；新增三個永久逐檔項目 | L4（不動 `lib/matchmaker/` 目錄項目，另新增 `lib/scoreboard/` 相關項目）、L6（刪除自己的逐檔項目） | L6 以本棒收窄後的逐檔項目為底，逐檔刪除 L6 的 24 項；三個永久項目 L6 不處理 |
| `lib/matchmaker/scoreboard-binding.ts` | 不改；允許清單列為永久逐檔項目 | L4、L6 | L4 只把第 14 行的「已離開名單」改為匯入 `lib/scoreboard/missing-player.ts`。`RoundControls` 不再顯示 `reason`；`reason` 與 `TARGET_SCORE_LOCKED_REASON` 依主 spec 保留（Wave 3 裁定）。L6 不處理該檔的項目，也不得假設該檔已無漢字 |
| `matchmakerLabels` namespace | 建立 | L6 | L6 沿用，不另建同義 namespace。L6 需要 `PLAYER_NOT_ON_ROSTER_LABEL` 時加進 `matchmakerLabels` |
| `data/guide/skillLevels.en.ts` | 建立 `skillLevelsEn` | L7 | L7 以值匯入 `data/guide/guide-data.ts`，由 `getGuideData(locale).skillLevels` 取用；本棒不建 `getSkillLevels`。L7 不得改匯出名、`level` 序列與 `name` |
| `messages/{zh-TW,en}.json` | 新增五個頂層 namespace，其中 `players.form.levelsHint` 是第一個含 rich text 標籤的值 | L4、L6、L7、L8 | 各棒新增不同頂層 key，合併時只會文字衝突，不會語意衝突。L7 預定新增的 `messages/rich-tags.test.ts`（兩語系同 key 的標籤集合相同）會涵蓋 `levelsHint`：本棒兩語系都只用 `<link>`、`<srOnly>`，可通過 |
| `nextjs-pickball/CLAUDE.md` 多語系段 | 更新 `CLIENT_NAMESPACES` 範圍描述的 `matchmaker` 成員，補 hooks `messageKey` 範式 | 各棒 | 只追加或更新本棒範圍，不重寫他棒段落 |
| `app/[locale]/matchmaker/layout.tsx` | 只改註解 | L6（可能再改註解） | 文字衝突，手動合併 |

## Risks / Trade-offs

- [Risk] 英文字串較長，`RoundControls` 的按鈕列（Generate round、Reset and reshuffle）與換人觸發器在 320px 寬時可能換行或溢出。
  → Mitigation：E2E 檢查 `scrollWidth`。全瀏覽器 gate 若失敗，以 CSS（`flex-wrap`、`min-w-0`、`truncate`）修正，不縮短譯文。
  → 已處置（verify C1）：計時 radiogroup 的四顆按鈕英文約 376px，已於 `RoundControls.tsx` 加 `flex-wrap`；區段導覽 `MatchmakerTabs` 的五個英文分頁在 320px 右緣 368px，也是溢出來源，已加 `flex-wrap`（不用 `overflow-x-auto`，避免分頁藏在畫面外；每個連結自帶 `border-b-2`，換行不會錯位）。`ScoreEntry` 的「Submit score」在 320 寬超出群組 1.5px，已加 `shrink-0` 與 `min-w-0`。對戰方式與目標分數兩個 radiogroup 的選項短，不加。以 E2E（合併前 gate）驗收。區段導覽加 `flex-wrap` 後，中文在 337px 以下也會把「統計」換到第二列（中文分頁合計 290px、320 寬可用 288px）；低於 match-stage 主 spec 支援下限 390px，版面正常且文字不變，接受。
- [Risk] 巢狀 provider 漏列 namespace 時，單元測試抓不到：全域替身直接讀完整翻譯檔。
  → Mitigation：`matchmaker-play.spec.ts` 以 HTTP 檢查 `/en/matchmaker`、`/en/matchmaker/players` 的 HTML 含新 namespace 的樣本（L2 交接）。
- [Risk] `t.rich` 的 `<srOnly>` 標籤名或巢狀寫法，在 `icuArgumentNames` 自寫解析器下被誤判為參數。
  → Mitigation：tasks 1.3 以暫存檔實測 `icuArgumentNames(levelsHint)` 回傳空集合；不符時回報 coordinator。
- [Risk] hook 回傳型別放寬，使 L6 的 `HistoryView`、`LocalStatsContent`、`RemoteStatsContent` 在型別上看到 `RoundStoreFailure`。
  → Mitigation：它們只讀 `round` 與 `history`，不讀操作結果。tasks 以全套 tsc 驗收。
- [Risk] `skillLevelsEn` 的英文說明品質由 Implementer 撰寫，可能與 L7 要的語氣不同。
  → Mitigation：Stage 1 依術語表核對。L7 可改 `description`，但不得改 `name` 與 `level`（`name` 由 `PlayerForm.en.test.tsx` 綁住）。
- [Risk] `page.description` 樣本日後被改成含撇號的句子，E2E 的 HTML 比對會因跳脫而失敗。
  → Mitigation：E2E 檔內以註解寫明樣本選擇條件。test-plan 列出的樣本 key 固定。
- [Trade-off] matchmaker 區段五頁都收到兩頁的翻譯（估約 6 KB）。為了不重構 page 為 server 外框而接受。

## Migration Plan

無資料遷移。LocalStorage key、D1 schema、API 皆不變。

R9 持久化盤點：本棒範圍內沒有被存進 LocalStorage／D1 的 UI 文字。

- 名單、回合、歷史只存列舉值與數字。
- 隊名在存檔中是 `teamA`／`teamB`。
- `scoreboard-binding.ts` 的 `MISSING_PLAYER_NAME` 屬 L4。

回滾：revert 合併 commit 即可。翻譯檔新增的 namespace 不影響中文頁。

## Open Questions

1～5 已依 runbook「Wave 3 交叉檢查與裁定」（2026-12-05）全部結案，結論如下。

1. **【結案】`round-storage.ts`、`storage.ts` 的 `console.warn`**：開發者 log 維持中文，兩檔列為允許清單 `removeIn: null` 的逐檔永久項目（與 L4 的 `lib/scoreboard/{storage,match-slots}.ts` 一致）。見 Decision「允許清單的最終狀態」。
2. **【結案】`lib/matchmaker/scoreboard-binding.ts` 的收尾**：採本棒立場。該檔列為逐檔永久項目（主 spec `round-lifecycle`「開始計分後鎖定本輪目標分數」要求輸出中文鎖定原因；openspec 1.17.0 只對 ADDED 檢查 500 字，MODIFIED 不受限，故字數不是理由）；`RoundControls` 改顯示 `controls.targetScoreLocked`。本棒不刪 `reason` 與 `TARGET_SCORE_LOCKED_REASON`，`scoreboard-binding.test.ts` 不動。L4 只把「已離開名單」常數移到 `lib/scoreboard/missing-player.ts`；L6 不處理該檔項目、不得假設該檔已無漢字。刪 `reason` 欄位列為後續候選，理由只剩 `scoreboard-binding.test.ts` 的 8 處 `reason` 斷言要同步改。
3. **【結案】合併順序**：固定 L4 → L5 → L6 → L7 → L8 → L9。本棒 tasks 1.2 以 L4 封存後的主 spec 與 `main` 現況重寫 delta 與盤點；前提不成立（L4 尚未合併封存，或形狀與 design「跨棒協調」不符）就 BLOCKED 回報。
4. **【結案】「client 元件只收到所需的 namespace」本文字數**：全波採 L7 結構，本文只寫原則、不逐項列範圍，範圍清單放在 Scenario「登記的範圍」；第一個合併的 L4 改本文結構，本棒只在該 Scenario 的 `matchmaker` 追加五個 namespace 並新增自己的 Scenario。`client-namespaces.test.ts` 的 it 名稱不寫數量：「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」，由本棒改名，L6 不再改名。本 delta 已以 L4 改完後的形狀撰寫（本文 415 字）。
5. **【結案】新譯名**：已整合進 runbook 術語表「Wave 3 追加」；術語整合裁定確認本棒譯名皆不需改（「一般雙打」為 Open doubles、「實力分級表」為 skill level chart、實力分級名稱由本棒的 `skillLevelsEn` 建立、L7 沿用）。
6. **apply 期對齊與查證（2026-12-05，leader）**
   - **1.2 對齊 main**：`main@2c0fa65` 的 log 確認 L4 已合併（`3446e89`）並封存（`eb7990d`），L6、L7、L8 皆未合併，前提成立。
     - ① 兩條 MODIFIED 以 python 逐行比對 L4 封存後的主 spec：i18n「client 元件只收到所需的 namespace」只差「登記的範圍」的 matchmaker 成員、「errors 只登記在對戰分配範圍」的 THEN 與 it 名稱、新增 Scenario「對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面」三處；round-lifecycle「回合操作的失敗訊息依語系呈現」只差本文 hooks 一句與新增三個 Scenario。主 spec 的 Scenario 皆未遺失；本文字數 415、456（≤ 500）。delta 已是 L4 封存後的形狀，不需重寫。
     - ② 跨棒檔案與「跨棒協調」表相符：`client-namespaces.ts` 的 `scoreboard` 為 `["sync","scoreboard","recording"]`、`client-namespaces-scoreboard.test.ts` 存在、`client-namespaces.test.ts` 的 matchmaker it 仍為舊名；允許清單的兩個 matchmaker 目錄項目與四個 `removeIn: "i18n-matchmaker-play"` 項目仍在；`scoreboard-binding.ts` 第 3 行匯入 `MISSING_PLAYER_NAME`、第 233 行仍為 `TARGET_SCORE_LOCKED_REASON`、`reason` 欄位仍在（`scoreboard-binding.test.ts` 8 處 `reason` 斷言）；翻譯檔無本棒五個 namespace；`data/guide/` 只有 `skillLevels.ts`／`.test.ts`；L6 的 18＋6 個檔案與漢字行數與盤點相同。
     - ③ AST 盤點（`/tmp/l5ast.cjs`）重算：本棒 20 檔與 `round-storage`、`storage`、`skillLevels` 的行數與行號與盤點表完全相同；唯一漂移為 `scoreboard-binding.ts` 由 2 行降為 1 行（L4 所致，已更新上方說明）。
     - ④ Open Questions 1～5 的結案內容與 `main` 實況一致。
   - **1.3 Context7 查證**（`/amannn/next-intl`，文件為現行版，非 4.16.3 專屬索引）：
     - ① `t.rich` 標籤可任意巢狀；暫存測試以 `createTranslator` 渲染 `levelsHint` 兩語系，DOM 為 `<a>…<span class="sr-only">…</span></a>`，與現況結構相同。
     - ② plural 先比對 `=value` 再依 `Intl.PluralRules`；實測 `insufficientPlayers` 在 available 0／1／3 依序走 `=0`／`one`／`other`，`restCount` 1／3、`timerOption` 10 皆正確；zh 簡單參數渲染與原字面量相同。
     - ③ `icuArgumentNames(levelsHint)` 兩語系皆為空集合；`insufficientPlayers` 兩語系皆為 `{available, format, required}`；`restCount` 兩語系皆為 `{count}`。與 design 相同。
     - 附帶發現：`timerOption` 的 `minutes` 傳字串 `"10"` 時 `createTranslator` 不丟錯、仍輸出「10 minutes」。execution-plan B 組 mutation「計時選項的 minutes 傳成字串」對 10／15／20 屬等價變異，預期維持綠；Stage 2 以此判讀，不視為守門缺口。

7. **【結案】`players.form.levelsHint` 英文第二句的先行詞**（2026-12-05，C 組 Stage 2 提出）：英文 `It adjusts automatically based on…` 的 `It` 可能被讀成「分級表會自動調整」，中文原意是強度分數會自動調整。此句是本 design 文案表的逐字值，apply 期未改；若要改（例如 `Your rating then adjusts automatically…`）需修訂 design 文案表與 en.json，`PlayerForm.en.test.tsx` 期望值取自 en.json，不需改測試。
   - 結案（coordinator 裁定）：英文第二句改為 `Your rating then adjusts automatically based on match results.`，已同步 design 文案表與 `messages/en.json`；`PlayerForm.en.test.tsx` 與 E2E 皆讀 en.json，不需改。
8. **【結案】列印時區段導覽的隱藏選擇器綁著中文 aria-label**（2026-12-05，D 組 Stage 2 提出）：`app/globals.css` 以 `nav[aria-label="對戰分配區段導覽"]` 在列印時隱藏區段導覽；A 組把 `MatchmakerTabs` 的 `aria-label` 改為 `matchmakerNav.ariaLabel` 後，英文頁（`Matchmaker sections`）列印時區段導覽不會隱藏，違反主 spec `visual-export`「全站導覽 MUST 隱藏」。本棒盤點未列 `globals.css`，屬本棒造成的回歸，故於 D 組修正：nav 加 `data-section-nav="matchmaker"`，CSS 改用它（`ccfd067`、`8ccaf01`），不改 spec（行為回到主 spec 要求）。既有中文 E2E `visual-export.spec.ts:390` 仍以 `nav[aria-label="對戰分配區段導覽"]` 定位 nav，中文頁可命中，未改；英文列印沒有 E2E，是否在合併前 gate 補一條由 coordinator 決定。結案：第 1 輪 verify 由 coordinator 授權修改 `visual-export.spec.ts`（改以 `nav[data-section-nav="matchmaker"]` 定位並先 `toHaveCount(1)`，既有測試檔變動清單第 7 項）。
9. **【結案】W1：主 spec 與本棒 ADDED 的文案來源敘述矛盾**：主 spec `match-stage`「計時器顯示與時間到提示」原寫時間到文案取自 `labels.ts` 的 `ROUND_TIMER_EXPIRED_MESSAGE`，與本棒 ADDED「`RoundTimerBanner` SHALL NOT 匯入它」並存會互相矛盾，已改以 MODIFIED 處理（第 1 輪 verify 另追加「目標分數選擇器」與「對戰頁路由與 matchmaker 區段動線」兩條 MODIFIED；本文改指 `matchStage.timer.expiredTitle`／`expiredMessage`，9 個 Scenario 全數保留，僅「時間到顯示大字」一條的 THEN 改指翻譯 key）。`match-stage` 其餘 Requirement、`player-roster`、`round-lifecycle`、`i18n` 的主 spec 無其他「取自 labels.ts 常數」而本棒已改翻譯檔的敘述（`round-lifecycle` 的 `TARGET_SCORE_LOCKED_REASON` 屬 Open Questions 2，本棒刻意保留）。後續候選（維持 Non-Goal，本棒不做）：`labels.ts` 的 JSDoc 已過時；`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 三個常數已無使用者。

## Verify 處置紀錄

### 第 1 輪（1／3／4）

- **C1（critical，版面）** 英文計時 radiogroup 約 376px，375／320 寬度整頁水平捲動。處置：加 `flex-wrap`（`21a181a`）。
- **W1、W3、S1、S2、S4（文件）** 目標分數選擇器 MODIFIED、test-plan 補三節 MODIFIED、「1619 字」說法更正、區段動線常數更名 MODIFIED、player-roster Scenario 的 GIVEN 對齊 E2E。處置：修正（`bc2fcc1`）。
- **W2、S3（E2E）** 溢出掃描選擇器加 `a`；`visual-export.spec.ts` 改以 `data-section-nav` 定位（既有測試變動第 7 項，coordinator 授權）。處置：修正（`fe4e850`）。

### 第 2 輪（1／1／2）

- **C1（critical，版面）** 英文區段導覽五個分頁在 320px 溢出；**S3** `ScoreEntry` 英文 320 寬「Submit score」超出群組。處置：導覽加 `flex-wrap`、按鈕 `shrink-0` 與欄位 `min-w-0`（`bfe15e3`）。
- **W1、S1、S2（文件）** Decision 改列五條 MODIFIED 與理由、OQ8 結案、test-plan 溢出斷言描述補 `a`。處置：修正（`991cefe`）。

### 第 3 輪（0／0／3）

- **S1** 區段導覽 `flex-wrap` 對中文 337px 以下的影響未記載。處置：design Risks 與 proposal 補但書。
- **S2** proposal 的 i18n ADDED 名稱與條數不符、Impact 漏列改動檔。處置：修正。
- **S3** tasks／execution-plan 的「design 清單 6 項」未計入第 7 項。處置：改為 7 項並註明（本次 docs commit）。

### 第 4 輪（0／0／3，皆文件）

- S1 test-plan 引用不存在的 tasks §8 → 改為 7.6 ①。
- S2 proposal、overview 的 What Changes 補列 `data-section-nav` 列印隱藏、`visual-export.spec.ts` 定位與英文窄螢幕換行。
- S3 tasks 7.4、7.5 歷史紀錄後各加「後續更新」一行（不改寫原紀錄）。
- 以上由 coordinator 直接修正，只改文件，不影響 E2E gate。

### 不改的項目

- `labels.ts` 的 JSDoc 過時與三個無使用者常數：屬 Non-Goal，列後續候選。
- `droppedNotice` 英文 one／other 無渲染斷言：7.4 機械渲染已確認，純呈現。
- en 對稱值互換測不到：期望值取自 en.json 的固有限制，中文側有字面量斷言。
- `PlayerForm` namespace 粒度：風格差異，功能無誤。
- `describeRoundFailure` 在 `page.tsx`：`page.errors.test.tsx` 完整守住，出現第二個使用者再抽。
- `ScoreEntry` 英文 320 寬輸入框超出自身欄 0.7px：落在間距內，不重疊。
- 主 spec 中未綁來源的「顯示繁體中文…」敘述：讀為 zh-TW 語系，不 MODIFIED。

verify 各輪：1／3／4 → 1／1／2 → 0／0／3。
