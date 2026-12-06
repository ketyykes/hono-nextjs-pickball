# Design: post-i18n-cleanup

## Context

來源：root `followup-runbook-f1-f4.md`「F3 `post-i18n-cleanup`」10 項。以下現況皆以 `main@bce9ba37`（分支起點）為準，propose 時逐項以 grep／實際執行查證。

| # | 項目 | 查證結果 | 處置 |
|---|---|---|---|
| 1 | `"use client"` | `nextjs-pickball/components/scoreboard/ServeIndicator.tsx` 第 1 行即 `import { useTranslations } from "next-intl"`，第 18 行呼叫 hook，檔內無 directive。產品匯入者只有 `components/scoreboard/TeamPanel.tsx:5`（第 1 行為 `"use client";`），另有 `ServeIndicator.en.test.tsx`。同目錄 8 個非測試元件中其餘 7 個都有 directive | **納入**（D1） |
| 2 | 無人使用的 labels | `packages/pickball-core/src/matchmaker/labels.ts` 全 repo（排除 `openspec/changes/archive`）grep：`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 只剩定義處；另發現 **`TEAM_LABELS_BY_KEY` 同樣零使用者**（runbook 未列）。其餘常數的使用者：`TEAM_LABELS`（`csv-vocabulary.zh-TW.ts` 與 4 個測試）、`FORMAT_LABEL`（核心 `rating.ts`、`round.ts`、`csv-vocabulary.zh-TW.ts`）、`DOUBLES_COMPOSITION_LABEL`、`DRAW_LABEL`（`csv-vocabulary.zh-TW.ts` 與測試）、`PLAYER_NOT_ON_ROSTER_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_EXPIRED_MESSAGE`（只剩測試錨點與主 spec 敘述）。主 spec 不提及要刪的 4 個常數。檔頭仍寫舊路徑 `// lib/matchmaker/labels.ts`，`PLAYER_NOT_ON_ROSTER_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_EXPIRED_MESSAGE`、`DRAW_LABEL` 的 JSDoc 仍寫「元件顯示此文案／SHALL NOT 在元件內寫死」 | **納入**，範圍擴為 4 個常數（D2） |
| 3 | `reason` 欄位 | `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts:227-258`：`TargetScoreLockResult.reason` 與 `TARGET_SCORE_LOCKED_REASON` 只剩 `scoreboard-binding.test.ts` 8 處斷言使用（`RoundControls.tsx:104` 只讀 `.locked`）。牽連：① `round-lifecycle`「開始計分後鎖定本輪目標分數」本文 **1,602 字**、10 個 Scenario（其中 2 個 THEN 寫 `reason`），本文寫明「輸出為布林值與鎖定原因」，MODIFIED 須整段複製且必須拆成至少 4 條 Requirement 才能各 ≤ 500 字；② `match-stage`「目標分數選擇器」本文寫「輸出為布林值與繁體中文鎖定原因」，需 MODIFIED；③ 刪掉常數後 `scoreboard-binding.ts` 不再含漢字，允許清單該項變過期，連動 `i18n`「對戰頁與參賽者頁不在寫死漢字的允許清單內」（明文列它為永久項）的 MODIFIED、`hardcoded-han-final.test.ts` 的 `FINAL_PATHS`、`hardcoded-han-matchmaker.test.ts` 的 it（名稱含 scoreboard-binding） | **移出**（D3、Open Questions 1） |
| 4 | 過時註解 | `nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts:5-6` 寫「歷史 CSV 標題列 MUST 直接比對 lib 層的單一真相來源…常數改了測試也要一起改」；實際第 7 行匯入 `@/tests/zh-text/csv-vocabulary`，該檔再取自 `lib/matchmaker/csv-vocabulary.ts` 的 `CSV_VOCABULARY["zh-TW"]`（詞彙資料模組，不是 lib 常數）。第 8～9 行 roster 註解寫「比照上面」，連帶過時。L6 封存 design S6 記錄「依授權限制不改」 | **納入**（D4） |
| 5 | 已封存的 change id | `I18nChangeId`（`hardcoded-han-allowlist.ts:2-10`）與 `VALID_REMOVE_IN`（`hardcodedHan.test.ts:28-37`）的 8 個 id，在 `openspec/changes/archive/` 皆已封存（2026-12-05～06）；允許清單 28 項全是 `removeIn: null`。另有 5 個逐 change 守門測試以 `item.removeIn === "<id>"` 篩選（`hardcoded-han-core.test.ts:32`、`-guide.test.ts:53`、`-matchmaker-data.test.ts:27`、`-quiz.test.ts:40`、`-scoreboard.test.ts:35`），型別收窄為 `null` 後皆會成為 TS2367（兩型別無交集的比較） | **納入**（D5） |
| 6 | 過期檢查漏洞 | `hardcodedHan.test.ts:181-188` 的過期檢查本身仍抓不到上層目錄項目；但 L9（`i18n-launch`）Decision 11 已以 `hardcoded-han-final.test.ts:38-42`（禁止 `/` 結尾項目＋完整清單比對）堵住。propose 時實測：暫時在允許清單加 `{ path: "nextjs-pickball/", removeIn: null }` 後跑兩檔，`hardcodedHan.test.ts` 5／5 綠、`hardcoded-han-final.test.ts` 1 failed——整套測試會紅，漏洞在套件層級已不存在（實測後已還原，工作樹乾淨） | **移出**：已不存在，無法寫出真紅燈（D6） |
| 7 | 英文頁 console 檢查 | `tests/e2e/i18n/guide.spec.ts:51-60`、`tour.spec.ts:60-69` 的 `collectBrowserErrors` 已收集全部 console error 與 `pageerror`，但斷言（`guide.spec.ts:146-149`、`tour.spec.ts:292-295`）只篩 `MISSING_MESSAGE`。同 project 的 `i18n/quiz.spec.ts`、`specs/quiz.spec.ts` 已斷言 console 無錯誤（只濾 `Warning:`、`act(`），且是 L7 抓到「陣列元素缺 key」的那一支（舊 runbook 教訓 18） | **納入**（D7） |
| 8 | 後端 `code` 斷言 | `hono-pickball/test/matchmaker-score.test.ts`：整批守衛四個 it（`:254`、`:287`、`:312`、`:342`）與「歷史主鍵衝突」（`:364`）只斷言 `result.kind`；「名單缺少參賽者或回合不存在」（`:535`）只斷言 status。實作 `src/matchmaker/score-repository.ts:58-59`（回合不存在／版本不符）與 `:147-148`（守衛／主鍵衝突）皆回 `{ kind: "conflict" }`、不帶 `code`；主 spec `user-data-sync`「錯誤回應附帶核心錯誤碼」已寫明整批守衛等 SHALL NOT 帶 `code`。同 it 的 `missingPlayer` 會帶 `score.scoringFailed`（核心評分失敗，由 `matchmaker-score-error-code.test.ts` 覆蓋），不在本項 | **納入**（D8） |
| 9 | `toSample` 訊息 | `nextjs-pickball/i18n/core-error-messages.test.ts:108-113` 拋 `樣本必須是核心的失敗結果`，不含索引；唯一呼叫處 `:152` 為 `results.map(toSample)`（24 則） | **納入**（D9） |
| 10 | 過時文件描述 | `nextjs-pickball/CLAUDE.md:144`（多語系節「client namespace」條，runbook 寫「對戰分配一節」，實際在多語系節）寫「兩個 page 都是 client component」。實測 `app/[locale]/matchmaker/` 下 `page.tsx`、`players/page.tsx`、`stats/page.tsx` 三個有 `"use client"`，`history/page.tsx`、`data/page.tsx` 為 server component。其他 `CLAUDE.md`、`AGENTS.md` 與主 spec 無同樣敘述 | **納入**（D10） |

### 使用者可見文案

本 change 不新增、不修改任何翻譯 key 或使用者可見文字；`labels.ts` 刪除的 4 個常數早已不被任何介面使用。允許清單項目不增不減（只改型別與測試寫法）。沒有「新增翻譯用語」。

## Goals

- 8 項整理完成，產品行為與中英文可見文字逐字不變。
- `removeIn` 的型別與測試不再列舉已封存的 change id，且 `tsc` 三段 exit 0。
- 英文首頁與互動體驗頁的 E2E 能抓到任何 console error，不只缺翻譯。
- 後端不帶 `code` 的契約在整批守衛、主鍵衝突、回合不存在三條路徑上都有斷言。

## Non-Goals

- 刪除 `isTargetScoreLocked` 的 `reason` 欄位與 `TARGET_SCORE_LOCKED_REASON`（移出，見 D3）。
- 修改 `hardcodedHan.test.ts` 的過期檢查邏輯（已由最終清單測試堵住，見 D6）。
- 其他 E2E 檔的 console 檢查（`dialog-close.spec.ts`、`routing.spec.ts` 等）維持原樣；只改 runbook 指定的兩檔。
- 刪除 `labels.ts` 中仍有測試或核心使用者的常數、或把它們搬出核心。
- 整理 `scoreboard/` 其他元件的檔頭註解格式（有無 `// <path>` 首行不一致）。

## Decisions

### Decision D1：`ServeIndicator.tsx` 第一行加 `"use client";`

**Choice**：比照同目錄 `TeamPanel.tsx`（無檔頭路徑註解者）：第 1 行 `"use client";`、第 2 行空行，其後原內容不動。

**Rationale**：元件呼叫 `useTranslations`，若日後被 server component 直接匯入，會在 server 端以 server 版 API 執行、與現在的 client 行為分歧（或在其他 hook 加入時編譯失敗）。目前唯一匯入者是 client component，加上 directive 不改變 bundle 邊界與輸出。

**Alternatives considered**：
- 不加、只在註解說明「僅供 client 匯入」：靠人記，與同目錄其他元件慣例不一致。
- 改成 server component 取翻譯：它被 client 的 `TeamPanel` 渲染，server component 不能由 client component 匯入。

### Decision D2：刪除 `labels.ts` 4 個零使用者常數，其餘常數的 JSDoc 改為「中文參考值」

**Choice**：
- 刪除 `TEAM_LABELS_BY_KEY`、`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 及其 JSDoc。
- 檔頭第 1 行 `// lib/matchmaker/labels.ts` 改為 `// matchmaker/labels.ts`（核心套件內的相對位置，與套件其他檔一致）；檔頭說明補一句「前端介面文案改取翻譯檔；本檔保留 zh-TW 參考值，供核心訊息（`FORMAT_LABEL`）、中文 CSV 詞彙與既有測試錨點使用，不再新增標籤」（與 `packages/pickball-core/CLAUDE.md`「`matchmaker/labels.ts` 是 zh-TW 參考值」一致）。
- `PLAYER_NOT_ON_ROSTER_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_EXPIRED_MESSAGE`、`DRAW_LABEL` 的 JSDoc 把「元件顯示／SHALL NOT 在元件內寫死」的敘述改為「zh-TW 參考值，與翻譯檔 `<key>` 的中文逐字相同」，對應 key（propose 時以 `messages/zh-TW.json` 逐字比對確認）：`matchmakerLabels.notOnRoster`、`matchStage.controls.timerLocked`、`matchStage.timer.expiredMessage`、`matchmakerLabels.draw`；`DRAW_LABEL` 另寫明主 spec `match-stage` 的結果標籤語意（SHALL NOT 以樣板字串或翻譯參數拼接）——舊 JSDoc 原無此句，apply B 組 Stage 2 依主 spec 補寫（`0f16ee80`，見 tasks 3.4）。字串值一律不動。

**Rationale**：runbook 要求「刪除前全 repo 再盤點」，盤點結果多出 `TEAM_LABELS_BY_KEY`，同屬 L5 之後失去使用者的常數，一併刪除才符合「已無使用者」的整理目的。保留的常數仍有測試錨點或核心使用者，刪除會改到測試或核心訊息。

**Alternatives considered**：
- 只刪 runbook 列的三個：留下同類殘留，下一輪又要再開。
- 連同只剩測試使用的常數（如 `ROUND_TIMER_LOCKED_REASON`）一起刪：要改既有測試的中文錨點，且主 spec `match-stage`、`player-stats` 仍以常數名敘述，超出「不改行為、不改 spec」的範圍。

### Decision D3：`reason` 欄位移出本 change

**Choice**：不動 `scoreboard-binding.ts`、其測試與三份主 spec；於 Open Questions 1 寫明建議另開 change（暫名 `target-score-lock-reason`）的範圍，交 coordinator 寫回 runbook。

**Rationale**：runbook 明文允許「拆分範圍過大可從 F3 移出另列」。實際範圍（Context 第 3 列）：`round-lifecycle` 1,602 字的 Requirement 要 MODIFIED 並拆為 ≥ 4 條、`match-stage` 與 `i18n` 各一條長 Requirement 要 MODIFIED、允許清單最終狀態要縮減一項並改兩個守門測試與 `FINAL_PATHS`。這是 spec 結構調整加允許清單縮減，與本 change 其他「不改行為的小整理」性質不同，合在一起會讓 verify 範圍膨脹。

**Alternatives considered**：
- 本 change 只刪程式碼、spec 留待 F4：主 spec 仍寫「輸出為布林值與鎖定原因」，archive 後 spec 與實作不符，違反「行為變更先走 openspec」。
- 保留欄位、只改 JSDoc 說明 UI 不用：欄位仍是 spec 契約的一部分，不算整理完成，且 runbook 已把「刪」列為目標。

### Decision D4：`matchmaker-data-transfer.spec.ts` 第 5～9 行註解改寫，只改註解

**Choice**：第 5～6 行改為「歷史 CSV 標題列取自 `tests/zh-text/csv-vocabulary`（值來自 zh-TW CSV 詞彙資料模組），不在本檔另抄『日期,時間,對戰方式,…』字面值」；第 8～9 行改為「roster CSV 標題列同上取自同一模組，不另抄『名稱,性別,強度分數,…』」。匯入行與其他程式碼不動。

**Rationale**：L6 只授權改 import，註解留下「lib 層的單一真相來源」與「常數改了測試也要一起改」兩個已不成立的敘述（現在值改了測試自動跟著變）。

**Alternatives considered**：刪除註解：會失去「不另抄字面值」這條仍成立的規則。

### Decision D5：刪除 `I18nChangeId`，`removeIn` 型別收窄為 `null`；測試改斷言 `null`

**Choice**：
- `nextjs-pickball/i18n/hardcoded-han-allowlist.ts`：刪除第 1～10 行的 `I18nChangeId`；`HardcodedHanAllowance.removeIn` 型別改為 `null`，JSDoc 改為「負責移除的 change 皆已封存，所有項目皆為永久項目；欄位保留以維持 `{ path, removeIn, reason }` 的形狀」。資料陣列不動。
- `nextjs-pickball/i18n/hardcodedHan.test.ts`：刪除 `VALID_REMOVE_IN`（第 28～37 行）；it「允許清單的路徑不重複且永久項目寫明理由」第 195～197 行的 `if (item.removeIn !== null) { expect(VALID_REMOVE_IN).toContain(...) }` 改為 `expect(item.removeIn, \`${item.path} 應為永久項目\`).toBeNull()`。it 名稱不變。
- 5 個逐 change 守門測試：把 `HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn === "<id>")` 改為 `.filter((item) => item.removeIn !== null)`，期望值與 it 名稱不變（見「既有測試檔變動清單」）。
- `i18n` delta：MODIFIED「允許清單的最終狀態」補一句型別規定並加一個 Scenario（由 `hardcodedHan.test.ts` 該 it 驗收）。
- `i18n` delta：MODIFIED「寫死漢字的允許清單只減不增」——本文 `removeIn` 說明改為「一律為 `null`」、Scenario「路徑不重複且永久項目寫明理由」的 THEN 去掉 8 個 change id 列舉，其餘原文照抄（verify 第 1 輪 W1：不改則封存後主 spec 有兩個 Scenario 對同一個 it 給出矛盾的期望）；改寫後本文仍 ≤ 500 字，沒有超長 WARNING。

**Rationale**：8 個 id 全部封存，聯集型別只剩誤導作用；型別收窄讓「新增非 null 的 `removeIn`」在編譯期就失敗，比執行期清單更早擋下。逐 change 測試的 `=== "<id>"` 是型別收窄的必然連動（TS2367），改為 `!== null` 的斷言集合是原斷言的超集合（沒有任何待移除項目 ⇒ 沒有待該 change 移除的項目），it 名稱敘述仍成立，不需要改名或刪 it。

**Alternatives considered**：
- 只刪 `VALID_REMOVE_IN`、型別保留：型別與測試對有效值的說法不一致。
- 連 `removeIn` 欄位一起刪：主 spec「寫死漢字的允許清單只減不增」本文定義了 `{ path, removeIn, reason }` 形狀，該 Requirement 本文 499 字、接近上限，連形狀一起改寫容易超長；欄位保留成本為零。
- 5 個逐 change 測試改用 `as` 轉型保留原比較：為了保留過時寫法而繞過型別檢查。
- 5 個逐 change 測試直接刪掉該行斷言：主 spec 有 Scenario（例如「核心套件的項目為逐檔永久項目」的「整份清單沒有 `removeIn` 為 `core-error-codes` 的項目」）以這些 it 驗收，刪掉會讓 THEN 失去執行期斷言。

### Decision D6：`hardcodedHan` 過期檢查漏洞不處理

**Choice**：不改 `hardcodedHan.test.ts` 的過期檢查；design 與 Open Questions 記錄實測結果，tasks 不設對應 task。

**Rationale**：L9 已裁決（`2026-12-06-i18n-launch` design Decision 11、Open Questions 5）以最終清單測試堵住，「不改 `hardcodedHan.test.ts`」。propose 實測加入 `nextjs-pickball/` 目錄項目時整套測試轉紅（Context 第 6 列）。本項 runbook 要求走真紅燈 TDD，但漏洞已不存在，寫不出真紅燈；為了有紅燈而新增規則（例如「目錄項目若被逐檔項目完全涵蓋即過期」）屬新行為，不在「整理」範圍，且 Requirement「允許清單的最終狀態」已禁止目錄項目，新增規則沒有實際受益情境。

**Alternatives considered**：
- 把最終清單測試的「禁止 `/` 結尾」邏輯複製進 `hardcodedHan.test.ts`：重複守門，兩處日後要一起改。
- 以 mutation（暫時拿掉 `hardcoded-han-final.test.ts` 的斷言）製造紅燈：違反「不可用 mutation 偽造紅燈」。

### Decision D7：英文首頁與互動體驗頁 console 改斷言「全部錯誤為空」，不預建白名單

**Choice**：`guide.spec.ts`、`tour.spec.ts` 的斷言由 `errors.filter((message) => message.includes("MISSING_MESSAGE"))` 改為 `errors` 本身，訊息改為「console 不應有任何錯誤或未捕捉的例外」；兩檔 `collectBrowserErrors` 上方註解改為「收集 console error 與未捕捉的例外；任何一則都視為失敗（缺翻譯的 MISSING_MESSAGE 也在其中）」。test 名稱不變（主 spec `pickleball-guide-page`、`tour-experience` 與本 change delta 以名稱引用）。**propose 時不建立白名單**；合併前 gate（tasks 6.6）若出現錯誤，coordinator 先判斷是否為產品錯誤：產品錯誤 → 修產品並記錄；確屬環境雜訊（例如 dev server 負載下的 `ChunkLoadError`）→ 在該檔以 `const KNOWN_CONSOLE_NOISE`（每條附註解理由的精確子字串）排除，並記入本檔 Open Questions。

**Rationale**：同 project 的 `i18n/quiz.spec.ts` 從 `/` 出發已斷言 console 無錯誤並在 L7～F2 的 gate 中通過，首頁在正常情況沒有已知雜訊；預建一份空的或猜測性的白名單是推測性抽象。React 19 開發模式警告不再帶 `Warning:` 前綴，沿用 quiz 的 `Warning:`／`act(` 篩選會形同無作用，也可能讓人誤以為缺 key 警告被排除。

**Alternatives considered**：
- 抽共用 helper（`tests/e2e/helpers/`）並讓 `dialog-close.spec.ts`、`quiz.spec.ts` 一起改用：範圍超出 runbook 指定的兩檔，且各檔收集的錯誤種類不同（quiz 分 hydration）。
- 沿用 quiz 的 `Warning:`、`act(` 篩選：見 Rationale。
- 只斷言 `pageerror`、不看 console：L7 的缺 key 警告是 console error，會漏。

### Decision D8：後端以 `not.toHaveProperty("code")` 與完整 body 比對補斷言

**Choice**：`hono-pickball/test/matchmaker-score.test.ts`
- repository 層 5 處（`:254`、`:287`、`:312`、`:342`、`:364`，各在 `expect(result.kind).toBe("conflict")` 之後）加 `expect(result).not.toHaveProperty("code")`。
- HTTP 層「名單缺少參賽者或回合不存在時回 409 且不寫入」（`:535` 之後）加 `expect(await noRound.json()).toEqual({ error: "VERSION_CONFLICT" })`。
- it 名稱不變。

**Rationale**：repository 回傳的是 JS 物件，`toEqual({ kind: "conflict" })` 會忽略值為 `undefined` 的 `code` 鍵，擋不住 `{ kind: "conflict", code: undefined }` 這類回歸；`not.toHaveProperty` 直接斷言「鍵不存在」，與 `score-repository.ts` 註解「一律省略該鍵」對齊。HTTP 回應經 JSON 序列化，`toEqual` 完整比對即可擋下多出的 `code`，寫法與同檔 `:218` 一致。

**Alternatives considered**：
- `toStrictEqual({ kind: "conflict" })`：同樣可行，但會把「其他鍵」也綁死，日後 `SubmitScoreOutcome` 加欄位時要改 5 處；本項只要求 `code` 不存在。
- HTTP 層也對 `missingPlayer` 斷言：它會帶 `score.scoringFailed`，已由 `matchmaker-score-error-code.test.ts` 覆蓋，不屬「不帶 code」的路徑。

### Decision D9：`toSample` 帶索引

**Choice**：`function toSample(result: CoreResult, index: number): DescribableError`，錯誤訊息改為 `` `第 ${index} 則樣本必須是核心的失敗結果` ``（`index` 為 `roundSamples` 陣列內的 0 起算位置）；`results.map(toSample)` 不改（`map` 的第二個參數即索引）。JSDoc 補一句「索引對應 `roundSamples` 的 `results` 陣列順序」。

**Rationale**：24 則樣本中任一則意外成功時，現在只知道「有一則不是失敗結果」，要逐一註解排查；帶索引直接指向陣列位置。

**Alternatives considered**：附上 `JSON.stringify(result)`：成功結果含整個 Round 物件，訊息過長；索引已足以定位。

### Decision D10：`nextjs-pickball/CLAUDE.md` 只改一句

**Choice**：第 144 行「兩個 page 都是 client component，無法自包 provider，所以五頁共用這一包」改為「對戰頁、參賽者頁、統計頁三個 page 是 client component，無法自包 provider，所以五頁共用這一包」。其餘文字不動。

**Rationale**：`9c4c2df5` 留下的舊描述；實測 `matchmaker/page.tsx`、`players/page.tsx`、`stats/page.tsx` 三個 page 檔頭有 `"use client"`（tasks 5.1），「兩個」與現況不符。

**Alternatives considered**：列出全部五頁各自的 client／server 屬性：超出這一句的用途。

### Decision D11：TDD 分層——本 change 沒有真紅燈

| 項目 | 層級 | 說明 |
|---|---|---|
| D1 `"use client"` | 不適用 TDD | 編譯指示，非行為邏輯；既有 `ServeIndicator.en.test.tsx`、tsc、ESLint 為 regression guard |
| D2 刪常數、改 JSDoc | 不適用 TDD | 刪除零使用者的匯出與註解；以 grep（零引用）與核心 `typecheck`（含 `test/`）驗收 |
| D4 註解 | 不適用 TDD | 只改註解；`--list` 數量不變 |
| D5 型別收窄 | **regression guard** | `hardcodedHan.test.ts` 改為斷言 `toBeNull`，現況 28 項皆 `null`，加入即綠；型別收窄由 tsc 驗收。5 個逐 change 測試改寫前後皆綠 |
| D7 console 改嚴 | **E2E 驗收（合併前 gate）** | `tests/**` 例外層；實作期間不跑 E2E |
| D8 後端斷言 | **regression guard** | 實作已省略 `code`，加入即綠（6 處） |
| D9 `toSample` | 不適用 TDD | 測試檔內的輔助函式訊息；改後該檔照常綠 |
| D10 文件 | 不適用 TDD | — |

不得以 mutation（改斷言、暫時改實作再改回）偽造紅燈；regression guard 一律照實寫「加入即綠」。

## 既有測試檔變動清單

| 檔案 | 改動 | 理由 |
|---|---|---|
| `nextjs-pickball/i18n/hardcodedHan.test.ts` | 刪除 `VALID_REMOVE_IN`（第 28～37 行）；第 195～197 行改為 `expect(item.removeIn, \`${item.path} 應為永久項目\`).toBeNull()`；it 名稱不變 | D5：8 個 id 皆已封存；型別收窄後 `VALID_REMOVE_IN` 無意義 |
| `nextjs-pickball/i18n/hardcoded-han-core.test.ts` | 第 32 行 `item.removeIn === "core-error-codes"` → `item.removeIn !== null`；期望值、it 名稱不變 | D5：型別收窄後原比較為 TS2367 |
| `nextjs-pickball/i18n/hardcoded-han-guide.test.ts` | 第 53 行 `item.removeIn === "i18n-guide-tour"` → `item.removeIn !== null`；同上 | D5 |
| `nextjs-pickball/i18n/hardcoded-han-matchmaker-data.test.ts` | 第 27 行 `item.removeIn === "i18n-matchmaker-data"` → `item.removeIn !== null`；同上 | D5 |
| `nextjs-pickball/i18n/hardcoded-han-quiz.test.ts` | 第 40 行 `item.removeIn === "i18n-quiz"` → `item.removeIn !== null`；同上 | D5 |
| `nextjs-pickball/i18n/hardcoded-han-scoreboard.test.ts` | 第 35 行 `item.removeIn === "i18n-scoreboard"` → `item.removeIn !== null`；同上 | D5 |
| `nextjs-pickball/i18n/core-error-messages.test.ts` | `toSample` 加 `index` 參數與索引訊息（第 105～113 行）；呼叫處與 it 不變 | D9（runbook 指定） |
| `nextjs-pickball/tests/e2e/i18n/guide.spec.ts` | 第 50 行註解改寫；第 146～149 行斷言改為 `errors` 全部為空；test 名稱不變 | D7（runbook 指定） |
| `nextjs-pickball/tests/e2e/i18n/tour.spec.ts` | 第 59 行註解改寫；第 292～295 行同上 | D7（runbook 指定） |
| `nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts` | 第 5～6、8～9 行註解改寫；程式碼不動 | D4（runbook 指定） |
| `hono-pickball/test/matchmaker-score.test.ts` | 第 254、287、312、342、364 行後各加 `expect(result).not.toHaveProperty("code")`；第 535 行後加 noRound body 比對；it 名稱不變 | D8（runbook 指定） |

新增檔：無。

### 盤點過、不需改的既有測試

- `nextjs-pickball/i18n/hardcoded-han-final.test.ts`（`item.removeIn !== null`、同型別比較不報錯）、`hardcoded-han-matchmaker.test.ts`（只用 `toBeNull`）、`hardcoded-han-guide.test.ts:40`、`hardcoded-han-matchmaker-data.test.ts:36`、`hardcoded-han-quiz.test.ts:36-37`（`removeIn: item.removeIn` 物件比對，`null` 型別可通過）：不受型別收窄影響。
- `ServeIndicator.en.test.tsx`、`TeamPanel` 相關測試：directive 不影響 happy-dom 渲染。
- 匯入 `labels.ts` 的 5 個前端測試（`CourtCard`、`PlayerStatsTable`、`RoundControls`、`RoundTimerBanner`、`export-scene`）與 `csv-vocabulary.test.ts`：只用保留的常數，字串值不變。
- `hono-pickball/test/matchmaker-score-error-code.test.ts`：已斷言版本不符與 schema 不符不帶 `code`，不重複。
- 其他 `i18n` E2E 的 console 檢查（`dialog-close.spec.ts`、`routing.spec.ts`、`quiz.spec.ts`）：Non-Goals。

## Risks / Trade-offs

- [Risk] console 改嚴後，合併前 gate 在高負載下出現 dev server 造成的錯誤（F2 gate 曾見 `ChunkLoadError`），讓兩條 test 變得不穩 → Mitigation：D7 的處置流程（先判斷是否產品錯誤；環境雜訊以註解寫明理由的精確子字串排除並記錄）；gate 照 F2 慣例對失敗段重跑與 `main` 對照。
- [Risk] 刪除 `labels.ts` 匯出屬核心套件的公開 API 變更 → Mitigation：核心只被本 repo 的兩個 workspace 以 `workspace:*` 使用，全 repo grep 零引用；`pnpm --filter ./packages/pickball-core typecheck`（含 `test/`）與 `pnpm -r exec tsc --noEmit` 驗收。
- [Risk] `removeIn` 收窄為 `null` 後，日後若真需要「暫時允許、待某 change 移除」的項目，要重新放寬型別 → 取捨：主 spec「允許清單的最終狀態」已規定 SHALL NOT 新增允許項目，暫時項目不再是合法狀態；真要放寬屬 spec 變更，需走 openspec。
- [Risk] 本 change 在主 repo 進行，Stop hook 對主 worktree 的 tsc 失敗會擋下；D5 若型別先改、測試後改，中間狀態會有 TS2367 → Mitigation：tasks 定順序為先改測試為 `!== null`（2.1）、再收窄型別（2.2），分兩個 commit 且兩步都 tsc exit 0。
- [Risk] 後端測試在 load 高時曾有單檔 5 秒逾時（F1 紀錄）→ Mitigation：單檔驗證後，全套照雙鎖、load < 20 執行。

## Migration Plan

無資料或部署遷移。合併後由使用者決定何時 push；本 change 不改後端產品程式碼，部署順序規則不變。回滾即 revert 本分支的合併 commit。

## Open Questions

1. **（propose 判定，coordinator 可改判）`reason` 欄位移出 F3**：建議另開 change（暫名 `target-score-lock-reason`），範圍：① 刪 `TargetScoreLockResult.reason` 與 `TARGET_SCORE_LOCKED_REASON`，`isTargetScoreLocked` 改回傳布林或 `{ locked }`，改 `scoreboard-binding.test.ts` 8 處斷言與 `RoundControls.tsx:104`；② `round-lifecycle`「開始計分後鎖定本輪目標分數」MODIFIED 並拆成 ≥ 4 條各 ≤ 500 字的 Requirement（判定條件、非本輪槽排除、UI 停用與說明、純函式與方向一致），兩個寫 `reason` 的 Scenario 改寫；③ `match-stage`「目標分數選擇器」MODIFIED；④ 允許清單刪除 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（屬合法收窄），連動 `i18n`「對戰頁與參賽者頁不在寫死漢字的允許清單內」MODIFIED、`hardcoded-han-final.test.ts` 的 `FINAL_PATHS` 與 `hardcoded-han-matchmaker.test.ts` 的 it（名稱含 scoreboard-binding，主 spec 以名稱引用）。是否開、何時開由 coordinator 寫回 runbook 並請使用者決定。
2. **（propose 判定）`hardcodedHan` 過期檢查漏洞結案**：已由 L9 最終清單測試堵住並經 propose 實測確認，本 change 不處理；請 coordinator 在 runbook「各棒紀錄」註記結案理由。
3. **（propose 已確認）D2 JSDoc 對應的翻譯 key**：以 `messages/zh-TW.json` 逐字比對，四個保留常數的中文值分別等於 `matchmakerLabels.notOnRoster`、`matchStage.controls.timerLocked`、`matchStage.timer.expiredMessage`、`matchmakerLabels.draw`；apply §1.2 只需重跑同一比對確認未變。
4. **（合併前 gate 再判）D7 白名單**：propose 預期不需要白名單；gate 若出現非產品錯誤而加入白名單，條目與理由記在此處。
5. **（apply §1.2 已確認，2026-12-07，HEAD `ed255422`）對齊 main 與重新查證**：① `git log bce9ba37..main` 無新 commit；② Context 表與「既有測試檔變動清單」行號、原文全部相符（`ServeIndicator.tsx` 第 1 行為 import、無 directive；`hardcoded-han-allowlist.ts:2-10`；`hardcodedHan.test.ts:28-37`、`:195-197`；五個逐 change 測試 `:32`、`:53`、`:27`、`:40`、`:35`；`core-error-messages.test.ts:108`、`:152`；`guide.spec.ts:50`、`:146-149`；`tour.spec.ts:59`、`:292-295`；`matchmaker-data-transfer.spec.ts:5-9`；`matchmaker-score.test.ts:254`、`:287`、`:312`、`:342`、`:364` 皆為 `expect(result.kind).toBe("conflict")`、`:535` 為 `expect(noRound.status).toBe(409)`；`nextjs-pickball/CLAUDE.md:144`）；③ 4 個常數 grep 只剩 `labels.ts` 定義處（全 repo 排除封存目錄另只見 runbook 與本 change artifact）；四個保留常數與 `matchmakerLabels.notOnRoster`、`matchStage.controls.timerLocked`、`matchStage.timer.expiredMessage`、`matchmakerLabels.draw` 逐字相同；④ `removeIn === "` 恰為五處。無不符
6. **（apply A 組 Stage 2 建議，未處理，交 coordinator 判斷是否列暫緩）**：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 第 2 行 `path` 的 JSDoc 仍寫「以 / 結尾為目錄前綴」（比對函式仍支援此語意，但與最終狀態「`path` SHALL NOT 以 `/` 結尾」並列易誤讀）、第 10 行陣列上方註解「各 change 翻譯完成後刪除對應項目」已屬歷史描述。design D5 只定稿 `removeIn` 的 JSDoc，本 change 不改；`followup-runbook-f1-f4.md` 第 89 行的待辦由 coordinator 於封存時更新
7. **（apply B 組 Stage 2 建議，未處理，交 coordinator 判斷是否列暫緩）**：`packages/pickball-core/src/matchmaker/labels.ts` 檔頭第 2～5 行「對戰文案常數的單一來源…收斂至本檔」與新補的「前端介面文案改取翻譯檔」並列易誤讀，可改為過去式；`TEAM_LABELS`、`FORMAT_LABEL`、`DOUBLES_COMPOSITION_LABEL` 的 JSDoc 仍寫「顯示文案」（D2 只定稿四個保留常數）；D2 所稱檔頭 `// matchmaker/labels.ts`「與套件其他檔一致」不成立（核心其他檔無路徑檔頭），照 design 執行未改；`ROUND_TIMER_LOCKED_REASON` 的 JSDoc 提及 `isTargetScoreLocked` 的 reason，若日後開 Open Questions 1 的 change 須一併改

## Verify 處置紀錄

### 第 1 輪（0／1／2）

- W1（WARNING）主 spec「寫死漢字的允許清單只減不增」的本文與 Scenario「路徑不重複且永久項目寫明理由」仍列舉 8 個 change id、允許 `removeIn` 非 `null`，封存後與本 change MODIFIED「允許清單的最終狀態」新 Scenario（同一個 it）矛盾 → **已修正**：delta 加 MODIFIED「寫死漢字的允許清單只減不增」，只改 `removeIn` 說明與該 THEN，本文改寫後 496 字（原文 499 字）。
- S1（SUGGESTION）delta「SHALL NOT 再列舉任何 change id」與刻意保留、名稱含 change id 的既有 it 字面衝突 → **已修正**：改為「SHALL NOT 再以 change id 篩選項目或保留有效 change id 清單（主 spec 以名稱引用的既有 it 名稱沿用）」。
- S2（SUGGESTION）D10 Rationale 引用「同檔第 145 行」的三個 client page 說法不存在 → **已修正**：改為 tasks 5.1 的實測依據。

### 第 2 輪（0／1／2）

- W1（WARNING）tasks 6.5 紀錄的 Requirement 字數只列 ADDED 263、MODIFIED 373，未含第 1 輪處置後的新數字 → **已修正**：6.5 紀錄後補重量結果（ADDED 263、MODIFIED「允許清單的最終狀態」418、MODIFIED「寫死漢字的允許清單只減不增」496），原紀錄保留。
- S1（SUGGESTION）D5 Alternatives 稱該 Requirement「超過 500 字」與實測 499 字不符，第 1 輪處置紀錄的補充說明也解釋不通 → **已修正**：D5 改為「本文 499 字、接近上限」，第 1 輪補充說明改為實際字數。
- S2（SUGGESTION）`## Verify 處置紀錄` 標題重複、其一只剩模板佔位文字 → **已修正**：刪除佔位那一份。

### 第 3 輪（0／0／1）

- S1（SUGGESTION）D2 稱 `DRAW_LABEL`「保留」樣板字串拼接的語意說明，但 main 版 JSDoc 原無此句，實為 Stage 2 新寫 → **已修正**：D2 改寫並註明來由（`0f16ee80`）。

### 第 4 輪（0／0／0）

- 無待處理項目；verify 收斂。
