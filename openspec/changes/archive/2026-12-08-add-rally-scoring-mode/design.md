# Design: add-rally-scoring-mode

## Context

現況（`main@2d891585`，propose 時讀碼確認）：

| 項目 | 位置 | 現況 |
|---|---|---|
| 狀態 schema | `packages/pickball-core/src/scoreboard/types.ts` | `ScoreboardStateSchema` 無計分方式欄位；`MatchSettings` 六項；Action 七種 |
| 計分規則 | `packages/pickball-core/src/scoreboard/rules.ts` 的 `applyRallyResult` | 只有 side-out：發球方贏 +1；接發方贏時雙打 #1 換 #2，否則 side-out |
| reducer | `packages/pickball-core/src/scoreboard/reducer.ts` | `createInitialState(overrides)`、`settingsOf(state)`；UNDO 以「重建初始狀態後 replay」實作 |
| 設定列 | `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` | 未綁定：比賽形式 Select（`w-32`）、先發球方 Select（`w-36`）、目標分數 radiogroup、專注模式按鈕；綁定：場地、先發球方、唯讀目標分數、返回對戰 |
| 發球指示 | `TeamPanel.tsx` 第 121～126 行 | `showServerNumber={state.mode === "doubles"}` |
| 名稱行 | `TeamPanel.tsx` | `t("panel.targetScore", { targetScore })` |
| 提示 | `Scoreboard.tsx` 的 `deriveRallyFeedback` | 分數有變就不顯示；分數不變才看換發／換發球員 |
| 字幕 | `nextjs-pickball/lib/scoreboard/recording/captions.ts` 的 `describeScoreCaption` | 雙打 → `servingDoubles`（含 `serverNumber`）；單打 → `servingSingles` |
| 本機持久化 | `nextjs-pickball/lib/scoreboard/storage.ts` | `ScoreboardStateSchema.safeParse`，失敗清 key |
| 雲端 | `hono-pickball/src/routes/scoreboard.ts` | `versionedWriteSchema(ScoreboardStateSchema)`，整份狀態存 `scoreboard_current.data`（JSON） |

限制：

- 頁面鎖高零捲動，390x664 下面板內容距邊界須 ≥ 4px；設定列折行會擠壓面板高度（scoreboard「RWD 排版」）。
- 主 repo 的 Stop hook 會擋 tsc 失敗，每個 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
- 規則依據：使用者 2026-12-08 裁決（proposal「使用者裁決」）。規則書原文未取得；搜尋到的二手資料指出 2026 USA Pickleball 規則書（Rule 4.B、14.A.2）已取消「致勝分須在發球時取得」，與裁決一致，但本設計以使用者裁決為準，不以規則書為準。

## Goals

- 獨立計分板可在賽前選擇落地得分制，規則、Undo、重置、持久化（本機與雲端）都正確。
- 發球得分制的行為、畫面文字與既有資料完全不變。
- 專注模式下仍看得出目前的計分方式。

## Non-Goals

- 對戰分配機的每輪計分方式、綁定場次的落地得分制（`add-round-scoring-mode`）。
- freeze（致勝分須在發球時取得）、落地得分制專用的目標分數、換邊（一方達半數時換場）提示。
- 「失誤／換發」按鈕、落地得分制的換發提示。
- 追蹤雙打「哪一位球員」發球（計分板本來就不追蹤球員，只追蹤發球員編號）。
- `/scoreboard` 的 metadata 文案（仍寫「Traditional 計分器」，另案處理）。

## Decisions

### Decision D1: 狀態欄位 `scoringMode`，帶預設值

**Choice**: `types.ts` 新增 `ScoringModeSchema = z.enum(["sideOut", "rally"])` 與型別 `ScoringMode`；`ScoreboardStateSchema` 新增 `scoringMode: ScoringModeSchema.default("sideOut")`。`MatchSettings` 新增 `scoringMode: ScoringMode`。

**Rationale**: 與 `targetScore`、`matchId`、`courtNumber`、`teamPlayers` 相同的向後相容手法：欄位加入前寫入的本機與雲端資料沒有這個欄位，`.default()` 讓它們被補值而不是被判為損壞清掉。zod 的 `.default()` 只在值為 `undefined` 時生效，未知字串仍然驗證失敗。

**Alternatives considered**:
- 布林 `isRallyScoring`：日後若有第三種計分方式（例如帶 freeze 的落地得分）要再遷移一次。
- 把計分方式併進 `mode`（`doublesRally` 等）：`mode` 同時被對戰分配機的 `round.format` 寫入，兩個維度綁在一起會讓每個讀 `mode` 的地方都要改。
- bump storage key 版本：會讓所有使用者進行中的比賽消失。

### Decision D2: 規則分流放在 `applyRallyResult`

**Choice**: `applyRallyResult(state, rallyWinner)` 開頭判斷 `state.scoringMode === "rally"`：回傳 `{ ...state, scores: 贏球方 +1, servingTeam: rallyWinner, serverNumber: 1, isFirstServiceOfGame: false }`；否則走既有邏輯（一行不改）。`createInitialState` 在落地得分制下一律 `serverNumber: 1`、`isFirstServiceOfGame: false`（單雙打皆同）。`isGameWon`、`getServeSide` 不改。

**Rationale**: reducer 的 `RALLY_WON`、UNDO replay 都只經由 `applyRallyResult`，分流放在這一處就不會有漏掉的路徑。`serverNumber` 固定為 1 讓「落地得分制沒有第二發球員」成為狀態上的不變式，而不是靠 UI 隱藏。

**Alternatives considered**:
- 另寫 `applyRallyScoringResult` 由 reducer 選擇：UNDO replay 與未來的呼叫點都要記得選，漏一處就是靜默用錯規則。
- 落地得分制下保留 `serverNumber` 的既有起手值（雙打為 2）：字幕、提示推導都讀這個欄位，留著錯值等於埋雷。

### Decision D3: `SET_SCORING_MODE` 的鎖定條件

**Choice**: 新 Action `{ type: "SET_SCORING_MODE"; scoringMode: ScoringMode }`。reducer：`state.status !== "setup" || state.matchId !== null` 時回傳原 state；否則 `createInitialState({ ...settingsOf(state), scoringMode })`。`settingsOf` 回傳七項（加 `scoringMode`）。

**Rationale**: 與 `SET_TARGET_SCORE` 完全相同的條件。綁定場次在本 change 一律是發球得分制；`add-round-scoring-mode` 之後由回合決定，單一場地同樣不能改。

**Alternatives considered**:
- 綁定場次的 setup 階段允許切換：同一輪的不同場地會打不同計分方式，回填後的比分失去可比性（與目標分數的理由相同）。

### Decision D4: 設定列控制項

**Choice**: `ScoreboardSetup.tsx` 在先發球方 Select 之後、目標分數之前新增一個 Select：`w-28`、`aria-label={t("setup.scoringModeLabel")}`、`disabled={locked}`、`SelectContent position="popper"`、選項 `sideOut`／`rally`；`isBound` 時不渲染。新增 props `scoringMode: ScoringMode`、`onScoringModeChange`；`Scoreboard.tsx` 傳入 `state.scoringMode` 並 dispatch `SET_SCORING_MODE`。

寬度估算（390 寬、內距 32，可用 358）：第一列為比賽形式 128＋間距 12＋先發球方 144＝284，再加 12＋112＝408 放不下，計分方式落到第二列；第二列為計分方式 112＋12＋目標分數 radiogroup 約 138＋12＋專注模式 36＝約 310，放得下，維持兩列。**此為估算**，由 E2E「加入計分方式後 390 寬設定列仍為兩列」在合併前 gate 實測。

**Rationale**: 與比賽形式、先發球方一致的控制項（Select），讀屏使用者得到相同的操作方式；選項文字用短字（「發球得分」／「落地得分」、「Side-out」／「Rally」）才放得進 `w-28`。

**Alternatives considered**:
- radiogroup（比照目標分數）：兩顆帶字按鈕比 Select 寬，英文下第二列放不下，會折成三列並擠壓面板。
- 放在名稱行或面板內：頁面鎖高，面板內不能新增節點。
- 縮小既有控制項騰出單列空間：scoreboard「RWD 排版」明文禁止。

### Decision D5: 發球指示、名稱行與提示

**Choice**:
- `TeamPanel.tsx`：`showServerNumber={state.mode === "doubles" && state.scoringMode === "sideOut"}`。
- 名稱行：`state.scoringMode === "rally"` 時用 `t("panel.targetScoreRally", { targetScore })`，否則維持 `t("panel.targetScore", …)`（用 if/else，不用巢狀三元）。
- `deriveRallyFeedback` 不改：落地得分制每球分數都變，既有的「分數有變就不顯示」已經涵蓋。

**Rationale**: 名稱行是專注模式下唯一留著的設定資訊。「落地 15 分制」比「15 分制」只多三個字元；英文「Rally to 15」與「Play to 15」等長，對 390x664 的邊界餘量影響最小。發球得分制的文字不變，既有的中文逐字比對測試不需要動。

**Alternatives considered**:
- 兩種計分方式都在名稱行標示（「發球 15 分制」）：改到既有畫面文字，四個「與變更前逐字相同」的測試與多個 E2E 都要改，且預設情況多出資訊雜訊。
- 落地得分制換發時顯示提示：使用者 2026-12-08 裁決不顯示；每一球都可能換發，提示會連續出現。

### Decision D6: 字幕

**Choice**: `describeScoreCaption` 的分支條件由 `state.mode === "doubles"` 改為 `state.mode === "doubles" && state.scoringMode === "sideOut"`；其餘（含落地得分制雙打）回傳 `servingSingles`。不新增翻譯 key。

**Rationale**: `servingSingles` 的內容就是「不含發球員編號的發球行」，重用它不需要新增兩個語系的文案與 `message-keys.test.ts` 的樣本。

**Alternatives considered**:
- 新增 `servingRally` key：文字與 `servingSingles` 逐字相同，多一組要同步維護的翻譯。
- 把 `servingSingles` 改名為 `servingSideOnly`：會改到既有主 spec 的 Scenario 與測試錨點，超出本 change 範圍。

### Decision D7: 新增文案

| key | zh-TW | en |
|---|---|---|
| `scoreboard.setup.scoringModeLabel` | 計分方式 | Scoring |
| `scoreboard.setup.scoringSideOut` | 發球得分 | Side-out |
| `scoreboard.setup.scoringRally` | 落地得分 | Rally |
| `scoreboard.panel.targetScoreRally` | 落地 {targetScore} 分制 | Rally to {targetScore} |

兩個翻譯檔的 key 集合須一致（`messages.test.ts` 守門）。`scoreboard` namespace 已在 `CLIENT_NAMESPACES`，不需登記。

### Decision D8: TDD 分層與型別先行

**Choice**:
- 主 repo 的 Stop hook 會擋 tsc 失敗，因此第一組 RED（tasks 2.1）只用不依賴新型別的寫法（未標型別的舊版物件＋`toMatchObject`），GREEN（2.2）一次加入 schema 欄位、型別、`MatchSettings`、Action 成員，以及 `createInitialState`／`settingsOf` 帶入 `scoringMode`（型別要求，否則 tsc 失敗）。2.2 之後 `SET_SCORING_MODE` 在型別上存在、行為上落入 reducer 的 `default`（回傳原 state），後續的 RED 才有真紅燈可看。
- 真紅燈：tasks 2.1、3.1、4.1、5.1、6.1 中標為真紅燈的 it（逐一列於 test-plan）。同一 task 內加入即綠的 it 照實標 regression guard；後端兩個 it（7.1）在核心完成後加入即綠，亦為 regression guard；E2E 標「E2E 驗收（合併前 gate）」。SHALL NOT 以改斷言或暫時改實作製造紅燈。
- 新增的核心行為測試放在既有錨點檔 `nextjs-pickball/lib/scoreboard/{rules,reducer,storage}.test.ts`（主 spec 的驗收錨點以這些路徑定位），不放 `packages/pickball-core/test/`。

**Alternatives considered**:
- 測試直接用新型別、RED commit 容許 tsc 失敗：主 worktree 的 Stop hook 會擋下 session。
- 型別與行為同一個 GREEN：RED 無法在 tsc 綠燈的前提下寫出來。

### Decision D9: 封存後的 spec 警告數

本 change 的八條 ADDED Requirement 本文皆 ≤ 500 字（propose 量測：318、354、295、176、172、316、174、163）；兩條 MODIFIED 的原文本來就超過 500（修改後 652、814；以 openspec validator 的本文擷取規則量測）；verify 補上的三條 MODIFIED 中「RWD 排版」「賽前設定與階段鎖定」原文已超過 500（2045→2071、2757→2825），「計分板英文語系呈現」本文未改（318），封存後 `openspec validate --specs --strict` 的 WARNING 數 MUST 不多於封存前。

## 新增翻譯用語

| 中文 | 英文 | 備註 |
|---|---|---|
| 落地得分制 | rally scoring | 計分板 UI 選項寫「Rally」、名稱行寫「Rally to N」 |
| 發球得分制 | side-out scoring | 與既有「Traditional 計分＝traditional (side-out) scoring」同義；計分板 UI 選項寫「Side-out」 |
| 計分方式 | scoring | 設定列下拉的名稱 |

合併時追加到 `docs/i18n-runbook-l1-l9.md` 的「術語表」。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/lib/scoreboard/rules.test.ts` | 4 處標了 `ScoreboardState` 型別的物件（`singlesInitial`、`doublesPlaying` 與兩個 `const state: ScoreboardState`）補 `scoringMode: "sideOut"`；新增 4 個 it | 新欄位在輸出型別為必填，不補會 tsc 失敗；既有 it 的斷言不改 |
| `nextjs-pickball/hooks/useScoreboardStore.test.tsx` | 第 141 行起的 `m1Seed` 物件補 `scoringMode: "sideOut"`（第 156 行把它傳給要求 `ScoreboardState` 的函式） | 同上，不補會 tsc 失敗；其餘未標型別的種子不補 |
| `nextjs-pickball/lib/scoreboard/reducer.test.ts` | 新增 7 個 it | 既有 it 不改 |
| `nextjs-pickball/lib/scoreboard/storage.test.ts` | 新增 2 個 it | 既有 it 不改 |
| `nextjs-pickball/lib/scoreboard/recording/captions.test.ts` | 新增 1 個 it | 既有 it 不改 |
| `nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx` | 既有 it 的 render 補傳 `scoringMode`、`onScoringModeChange`（新的必填 props）；新增 1 個 it | props 為必填，不補會 tsc 失敗；既有斷言不改。「中文語系的設定列與變更前逐字相同」若以整段文字比對而因新控制項失敗，改為在比對前排除計分方式下拉，並把改法記入 tasks |
| `nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx` | 新增 1 個 it | 既有 it 不改（以 `createInitialState` 建狀態者自動帶預設值） |
| `hono-pickball/test/scoreboard-current.test.ts` | 新增 2 個 it | 既有 it 不改 |
| `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts` | 新增 7 個 test（第 7 個「計分方式下拉展開時不被 navbar 遮擋」為 verify 修正輪補入） | 既有 test 不改（含「下拉選單展開時不被 navbar 遮擋」與其巢狀 helper） |
| `nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts` | 新增 2 個 test | 既有 test 不改 |

新增測試檔：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`、`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`。

未標型別、直接寫進 localStorage 的既有種子資料（`useScoreboardStore.test.tsx` 的其餘種子、`storage.test.ts` 的舊版物件、四個 E2E 檔的種子）**刻意不補** `scoringMode`：它們正是「舊資料補預設值」的證據。

propose 實測（2026-12-08，`/tmp` APFS 複本，只加 schema 欄位、`MatchSettings` 欄位與 `createInitialState`／`settingsOf` 的帶入）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 的錯誤恰為 `lib/scoreboard/rules.test.ts` 4 處與 `hooks/useScoreboardStore.test.tsx:156` 1 處，其他檔案皆無錯誤。複本已刪除。清單外的檔案若因型別而需要修改，停下回報 coordinator。

## Risks / Trade-offs

- [Risk] 390 寬設定列折成三列，390x664 的邊界餘量跌破 4px → Mitigation: D4 的寬度估算＋E2E「加入計分方式後 390 寬設定列仍為兩列」「落地得分制在 390x664 面板內容保留邊界餘量」與既有的零捲動、餘量測試在合併前 gate 全瀏覽器執行；失敗時停下回報，不得縮減既有控制項。
- [Risk] 前端先於後端部署，雲端狀態掉了 `scoringMode`（舊後端的 zod 會丟掉未知欄位）→ Mitigation: 照既有部署順序先 `hono-pickball` 後 `nextjs-pickball`；Migration Plan 寫明。
- [Risk] 使用者開著舊版分頁寫入雲端，覆蓋掉另一台裝置的落地得分制狀態 → Mitigation: 舊版本來就不認得這個欄位，寫回時視為發球得分制；影響限於跨版本同時使用的短暫期間，接受。
- [Risk] `settingsOf` 漏列 `scoringMode`，Undo 後靜默退回發球得分制 → Mitigation: `MatchSettings` 型別必填（漏列 tsc 失敗）＋測試「落地得分制下 Undo 與重置後仍為落地得分制」。
- [Risk] 「中文語系的設定列與變更前逐字相同」等既有逐字測試因新增控制項失敗 → Mitigation: 列入既有測試檔變動清單，改法限定為排除新控制項，不放寬其他斷言。
- [Trade-off] 落地得分制的發球位置只依分數奇偶，不追蹤哪位球員在哪一側；與計分板現況（不追蹤球員）一致。

## Migration Plan

1. 合併後由使用者 push（本 change 不 push）。Workers Builds 兩個 Worker 各自部署，**先確認 `hono-pickball` 部署完成，再部署 `nextjs-pickball`**。
2. 無資料庫 migration、無 storage key 變更。
3. 回滾：還原 commit 重新部署。回滾後落地得分制的雲端或本機狀態會被舊版讀成發球得分制（舊版丟掉未知欄位），比分數字保留但之後的計分規則改回發球得分制；使用者需重置該場比賽。

## Open Questions

（propose 時無；apply 階段的阻礙與 1.2 的查證結果記於此）

### apply 1.2 查證結果（2026-12-08，分支起點 `98e124af`）

- ① `git log --oneline 2d891585..main` 只有 `98e124af`（提出本 change 與 C2、C3 的 openspec 文件）；`git diff --stat 2d891585 main -- packages nextjs-pickball hono-pickball openspec/specs` 無輸出，proposal Impact 所列檔案與兩份主 spec 未被動到。
- ② Context 表九列逐列核對與現況一致：`types.ts` 無計分方式欄位、`MatchSettings` 六項、Action 七種；`applyRallyResult` 只有 side-out；`createInitialState`／`settingsOf`／UNDO replay 如述；`ScoreboardSetup.tsx` 比賽形式 `w-32`、先發球方 `w-36`、`isBound` 分支；`TeamPanel.tsx` 第 125 行 `showServerNumber={state.mode === "doubles"}`、第 97 行 `panel.targetScore`；`deriveRallyFeedback` 位於 `Scoreboard.tsx`；`captions.ts` 第 38 行雙打分支；`storage.ts` 以 `safeParse` 失敗清 key；後端以 `versionedWriteSchema(ScoreboardStateSchema)` 驗證。
- ③ `git grep -n "isFirstServiceOfGame:"` 的檔案清單：`useScoreboardStore.test.tsx`、`rules.test.ts`、`storage.test.ts`、四個 E2E 檔（`no-cjk`、i18n `scoreboard`、`data-pending`、`scoreboard-binding`）、核心 `rules.ts`／`types.ts`，**另有核心 `reducer.ts`**（第 37 行 `createInitialState` 的 `isFirstServiceOfGame: isDoubles`）。以 `git grep ... 2d891585` 對照，propose 時的結果與現況**逐檔逐筆相同**，差異僅是 tasks 1.2 的文字漏列 `reducer.ts`（本來就是 design D2 要改的檔案），非現況變動，不阻擋。既有測試檔變動清單的 5 處仍在原位：`rules.test.ts` 第 5、86 行（`singlesInitial`、`doublesPlaying`）與第 151、173 行（兩個 `const state: ScoreboardState`）；`useScoreboardStore.test.tsx` 第 141 行起的 `m1Seed`。
- ④ `DO_NOT_TRACK=1 openspec validate add-rally-scoring-mode --strict`：valid。

### apply 期間的待決事項

- **`ServeIndicator.tsx` 第 10 行的過時註解**（B 組 Stage 2 Minor；verify S2 已修正，見「Verify 處置紀錄」）：`showServerNumber` 的行尾註解仍寫「雙打才顯示」，本 change 後呼叫端條件為「雙打且發球得分制」。該檔不在 proposal Impact 與 B 組範圍內，apply 期間不改；建議 coordinator 決定是否於 verify 時納入範圍（只動註解）或留給後續 change。
- **封存後主 spec 的「三個控制項」計數敘述**（Final Code Review Minor 1；verify W2 已改為 MODIFIED，見「Verify 處置紀錄」）：本 change 以 ADDED 新增「計分方式的設定控制項」「加入計分方式後的版面」，未 MODIFIED 主 spec `scoreboard` 的「RWD 排版」（現行第 123、164 行「三個控制項…」）與「賽前設定與階段鎖定」（第 283、291 行「這三個 action」「三個控制項 MUST 各有 aria-label」）。與實作不衝突，但封存後計數會過時。請 coordinator 於 9.8 verify 決定是否改為 MODIFIED（改成「四個控制項」或不寫數量），或留給後續 change。
- **E2E「不出現換發提示」的負向斷言偏弱**（Final Code Review Minor 2）：`tests/e2e/specs/scoreboard.spec.ts` 約第 551～554 行在確認比分與發球指示之後才做 `toHaveCount(0)`，提示與比分同一次 commit 渲染，風險低；單元層由 `deriveRallyFeedback` 的分數判斷保護。記為已知限制。
- **`TeamPanel.test.tsx` 的 `buildState` 刻意組出不一致狀態**（Final Code Review Minor 3）：以發球得分制起手狀態覆寫 `scoringMode: "rally"`，`serverNumber` 仍為 2，用來證明元件依計分方式而非 `serverNumber` 決定是否顯示編號；測試意圖成立，未改。

## Verify 處置紀錄

verify 第 1 輪結果 0 CRITICAL／2 WARNING／3 SUGGESTION，coordinator 裁決五條全部修正。

| 編號 | 等級 | 原文摘要 | 處置 |
|---|---|---|---|
| W1 | WARNING | delta MODIFIED「計分規則 — Traditional Side-Out」的實作位置仍寫 `nextjs-pickball/lib/scoreboard/{rules,reducer}.ts`，違反主 spec `pickball-core`「既有規格中舊模組路徑的對照」：MODIFIED 改寫引用舊路徑的 Requirement 時 MUST 同步改為新位置 | 修正：實作位置改為 `packages/pickball-core/src/scoreboard/rules.ts` 與 `reducer.ts`，驗收錨點不動；以 openspec validator 的本文擷取規則重新量測，D9 由「638」改為「652」（`cdd510e1`） |
| W2 | WARNING | 主 spec「RWD 排版」「賽前設定與階段鎖定」仍寫「三個控制項」，封存後與 ADDED「加入計分方式後的版面」矛盾 | 修正：以腳本從主 spec 整段複製「RWD 排版」（8 個 Scenario）、「賽前設定與階段鎖定」（14 個）、「計分板英文語系呈現」（8 個）為 MODIFIED，只改計數相關文字並補列計分方式。逐行比對的差異行（主 spec 行號）：RWD 123、164、167；賽前設定 283、285、291、295、299、378、391、400、401；英文 924、925。既有測試名稱錨點一律不改（含「比賽開始後三個賽前設定控制項皆為 disabled」），只在其後追加計分方式的另一個錨點。test-plan 補三條 MODIFIED 的對應表，D9 補記長度（`a85434e5`）。Spec Reviewer（sonnet）✅ PASS |
| S1 | SUGGESTION | tasks 1.2 ③ 的清單漏列核心 `reducer.ts` | 修正：清單後補「核心 `reducer.ts`（漏列，查證結果見 design Open Questions 1.2 ③）」（`498b6f32`） |
| S2 | SUGGESTION | `ServeIndicator.tsx:10` 註解「雙打才顯示」過時（呼叫端條件為雙打且發球得分制） | 修正：改為「由呼叫端決定：雙打且發球得分制才顯示」（`ed309ed8`）。此檔不在 proposal Impact，屬 verify 擴大範圍；只改註解，TDD 不適用 |
| S3 | SUGGESTION | 計分方式下拉 `position="popper"` 沒有對應 Scenario 與測試；既有 E2E 只測比賽形式與先發球方 | 修正：新增 E2E test「計分方式下拉展開時不被 navbar 遮擋」（`d441b895`，既有 test 與巢狀 helper 未改，量測手法相同）；delta「計分方式的設定控制項」補同名 Scenario，test-plan、environment、tasks 的 `--list` 預期改為 1095（＋37），既有測試檔變動清單改為新增 7 個 test（`1985c129`）。E2E 驗收（合併前 gate），未執行；`--list` 1095 tests in 53 files。Stage 1（sonnet）✅ PASS；Stage 2（opus）✅ PASS（Minor 2 項未改：click 鏈拆三行的風格、註解「第三個下拉」只在獨立計分板成立） |

verify 第 2 輪結果 0 CRITICAL／0 WARNING／1 SUGGESTION。

| 編號 | 等級 | 原文摘要 | 處置 |
|---|---|---|---|
| S1（第 2 輪） | SUGGESTION | `test-plan.md:112` 的 Scenario 欄寫「比賽開始後鎖定設定（計分方式部分）」，delta 與主 spec 沒有此名稱；該 test 實際掛在 Scenario「目標分數控制項於比賽中為 disabled」的驗收 | 修正：Scenario 欄改為「目標分數控制項於比賽中為 disabled（計分方式部分）」。只改文件；改後剩餘項目皆已在本紀錄或 Open Questions，依 verify 規則提前收斂，不再跑第 3 輪 |

verify 各輪：0／2／3 → 0／0／1 → 收斂。
