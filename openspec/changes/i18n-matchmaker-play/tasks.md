# Tasks: i18n-matchmaker-play

> **TDD 三步**（root `CLAUDE.md`）
> 1. RED：先寫失敗測試，以單檔指令在 shell 實際看到紅燈，並貼出輸出。
> 2. GREEN：最小實作至綠。
> 3. REFACTOR：沒有壞味道就註記 skipped。
>
> **單檔測試**（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
> - **`--run` 前不可加 `--`**。
> - **不要用 `pnpm --dir <root> --filter ./<ws>`**：cwd 不在 root 時會 "No projects matched" 且 exit 0。
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）
> - E2E spec 照寫照 commit，但 leader 與所有 subagent 都不跑 `playwright test`。
> - 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>` 載入檢查。
> - 以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN，**不得宣稱看過紅燈**。執行由 coordinator 在合併前一次跑。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）
> 1. `/tmp/lock-fast.sh nextjspickball "<說明>"`
> 2. 取鎖後以 `uptime` 確認 load < 20。
> 3. `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>`
> 4. `/tmp/heavy-lock.sh release nextjspickball`
>
> 不得在 heavy.py 內再包 heavy.py。單檔測試免鎖。
>
> **`.next` 清除**：本 change 不新增路由檔。每次 build 前：
> 1. 先停本 repo 的 dev server：`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`。
> 2. 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**
> - 加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。
> - 紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗：新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同。
> - RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋。**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件、設定，屬 TDD 例外層，以指令驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。測試帳密不得寫進任何會被 commit 的檔案。commit 訊息不加任何 footer。
>
> **文案**
> - 中文逐字不變：`zh-TW.json` 新值以 `git show main:<原檔>` 的字面量為準，帶參數者渲染後相同。
> - 英文以 design「英文文案」表逐字為準。
> - 每組只新增自己負責的 namespace 或 key，zh 與 en 在同一個 commit 加入。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 7 項（第 7 項為第 1 輪 verify 授權追加），且各項只能做表內描述的改動。**其他既有測試檔零修改；既有 it／test 的名稱除第 1 項外一律不得修改**。
>
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：建立基線。
  - 確認分支為 `change/i18n-matchmaker-play`，工作樹除本 change artifact 外乾淨。
  - `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動。
  - 雙鎖跑以下指令並記錄結果：
    - `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`：記錄三個 workspace 的檔數／測試數。
    - 三段型別檢查。
    - `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`：記錄 errors／warnings。
    - `playwright test --list`：記錄各 project 數量。
  - 清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表。
  - 回填 environment.md Verification 並 commit（`chore:`）。
- [x] 1.2 驗收（指令）：**對齊 main**。讀 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline`，確認合併順序前提：**L4 `i18n-scoreboard` 已合併並封存**，L6、L7、L8 都尚未合併（Wave 3 裁定順序 L4 → L5 → L6 → L7 → L8 → L9）。前提不成立就停下，以 BLOCKED 回報 coordinator。然後做以下五件事。

  ① **以 L4 封存後的主 spec 原文重寫兩條 MODIFIED**：
  - 範圍：`specs/i18n/spec.md`「client 元件只收到所需的 namespace」、`specs/round-lifecycle/spec.md`「回合操作的失敗訊息依語系呈現」。
  - i18n 這條：本文與 L4 封存後的主 spec 逐字相同（Wave 3 裁定的 L7 結構：本文只寫原則，範圍清單在 Scenario「登記的範圍」）；只做 design「跨棒協調」該列所述三處增修：「登記的範圍」的 `matchmaker` 追加五個 namespace（驗收句沿用 L4 的中性寫法，各棒逐字相同，不改）、「errors 只登記在對戰分配範圍」的 THEN 與 it 名稱、新增「對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面」。L4 寫入的其他 Scenario（含「計分板範圍含計分板與錄影的翻譯」等）逐字保留。
  - round-lifecycle 這條：以當時主 spec 原文為底，只做 design Decision「hooks 自組的失敗改帶 `messageKey`」所述增修。
  - 以 python 逐行比對，除上述增修外必須與主 spec 逐字相同，且主 spec 的 Scenario 一個都不得遺失。
  - 量本文字數，每條 ≤ 500。超過時停下回報 coordinator，不得自行搬移內容或新增 Scenario 標題。

  ② **核對跨棒檔案**：依 design「跨棒協調」表逐列核對以下檔案的實況：
  - `nextjs-pickball/i18n/client-namespaces.ts` 與 `.test.ts`（`scoreboard` 範圍已是 L4 的三項、L4 的 `client-namespaces-scoreboard.test.ts` 存在；`client-namespaces.test.ts` 的 matchmaker it 仍為舊名稱）
  - `i18n/hardcoded-han-allowlist.ts`（`components/matchmaker/`、`lib/matchmaker/` 目錄項目仍在，L4 未動）
  - `lib/matchmaker/scoreboard-binding.ts`（第 14 行已由 L4 改為匯入 `lib/scoreboard/missing-player.ts`；仍有 `TARGET_SCORE_LOCKED_REASON` 一行漢字，`reason` 欄位仍在）
  - `messages/*.json`（有無同名 namespace）
  - `data/guide/skillLevels*.ts`
  - `components/matchmaker/` 與 `lib/matchmaker/` 內仍含漢字的 L6 檔案清單

  - 只有行號漂移、L6 檔案的漢字行數變動時，直接更新 design 盤點與本檔 §5 的清單。
  - L4 合併後的形狀與 design「跨棒協調」表不符時，停下回報 coordinator，不得自行裁決（與 execution-plan Escalation 一致）。

  ③ **重算盤點表**：以 design「盤點」所述的 AST 腳本重算行數與行號，指令如下：
  ```bash
  node /tmp/l5ast.cjs <檔案…>
  ```
  若 `/tmp/l5ast.cjs` 不存在，依 design 描述重建：TypeScript 編譯器 API，收 StringLiteral、NoSubstitutionTemplateLiteral、Template*、JsxText，以有漢字的不重複行計數。
  - 行號漂移只更新表格；字面量必須與 design「英文文案」表的 zh 欄相同。

  ④ **核對已結案的裁決**：design Open Questions 1～5 已依 Wave 3 裁定結案。只核對 `main` 實況與結案內容一致；不一致時停下回報，不得自行改設計。

  ⑤ **驗證並提交**：`DO_NOT_TRACK=1 openspec validate i18n-matchmaker-play --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design Open Questions 6。
- [x] 1.3 驗收（指令）：**Context7 查證** next-intl 4.16.3。
  - 步驟：先 `resolve-library-id`，再 `query-docs`，結論記入 design Open Questions 6。
  - ① `t.rich` 的巢狀標籤（`<link>…<srOnly>…</srOnly></link>`），在 `useTranslations` 與 `createTranslator`（測試替身）下的渲染與型別。
  - ② ICU `{minutes, plural, one {…} other {…}}`、`{format, select, singles {…} other {…}}`，以及 `=0` 精確分支在 `createTranslator` 下的渲染。
  - ③ 寫一個不 commit 的暫存 `.ts`，以單檔 vitest 確認三件事：
    - `icuArgumentNames(levelsHint)` 對 zh 與 en 都回傳空集合。
    - `insufficientPlayers` 的 zh 與 en 取出相同的參數名稱。
    - `restCount` 的 zh（`{count}`）與 en（plural）取出相同的參數名稱。

  任一項與 design 不同時停下回報 coordinator，不得自行改設計。

## 2. key 範式：回合 store、對戰頁失敗訊息、區段導覽（A 組）

Depends on: §1

- [x] 2.1 RED（TDD）：三處測試一起寫，單檔執行並貼出三處紅燈。
  - **新增 `nextjs-pickball/lib/matchmaker/round-store-failure.keys.test.ts`**：it「對戰分配區段的四個邏輯模組只以型別匯入翻譯檔且不匯入 next-intl」。寫法照 `lib/sync/sync-status.keys.test.ts` 的 AST 寫法，四個路徑照 test-plan。
  - **改 `hooks/useRoundStore.test.tsx`**（design 變動清單第 3 項）：
    - (a) 七個結果型別改為 `import type { … } from "@/lib/matchmaker/round-store-failure"`。
    - (b) 檔尾新增 it「沒有回合時的失敗回傳 roundStore 的 noActiveRound key 而非中文訊息」。
  - **改 `hooks/useRemoteRoundStore.test.tsx`**（第 4 項）：檔尾新增 it「雲端回合 store 自組的失敗回傳 roundStore 的 key 而非中文訊息」。
  - 預期的紅燈：
    - 新檔：讀不到 `round-store-failure.ts`。
    - 兩個新 it：`messageKey` 為 `undefined`。`import type` 在執行期會被抹除，所以紅燈是斷言失敗，不是匯入錯誤。
- [x] 2.2 GREEN（TDD）：
  - `messages/{zh-TW,en}.json` 新增 `roundStore`（4 個 key，照 design 表）。
  - 新增 `lib/matchmaker/round-store-failure.ts`，照 design Decision 的程式碼片段，七個型別名稱與核心相同。
  - 兩支 hook：
    - 刪除中文常數，改回傳 `{ ok: false, code, messageKey }`，`code` 不變。
    - `UseRoundStoreResult` 與函式簽章改用新型別。
  - `components/matchmaker/RoundControls.tsx` 的 props 型別改從新模組匯入。這一步只改型別，文字留給 §3。
  - 驗收：
    - 2.1 三處轉綠。
    - 兩支 hook 測試全檔綠，既有 it 零修改。
    - `RoundControls.test.tsx`、`app/[locale]/matchmaker/page.test.tsx`、`page.errors.test.tsx`、`RemoteStatsContent.test.tsx`、`HistoryView.test.tsx` 綠。
    - tsc exit 0。
  - commit：`test:` 2.1、`feat:` 2.2 各一。
- [x] 2.3 RED（TDD）：改 `app/[locale]/matchmaker/page.errors.test.tsx`（變動清單第 5 項）。
  - (a) `generateOverride` 型別加入 `messageKey` 分支。
  - (b) 新增 it「hooks 自組的失敗依語系顯示 roundStore 的文案」。
  - 單檔執行貼出紅燈：page 仍走 `describeError`，畫面沒有該文案。
- [x] 2.4 GREEN（TDD）：`app/[locale]/matchmaker/page.tsx`
  - 新增 `tRoundStore = useTranslations("roundStore")` 與頁內函式 `describeRoundFailure`：`"messageKey" in result` 時用 `tRoundStore`，否則用 `describeError(tErrors, result)`。
  - 四個 handler 改呼叫它。
  - 驗收：2.3 綠，同檔既有四個 it 與 `page.test.tsx` 綠；tsc exit 0。
  - commit：`test:`、`feat:`。
- [x] 2.5 RED（TDD）：兩個新測試檔，單檔執行貼出兩檔紅燈。
  - 新增 `lib/matchmaker/section-nav.keys.test.ts`：it「matchmakerSectionTabs 回傳 matchmakerNav 的 key 且兩個翻譯檔皆有」。
  - 新增 `components/matchmaker/MatchmakerTabs.en.test.tsx`：it「英文語系下區段導覽的可及名稱與五個分頁名稱為英文」。`usePathname` 以 `vi.mock("next/navigation")` 替身。
- [x] 2.6 GREEN（TDD）：
  - `messages/*.json` 新增 `matchmakerNav`。
  - `section-nav.ts` 改回傳 `labelKey`（型別以 `import type` 推導）。
  - 新增 `tests/zh-text/section-nav.ts`（同名 `matchmakerSectionTabs`，值讀自 zh-TW.json）。
  - `lib/matchmaker/section-nav.test.ts` 只改 import（變動清單第 2 項）。
  - `MatchmakerTabs.tsx` 以 `useTranslations("matchmakerNav")` 呈現。
  - 驗收：2.5 綠，`section-nav.test.ts` 三個既有 it 綠，2.1 的 keys 測試仍綠；tsc exit 0。
  - commit：`test:`、`feat:`。
  - REFACTOR：檢查 `round-store-failure.keys.test.ts` 與 `sync-status.keys.test.ts` 的 AST 檢查是否值得抽 helper。L2 交接寫「第二個使用者出現時可抽」，本棒是第二個。抽出時放在 `tests/`，並保持兩個既有 it 綠；否則註記 skipped 與理由。

> **A 組紀錄（leader）**
> - commits：2.1 `c8acc81`、2.2 `c1e14ca`、2.3 `2e473a6`、2.4 `84a3a72`、2.5 `51955a9`、2.6 `824ab19`；Stage 2 建議修正 `106d1fc`（refactor：懸空註解、`describe-error.ts` 過時註解、`describeRoundFailure` 參數具名型別）、`b3293b7`（test，regression guard：雲端 store 其餘自組失敗分支與對戰頁 reset／submit／swap 三個 handler 的 `messageKey` 斷言，加在本棒新增的兩個 it 內，mutation 6 項皆轉紅）；`hardcodedHan` 過期項目修正（leader，設定層）見下。
> - 紅燈複驗：三個 RED commit 只含測試檔；新測試檔在 RED 前不存在；既有測試檔只含變動清單第 3、4、5 項的改動（第 3 項另含新 it 所需的 `SET_TARGET_SCORE_FAILURE_CODE`、`SET_TIMER_DURATION_FAILURE_CODE`、`zhTW` 三個匯入，Stage 1 判為新 it 的必要附帶）。2.6 的 GREEN commit 順手把 RED 檔 `MatchmakerTabs.en.test.tsx` 的 `toHaveAttribute`（專案未裝 jest-dom）改為 `getAttribute`；RED 當時先在 `en.matchmakerNav` 不存在處失敗，紅燈原因與 test-plan 一致。2.2 commit 當下 tsc 暫時非 0（page 尚未接 `messageKey`），2.4 後恢復 exit 0。
> - REFACTOR（2.6 後）：skipped。能共用 AST helper 的另一檔 `lib/sync/sync-status.keys.test.ts` 不在既有測試檔變動清單內，只讓新檔用 helper 等於單一使用者的抽象；Stage 1、Stage 2 皆同意。
> - **計畫外的修正**：2.2 讓兩支 hook 不再含漢字後，允許清單的 `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts` 兩項成為過期項目，既有 `i18n/hardcodedHan.test.ts`「允許清單的每一項都還涵蓋含漢字的原始碼」轉紅（計畫原把刪除排在 5.4）。leader 在 A 組內刪除這兩項（設定層，`fix:` commit），5.3／5.4 文字同步改為只剩 `page.tsx`、`players/page.tsx` 兩項。
> - Stage 1（sonnet）：APPROVED（無必修）。Stage 2（opus）：APPROVED（4 項建議＋2 個守門缺口，已全數於 `106d1fc`、`b3293b7` 處理；`page.errors.test.tsx:76` 的四 key 字面聯集照變動清單第 5 項 (a) 原文保留）。

## 3. 對戰頁元件（B 組）

Depends on: §2

- [x] 3.1 RED（TDD）：新增 `components/matchmaker/RoundControls.en.test.tsx`，三個 it 照 test-plan。單檔執行貼出紅燈。
- [x] 3.2 GREEN（TDD）：
  - `messages/*.json` 新增 `matchStage.controls`，以及 `matchmakerLabels.format`。
  - `RoundControls.tsx`：
    - 移除 `FORMAT_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_OFF_LABEL` 的匯入。
    - `FORMAT_OPTIONS` 改由 `PLAYERS_PER_MATCH` 推導。
    - 計時選項與人數不足說明改用 ICU。
    - 目標分數鎖定原因改為 `controls.targetScoreLocked`，不再顯示 `lockResult.reason`。
  - 驗收：3.1 綠；既有 `RoundControls.test.tsx` 零修改且全綠（中文 regression guard）；tsc exit 0。
  - commit：`test:`、`feat:`。
- [x] 3.3 RED（TDD）：新增 `components/matchmaker/CourtCard.en.test.tsx`，四個 it 照 test-plan，球員姓名用英文。單檔執行貼出紅燈。
- [x] 3.4 GREEN（TDD）：
  - `messages/*.json` 新增：
    - `matchStage.court`、`matchStage.scoreEntry`、`matchStage.tile`。
    - `matchmakerLabels` 的 `team`、`doublesComposition`、`draw`、`gender`、`playerSummary`。
  - `CourtCard.tsx`：移除 5 個 `labels.ts` 匯入。`formatCompletedTime` 不動。
  - `ScoreEntry.tsx`、`PlayerTile.tsx`：`rating` 以 `toFixed(2)` 的字串傳入。
  - 驗收：3.3 綠；既有 `CourtCard.test.tsx` 零修改且全綠；tsc exit 0。
  - commit：`test:`、`feat:`。
- [x] 3.5 RED（TDD）：單檔執行貼出兩檔紅燈。
  - 新增 `components/matchmaker/RestingPanel.en.test.tsx`（兩個 it）。
  - 新增 `RoundTimerBanner.en.test.tsx`（一個 it）。
- [x] 3.6 GREEN（TDD）：
  - `messages/*.json` 新增 `matchStage.resting`、`matchStage.timer`。
  - `RestingPanel.tsx`、`RoundTimerBanner.tsx`（移除 `ROUND_TIMER_EXPIRED_MESSAGE` 匯入）、`MatchStage.tsx`（休息名單標題）。
  - 驗收：3.5 綠；既有 `RestingPanel.test.tsx`、`RoundTimerBanner.test.tsx` 零修改且全綠；tsc exit 0。
  - commit：`test:`、`feat:`。
  - REFACTOR：檢查三個 `*.en.test.tsx` 有無重複的 `createTranslator` 建立邏輯。超過兩處且寫法相同時，抽成 `tests/` 下的 helper；否則 skipped。

> **B 組紀錄（leader）**
> - commits：3.1 `30ed02f`、3.2 `164756e`、3.3 `2448901`、3.4 `e58b4b5`、3.5 `52274c8`、3.6 `5e87004`；Stage 2 修正 `8b1c364`（test，regression guard：`teamScore` 的 `select` 分支以 `startsWith(en.matchmakerLabels.team.*)` 綁住兩份隊名）、`febc319`（refactor：minutes 註解、`locked` 直接取 `.locked`、`RestingPanel` 註解分段）。
> - 依 apply 期修訂，`scoreEntry.teamScore`、`matchmakerLabels.playerSummary` 以列舉值配 `select`；`ScoreEntry` 移除 `teamALabel`／`teamBLabel`。
> - 紅燈複驗：三個 RED commit 只含新測試檔，`^` 不存在該檔；Stage 1 以 `git archive` 副本在 RED 狀態實跑，英文 it 皆紅（缺 key／參數由替身 `onError` 擋下），三個中文 guard 綠（預期）。既有測試檔零修改。
> - 追加的中文分支 regression guard（L4 verify 教訓）：「中文語系下 RoundControls 的人數不足說明各分支與變更前逐字相同」「中文語系下 CourtCard 的球員格與比分欄位各分支與變更前逐字相同」「中文語系下 CourtCard 的計分板入口與換人觸發器各分支與變更前逐字相同」，已補入 test-plan（`74034c0`）。英文 `insufficientPlayers` 的 `=0`／`one`／`other`、`playerSummary` 三支、`restCount` 兩支皆有斷言；`timerOption` 的 `one` 分支在 UI 不可達（選項只有 10／15／20）。
> - mutation：`minutes`、`count` 傳字串為等價變異（next-intl 會把數字字串照樣判 plural），兩次獨立實測皆維持綠；其餘必做變異皆轉紅。Stage 2 另指出 `MatchStage` 休息名單標題改回中文時單元測試存活（無單元測試，test-plan 未安排），由 D 組收窄允許清單後的 `hardcodedHan` 守住，D 組完成後確認。
> - REFACTOR（3.6 後）：skipped，5 處 `createTranslator` 皆為只差 namespace 的單行，抽 helper 偏離 L3 `core-error-messages.test.ts` 範式。
> - Stage 1（sonnet）：APPROVED。Stage 2（opus）：CHANGES_REQUESTED（1 必修＋3 建議）→ 修正後複審 APPROVED。

## 4. 實力分級英文模組與參賽者元件（C 組）

Depends on: §2

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/data/guide/skillLevels.en.test.ts`，三個 it 照 test-plan。單檔執行貼出紅燈：模組不存在。
- [x] 4.2 GREEN（TDD）：新增 `data/guide/skillLevels.en.ts`。
  - 匯出 `skillLevelsEn`；以 `import type { SkillLevel } from "./skillLevels"` 取型別。
  - 10 筆的 name 照 design 表。description 由中文翻譯，譯名依術語表；Kitchen 依術語表「Kitchen 全稱規則」：整份模組是一個閱讀單位，第一處提到 Kitchen 的 description 寫 `the Kitchen (Non-Volley Zone)`，其餘寫 `the Kitchen`，兩個名稱並提時 Kitchen 在前。
  - 驗收：4.1 綠；既有 `skillLevels.test.ts`、`shotTerms.test.ts` 綠（中文模組零修改）。
  - commit：`test:`、`feat:`。
- [x] 4.3 RED（TDD）：新增 `components/matchmaker/PlayerForm.en.test.tsx`。
  - 四個 it 照 test-plan：表單欄位、驗證錯誤、分級表提示、快速帶入名稱對照 `skillLevelsEn`。
  - 連結文字由 `en.players.form.levelsHint` 中 `<link>` 與 `<srOnly>` 之間的文字取得。
  - 單檔執行貼出紅燈。
- [x] 4.4 GREEN（TDD）：
  - `messages/*.json` 新增 `players.form` 與 `matchmakerLabels.gender`。後者若 §3 已加入則沿用，不重複。
  - `PlayerForm.tsx`：
    - 性別選項、驗證訊息、欄位、按鈕改取翻譯。
    - 快速帶入以 `presetBeginner` 等 key 加上 `value.toFixed(2)` 呈現。
    - 分級表提示改用 `t.rich`，`link`、`srOnly` 兩個標籤。
  - 驗收：4.3 綠；既有 `PlayerForm.test.tsx` 零修改且 9 個 it 全綠（DOM 結構不變）；tsc exit 0。
  - commit：`test:`、`feat:`。
- [x] 4.5 RED（TDD）：單檔執行貼出兩檔紅燈。
  - 新增 `components/matchmaker/PlayerCard.en.test.tsx`。
  - 新增 `PlayerList.en.test.tsx`。
- [x] 4.6 GREEN（TDD）：
  - `messages/*.json` 新增 `players.card`、`players.list`。
  - `PlayerCard.tsx`（摘要沿用 `matchmakerLabels.playerSummary`）、`PlayerList.tsx`（`{name}` 參數）。
  - 驗收：4.5 綠；tsc exit 0。
  - commit：`test:`、`feat:`。
  - REFACTOR：skipped 或記錄理由。

> **C 組紀錄（leader）**
> - commits：4.1 `1663b00`、4.2 `a3a3373`、4.3 `8b05d71`、4.4 `64bafee`、4.5 `a4ae6e6`、4.6 `9e42393`；中文分支 regression guard `fd3d32b`（新檔 `PlayerRoster.zh.test.tsx`，加入即綠，test-plan 已補列）；Stage 2 修正 `812f0f9`（test，regression guard：刪除對話框斷言含姓名、起始／結束色以預設值綁定欄位、只以型別匯入的檢查改以路徑樣式比對並涵蓋別名與動態 `import()`、性別摘要改 `startsWith`）、`b5a3b62`（fix：1.5、3.5、4.0、4.5、5.5+ 的英文說明措辭）。
> - 紅燈複驗：三個 RED commit 只含新測試檔；英文 it 因模組不存在或 `en.players.*` 缺 key 而紅。既有測試檔零修改。
> - Stage 1（sonnet）PASS with notes；Stage 2（opus）APPROVED with fixes，於 /tmp 副本做 30 餘項變異，修正後漏網項目全數轉紅。
> - 不做渲染斷言的分支：`players.form.errorColor`、`errorGender`、`errorInvalid` 沒有 UI 觸發路徑（色彩由 color input 保證格式、性別由 Select 限定列舉值、`errorInvalid` 為 default 分支），由 `ErrorKey` 型別與 tsc 守住 key 拼寫。
> - 已知限制（記錄不修）：英文測試的期望值取自 en.json，en.json 內兩個對稱值互換（`card.edit`／`card.delete`、`form.colorFrom`／`form.colorTo`）測不到；英文值正確性靠審查對照 design 文案表。中文側以字面量斷言，可抓到。
> - REFACTOR：skipped，元件改動限於取字串，無壞味道。

## 5. 收尾：namespace 登記、允許清單收窄、純呈現元件與 E2E（D 組）

Depends on: §3, §4

- [x] 5.1 RED（TDD）：改 `nextjs-pickball/i18n/client-namespaces.test.ts`（變動清單第 1 項）。
  - it 名稱改為「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」（Wave 3 裁定的名稱，逐字照抄）。
  - 期望值改為依序 7 項的 `toEqual`。L4 的 `client-namespaces-scoreboard.test.ts` 不動。
  - 單檔執行貼出紅燈：`matchmaker` 仍為兩項，屬斷言失敗。
- [x] 5.2 GREEN（TDD）：
  - `i18n/client-namespaces.ts` 的 `matchmaker` 依序追加五項，並更新該行上方註解。
  - `app/[locale]/matchmaker/layout.tsx` 第 14 行註解補上 `errors` 與新 namespace（L3 交接）。
  - 驗收：5.1 綠；`messages/messages.test.ts`、`i18n/pick-messages.test.ts` 綠；tsc exit 0。
  - commit：`test:`、`feat:`。
- [x] 5.3 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`，兩個 it 照 test-plan。單檔執行貼出紅燈：2 個逐檔項目（`page.tsx`、`players/page.tsx`）與 2 個目錄項目仍在、3 個永久逐檔項目不存在（兩支 hook 的逐檔項目已於 A 組移除，見 A 組紀錄）。
- [x] 5.4 GREEN（TDD）：分兩步，先收窄允許清單，再搬純呈現元件的字串。

  **第一步：改 `i18n/hardcoded-han-allowlist.ts`**
  - 刪除剩下 2 個 `removeIn: "i18n-matchmaker-play"` 項目（`page.tsx`、`players/page.tsx`；兩支 hook 的項目已於 A 組移除）。
  - `components/matchmaker/` 換成 design 列出的 L6 逐檔項目。
  - `lib/matchmaker/` 換成以下項目：
    - L6 的逐檔項目。
    - `round-storage.ts`、`storage.ts` 的 `removeIn: null` 項目。
    - `scoreboard-binding.ts`：`removeIn: null`，reason 逐字照 design（Wave 3 裁定）。
  - 改完後先單檔跑既有 `i18n/hardcodedHan.test.ts`，貼出轉紅輸出。列出的檔案應恰為以下六個，與此不符時停下回報：
    - `app/[locale]/matchmaker/page.tsx`
    - `players/page.tsx`
    - `EmptyStage`、`EmptyMatches`、`EmptyRoster`、`ResetRosterDialog`

  **第二步：搬字串**
  - `messages/*.json` 新增：
    - `matchStage.page`、`matchStage.emptyStage`、`matchStage.emptyMatches`。
    - `players.page`、`players.dialog`、`players.empty`、`players.reset`。
  - 改上述六檔；人數與損毀筆數用 ICU plural。
  - 這六檔屬純呈現，依 `nextjs-pickball/CLAUDE.md` 不強制單元 TDD，以 `hardcodedHan` 與 §5.5 的 E2E 驗收。

  **驗收與提交**
  - 5.3 綠、`hardcodedHan.test.ts` 綠（零修改）、`hardcoded-han-core.test.ts` 綠。
  - `page.test.tsx` 零修改且綠，中文空白狀態文案不變。
  - tsc exit 0。
  - commit：`test:` 5.3、`feat:` 5.4 各一。
- [x] 5.5 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，**只寫不跑**。
  - 七個 test 名稱逐字照 test-plan：
    - 「對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面」
    - 「英文對戰頁的標題、區段導覽與空白球場為英文」
    - 「英文對戰頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出」
    - 「英文對戰頁的本輪設定、場地卡與休息名單為英文」
    - 「英文參賽者頁的標題、人數、新增與重置對話框為英文」
    - 「英文參賽者頁的空名單狀態為英文」
    - 「英文參賽者頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出」
  - 寫法要求：
    - 種資料沿用 `core-errors.spec.ts` 的 `addInitScript` 寫法（key 取自 `lib/matchmaker/storage-keys.ts` 的值），球員姓名一律英文。
    - 期望值取自 `@/messages/en.json`，`CJK_PATTERN` 取自 `@/tests/cjk`。
    - 檔頭以註解寫明 HTML 樣本的選擇條件：不含引號、撇號、角括號與 `&`。
    - 不用 `waitForTimeout`。
  - 驗收：tsc exit 0；`playwright test --list tests/e2e/i18n/matchmaker-play.spec.ts` 只在 `i18n` project 列出 7 條。
  - commit：`test:`。
- [x] 5.6 E2E 驗收（合併前 gate）：改 `nextjs-pickball/tests/e2e/i18n/routing.spec.ts` 的 test「英文語系的實力分級表連結帶 /en 前綴」（變動清單第 6 項），**只寫不跑**。
  - 三處中文查詢改用 `en.json` 的值。
  - test 名稱、href 與 target 斷言不動。
  - 驗收：tsc exit 0；`--list` 數量與 1.1 基線相同。
  - commit：`test:`。

> **D 組紀錄（leader）**
> - commits：5.1 `0e3274f`、5.2 `c8da896`、5.3 `38f5a21`、5.4 `bae76ce`、5.5 `59effe8`、5.6 `913bf0f`；Stage 2 修正 `bc8bf11`（test：E2E 的 `createTranslator` 加 `onError` 遇錯即拋，人數斷言先確認 count 1 與 2 的渲染結果不同）、`f2e56f0`（refactor：匯入順序、E2E 多餘的 `removeItem` 與註解、layout 註解）。
> - apply 期追加（跨組回歸，見 design Open Questions 8）：X1 RED `ccfd067`（真紅：`expected null to be 'matchmaker'`、globals.css 不含新選擇器）、GREEN `8ccaf01`（`MatchmakerTabs` 的 nav 加 `data-section-nav="matchmaker"`，`app/globals.css` 列印隱藏改用它）。兩個新 it 加在本 change 新增的 `MatchmakerTabs.en.test.tsx`，測試檔數不變。
> - 紅燈：5.1 為 `toEqual` 斷言失敗（Received 只有 `["sync","errors"]`）；5.3 兩個 it 皆斷言失敗（18 筆涵蓋違規、2 個目錄項目）；5.4 第一步收窄後 `hardcodedHan` 列出的檔案恰為 tasks 所列六檔（27 行）。
> - Stage 1（sonnet）PASS；Stage 2（opus）APPROVED with fixes，於 /tmp 副本做 40 餘項變異（namespace、允許清單、六個呈現檔塞回中文、zh／en 值與 key 互換）。zh 27 個值與變更前字面量逐字相同。
> - 記錄不修：
>   - `players.page.droppedNotice` 英文 one／other 無渲染斷言（test-plan 未列、純呈現頁、中文版原本也無測試）；Stage 2 以 node 實測輸出正確。
>   - `I18nChangeId` 聯集保留 `"i18n-matchmaker-play"`，依 L3／L4 先例。
>   - 期望值取自 en.json 的固有限制：en 內對稱值互換（`reset.cancel`／`confirm`、`dialog.addTitle`／`editTitle`）測不到；元件端互換由 E2E 抓到。
>   - zh `emptyStage.noPlayersTitle` 等值只有否定斷言或中文 E2E 守住，單元測試改字不會紅；由 7.4 的中文值機械比對補位。
>   - `players` 多登記到其他範圍時單元測試抓不到（只驗 matchmaker 與「其他範圍不含 errors」），屬 7.4 閱讀紀錄範圍。
> - REFACTOR：`f2e56f0` 即為整理；其餘 skipped。

## 6. 文件（設定層，leader）

Depends on: §5

- [x] 6.1 設定層：`nextjs-pickball/CLAUDE.md` 的「多語系（i18n）」段新增以下內容，只追加，不重寫他棒段落：
  - ① 「client namespace」條目中 `matchmaker` 範圍的成員改為 7 項（`sync`、`errors` 與本棒五個）。matchmaker 區段五頁共用 layout provider；L6 追加 namespace 時以 MODIFIED 同步 Scenario「登記的範圍」與 `client-namespaces.test.ts` 的期望值，it 名稱不再改。
  - ② hooks 自組失敗的 `messageKey` 範式與 `lib/matchmaker/round-store-failure.ts` 的同名型別別名。
  - ③ `matchmakerLabels` 為對戰分配共用標籤，前端顯示隊名、對戰方式、組成、平手、性別一律從這裡取，不匯入 `labels.ts`。
  - ④ `data/guide/*.en.ts` 的命名（`skillLevelsEn`）與「快速帶入名稱以測試綁住」。
  - ⑤ 強度等兩位小數一律以字串傳給 ICU。
- [x] 6.2 驗收（指令）：逐條對照 design 的 Decision，確認文件與 design 一致；commit（`docs:`）。

## 7. 指令驗收（leader；7.6 由 coordinator）

Depends on: §6

- [x] 7.1 驗收（指令）：型別與 lint。
  - `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0。
  - 雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`：0 errors，warning 不多於 1.1 基線。
- [x] 7.2 驗收（指令）：雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`，三個 workspace 全綠。
  - 前端測試檔數＝1.1 基線＋13（apply 期 C 組追加中文分支 regression guard 檔 `PlayerRoster.zh`）。新增檔為：
    - `round-store-failure.keys`、`section-nav.keys`、`MatchmakerTabs.en`
    - `RoundControls.en`、`CourtCard.en`、`RestingPanel.en`、`RoundTimerBanner.en`
    - `skillLevels.en`、`PlayerForm.en`、`PlayerCard.en`、`PlayerList.en`、`PlayerRoster.zh`
    - `hardcoded-han-matchmaker`
  - 後端與核心檔數不變。
- [x] 7.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`。
  - 前端路由表 `/[locale]/matchmaker`（含 data、history、players、stats）兩語系仍為 ●，與 1.1 相同。
  - 後端 `wrangler deploy --dry-run` 成功。
- [x] 7.4 驗收（指令）：範圍檢查，以下每項都要符合。
  - `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔恰為 design 變動清單 7 項（第 7 項為第 1 輪 verify 授權追加），且 diff 內容與表相符（`tests/zh-text/section-nav.ts` 為新增檔）。
  - `git diff main --stat -- pnpm-lock.yaml '**/package.json' packages/` 無輸出。
  - `git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md` 無輸出。
  - `messages/en.json` 不含中日韓字元。
  - 允許清單相對 `main` 只減不增：以涵蓋範圍判定，且只新增 `round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 三個永久項目。
  - **zh 值逐字核對（機械）**：寫一個不 commit 的 python 腳本，取本棒五個 namespace 在 `messages/zh-TW.json` 的每個值：
    - 不含 `{`、`<` 的值：必須是 design 盤點表所列範圍檔，加上 `packages/pickball-core/src/matchmaker/labels.ts`（隊名、對戰方式、組成、平手、換人、計時標籤的來源），在 `git show main:<路徑>` 下串接文字的子字串（JSX 文字先依 React 的空白規則換成 DOM 文字再比對：同一段文字跨行時以一個空白相接，緊鄰元素或 `{…}` 的換行與縮排刪除）。
    - 含 ICU 參數或標籤的值（`controls.timerOption`、`insufficientPlayers`、`court.title`、`scoreGroup`、`swapTrigger*`、`scoreEntry.teamScore`、`resting.restCount`、`matchmakerLabels.playerSummary`、`players.page.count`、`droppedNotice`、`list.deleteConfirm`、`form.levelsHint`）：逐條以 `createTranslator` 渲染代表參數，與 `main` 上該處渲染結果並列，記入本 task 紀錄。
    - 未命中者列出 key 並停下回報。
  - **「登記的範圍」閱讀紀錄**：讀 `i18n/client-namespaces.ts`，記錄範圍總數為 4，`shell`、`login` 的成員與傳入位置（`app/site-document.tsx`、登入頁）與 Scenario「登記的範圍」相同。
> **7.1～7.4 紀錄（leader，2026-12-05，HEAD `9c4c2df`）**
> - 7.1：`pnpm -r exec tsc --noEmit` exit 0；`--filter ./hono-pickball typecheck`、`--filter ./packages/pickball-core typecheck` 各 exit 0。雙鎖 lint：0 errors／3 warnings（`useQuiz`、`useRosterStore`、`useScoreboardStore` 三個既有 warning，與基線相同）。
> - 7.2：雙鎖 `pnpm test` 全綠：前端 194 檔／1395 測試（基線 181／1358，＋13 檔恰為上列新增檔）、後端 29／240、核心 13／36（後端與核心不變）。
> - 7.3：確認無 dev server（:3005、:8787 無 listener）後清 `.next`，雙鎖 build exit 0。路由表與 1.1 相同：`/[locale]/matchmaker` 與 data、history、players、stats 兩語系皆 ●；後端 `wrangler deploy --dry-run` 成功（Total Upload 2440.66 KiB）。
> - 7.4 範圍檢查：
>   - 既有測試檔變動恰為 design 清單 6 項（`client-namespaces.test.ts`、`section-nav.test.ts`、`useRoundStore.test.tsx`、`useRemoteRoundStore.test.tsx`、`page.errors.test.tsx`、`routing.spec.ts`）；其餘 15 個為新增檔。
>   - 後續更新（coordinator，第 4 輪 verify 後）：第 1 輪 verify 追加變動清單第 7 項 `visual-export.spec.ts`（`fe4e850`），第 4 輪 verify 核對 diff 與表相符。
>   - `pnpm-lock.yaml`、`package.json`、`packages/` 無差異；`openspec/specs`、`openspec/schemas`、`docs`、runbook 無差異。
>   - `messages/en.json` 不含中日韓字元。
>   - 允許清單相對 `main`：刪除 6 項（兩個 page、兩支 hook、兩個目錄項目），新增 27 項全被 `main` 的目錄項目涵蓋（收窄），其中永久項目恰為 `round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 三個。
>   - zh 值機械核對：五個 namespace 不含 `{`、`<` 的 100 個值全部是 design 盤點範圍檔與核心 `labels.ts` 在 `main` 上（含 JSX 跨行兩種空白規則）的子字串，未命中 0。含 ICU 參數或標籤的 13 個值以 `createTranslator`（`onError` 拋錯）渲染全部分支，與 `main` 對應處逐一並列：
>     - `playerSummary` male／female／other → 「男 · 強度 3.25」「女 · 強度 3.00」「其他 · 強度 4.50」；main：`{GENDER_LABEL[gender]} · 強度 {rating.toFixed(2)}`（PlayerCard:52、PlayerTile:47）
>     - `timerOption` → 「1 分鐘」「10 分鐘」；main：`` `${option} 分鐘` ``（RoundControls:48）
>     - `insufficientPlayers` singles／doubles、available 0／1／3 → 「單打每場所需人數為 2 人，目前可出場人數為 0 人，請至名單頁調整暫停出場狀態或新增參賽者。」等；main：RoundControls:311-312（`{" "}` 接換行，DOM 為「為 0 人」）
>     - `court.title`／`scoreGroup` → 「第 2 場地」「第 2 場地比分」；main：CourtCard:239、315
>     - `swapTrigger`／`swapTriggerNoCandidate` → 「替 Amy 換人」「替 Amy 換人（無可換之人）」；main：CourtCard:184、193-194
>     - `scoreEntry.teamScore` teamA／teamB → 「第一隊比分」「第二隊比分」；main：`{teamALabel}比分`（ScoreEntry:61、73），隊名來自 `TEAM_LABELS`
>     - `resting.restCount` 0／1／3 → 「休息 0 次」等；main：RestingPanel:53
>     - `players.page.count` 0／1／2 → 「共 0 位參賽者」等；main：players/page.tsx:81
>     - `players.page.droppedNotice` 1／3 → 「有 1 筆資料損毀已略過，其餘參賽者資料不受影響。如遺失重要參賽者，請重新新增。」；main：players/page.tsx:96
>     - `list.deleteConfirm` → 「確定要刪除「Amy」嗎？此操作無法復原。」；main：PlayerList:57
>     - `form.levelsHint` → 「第一次不知道填多少？可參考[實力分級表(sr:（另開分頁）)]估個起點，之後會依比賽勝負自動調整」；main：PlayerForm:270-280（同一 `<Link>`＋`sr-only` 結構）
>     - 英文同時渲染全部分支，皆與 design 文案表相符（如 `insufficientPlayers` available=0 為「no players are」、1 為「only 1 player is」）。
>   - 「登記的範圍」閱讀紀錄：`i18n/client-namespaces.ts` 範圍總數 4；`shell`＝`navbar`、`account`、`localFallback`（`app/site-document.tsx:31` 傳）、`login`＝`account`、`login`（`app/[locale]/login/page.tsx:29` 傳）、`matchmaker` 七項（layout）、`scoreboard`＝`sync`、`scoreboard`、`recording`，與 delta Scenario「登記的範圍」逐項相同。

- [x] 7.5 驗收（指令）：收尾。
  - `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`：`i18n` project 為 1.1 基線＋7，其餘 project 不變。
  - `DO_NOT_TRACK=1 openspec validate i18n-matchmaker-play --strict` 通過。
  - 本檔勾選數與 `git log main..HEAD` 對得上。
  - Final Code Review（opus）結論記於本 task 後方。
  - commit 本檔（`chore:`）。

> **7.5 紀錄（leader，2026-12-05）**
> - `playwright test --list`：964 tests（基線 957）；`i18n` 39（基線 32＋7），chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 11，皆與基線相同。
> - `DO_NOT_TRACK=1 openspec validate i18n-matchmaker-play --strict` 通過。
> - 勾選與 commit 對照：§1～§7.5 共 34 項勾選（7.6 屬 coordinator）；`git log main..HEAD` 含本 chore commit 共 49 個。行為 task 2.1～5.6 各有對應 `test:`／`feat:` commit（見 A～D 組紀錄），另有 Stage 2 修正、apply 期追加（hardcodedHan 過期項目 `3b9f447`、列印隱藏 `ccfd067`／`8ccaf01`）與 leader 的 `docs` commit。
> - Final Code Review（opus）：**READY with notes**，無 critical。
>   - 實跑：test-plan Test-name 欄 68 個名稱、四份 delta 的 66 個驗收錨點全部逐字存在；五個 namespace 的中英值與 design 文案表逐字相同；產品程式碼與 CSS 已無以會翻譯的文字當選擇器之處。
>   - W1（記錄、不在本棒修）：主 spec `match-stage`「計時器顯示與時間到提示」仍寫時間到文案為 `labels.ts` 的 `ROUND_TIMER_EXPIRED_MESSAGE`，與本棒 ADDED「`RoundTimerBanner` SHALL NOT 匯入該常數」封存後並存；核心 `labels.ts` 的 JSDoc 仍寫元件為使用者，且 `SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 已無任何使用者。design 以「`labels.ts` 不改」為 Non-Goal，列為後續候選（可併入 Open Questions 2 的「刪 `reason`」候選）。
>   - 已處理：S1、S2 更新 `nextjs-pickball/CLAUDE.md`（補列仍匯入 `labels.ts` 的兩個 L6 lib 模組；選擇器規則改為「CSS 與產品程式碼不綁會翻譯的文字，英文 E2E 以 role 加翻譯檔值定位」）。
>   - 記錄不修：S3 `PlayerForm` 以 `players` 取 `form.*`（粒度與他檔不一致，功能無誤）；S4 `levelsHint` 先行詞（同 design Open Questions 7，待 coordinator）；S5 `describeRoundFailure` 在 `page.tsx` 內，L6 若有第二個使用者再抽到 `i18n/`；S6 既有 `visual-export.spec.ts:390-393` 未先確認 nav 存在即斷言 `toBeHidden()`（非本棒程式碼）。
>   - 後續更新（coordinator，第 4 輪 verify 後）：W1 已以 MODIFIED 處理（`48eb5e9`、`6f497c5`，見 design Open Questions 9）；S4 已結案（`d707d4f`，見 Open Questions 7）；S6 已修（`fe4e850`）。

### coordinator 段（合併前；verify 收斂後的最終 HEAD）

- [x] 7.6 E2E 驗收（合併前 gate）：coordinator 在**最終 HEAD** 依序執行以下兩步。verify 或 gate 期間只要改過程式碼，就要在新 HEAD 重跑兩者（runbook 教訓 13）。

  **① preview（workerd）curl 矩陣**
  - 啟動方式：
    - 後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball dev:api`（:8787）。
    - 前端 `opennextjs-cloudflare build && opennextjs-cloudflare preview --port 8790`。
  - 逐列實測，記錄狀態碼與檢查結果：

  | 路徑 | 期望 |
  |---|---|
  | `/matchmaker` | 200；`<html lang="zh-Hant">`；`<title>` 為 `zhTW.site.metaTitle`（本棒不新增頁面標題）；HTML 含「對戰分配區段導覽」 |
  | `/matchmaker/players` | 200；`lang="zh-Hant"`；`<title>` 同上 |
  | `/en/matchmaker` | 200；`<html lang="en">`；`<title>` 為 `en.site.metaTitle`；HTML 含 `en.matchmakerNav.ariaLabel`、`en.matchStage.page.description`、`en.roundStore.cloudNotReady` 的值 |
  | `/en/matchmaker/players` | 200；`lang="en"`；`<title>` 同上；HTML 含 `en.matchStage.page.description` 的值 |
  | `/en/matchmaker/history`、`/en/matchmaker/data`、`/en/matchmaker/stats` | 皆 200（同一 provider 擴大後未退化） |
  | `/`、`/en` | 200；HTML 不含 `en.matchStage.page.description` 的值 |
  | `/zh-TW/matchmaker` | 307 → `/matchmaker` |
  | `/en/matchmaker/xyz`、`/foo.txt` | 完整 404 |
  | `/api/health` | 200 |
  | 以上全部回應 | 無 `Set-Cookie` |

  **② 全瀏覽器 gate**：雙鎖跑全瀏覽器 gate（runbook「標準流程」5a）。
  - `i18n` project MUST 含 `matchmaker-play.spec.ts` 七條，以及修改後的 `routing.spec.ts`，全綠。
  - 其餘 project 與基線相同。

  結果記於本 task 後方。

> **7.6 紀錄（coordinator，2026-12-05，最終 HEAD `e414b03`）**
> - ① preview（workerd）：通用矩陣 25 列全部 OK（兩語系 lang／title 正確、無 `__next_error__`、無 `Set-Cookie`；`/zh-TW`、`/zh-TW/matchmaker` 307；未知路徑與 `/foo.txt` 完整 404；`/api/health` 200）。本棒補充：`/matchmaker/players` 200 `zh-Hant`；`/en/matchmaker/players`、`/en/matchmaker/history`、`/en/matchmaker/stats` 200 `en`；`/zh-TW/matchmaker` 的 Location 為 `/matchmaker`；`/en/matchmaker` 含 `matchmakerNav.ariaLabel`、`matchStage.page.description`、`roundStore.cloudNotReady` 的英文值，`/en/matchmaker/players` 含 `matchStage.page.description`，`/matchmaker` 含「對戰分配區段導覽」；`/`、`/en` 不含 `matchStage.page.description`。全部回應無 `Set-Cookie`。
> - ② 全瀏覽器 gate（`e414b03`）：i18n 39、chromium 173、firefox 160＋13 skipped、mobile-chrome 170＋3 skipped、user-data 49、recording 11、webkit 1／2、mobile-safari 1／2／3 全綠；webkit 3／3 首跑 1 失敗為既有 `tour.spec.ts:31` 計時偶發（runbook 後續候選），整份重跑 57 passed、該條隔離 `--repeat-each=5` 5 passed。
>   - 同 HEAD 的前一次 gate 12 段全部在 webServer 啟動逾時：Google 字型檔一時抓取失敗，Turbopack 把 `next/font/google` 解析錯誤（`Can't resolve '@vercel/turbopack-next/internal/font/google/font'`）寫進 `.next/dev` 快取，之後每段都沿用。清 `.next` 後 `main` 與本分支單獨起 dev 皆 200；gate 腳本改為先預熱確認首頁 200 且無解析錯誤再跑。
> - 同 HEAD：`tsc` 三段 exit 0；lint 0 errors／3 warnings；`pnpm test` 前端 194／1395、後端 29／240、核心 13／36。
