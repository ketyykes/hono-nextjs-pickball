<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: quiz-review-links

## Mode

`subagent-driven`

五組實作**依序**派工（後一組依賴前一組的型別、hook 回傳值或元件），每組一個全新 Implementer：

| 組 | tasks | 內容 | 範圍（只可新增或修改這些檔，皆在 `nextjs-pickball/` 下） |
|---|---|---|---|
| A | §2 | 題目資料的指南錨點（一個真紅燈＋GREEN＋REFACTOR） | 新增 `data/quiz/guide-anchors.test.ts`；修改 `data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`hooks/useQuiz.bank.test.ts`（只補 `guideAnchor`） |
| B | §3 | 錯題與重考的狀態（一個真紅燈＋GREEN＋REFACTOR） | 新增 `hooks/useQuiz.review.test.ts`；修改 `hooks/useQuiz.ts` |
| C | §4 | 結果頁元件（兩個真紅燈＋各自 GREEN＋REFACTOR） | 新增 `components/quiz/WrongAnswerReview.tsx`、`components/quiz/WrongAnswerReview.test.tsx`、`components/quiz/ResultScreen.retry-wrong.test.tsx`；修改 `components/quiz/ResultScreen.tsx`、`components/quiz/QuestionCard.tsx`（只把 `getDisplayOptions` 改為具名匯出）、`messages/zh-TW.json`、`messages/en.json`（只在 `quiz.result` 下新增 5 個 key） |
| D | §5 | 測驗頁接線（一個真紅燈＋一個 regression guard＋GREEN＋REFACTOR） | 新增 `components/quiz/QuizShell.review.test.tsx`；修改 `components/quiz/QuizShell.tsx` |
| E | §6、§7 | E2E spec 撰寫（不執行）與文件 | 新增 `tests/e2e/specs/quiz-review.spec.ts`、`tests/e2e/i18n/quiz-review.spec.ts`；修改 `CLAUDE.md`（只動「英文資料模組」那一條的測驗題庫句子） |

每組完成後跑 Stage 1 → Stage 2；五組都過後由 Final Code Review 一次看完整個 diff。
§1（對齊與查證）、§8（驗收）由 leader 自己執行；§9（E2E gate、preview、verify、合併封存、術語表）由 coordinator 執行。
**不用 git worktree**：在主 repo 的 `change/quiz-review-links` 分支上進行（environment.md）。
**本 change 有五個真紅燈 task**（design D8）：2.1、3.1、4.1、4.3、5.1 必須在 shell 實際看到紅燈並記下失敗內容；5.1 檔內第二個 it 照實標 regression guard；E2E 與文件照實標註。**不得偽造紅燈**。
**實作期間不執行 E2E**：任何角色都不跑 `playwright test`（`--list` 除外）。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 分層、型別錯誤的 RED 須與 GREEN 同派工、實作期間不執行 E2E、重負載規則、標註、範圍、授權改動的既有測試）。
2. **test-plan.md** 檔頭（含「測試替身與資料約定」）與該組對應段落全文：
   - A → 「每題標記對應的指南段落」全表
   - B → 「測驗結束時列出本輪答錯的題目」「只重考本輪答錯的題目」兩表
   - C → 「結果頁的錯題回顧與看規則連結」表中 `WrongAnswerReview.test.tsx` 的四列；「結果頁的只重考錯題按鈕」表中 `ResultScreen.retry-wrong.test.tsx` 的兩列
   - D → 「結果頁的只重考錯題按鈕」表中 `QuizShell.review.test.tsx` 的兩列；「測驗 UI 呈現（MODIFIED）」表
   - E → 三個 `e2e` 新增列、「指令驗收」表的「E2E 載入」「E2E 不含寫死字面量」兩列
3. **相關 spec 片段**（`openspec/changes/quiz-review-links/specs/quiz/spec.md`）：
   - A → 「每題標記對應的指南段落」全文
   - B → 「測驗結束時列出本輪答錯的題目」「只重考本輪答錯的題目」全文
   - C → 「結果頁的錯題回顧與看規則連結」前四個 Scenario 與本文；「結果頁的只重考錯題按鈕」本文與前兩個 Scenario
   - D → 「結果頁的只重考錯題按鈕」全文；MODIFIED「測驗 UI 呈現」全文
   - E → 三個 E2E Scenario（「E2E 從結果頁看規則後指南段落標題出現在視窗內」「E2E 英文結果頁的看規則連結導向英文指南段落」「E2E 只重考錯題直到全部答對」）
4. **相關 design 片段**：
   - 共同：Context 表、Goals、Non-Goals、Decision D8、「既有測試檔變動清單」、Risks 全文。
   - A：Decision D1（含對應表）。
   - B：Decision D2。
   - C：Decision D3、D4、「使用者可見文案（完整中英對照）」表。
   - D：Decision D3。
   - E：Decision D4、D5、D7；文件改動照 tasks 7.1 的字句。
5. **既有介面**（指定以 Read 讀完的絕對路徑，前綴皆為 `C:/Users/user/Desktop/project/hono-nextjs-pickball/nextjs-pickball/`）：
   - A：`data/quiz/questions.ts`（第 1～80 行，型別與寫法：兩格縮排、單引號、無分號）、`data/quiz/questions.en.ts`（第 1～30 行）、`data/quiz/questions.en.test.ts`（全檔，測試寫法）、`data/guide/tocItems.ts`、`data/guide/tocItems.en.ts`、`hooks/useQuiz.bank.test.ts`（全檔）。
   - B：`hooks/useQuiz.ts`（全檔）、`hooks/useQuiz.test.ts`（全檔）、`hooks/useQuiz.bank.test.ts`（全檔，測試題庫寫法，A 組完成後已含 `guideAnchor`）。
   - C：`components/quiz/ResultScreen.tsx`、`components/quiz/QuestionCard.tsx`、`components/quiz/ResultScreen.test.tsx`、`components/quiz/ResultScreen.locale.test.tsx`、`components/quiz/QuestionCard.locale.test.tsx`（第 1～40 行）、`components/matchmaker/PlayerForm.tsx`（第 275～295 行，`t.rich`＋`srOnly`＋另開分頁的 `Link`）、`messages/zh-TW.json` 與 `messages/en.json` 的 `quiz` namespace、`tests/i18n-mock.ts`、`tests/cjk.ts`、§3 完成後的 `hooks/useQuiz.ts`（`WrongAnswer` 型別）。
   - D：`components/quiz/QuizShell.tsx`、§3 完成後的 `hooks/useQuiz.ts`、§4 完成後的 `components/quiz/ResultScreen.tsx` 與 `components/quiz/WrongAnswerReview.tsx`、`hooks/useQuiz.bank.test.ts`（測試題庫寫法）。
   - E：`tests/e2e/specs/quiz.spec.ts`（全檔，`setupConsoleMonitor`）、`tests/e2e/i18n/quiz.spec.ts`（全檔，`readBodyTextWithoutHeader`、以值匯入題庫）、`tests/e2e/i18n/matchmaker-play.spec.ts`（第 1～35 行，`createTranslator`）、`tests/e2e/specs/tour.spec.ts`（第 75～90 行，`toBeInViewport`）、`tests/e2e/i18n/routing.spec.ts`（第 115～135 行，`/en` 錨點的 `href` 寫法）、§4 完成後的 `components/quiz/WrongAnswerReview.tsx`、`CLAUDE.md`（第 160 行「英文資料模組」）。
6. **「不給你」清單**：其他組的 tasks 與 design 片段、其他 capability spec、過去 change 的 artifact、overview.md、`openspec/changes/` 下其他 change、`docs/**`、`session-ops-runbook-p1-p7.md`。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `C:/Users/user/Desktop/project/hono-nextjs-pickball`，分支 `change/quiz-review-links`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **本機為 Windows（Git Bash 與 PowerShell）**。subagent 的 shell cwd 每次呼叫都會重設，**每一個指令都以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && …` 開頭**，在同一個呼叫內執行；**不得在 repo 外的 cwd 執行 pnpm**（corepack 會換成 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗）。單檔測試：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run <相對 nextjs-pickball 的路徑>`——**`--run` 前不可加 `--`**，否則 vitest 收不到路徑會跑完整套。
b. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；只允許 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec playwright test --list`（E 組完成後須為 1.1 實測值 **+11 tests、+2 files**）。以 E2E 驗收的項目一律標「E2E 驗收（合併前 gate）」。
c. **真紅燈要真的**：2.1、3.1、4.1、4.3、5.1 寫完測試後**先執行、在 shell 看到失敗**再 commit，紀錄寫下失敗訊息摘要與 failed／passed 數（預期見 tasks）。失敗原因必須是 tasks 該項寫明的原因（欄位不存在、函式不存在、模組解析失敗、按鈕數不符、錯題回顧不存在），不是語法錯誤或 mock 設定錯誤。**不得以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**；5.1 的第二個 it 加入即綠，照實標 regression guard。
d. **TDD 三步、逐 task 一個 commit**：RED 用 `test:`、GREEN 用 `feat:`、REFACTOR 用 `refactor:`（無壞味道則註記 skipped、不 commit）、文件用 `docs:`、紀錄用 `chore:`；`test:` 與 `feat:` 不得合併成一個 commit。commit 訊息用 Conventional Commits、繁體中文；**不加任何 footer**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
e. **範圍**：改動 MUST 落在該組「範圍」欄的檔案內，逐字遵守 design 定稿（D1～D8）與 delta spec。it／test 名稱 MUST 與 delta spec「驗收」逐字一致，不得自行增刪 it。**既有測試檔只有 `hooks/useQuiz.bank.test.ts` 可以改，且只能在 2.2 補 `guideAnchor`**；其他既有測試若因本組改動轉紅，停下回報 `BLOCKED`，不得改測試遷就。
f. **RED 含型別錯誤時，RED 與 GREEN 必須在同一次派工內連續完成**：2.1→2.2、3.1→3.2、4.1→4.2、4.3→4.4（主 repo 的 Stop hook 會因 tsc 失敗擋下）。這四個 RED commit 允許 `pnpm -r exec tsc --noEmit` 只出現 tasks 寫明的那幾類錯誤；其餘每個 commit 都必須 tsc exit 0。
g. **文案**：新文案只能是 design「使用者可見文案」表的 5 個 key，**同時**加進 `messages/zh-TW.json` 與 `messages/en.json` 的 `quiz.result` 下、值逐字照表；不改其他 key；JSON 維持 UTF-8 無 BOM、LF、兩格縮排。SHALL NOT 改 `i18n/**`（含 `client-namespaces.ts`、寫死漢字允許清單）；元件與測試以外的程式碼不得出現中文字面量。單元測試的期望文案取自 `@/messages/*.json`（英文用 `setTestLocale("en")`）；E2E 文案一律由 `messages/*.json` 取得（帶參數者以 `createTranslator` 渲染），**不寫死任何中英文字面量**（test 名稱與註解除外）。
h. **導覽**：`Link` 一律從 `@/i18n/navigation` 匯入（直接匯入 `next/link` 會被 ESLint 擋）；client 元件對 `data/quiz/` 只能整句 `import type`、不得以值匯入 `@/data/guide/`。
i. 型別以 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm -r exec tsc --noEmit` 的 exit code 為準，編輯器診斷不可信。改動的前端檔 ESLint：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball exec eslint <檔案…>`，0 errors（編輯時 hook 也會逐檔 lint，被擋時先讀 lint 輸出）。
j. **重負載指令（全套單元測試、全套 lint、build、dev server）一次只跑一個、前景執行**，不得背景並行；單檔或單目錄 vitest 不算重負載，但也一次只跑一個（這台機器單檔約 1 分鐘）。清殘留 process 只 kill 路徑含 `hono-nextjs-pickball` 的 PID（以 `netstat -ano | findstr ":3005 :8787"` 與 PowerShell `Get-Process -Id <pid> | Select-Object Path` 確認），禁止依名稱整批 kill。
k. **git**：repo 已設定 `core.autocrlf=false`、檔案一律 LF，**不得改 git 設定、不得把檔案存成 CRLF**。禁止 `git worktree add`、切換分支、`git merge`、`git push`、`git commit --amend`、`--no-verify`。
l. **不新增相依**；SHALL NOT 改 `package.json`、`pnpm-lock.yaml`、`playwright.config.ts`、`data/guide/**`、`components/guide/**`、`app/**`；禁止任何遠端 CF 操作（deploy、d1 create、`--remote`、secret put）。
m. SHALL NOT 改動 `openspec/**`（tasks.md 的勾選與紀錄由 leader 負責）、`docs/**`、`session-ops-runbook-p1-p7.md`、範圍外的任何檔案；SHALL NOT 執行 `openspec archive`。需要時回報 `BLOCKED` 或 `NEEDS_CONTEXT`。
n. **每次呼叫 Agent tool MUST 帶 `model` 與 `effort: "high"`**（使用者 2026-12-10 指示）；Implementer、Spec Reviewer 用 `sonnet`，Code-Quality、Final 用 `opus`；**不得使用 `fable`、`haiku`**。
o. 派出 subagent 之後 leader 不可結束回合；脈絡將盡就在派下一個角色**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。**不得停在任何 RED 與其 GREEN 之間**（見 f）。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model` 與 `effort: "high"`。

### Implementer

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：資料對應表、狀態規則、檔案位置、it 名稱與預期紅燈都已在 design／test-plan 定稿，sonnet 足以照稿實作；使用者規定實作不得用 haiku、不得用 fable（schema 範本預設的 `haiku` 因此不採用）。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - 任一真紅燈的 failed 數或失敗原因與 tasks 預期不同
  - GREEN 後出現 design 未列的 tsc 錯誤或既有測試轉紅
  - D 組的元件作答測試在 happy-dom 下無法穩定找到題目或選項（需判斷是否為測試寫法問題）
- **self-review checklist**（結果記入該組最後一個 task 的紀錄）：
  - [ ] `git diff main --stat` 的檔案 ⊆ 該組範圍（外加前組已合法改動的檔案）
  - [ ] A：2.1 有 shell 紅燈紀錄（3 failed）；2.2 後 3 個 it 全綠、`data/quiz/` 與 `hooks/useQuiz` 三檔全綠、tsc exit 0；`useQuiz.bank.test.ts` 的 diff 只有新增 `guideAnchor` 的行
  - [ ] B：3.1 有 shell 紅燈紀錄（6 failed）；3.2 後 6 個 it 全綠、`hooks/useQuiz` 三檔全綠
  - [ ] C：4.1 有紅燈紀錄（模組解析失敗）、4.3 有紅燈紀錄（2 failed）；4.4 後兩檔 6 個 it 全綠、`components/quiz/` 與 `messages/` 全綠
  - [ ] D：5.1 有紅燈紀錄（1 failed／1 passed）；5.2 後 2 個 it 全綠、`components/quiz/` 全綠
  - [ ] E：`--list` 為 1.1 實測值 +11／+2；兩個新 spec 字串字面量不含中英文文案；`git diff main -- nextjs-pickball/CLAUDE.md` 只動一處
  - [ ] tsc exit 0；改動的前端檔 ESLint 0 errors；`git diff main --stat -- nextjs-pickball/i18n nextjs-pickball/data/guide nextjs-pickball/components/guide nextjs-pickball/app` 無輸出

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`（`effort: high`）
- **rationale**：對照 delta Scenario、test-plan 與範圍檢查越界與遺漏，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**：
  - [ ] 該組每個 Scenario 與 test-plan 列都有對應測試，it／test 名稱與 delta「驗收」逐字相同，斷言內容符合 Scenario 的 WHEN／THEN
  - [ ] RED 對應正確的 Scenario；紅燈紀錄真實且原因符合 tasks，沒有 mutation 偽造；5.1 第二個 it 標 regression guard
  - [ ] A：25 筆對應與 design D1 表逐筆相同；中英值相同
  - [ ] B：重考規則與 design D2 的五點一致（順序不變、選項重洗、分母為本輪題數、可一再重考、`restart` 不變）
  - [ ] C：5 個新 key 的中英值與 design 文案表逐字相同；連結 `target`、`rel`、`<srOnly>` 照 D4；全對時不渲染
  - [ ] 沒有做 spec 沒要求的事（例如「全部答對」提示、重考輪標示、改指南頁、改 `i18n/**`、改其他既有測試）
  - [ ] E 組：E2E 未被執行（只有 `--list`）；文案全取自翻譯檔與題庫
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`（`effort: high`）
- **rationale**：重考的狀態轉移（守衛在 updater 內讀最新 state、`choices` 與 `answers` 對齊、衍生值不另存）與元件測試的穩定性（隨機抽題下的作答方式）最容易藏邊界錯誤，最強模型最能抓到。
- **required first action**：同 Stage 1。
- **review checklist**：
  - [ ] A：型別註解說明 `guideAnchor` 的值域與守門測試；守門測試在找不到題目或值不合法時帶出 id 與語系，不靜默通過
  - [ ] B：`retryWrong` 的守衛寫在 `setState` updater 內；`choices` 在 `selectOption`、`restart`、`retryWrong` 三處的維護一致；選項重洗不改動傳入的題目物件（不可變）；`wrongAnswers` 每次由 state 衍生
  - [ ] C：`WrongAnswerReview` 只以 `import type` 取題目與 `WrongAnswer` 型別；`getDisplayOptions` 只多 `export`、本體不變；清單 `key` 用題目 `id`；`aria-labelledby` 以 `useId` 產生；長文字不溢出（`break-words`）
  - [ ] D：`QuizShell` 只在有錯題時傳 `onRetryWrong`；結果頁的版面容器不改變既有 `ResultScreen` 的外觀
  - [ ] E：作答輔助函式找不到題目或找到多筆時丟錯；新分頁以 `context.waitForEvent("page")` 取得；`expect.poll` 取代固定等待；`elementFromPoint` 的取點不依賴文字寬度
  - [ ] 改動符合所在檔案既有格式（`data/quiz/` 兩格縮排、單引號、無分號；`components/`、`hooks/useQuiz.ts` 的 tab 縮排、雙引號、分號；`import type` 用於純型別）
- **SHALL NOT**：重新爭論 design 已定的取捨（例如欄位而非前綴推導、另開分頁、重考規則、沿用解說、全對時不顯示）。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`（`effort: high`）
- **when**：§2～§7 勾完、8.1～8.4 指令驗收完成後一次。
- **review checklist**：
  - [ ] `git diff main...HEAD --stat` ⊆ proposal Impact＋本 change 的 openspec 目錄；主 spec、schemas、`docs/`、runbook、lockfile、`playwright.config.ts`、`i18n/**`、`data/guide/**`、`components/guide/**`、`app/**` 無改動；既有測試檔只改 `hooks/useQuiz.bank.test.ts`
  - [ ] 五組命名一致（`guideAnchor`、`wrongAnswers`、`WrongAnswer`、`retryWrong`、`onRetryWrong`、`WrongAnswerReview`）；`nextjs-pickball/CLAUDE.md` 的描述與實作一致
  - [ ] 單元測試檔數／測試數與 environment.md「完成後預期值」相同；`--list` 為 1.1 實測值 +11／+2
  - [ ] delta spec 與實作一致；五條 ADDED 與一條 MODIFIED 本文皆 ≤ 500 字；tasks 對真紅燈、regression guard、E2E 驗收、不適用 TDD 的標註與紀錄一致
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 被同一 reviewer **連續退回 3 次** → Implementer 升 `opus`（仍帶 `effort: high`）重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類（coordinator），結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現行號、檔案結構或 design Context 所述事實（`Section` 的 `scroll-mt`、`TocBar` 定位、Next 版本、`CLIENT_NAMESPACES.quiz`、既有測驗 E2E 的定位方式）與現況不符 → 停止回報 coordinator，不得自行改寫 design 或 delta
  - 任一真紅燈沒有紅（或紅燈數、原因與預期不同）→ 停止回報，不得改斷言遷就
  - `hooks/useQuiz.bank.test.ts` 以外的既有測試因改動轉紅 → 停止回報（範圍變更）
  - 需要動到範圍外檔案、`i18n/**`、指南頁或新增翻譯 key 以外的文案 → 停止回報（範圍變更）

## Model selection principle

用能勝任該角色的最弱模型；Implementer 與 Spec Reviewer 用 `sonnet`，Code-Quality 與 Final 用 `opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model` 與 `effort: "high"`。
