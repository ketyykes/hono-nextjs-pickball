# Design: target-score-lock-reason

## Context

來源：`followup-runbook-f1-f4.md`「V5」（使用者 2026-12-07 裁決開本 change）與封存 `2026-12-07-post-i18n-cleanup` design 的 Context 第 3 列、Open Questions 1。以下現況皆以 `main@17950c40`（分支起點）為準，propose 時逐項以 grep、`openspec show --json` 與實際執行查證。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 欄位與常數的使用者 | 全 repo（排除 `openspec/changes/archive`）grep `TARGET_SCORE_LOCKED_REASON`、`TargetScoreLockResult`、`isTargetScoreLocked`：定義在 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts:227-258`（`reason` 欄位第 230 行、常數第 233 行、回傳第 258 行）；讀 `.reason` 的只有 `scoreboard-binding.test.ts` 8 處（第 570、584、596、616、661、674、689、718 行）；唯一產品呼叫端 `nextjs-pickball/components/matchmaker/RoundControls.tsx:104` 只讀 `.locked`。另有提及 reason 的註解：`RoundControls.test.tsx:163`、`:515-517`，核心 `packages/pickball-core/src/matchmaker/labels.ts:37-39`（`ROUND_TIMER_LOCKED_REASON` 的 JSDoc）；`RoundControls.tsx:100` 註解引用「match-stage 的 MODIFIED『目標分數選擇器』」。`docs/`、`followup-runbook-f1-f4.md` 的提及屬歷史紀錄，不改 |
| 2 | 檔內其他漢字 | 以 `hardcodedHan.test.ts` 同一套 AST 規則（字串、樣板字串，註解不算）掃描 `scoreboard-binding.ts`：只有第 233 行一處。刪常數後該檔不再含寫死的漢字 |
| 3 | `round-lifecycle`「開始計分後鎖定本輪目標分數」 | 主 spec 第 678～767 行；`openspec show round-lifecycle --type spec --json` 量得本文 **1,611 字**（F3 記錄的 1,602 字為逐段加總、不含換行）、10 個 Scenario；第 693 行寫「輸出為布林值與鎖定原因」，第 731、745 行兩個 THEN 寫 `reason`。該 Requirement 名稱被 `round-lifecycle`「回合計時器」與 `match-stage` 第 74～75、130 行引用 |
| 4 | `match-stage`「目標分數選擇器」 | 主 spec 第 122～184 行；本文 **1,498 字**、4 個 Scenario；第 129 行寫「輸出為布林值與繁體中文鎖定原因」。**本文同樣超過 500 字**，MODIFIED 也得拆 |
| 5 | `i18n`「對戰頁與參賽者頁不在寫死漢字的允許清單內」 | 主 spec 第 489～509 行；本文 454 字、3 個 Scenario；本文與 Scenario「matchmaker 目錄項目已收窄且三個例外檔為永久項目」都把 `scoreboard-binding.ts` 列為永久項，驗收 it 名稱含 scoreboard-binding |
| 6 | `i18n`「允許清單的最終狀態」 | 主 spec 第 713 行；本文只寫「三類」（核心 9 項、`i18n-scoreboard`～`i18n-quiz` 各自定下的逐檔永久項目、`locale-names.ts`），**沒有列舉路徑或總數**，完整清單由 `hardcoded-han-final.test.ts` 列出。刪一項後本文與兩個 Scenario 仍成立，**不需改** |
| 7 | 允許清單守門測試 | `hardcoded-han-final.test.ts:21`（`FINAL_PATHS`）、`hardcoded-han-matchmaker.test.ts:36`（`PERMANENT_LIB_PATHS`）與第 63 行 it 名稱；`hardcodedHan.test.ts`「允許清單的每一項都還涵蓋含漢字的原始碼」會把已無漢字的項目判為過期 |
| 8 | openspec 1.17 對移動 Scenario 的限制 | propose 時在 `/tmp` APFS 複本實測：MODIFIED「目標分數選擇器」只留 1 個 Scenario、另以 ADDED 新 Requirement 接走「方向鍵導覽與 roving tabindex」，`validate --strict` 回 ERROR「MODIFIED "目標分數選擇器" omits scenario(s) the current spec still has: …」，`archive -y` 回「Aborted. No files were changed.」——**MODIFIED 不允許把 Scenario 移到別的 Requirement**（與 runbook 教訓 23 一致） |
| 9 | 基線 | `openspec validate --specs --strict` 0 ERROR／164 WARNING；其中 `round-lifecycle` 14、`match-stage` 11、`i18n` 1（皆含本 change 要拆的兩條超長 WARNING） |

### 使用者可見文案

本 change 不新增、不修改任何翻譯 key 或使用者可見文字：介面上的鎖定原因早已取自 `matchStage.controls.targetScoreLocked`。被刪的 `TARGET_SCORE_LOCKED_REASON` 不在任何畫面上。沒有「新增翻譯用語」，術語表不追加。

## Goals

- `isTargetScoreLocked` 只回傳 `{ locked }`；`TARGET_SCORE_LOCKED_REASON` 消失，`scoreboard-binding.ts` 移出寫死漢字允許清單（合法收窄）。
- 三份主 spec 不再描述「純函式輸出鎖定原因」；兩條超長 Requirement 拆成各 ≤ 500 字，封存後主 spec 0 ERROR、WARNING 由 164 降為 162。
- 產品行為、中英文可見文字逐字不變。

## Non-Goals

- 改動鎖定判定的條件、計時控制項的鎖定行為或任何畫面。
- 拆 `round-lifecycle`、`match-stage` 其他超長 Requirement（例如「回合計時器」、`match-stage` 第 66 行起的計時控制項 Requirement）。
- 改 `docs/`、runbook 內的歷史敘述。
- 修改 E2E（`scoreboard-binding.spec.ts:716` 的註解只提 `isTargetScoreLocked` 的判定條件，仍正確）。

## Decisions

### Decision D1：`isTargetScoreLocked` 回傳 `{ locked }`，不改為裸布林

**Choice**：保留 `TargetScoreLockResult` 介面，只刪 `reason`，回傳 `{ locked: anyMatchStarted || anySlotStarted }`；介面 JSDoc 改為「只有是否鎖定；畫面上的鎖定原因由元件取自翻譯檔」。

**Rationale**：主 spec 有多處以「`isTargetScoreLocked` 的 `locked`」引用這個值（`match-stage` 第 1032 行雙語系 Requirement、`round-lifecycle`「回合計時器」），產品端 `RoundControls.tsx:104` 與 297 行註解、`labels.ts` JSDoc、`scoreboard-binding.test.ts` 其餘 5 處 `.locked` 斷言也都以 `.locked` 取值。保留物件形狀時這些全部不用動，本 change 的 spec 範圍只限 V5 指定的三條 Requirement。

**Alternatives considered**：
- 改回傳 `boolean`：呼叫端要改成 `isTargetScoreLocked(...)`，測試 5 處 `.locked` 要改，且 `match-stage` 第 1032 行（本文 > 500 字的雙語系 Requirement）與「回合計時器」的 `locked` 敘述也得 MODIFIED，範圍擴大且多出新的超長 MODIFIED。
- 保留欄位、只改 JSDoc：欄位仍是 spec 契約的一部分，允許清單也收不窄，與 V5 目標不符。

### Decision D2：三份 delta 一律用「RENAMED 為暫名 → REMOVED 暫名 → ADDED」

**Choice**：
- `round-lifecycle`：RENAMED「開始計分後鎖定本輪目標分數」→「…（拆分前的暫名）」，REMOVED 暫名，ADDED 原名＋4 條新 Requirement。
- `match-stage`：同法，暫名「目標分數選擇器（拆分前的暫名）」，ADDED 原名＋3 條。
- `i18n`：同法，暫名「…（Scenario 改名前的暫名）」，ADDED 原名（本文改寫、一個 Scenario 改名）。
- archive 的套用順序為 RENAMED → REMOVED → MODIFIED → ADDED，暫名只存在於 delta。

**Rationale**：拆分需要把 Scenario 移到新 Requirement，而 MODIFIED 不允許少掉既有 Scenario（Context 第 8 列實測）；`i18n` 要改 Scenario 名稱，openspec 1.17 沒有改名語法（教訓 23）。三步寫法讓每個 Scenario 落在描述它的 Requirement 下，不必為新 Requirement 另造重複的 Scenario。ADDED 會量 500 字上限，本 change 所有 ADDED 本文皆 ≤ 500 字（見下表），change 層級 `--strict` 0 WARNING。

**代價**：三條原名 Requirement 與 7 條新 Requirement 封存後移到各自主 spec 的檔尾。原名保留，跨 Requirement 與跨 capability 的名稱引用（Context 第 3 列）全部仍然有效。

**Alternatives considered**：
- **MODIFIED 原名保留全部 Scenario（本文縮到 ≤ 500 字）＋ADDED 新 Requirement 各配新 Scenario**：可行（MODIFIED 不量 500 字，Scenario 也不計入本文），也不會移位；但 Scenario 會留在本文已不再描述它的 Requirement 下（例如非本輪槽的四個 Scenario 留在原名、規則卻在新 Requirement），新 Requirement 又得另造 Scenario，多數只能重複引用同一批 it，主 spec 的驗收錨點變得重複難讀。
- **REMOVED 原名、只 ADDED 新名**：不需暫名，但原名消失，`round-lifecycle`「回合計時器」與 `match-stage` 對原名的引用會懸空。
- **只 MODIFIED、不拆**：`match-stage` 1,498 字、`round-lifecycle` 1,611 字都違反「每條 delta Requirement 本文 ≤ 500 字」；封存後超長 WARNING 也不會減少。

### Decision D3：`round-lifecycle` 拆成 5 條

| Requirement（ADDED） | 來源（主 spec 行） | Scenario | 本文字數 |
|---|---|---|---|
| 開始計分後鎖定本輪目標分數（原名） | 680、682～685、689，加一段指向其他四條的索引句 | 尚未開始計分時可更改目標分數、有場次的計分板已開打時鎖定、槽存在但一球未打時不鎖定、手動輸入完成一場後亦鎖定 | 466 |
| 目標分數鎖定只計入本輪場次的計分板槽 | 687 | 前一輪殘留的計分板槽不鎖定新一輪的目標分數（THEN 改為 `{ locked: false }`）、本輪場次的槽仍為 setup 時非本輪的 finished 槽不使其鎖定、本輪場次的槽已開始時仍鎖定且不受殘留槽影響（THEN 改為 `{ locked: true }`）、以槽集合的鍵判定是否屬於本輪、E2E 前一輪殘留的計分板進度不鎖定新一輪的設定 | 329 |
| 目標分數鎖定時 UI 停用並說明原因 | 691 | 鎖定時 UI 停用並說明原因 | 238 |
| 目標分數鎖定判定為只回傳是否鎖定的純函式 | 693（改寫） | **新增**「鎖定判定只回傳是否鎖定」（新 it） | 324 |
| 目標分數鎖定判定與 setTargetScore 的拒絕條件方向一致 | 695、697（697 精簡） | **新增**「場次為 scoring 時鎖定」（既有 it，原本無 Scenario 引用） | 414 |

文字調整（其餘逐字照抄）：
- 687：「SHALL NOT 計入第二條」改為「SHALL NOT 計入『已開始計分』的第二條」（拆開後要說清楚是哪一條）。
- 691：「MUST 顯示繁體中文說明鎖定原因（形如『…』）」改為「MUST 顯示說明鎖定原因的文字，取自翻譯檔 `matchStage.controls.targetScoreLocked`（`zh-TW` 為『…。』）」，與 `match-stage` 第 1032 行雙語系 Requirement 已規定的現況一致；英文頁顯示英文，行為不變。
- 693：「輸出為布林值與鎖定原因」改為「輸出 MUST 為只含布林值 `locked` 的物件 `{ locked }`，SHALL NOT 附帶鎖定原因文案」並補理由；刪去「該 Requirement 於本 change 一併 MODIFIED，把鎖定條件由…放寬…」這段歷史敘述（「本 change」封存後會指錯 change），引用改為 `match-stage`「目標分數選擇器的鎖定委派與說明」。
- 695：「經由本 capability 既有的 `setTargetScore(round, n)`（見『目標分數為每輪設定』Requirement）」去掉「本 capability 既有的」與「Requirement」字樣；規則不變。
- 697：精簡為「本段**不**為場次 `status` 新增轉換規則：『進行中』由計分板槽表達，`"scoring"` 的產生時機仍如 M4 所載由後續 milestone 定義；場次若進入 `"scoring"`，該值 MUST 同時被納入本判定的第一條。」——原段 179 字與 695 合計會超過 500 字；刪去「若實作為了對戰頁呈現而讓」與「否則兩處會對同一個狀態給出相反答案」兩個修飾句，另刪「任何」與括號內的 `status !== "setup"`（原名 Requirement 的判定條件已寫明），並把 scoring 子句改寫為等義句；MUST 條件不變。

兩個新 Scenario 讓新 Requirement 各有可執行的驗收：「場次為 scoring 時目標分數鎖定」這個 it 已存在（`scoreboard-binding.test.ts:708-719`），原本沒有任何 Scenario 引用，正好是「方向一致」的直接證據；「鎖定判定的回傳值只有 locked 欄位」是本 change 新增的 it（D5）。

### Decision D4：`match-stage` 拆成 4 條

| Requirement（ADDED） | 來源（主 spec 行） | Scenario | 本文字數 |
|---|---|---|---|
| 目標分數選擇器（原名） | 124～126、152～155 | 選項為 11／15／21 且預設 11 | 337 |
| 目標分數選擇器的鎖定委派與說明 | 128～133（改寫）、135～137 | 本輪已開始計分時鎖定 | 453 |
| 目標分數選擇器在開始計分前可更改 | 139～145 | 回合存在但尚未開始計分時仍可更改 | 373 |
| 目標分數選擇器的鍵盤操作 | 147～150 | 方向鍵導覽與 roving tabindex | 254 |

文字調整：主 spec 原文為硬換行，ADDED 改為一段一行（不改字）；4 個 Scenario 逐字沿用。
- 128～133：「輸出為布林值與繁體中文鎖定原因」改為「`isTargetScoreLocked`（…，輸出只有 `{ locked }`；…）」；刪去「鎖定條件在本次變更後同時取決於回合的場次狀態與計分板槽狀態」與失敗模式括號內的「使用者」「且沒有任何解除手段」等修飾，讓本段與 135～137 合併後 ≤ 500 字；兩種失敗模式與 SHALL NOT 不變。
- 135～137：刪去括號內重複的「鎖定與否仍委派該純函式；」（同一條 Requirement 上一段已寫）。
- 139～145：「此為本次變更相對於前一版本行為的**放寬**：前一版採…在本 milestone 皆已不成立」改為「這是相對於更早版本的**放寬**：更早版本採…皆已不成立」（「本次變更」封存後會指錯 change）；規則不變。

### Decision D5：允許清單刪 `scoreboard-binding.ts`；`i18n` 只改「對戰頁與參賽者頁不在寫死漢字的允許清單內」

**Choice**：
- `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 刪除 `path` 為 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的整個項目（5 行），其餘不動。屬主 spec「寫死漢字的允許清單只減不增」允許的收窄。
- `hardcoded-han-final.test.ts`：`FINAL_PATHS` 刪除該路徑（第 21 行）；it 不變。
- `hardcoded-han-matchmaker.test.ts`：`PERMANENT_LIB_PATHS` 刪除該路徑（第 36 行）；第 63 行 it 改名為「matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內」，迴圈之後加一段斷言 `HARDCODED_HAN_ALLOWLIST.filter((item) => item.path === "nextjs-pickball/lib/matchmaker/scoreboard-binding.ts")` 為 `[]`。
- `i18n` delta：本文「以下三檔例外」改為兩檔，並寫明 `scoreboard-binding.ts` SHALL NOT 再被涵蓋；Scenario 改名為「matchmaker 目錄項目已收窄且只剩兩個例外檔為永久項目」，THEN 加「沒有任何項目的 `path` 為 …scoreboard-binding.ts」，驗收 it 名稱同步。ADDED 本文 476 字。
- 「允許清單的最終狀態」不改（Context 第 6 列）。

**Rationale**：`hardcodedHan.test.ts` 的過期檢查本來就會在刪常數後抓到該項（propose 實測，見 D6），清單一定要刪；`FINAL_PATHS` 是完整清單比對，必須同步（`nextjs-pickball/CLAUDE.md`「寫死漢字守門」明文）。`hardcoded-han-matchmaker.test.ts` 的 it 名稱被主 spec 引用，名稱寫著「scoreboard-binding 為永久逐檔項目」已不成立，必須改名；改名後補一條「不在清單內」的斷言，讓 Scenario 新 THEN 有執行期驗收，且這條斷言在現況會紅（真紅燈）。

**Alternatives considered**：
- `hardcoded-han-matchmaker.test.ts` 只刪 `PERMANENT_LIB_PATHS` 的一行、不加斷言：it 改名後就失去對 scoreboard-binding 的斷言，名稱與內容不符；且改動前後皆綠，沒有紅燈。
- 不改 it 名稱：名稱與主 spec Scenario 都會繼續宣稱一個已不成立的事實。
- 一併改「允許清單的最終狀態」：本文沒有列舉也沒有總數，改了只是重寫同樣的字。

### Decision D6：TDD 分層——兩個真紅燈，GREEN 必須一次完成

| 項目 | 層級 | 紅燈內容（propose 時在 `/tmp` APFS 複本實測） |
|---|---|---|
| `scoreboard-binding.test.ts`：8 處 `expect(result.locked).toBe(X)` 與緊接的 `expect(result.reason)…` 兩行合併為 `expect(result).toStrictEqual({ locked: X })`；新增 it「鎖定判定的回傳值只有 locked 欄位」 | **真紅燈** | 9 failed：8 個改寫的 it（實際回傳多了 `reason`）＋新 it（`Object.keys` 為 `["locked","reason"]`） |
| `hardcoded-han-final.test.ts` 刪 `FINAL_PATHS` 一行；`hardcoded-han-matchmaker.test.ts` 改名並加斷言 | **真紅燈** | 2 failed：清單仍有該項 |
| 上兩列合計 | — | 3 檔 38 測試：**11 failed／27 passed**（改動前 3 檔 37 測試全綠） |
| GREEN：刪 `reason`、常數並同時刪允許清單項目 | — | 3 檔 38 測試全綠；`nextjs-pickball/i18n/` 整目錄＋`RoundControls*` 共 26 檔 109 測試全綠（propose 實測；apply 以 `test --run i18n/ components/matchmaker/RoundControls` 量得 25 檔 74、不加斜線 27 檔 81，差異只在 vitest 路徑過濾，皆全綠，見 tasks 2.3）；`pnpm -r exec tsc --noEmit` exit 0 |
| 註解（`labels.ts` JSDoc、`RoundControls.tsx:56`、`:100`、`RoundControls.test.tsx`、`useRoundStore.ts`、`scoreboard-binding.ts` JSDoc；`RoundControls.tsx:56`、`useRoundStore.ts` 見 Open Questions 5，`scoreboard-binding.ts` 第二、三段 JSDoc 見 Verify 處置紀錄第 1 輪 S2） | 不適用 TDD | 只改註解；以既有測試、核心 `typecheck`、tsc 驗收 |

**GREEN 不可拆成兩步**：只刪常數、不刪清單項目時，`hardcodedHan.test.ts`「允許清單的每一項都還涵蓋含漢字的原始碼」轉紅（propose 實測 1 failed／4 passed）；只刪清單項目、不刪常數時，「原始碼中寫死的漢字都在允許清單內」會轉紅（常數仍在、已無項目涵蓋）。所以兩處 RED 先各自 commit，GREEN 在同一個 commit 一起改 `scoreboard-binding.ts` 與允許清單。

**Alternatives considered**：
- 8 處只刪 `reason` 那一行：改動前後皆綠，沒有紅燈，也沒有任何斷言擋住日後把原因加回來。
- 用 `toEqual({ locked: X })`：`toEqual` 會放過 `reason: undefined`；`toStrictEqual` 連 `undefined` 欄位也比對。
- 不新增 it、讓 D3 的新 Scenario 引用 8 個既有 it：那 8 個 it 已各有 Scenario 引用，新 Scenario 需要自己的錨點；新 it 以 `Object.keys` 直接表達「只有 `locked`」。

### Decision D7：同步註解

- `scoreboard-binding.ts`：`TargetScoreLockResult` 的 JSDoc 改為「isTargetScoreLocked 的輸出：只有是否鎖定；畫面上的鎖定原因由元件取自翻譯檔。」`isTargetScoreLocked` 的 JSDoc 不提原因；第二、三段於 verify 第 1 輪加註拆出的 Requirement 名稱（只改註解）。
- `packages/pickball-core/src/matchmaker/labels.ts` 第 37～39 行：「但文案**不重用**它回傳的 reason——該字串固定提及『目標分數』」改為「但文案**不重用**目標分數的鎖定原因（`matchStage.controls.targetScoreLocked`）——該文案固定提及『目標分數』」，其餘不變。
- `RoundControls.tsx:100`：「（match-stage 的 MODIFIED「目標分數選擇器」）」改為「（match-stage「目標分數選擇器的鎖定委派與說明」）」；程式碼不動。
- `RoundControls.test.tsx`：見「既有測試檔變動清單」。

**Rationale**：這些註解直接引用被刪的欄位或拆分前的 Requirement，不改會成為下一個人誤讀的來源。

**Alternatives considered**：不改 `RoundControls.tsx`：零程式碼變更的檔案保持乾淨，但註解指向的 Requirement 名稱封存後已不描述委派規則。

### Decision D8：合併前跑全瀏覽器 E2E gate

**Choice**：本 change 改了產品程式碼（`scoreboard-binding.ts`、允許清單），依 F3 tasks 6.6 的寫法由 coordinator 在合併前跑一次全瀏覽器 gate，並比對中文可見文字；實作期間不跑 E2E。E2E 檔不改。

**Rationale**：`isTargetScoreLocked` 是對戰頁目標分數與計時鎖定的唯一來源；單元測試已覆蓋回傳值，但 E2E（`scoreboard-binding.spec.ts`「本輪開始計分後目標分數控制項停用並說明原因」「前一輪殘留的計分板進度不鎖定新一輪的目標分數與計時設定」、`match-stage.spec.ts`）是畫面行為的最終驗收。F4 能以「程式碼樹不變」免跑 gate，本 change 不適用。

**Alternatives considered**：只跑 chromium 的 `scoreboard-binding.spec.ts`：與 runbook「E2E 只在合併前跑一次全瀏覽器 gate」的使用者指示不一致。

### Decision D9：封存後的主 spec 預期值

propose 時以 `/tmp` APFS 複本（`cp -cR`、刪 `.next`／`.open-next`）實跑 `openspec archive target-score-lock-reason -y`：

- 套用：`i18n` + 1／- 1／→ 1；`match-stage` + 4／- 1／→ 1；`round-lifecycle` + 5／- 1／→ 1；Totals: + 10, ~ 0, - 3, → 3。
- python 計數法：三份主 spec 皆「無重複」；三份皆不含「暫名」。
- Requirement 數：`round-lifecycle` 17 → 21、`match-stage` 25 → 28、`i18n` 34 → 34；Scenario 數：`round-lifecycle` 154 → 156（D3 兩個新 Scenario）、`match-stage` 108 → 108、`i18n` 106 → 106。
- `validate --specs --strict`：**0 ERROR／162 WARNING**（`round-lifecycle` 14 → 13、`match-stage` 11 → 10、`i18n` 1 → 1）。三份 spec 單獨 `--strict` 仍 exit 1，原因是其他既有超長 Requirement，與封存前相同。

## 既有測試檔變動清單

| 檔案 | 改動 | 理由 |
|---|---|---|
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` | 第 569～570、583～584、595～596、615～616、660～661、673～674、688～689、717～718 行各兩行合併為 `expect(result).toStrictEqual({ locked: X })`（X 同原 `locked` 期望值）；在 it「重設本輪只清除未完成場次的槽且不動獨立槽」之前新增 it「鎖定判定的回傳值只有 locked 欄位」（未鎖定：一場 `pending`、無槽；已鎖定：一場 `scoring`、無槽；兩者 `Object.keys` 皆為 `["locked"]`）；既有 it 名稱不變 | D1、D6：`reason` 刪除後 `result.reason` 為型別錯誤；改為整個物件比對以取得真紅燈 |
| `nextjs-pickball/i18n/hardcoded-han-final.test.ts` | `FINAL_PATHS` 刪除第 21 行 | D5：完整清單比對須與允許清單同步 |
| `nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts` | `PERMANENT_LIB_PATHS` 刪除第 36 行；第 63 行 it 改名（見 D5）；迴圈後加「清單沒有 scoreboard-binding 項目」斷言 | D5：主 spec 以名稱引用此 it，名稱內容須與新 Scenario 一致 |
| `nextjs-pickball/components/matchmaker/RoundControls.test.tsx` | 只改註解：第 163 行改為「畫面顯示的是翻譯檔 matchStage.controls.targetScoreLocked 的鎖定原因，而非元件自行硬寫的文案。」；第 515～517 行「而非 isTargetScoreLocked 回傳的 reason」改為「而非目標分數的鎖定原因」；斷言與 it 不變 | D7：註解引用已刪除的回傳欄位 |

新增檔：無。E2E 檔：不改。

## Risks / Trade-offs

- [Risk] 三步寫法讓 10 條 Requirement 移到三份主 spec 的檔尾，`git diff` 看起來像大段刪除再新增，verify 或日後讀者可能誤以為改了規則 → Mitigation：REMOVED 的 Reason／Migration 寫明用途；D3、D4 逐段列出來源行號與每一處文字調整；tasks 4.9 封存後以 python 計數與 Scenario 數（D9）核對。
- [Risk] D3、D4 為了 ≤ 500 字精簡了幾個修飾句，verify 可能認為語意被改 → Mitigation：D3、D4 逐句列出刪改內容，MUST／SHALL NOT 條件全部保留。
- [Risk] RED 兩個 commit 期間單元測試是紅的，主 worktree 的 Stop hook 只跑 tsc，不受影響；但若 leader 在 RED 與 GREEN 之間中斷，分支停在紅燈 → Mitigation：tasks 2.3 必須緊接 2.1、2.2 在同一次派工內完成；RED 的測試改動不引入型別錯誤（tsc exit 0）。
- [Risk] GREEN 改了 `isTargetScoreLocked` 回傳形狀，若有漏掉的呼叫端讀 `.reason` → Mitigation：Context 第 1 列全 repo grep；tsc 三段 exit 0 為最終把關（`reason` 不在型別上，任何讀取都會 TS2339）。
- [Risk] 主 spec 拆分後有兩個新 Scenario，`round-lifecycle` Scenario 總數 +2，若驗收錨點寫錯會成為懸空引用 → Mitigation：test-plan 逐一對應 it 名稱；tasks 4.5 以 grep 核對 delta 中每個「it 名稱」在測試檔中恰出現一次。

## Migration Plan

無資料或部署遷移。合併後由使用者決定何時 push；本 change 不改後端，部署順序規則不變。回滾即 revert 本分支的合併 commit。

## Verify 處置紀錄

- 第 1 輪（HEAD `839ef60c`）：0 CRITICAL／1 WARNING／2 SUGGESTION，全部處理——
  W1 範圍擴大後 environment、overview、test-plan 的範圍敘述未更新：三處補上 `useRoundStore.ts` 與 `RoundControls.tsx:56`（D7 已由 Open Questions 5 補記、execution-plan 為派工當時紀錄，不改）；
  S1 D3 第 697 行「刪去的只有兩個修飾句」不精確：補列另刪的「任何」、括號 `status !== "setup"` 與 scoring 子句改寫；
  S2 `scoreboard-binding.ts` JSDoc 只引用原名 Requirement：第二、三段各加註拆出的 Requirement 名稱（只改註解）
- 第 2 輪（HEAD `b0847b7f`）：0 CRITICAL／0 WARNING／1 SUGGESTION，已處理——S1 D6 註解列與 D7 末句未反映 Open Questions 5 與第 1 輪 S2 的註解改動：兩處補上
- 第 3 輪（HEAD `a906f6ef`）：0 CRITICAL／0 WARNING／1 SUGGESTION，已處理——S1 design D6 註解列「後三者」與 test-plan「後兩處」點名的檔案不對：改為逐項點名
- 第 4 輪（HEAD `e5bab19c`）：0 CRITICAL／0 WARNING／0 SUGGESTION，收斂

## Open Questions

1. **（coordinator 確認）三步寫法讓 Requirement 移到檔尾**：與 F4 相同代價；若 coordinator 偏好「MODIFIED 保留全部 Scenario＋ADDED 新 Requirement 另造 Scenario」（D2 第一個替代方案，Requirement 不移位但錨點重複），需在 apply 前改 delta。propose 建議維持三步寫法。
   - **coordinator 裁決（2026-12-07）**：接受三步寫法（Requirement 移到檔尾），delta 不改。
2. **（coordinator 確認）`RoundControls.tsx:100` 只改一行註解**：brief 要求「更新 `RoundControls.tsx` 的呼叫端」，但呼叫端只讀 `.locked`、程式碼不必改（D1）；本 change 只更新該處引用 Requirement 名稱的註解（D7）。
   - **coordinator 裁決（2026-12-07）**：只改 `RoundControls.tsx` 的註解即視為「更新呼叫端」，接受。
3. **apply 1.2 對齊與重新查證（2026-12-07，HEAD `f5013298`）**：① `git log 17950c40..main` 無新 commit，main 未動；② Context 表與「既有測試檔變動清單」的行號與原文逐列相符（`scoreboard-binding.ts` 227～258、`reason` 第 230 行、常數第 233 行、回傳第 258 行；測試 8 組斷言 569／570、583／584、595／596、615／616、660／661、673／674、688／689、717／718；`hardcoded-han-final.test.ts:21`；`hardcoded-han-matchmaker.test.ts:36`、`:63`；`RoundControls.tsx:100`、`:104`；`RoundControls.test.tsx:163`、`:515-517`；`labels.ts:37-39`）；③ 全 repo grep（排除 archive、`docs/`、runbook、本 change 目錄）：`TARGET_SCORE_LOCKED_REASON`、`TargetScoreLockResult` 只在 `scoreboard-binding.ts`；讀 `isTargetScoreLocked(...).reason` 的只有 `scoreboard-binding.test.ts` 8 處（其餘 `.reason` 命中為 `LoginForm`、roster CSV、允許清單 `item.reason` 等無關欄位）；產品呼叫端只有 `RoundControls.tsx:104` 讀 `.locked`，與 Context 第 1 列相同；④ `DO_NOT_TRACK=1 openspec validate target-score-lock-reason --strict` valid、exit 0、0 WARNING。無不符項。
4. **test-plan 指令驗收「允許清單已收窄」的字面期望與 D5 衝突（apply 2.3 發現，交 coordinator／verify 判斷）**：`git grep -n 'lib/matchmaker/scoreboard-binding.ts' -- nextjs-pickball/i18n` 期望「無輸出」，但 D5 要求 `hardcoded-han-matchmaker.test.ts` 新增以該路徑字串比對的「不在清單內」斷言，GREEN 後必然命中該行（第 77 行）。實作符合 D5，Stage 1 判定為驗收指令寫法的筆誤、非越界；leader 以「排除該斷言後無輸出（`hardcoded-han-allowlist.ts`、`hardcoded-han-final.test.ts` 皆無該路徑）」驗收，test-plan 未改動。**coordinator 裁決**：test-plan 指令改為只查 `hardcoded-han-allowlist.ts` 與 `hardcoded-han-final.test.ts`。
5. **範圍外的同型過時引用（apply 3.2 審查發現，交 coordinator 決定）**：`nextjs-pickball/components/matchmaker/RoundControls.tsx:55-56`（`matchSlots` 供 `isTargetScoreLocked` 判定，引用「match-stage 的 MODIFIED「目標分數選擇器」」）、`nextjs-pickball/hooks/useRoundStore.ts:132-134`（JSDoc）與 `:316`（setTargetScore 委派）仍引用同一舊說法。封存後原名「目標分數選擇器」只描述選項與來源，鎖定委派移到「目標分數選擇器的鎖定委派與說明」、可更改規則移到「目標分數選擇器在開始計分前可更改」，Stage 2（opus）判斷這三處封存後會**指錯 Requirement**（非僅措辭過時）。`RoundControls.tsx` 只授權第 100 行註解（D7、Open Questions 2；proposal Impact 原文寫「`RoundControls.tsx` 不改」，與 D7 不一致，屬 proposal 措辭，交 coordinator）；`useRoundStore.ts` 不在 Impact。依「範圍須擴大即停下回報」未改動，由 coordinator 決定是否擴大範圍（只改註解：前一處改指「目標分數選擇器的鎖定委派與說明」，後兩處改指「目標分數選擇器在開始計分前可更改」）或留待日後。**coordinator 裁決**：擴大範圍，只改這三處註解——`RoundControls.tsx:56` 改指「目標分數選擇器的鎖定委派與說明」，`useRoundStore.ts:133-134`、`:316` 改指「目標分數選擇器在開始計分前可更改」；`useRoundStore.ts` 加入 Impact，產品程式碼不變。
