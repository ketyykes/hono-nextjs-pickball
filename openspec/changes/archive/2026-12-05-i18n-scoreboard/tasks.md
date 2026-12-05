# Tasks: i18n-scoreboard

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> - 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（可一次帶多個路徑）
>
> **實作期間不執行 E2E**（使用者 2026-12-05 指示）：E2E spec 照寫照 commit，leader 與所有 subagent 都不跑 `playwright test`，只做 tsc 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>` 載入檢查。
> 以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN，**不得宣稱看過紅燈**；執行由 coordinator 在合併前全瀏覽器 gate 一次跑。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **`.next` 清除**：本 change 不新增路由檔；每次 build 前先停本 repo 的 dev server（`lsof -i :3005 -i :8787`，只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`），再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；RED commit 對允許清單只刪除該任務列出的逐檔項目）。
> RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` MUST exit 0。
>
> **允許清單與真紅燈**（design D8）：§2 先把兩個目錄項目收窄為逐檔項目；之後每個翻譯任務的 RED **同時**刪掉該檔的逐檔項目（`i18n/hardcodedHan.test.ts`「原始碼中寫死的漢字都在允許清單內」轉紅並列出該檔）並寫英文測試；GREEN 搬完字串後兩者轉綠。RED 的單檔執行 MUST 同時帶 `i18n/hardcodedHan.test.ts`。
>
> **英文測試寫法**：`setTestLocale("en")`；期望值從 `@/messages/en.json` 取，不在測試裡另抄英文字面量（test-plan 寫出的英文字面量用來核對 en.json 的值，兩者 MUST 一致）；以既有 `tests/cjk.ts` 斷言容器 `textContent` 與相關 accessible name 不含中日韓字元。中文 regression guard 以字面量斷言（逐字照 test-plan）。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件、設定、翻譯檔；TDD 例外層，以指令驗收）；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。**不改** `lib/matchmaker/**`（唯一例外：3.6 把 `scoreboard-binding.ts` 的佔位常數改為匯入）、`app/[locale]/scoreboard/page.tsx`、`hooks/useLeaveConfirm.ts`、`lib/scoreboard/recording/{navigation-guard,session-store}.ts`、`lib/scoreboard/{storage,match-slots}.ts`、後端、核心套件。
> 中文值逐字不變：以 `git show main:<原檔>` 的字面量為準。英文值以 design「翻譯 key 與英文文案」表逐字為準。
>
> **授權改動的既有測試**：只有 design「既有測試檔變動清單」的 4 項（`captions.test.ts`、`useRecordingSession.test.tsx`、`support.test.ts` 各只改 import；`tests/e2e/recording/i18n-leave.spec.ts` 只改選取器取值）。**其他既有測試檔零修改，既有 it／test 的名稱一律不得修改**。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/i18n-scoreboard`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）：對齊 `main`（本棒以 L3 `core-error-codes` 合併封存後的 `main` 為底；若 Wave 3 其他棒已先合併，以其封存後的主 spec 為準）：
  ① 讀 `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」：本 change 的 MODIFIED **以當時主 spec 原文為底重貼**，只做三處增修（依 Wave 3 裁定，本棒為第一個合併者：本文改寫為只寫原則、不逐項列範圍；最前面加 Scenario「登記的範圍」並列出當時全部範圍，其中 `scoreboard` 為 `sync`、`scoreboard`、`recording`；最後加本棒兩個 Scenario）；以 python difflib 確認主 spec 原有每個 Scenario 逐字保留、無遺失，本文 ≤ 500 字（propose 時 415 字）。若主 spec 已被他棒改成同一結構（順序被打亂），改為只在「登記的範圍」追加／更新 `scoreboard` 範圍並回報 coordinator；
  ② 核對 `nextjs-pickball/i18n/client-namespaces.ts`（`scoreboard` 應為 `["sync"]`）、`messages/*.json`（`scoreboard` 只有 `metaTitle`、`metaDescription`；沒有 `recording`）、`i18n/hardcoded-han-allowlist.ts`（`components/scoreboard/`、`lib/scoreboard/` 兩個目錄項目 `removeIn: "i18n-scoreboard"`）、`i18n/message-descriptor.ts`（應不存在；若他棒已建立，改為沿用並更新 design D2）、`i18n/client-namespaces-scoreboard.test.ts`（應不存在）、`tests/zh-text/`（無 `captions.ts`、`recording-support.ts`）；與預期不符處先改 delta 與 design；
  ③ 以 `hardcodedHan` 同一套 AST 規則重算 design 盤點表的漢字行（`components/scoreboard/**`、`lib/scoreboard/**`、`lib/matchmaker/scoreboard-binding.ts`），行號漂移只更新表格、字面量必須相同；
  `DO_NOT_TRACK=1 openspec validate i18n-scoreboard --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions 末尾
- [x] 1.3 驗收（指令）：Context7 查證 next-intl 4.16.3（`resolve-library-id` → `query-docs`），結論記入 design.md「next-intl API 查證」：
  ① `useTranslations("recording.caption")` 這類以 `.` 串接的巢狀 namespace 在型別化 `AppConfig` 下的 key 推導；寫一個不 commit 的暫存 `.ts` 以 `tsc --noEmit` 確認 `t(descriptor.key, descriptor.params)` 在 `descriptor: MessageDescriptor<CaptionKey>` 時編譯通過；
  ② ICU `select` 分支內的 `#` 與 `{serverNumber}` 在 `select`（非 `plural`）下輸出字面 `#`；`{score, plural, one {# point} other {# points}}` 的輸出；
  ③ `{width}`、`{sizeMb}` 不帶格式時輸出 `1920`、`1234`（不分組，與現行 `${x}` 樣板相同；design D7）。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計

## 2. 翻譯檔、登記表與允許清單收窄（i18n）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/i18n/client-namespaces-scoreboard.test.ts`，it「scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace」（「其他範圍」以走訪 `CLIENT_NAMESPACES` 取得，不寫死範圍數；既有 `client-namespaces.test.ts` 零修改）；單檔執行貼出紅燈（目前為 `["sync"]`）
- [x] 2.2 GREEN（TDD＋設定層）：`i18n/client-namespaces.ts` 的 `scoreboard` 改為 `["sync", "scoreboard", "recording"]`，註解改為說明三者用途；`messages/zh-TW.json`、`messages/en.json` 依 design「翻譯 key 與英文文案」表一次加入 `scoreboard` 新 key 與 `recording` 全部 key（中文逐字照原始碼）；執行 design D12 第 1 層的中文來源機械核對（python，不 commit；在本 task 後方貼出「片段數／全部命中」），任一片段未命中先對照原始碼修正中文值；2.1 綠，`client-namespaces-scoreboard.test.ts`、`messages/messages.test.ts`、`i18n/client-namespaces.test.ts`、`i18n/pick-messages.test.ts`、`i18n/page-metadata.test.ts`、`app/[locale]/metadata.test.ts` 單檔綠；commit（`test:` 2.1、`feat:` 2.2 各一）
  > D12 第 1 層中文來源機械核對：含漢字片段 106 個／全部命中（直接逐字出現 101 個；另 5 個為 ICU 分支內由原始碼樣板拼成的片段，拆成原始碼內的多段後全部命中：`sideOut` 的「換我方發球」「換對方發球」、`servingDoubles` 的「發球 #」、`servingSingles` 的「發球 · 」，以及 `leave.descriptionRecording` ＝「離開後錄影會停止。」＋ `descriptionStopped`，與原始碼的 `KEEP_NOTICE` 樣板相同），未命中 0；2.1 綠，六個單檔測試 6 檔 15 條全綠
- [x] 2.3 設定層：`i18n/hardcoded-han-allowlist.ts` 把 `nextjs-pickball/components/scoreboard/` 與 `nextjs-pickball/lib/scoreboard/` 兩個目錄項目收窄為 14 個逐檔項目：design 盤點表 10 個元件檔與 `lib/scoreboard/recording/{captions,support}.ts` 為 `removeIn: "i18n-scoreboard"`（reason 沿用原英文理由）；`lib/scoreboard/{storage,match-slots}.ts` 為 `removeIn: null`、reason「Developer console warnings, not shown in the UI」；`i18n/hardcodedHan.test.ts` 單檔全綠（過期檢查確認 14 檔都還有漢字：**regression guard**）；commit（`refactor:`）

> **A 組紀錄（leader）**：Implementer（sonnet）`3b618c3`（2.1 RED：單檔 1 failed，`expected [ 'sync' ] to deeply equal [ 'sync', 'scoreboard', 'recording' ]`）、`493b4b5`（2.2）、`493c767`（2.3，regression guard）。
> Stage 1（sonnet）APPROVED：88 個 key 與 design 表中英逐字一致、中文以邊界比對零缺漏、RED 在 `git archive` 副本實跑為真紅。
> Stage 2（opus）APPROVED：獨立 mutation 13＋2 對照組；存活者皆屬後續組守備（select 分支名、ICU 語法、句尾標點由 C／D 組英文測試與中文 regression guard 接手；目錄項目加回與 `removeIn` 改值由 E 組 `hardcoded-han-scoreboard.test.ts` 接手）。D12 第 1 層子字串核對抓不到句尾少標點與需人工拆段的 key（`resetDialog.description`、`leave.descriptionRecording`），留給 Final 確認 C、D 組中文 guard 有涵蓋。REFACTOR：無壞味道，skipped。

## 3. 字幕、支援偵測與佔位名稱（scoreboard-recording、scoreboard）

Depends on: §2

- [x] 3.1 RED（TDD）：
  ① 新增 `nextjs-pickball/lib/scoreboard/recording/message-keys.test.ts`，it「字幕描述回傳 recording.caption 的 key 與語言中立的參數」（紅）與「錄影的字幕與支援偵測模組只以型別匯入翻譯檔且不匯入 next-intl」（AST 範本照 `lib/sync/sync-status.keys.test.ts`；實作前即綠：**regression guard**）；
  ② 新增 `nextjs-pickball/hooks/useRecordingSession.en.test.tsx`，it「英文語系開始錄影時字幕為英文」「錄影途中切換語系時字幕維持開始錄影時的語系」（假媒體替身照既有 `useRecordingSession.test.tsx`，可複製到新檔，不得改既有檔的替身）；
  ③ 允許清單刪除 `nextjs-pickball/lib/scoreboard/recording/captions.ts` 項目；
  單檔執行三檔（含 `i18n/hardcodedHan.test.ts`）貼出紅燈
  > 紅燈（3 檔 failed、4 個 it 失敗、5 個綠）：`hardcodedHan` 列出 `captions.ts:16,21,25,28,30` 未涵蓋；`message-keys.test.ts`「字幕描述回傳 recording.caption 的 key…」收到字串 `"我方 7 : 5 對方\n對方發球 #2 · 左場"` 而非描述陣列；`useRecordingSession.en.test.tsx` 兩個 it 的 SRT 含中日韓字元。AST 守門 it 實作前即綠（regression guard）。
- [x] 3.2 GREEN（TDD）：新增 `i18n/message-descriptor.ts`（design D2 的 `MessageDescriptor<K>`）；`lib/scoreboard/recording/captions.ts` 的 `describeScoreCaption` 改回傳兩個描述（`CaptionKey` 以 `import type zhTW` 推導），移除 `TEAM_LABEL` 與中文；`hooks/useRecordingSession.ts` 以 `useTranslations("recording.caption")` 翻譯並在 `start()` 鎖定當下的翻譯函式（design D2）；新增 `tests/zh-text/captions.ts`（同名 `describeScoreCaption(state): string`，值讀自 zh-TW.json）；既有 `captions.test.ts`、`useRecordingSession.test.tsx` **只改 import**（既有測試檔變動清單第 1、2 項）；3.1 全綠，`captions.test.ts`、`useRecordingSession.test.tsx`、`session-store.test.ts`、`network-free.test.ts` 單檔綠；commit（`test:` 3.1、`feat:` 3.2 各一）
- [x] 3.3 RED（TDD）：`message-keys.test.ts` 新增 it「每種不支援錄影的原因都對應 recording namespace 的 key」；允許清單刪除 `nextjs-pickball/lib/scoreboard/recording/support.ts` 項目；單檔執行（含 `i18n/hardcodedHan.test.ts`）貼出紅燈
  > 紅燈（2 檔 failed、2 個 it 失敗）：`hardcodedHan` 列出 `support.ts:19`、`support.ts:20` 未涵蓋；`message-keys.test.ts`「每種不支援錄影的原因都對應 recording namespace 的 key」`RECORDING_SUPPORT_MESSAGE_KEYS` 為 undefined（匯出尚不存在）。
- [x] 3.4 GREEN（TDD）：`support.ts` 以 `RECORDING_SUPPORT_MESSAGE_KEYS` 取代 `RECORDING_SUPPORT_MESSAGES`（design D3）；`components/scoreboard/recording/RecordingPanel.tsx` 只改不支援說明那一處為 `useTranslations("recording.support")`（其餘文案留給 §5）；新增 `tests/zh-text/recording-support.ts`；既有 `support.test.ts` **只改 import**（第 3 項）；3.3 綠，`support.test.ts`、`RecordingPanel.test.tsx` 單檔綠；commit（`test:`、`feat:`）
- [x] 3.5 RED（TDD）：新增 `nextjs-pickball/lib/scoreboard/missing-player.test.ts`，it「綁定 seed 中查無此人的球員名稱會被辨識為已離開名單的佔位值」（以 `@/lib/matchmaker/scoreboard-binding` 的 `buildMatchSlotSeed` 產生 seed；測試檔可跨目錄匯入，產品碼不可）；單檔執行貼出紅燈（模組不存在）
  > 紅燈：`Failed to resolve import "./missing-player" from "lib/scoreboard/missing-player.test.ts". Does the file exist?`（Failed Suites 1，0 test）。
- [x] 3.6 GREEN（TDD）：新增 `lib/scoreboard/missing-player.ts`（`MISSING_PLAYER_NAME`、`isMissingPlayerName`，design D4，註解說明這是儲存佔位值、顯示時翻譯）；`lib/matchmaker/scoreboard-binding.ts` 刪除自己的 `MISSING_PLAYER_NAME` 字面量、改從 `@/lib/scoreboard/missing-player` 匯入，並改寫檔頭該段註解（`TARGET_SCORE_LOCKED_REASON` 與 `isTargetScoreLocked` 不動，design D6）；允許清單新增 `nextjs-pickball/lib/scoreboard/missing-player.ts` 永久項目，reason「Persisted sentinel stored in LocalStorage and D1 match slots; translated at render time」；3.5 綠、`i18n/hardcodedHan.test.ts` 綠、`lib/matchmaker/scoreboard-binding.test.ts` 單檔綠（零修改）；commit（`test:`、`feat:`）

> **B 組紀錄（leader）**：Implementer（sonnet）`100e483`／`6960c63`（3.1／3.2）、`17575b0`／`893e0b3`（3.3／3.4）、`67a0099`／`4459a57`（3.5／3.6）；三個 RED 紅燈摘要見各 task 引言。
> Stage 1（sonnet）APPROVED：it 名稱逐字一致；3.1 RED 在 `git archive` 副本實跑為真紅（3 檔 failed、4 個 it）；既有測試三檔 diff 只有 import 行；`scoreboard-binding.ts` 只改佔位常數匯入與檔頭註解。
> Stage 2（opus）APPROVED：獨立 mutation 14 項＋對照組，13 項轉紅；**存活 1 項（已知、接受）**：`start()` 不更新 `translatorRef`（永遠用首次 render 的翻譯函式）——D2「下一段錄影改用當時語系」目前無測試；實務上換語系會重新掛載 `[locale]` 以下整棵樹，首次 render 的翻譯函式即開始錄影當下的語系，此路徑碰不到，記錄不補。可選建議（`missing-player.test.ts` 先斷言 `seed.teamPlayers` 非 null）留給 Final。REFACTOR：無壞味道，skipped。

## 4. 計分板元件（scoreboard）

Depends on: §2、§3

- [x] 4.1 RED（TDD）：新增 `components/scoreboard/TeamPanel.en.test.tsx`（it「英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕」「已離開名單的球員依語系顯示佔位文字」，及 regression guard「中文語系的隊伍面板與變更前逐字相同」）、`components/scoreboard/ServeIndicator.en.test.tsx`（it「英文語系的發球指示顯示發球員編號與英文場邊」，及 regression guard「中文語系的發球指示與變更前逐字相同」）；允許清單刪除 `TeamPanel.tsx`、`ServeIndicator.tsx` 兩項；單檔執行貼出紅燈（兩個英文 it 與佔位 it 紅、守門紅；中文 it 綠並標 regression guard）
  > 紅燈（單檔帶 hardcodedHan.test.ts）：TeamPanel.en 的 3 個英文 it（含為補 plural 單數分支新增的「英文語系的隊伍面板分數為 1 分時使用單數」）與 ServeIndicator.en 的英文 it 紅（仍顯示「Us · 11 分制」「Server #2 · 左場」「已離開名單」）；hardcodedHan「原始碼中寫死的漢字都在允許清單內」紅並列出 TeamPanel.tsx:91/95/126/129、ServeIndicator.tsx:17；兩個中文 it 綠，標 regression guard。
- [x] 4.2 GREEN（TDD）：`TeamPanel.tsx` 改用 `useTranslations("scoreboard")`（`panel.*`、`missingPlayer`；`label` prop 不變）、`ServeIndicator.tsx` 改用 `serve.withServer`／`serve.sideOnly`；不得新增寬度斷點字級 class；4.1 全綠，`TeamPanel.contract.test.ts` 綠；commit（`test:`、`feat:`）
- [x] 4.3 RED（TDD）：新增 `components/scoreboard/ScoreboardSetup.en.test.tsx`（it「英文語系的設定列控制項與綁定模式標示為英文」，regression guard「中文語系的設定列與變更前逐字相同」）；允許清單刪除 `ScoreboardSetup.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts）：「英文語系的設定列控制項與綁定模式標示為英文」紅（找不到 accessible name「Match format」的 combobox）；hardcodedHan 紅並列出 ScoreboardSetup.tsx:88/99/107/108/117/122/123/129/133/159/168；「中文語系的設定列與變更前逐字相同」綠，標 regression guard。
- [x] 4.4 GREEN（TDD）：`ScoreboardSetup.tsx` 改用 `scoreboard.setup.*` 與 `scoreboard.focus.*`；4.3 全綠；commit（`test:`、`feat:`）
- [x] 4.5 RED（TDD）：新增 `components/scoreboard/ActionBar.en.test.tsx`（it「英文語系的動作列與重置確認對話框為英文」，regression guard「中文語系的動作列與重置確認對話框與變更前逐字相同」）、`components/scoreboard/GameOverDialog.en.test.tsx`（it「英文語系的比賽結束對話框顯示英文勝方與動作」「英文語系錄影中的比賽結束對話框顯示英文錄影提示」，regression guard「中文語系的比賽結束對話框勝方文字與變更前逐字相同」）；允許清單刪除 `ActionBar.tsx`、`GameOverDialog.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts）：ActionBar.en「英文語系的動作列與重置確認對話框為英文」紅（找不到「Undo last point」）；GameOverDialog.en 兩個英文 it 紅（標題仍為「我方獲勝」、找不到錄影提示英文）；hardcodedHan 紅並列出 ActionBar.tsx 9 行與 GameOverDialog.tsx 6 行；兩個中文 it 綠，標 regression guard。
- [x] 4.6 GREEN（TDD）：`ActionBar.tsx`（`scoreboard.actions.*`、`scoreboard.resetDialog.*`、`recording.entry.*`）、`GameOverDialog.tsx`（`scoreboard.gameOver.*`、`recording.gameOver.*`）改用翻譯；4.5 全綠，既有 `GameOverDialog.test.tsx` 綠（零修改）；commit（`test:`、`feat:`）
- [x] 4.7 RED（TDD）：新增 `components/scoreboard/MatchBindingNotice.en.test.tsx`（it「英文語系的綁定失效說明與兩個出口為英文」，regression guard「中文語系的綁定失效說明與變更前逐字相同」）、`components/scoreboard/OrientationHint.en.test.tsx`（it「英文語系的轉向提示與關閉按鈕為英文」，regression guard「中文語系的轉向提示關閉按鈕與變更前逐字相同」）；允許清單刪除 `MatchBindingNotice.tsx`、`OrientationHint.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts）：MatchBindingNotice.en 與 OrientationHint.en 的英文 it 各紅（找不到英文標題；提示仍為「建議橫向使用，體驗更好」）；hardcodedHan 紅並列出 MatchBindingNotice.tsx:14/16/20/23 與 OrientationHint.tsx:53/55；兩個中文 it 綠，標 regression guard。
- [x] 4.8 GREEN（TDD）：兩檔改用 `scoreboard.bindingNotice.*`、`scoreboard.orientationHint.*`；4.7 全綠，既有 `OrientationHint.test.tsx` 綠；commit（`test:`、`feat:`）
- [x] 4.9 RED（TDD）：新增 `components/scoreboard/Scoreboard.en.test.tsx`，it「英文語系的 Side Out 與換發球員提示為英文」與 regression guard「中文語系的 Side Out 與換發球員提示與變更前逐字相同」（store 替身改為可變狀態以 rerender，替身寫法參考既有 `Scoreboard.test.tsx`，不得改既有檔）；允許清單刪除 `Scoreboard.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts）：「英文語系的 Side Out 與換發球員提示為英文」紅（兩隊面板標籤仍為中文，找不到「Us」）；hardcodedHan 紅並列出 Scoreboard.tsx:48/49/54/200/236/243；「中文語系的 Side Out 與換發球員提示與變更前逐字相同」綠，標 regression guard；既有 Scoreboard.test.tsx 綠。
- [x] 4.10 GREEN（TDD）：`Scoreboard.tsx` 的 `deriveRallyFeedback` 改回傳 `MessageDescriptor`（`feedback.sideOut` 以 `team` select、`feedback.serverSwitch` 帶 `serverNumber`），渲染時翻譯；兩個 `TeamPanel` 的 `label` 改為 `t("teams.us")`／`t("teams.them")`；專注模式退出鈕用 `focus.exit`；4.9 全綠，既有 `Scoreboard.test.tsx` 綠（零修改）；commit（`test:`、`feat:`）
  > Stage 2 退回 1 項並補強 a～d（b9e7ac7 style、918583f 與 cc57632 test，皆為 regression guard，實作原本已正確）：Scoreboard.en 以分數斷言兩隊標籤未對調；中文 Side Out guard 補「換我方發球」；ActionBar.en 補重置與錄影入口的可見文字（含字面量）；TeamPanel.en 補目標分數 15；JSX 縮排統一。mutation：兩個 label 對調、zh sideOut us 分支改字、en actions.reset 改字、TeamPanel 目標分數寫死 11，皆轉紅，還原後綠。

> **C 組紀錄（leader）**：Implementer（sonnet）五對 RED／GREEN（`68cddfe`／`cd856f1`、`c18b738`／`352454b`、`40e33a2`／`2fcbe23`、`20cb895`／`4006458`、`64dd016`／`48709eb`）＋補強 `65901d7`（中文發球指示四種場邊）。偏離（Stage 1 判定可接受）：`TeamPanel.en` 多一個 it「英文語系的隊伍面板分數為 1 分時使用單數」以渲染 plural `one` 分支；`GameOverDialog.en` 在 GREEN commit 內以 `data-slot="dialog-close"` 排除 shadcn `DialogContent` 寫死英文 sr-only「Close」叉叉鈕（RED 時該斷言為假綠，修改為加強）。
> Stage 1（sonnet）APPROVED：it 名稱逐字；4.9 RED 在副本實跑為真紅；30 個中文純文字值與原字面量逐字相同；既有測試零修改。
> Stage 2（opus）首輪 CHANGES_REQUESTED 1 項（`Scoreboard.en` 未確認標籤掛在哪一隊，兩面板 `label` 對調時全綠）→ 修正 `918583f`（以「Rally to Us, 2 points」「Rally to Them, 3 points」定位；並依 leader 指示補中文「換我方發球」、ActionBar 英文可見文字、TeamPanel 目標分數 15）、`cc57632`（可見「Reset」「Record」改字面量）、`b9e7ac7`（JSX 縮排，`GameOverDialog` 另把 `<span>` 包進括號，渲染等價）→ 複審 APPROVED（原存活 M13、X5、X6、X11、X12 皆轉紅）。**已知接受的存活**：中文值「既有空白加倍」類（Testing Library 預設合併連續空白；畫面與 accessible name 本就合併空白，搬移時已由 2.2 機械核對驗過）。版面風險（留給合併前 gate）：390 寬 `MatchBindingNotice` 兩個出口按鈕估約 370px，超出內容區；TeamPanel 名稱行 `uppercase tracking-[3px]` 在雙打綁定可能折行；綁定設定列「Round: play to 15」可能多折一行。REFACTOR：無壞味道，skipped。
> 第 2 輪 verify W1（regression guard，非 TDD 紅燈）：`6aa0714` 讓 `scoreLabel`／`winRallyLabel` 改由 `team` select 產生後，原以按鈕 accessible name 定位標籤的斷言抓不到 `teams.us`／`teams.them` 對調；`Scoreboard.en` 改為以所屬面板同時斷言名稱行與 aria-label（含 Them 分支）。mutation 驗證 guard 有效：暫時對調 `Scoreboard.tsx` 兩處 `label`，該 it 紅（名稱行 startsWith 斷言失敗），還原後綠；實作原本已正確。
> 第 3 輪 verify S1（regression guard，非 TDD 紅燈）：`TeamPanel.en` 的中文 it 追加 `team="them"`、`label="對方"` 渲染，斷言「對方贏這一球，當前 0 分」「對方目前 0 分」（`f748502`）。mutation 驗證：暫改 `zh-TW.json` 兩 key 的 `other {對方}` 為 `{對手}`，該 it 紅（找不到名稱「對方贏這一球，當前 0 分」的 button），還原後綠；實作原本已正確。

## 5. 錄影元件（scoreboard-recording）

Depends on: §2、§3

- [x] 5.1 RED（TDD）：新增 `components/scoreboard/recording/RecordingPanel.en.test.tsx`，it「英文語系的不支援說明與相機錯誤為英文」「英文語系的錄影中計時、提示與存檔畫面為英文」與 regression guard「中文語系的停止原因、相機錯誤與懸浮框提示與變更前逐字相同」（snapshot／actions 建構方式參考既有 `RecordingPanel.test.tsx`，不得改既有檔）；允許清單刪除 `RecordingPanel.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts；2 檔 failed、3 個 it 失敗、5 個綠）：「英文語系的不支援說明與相機錯誤為英文」找不到 name 為「Recording」的 region（仍為「錄影」）；「英文語系的錄影中計時、提示與存檔畫面為英文」找不到符合 `/^Recording \d{2}:\d{2} \/ \d{2}:\d{2}$/` 的計時（仍為「錄影中 18:05／20:00」）；hardcodedHan 紅並列出 RecordingPanel.tsx 32 行（74～373）；中文 it 綠，標 regression guard。
- [x] 5.2 GREEN（TDD）：`RecordingPanel.tsx` 的 `STOP_REASON_MESSAGES`、`CAMERA_ERROR_MESSAGES` 改為 key 對照（`recording.stopReason.*`、`recording.cameraError.*`），其餘文案改用 `recording.panel.*`、`quality.*`、`hints.*`、`result.*`、`discardDialog.*`；`formatClock` 不動；解析度與檔案大小參數皆不帶 `number` 格式（design D7）；5.1 全綠，既有 `RecordingPanel.test.tsx` 綠（零修改）；commit（`test:`、`feat:`）
- [x] 5.3 RED（TDD）：新增 `components/scoreboard/recording/LeaveConfirmDialog.en.test.tsx`，it「英文語系錄影中與已停止的離開確認各為完整英文句子」與 regression guard「中文語系的離開確認說明與變更前逐字相同」；允許清單刪除 `LeaveConfirmDialog.tsx`；單檔執行貼出紅燈
  > 紅燈（單檔帶 hardcodedHan.test.ts；2 檔 failed、2 個 it 失敗、5 個綠）：「英文語系錄影中與已停止的離開確認各為完整英文句子」找不到 name 為「Recording not saved」的 alertdialog（仍為「錄影尚未存檔」）；hardcodedHan 紅並列出 LeaveConfirmDialog.tsx:22/35/37/41/42；中文 it 綠，標 regression guard。
- [x] 5.4 GREEN（TDD）：`LeaveConfirmDialog.tsx` 移除 `KEEP_NOTICE` 串接，改用 `recording.leave.descriptionRecording`／`descriptionStopped`（design D7）；5.3 全綠；commit（`test:`、`feat:`）

> **D 組紀錄（leader）**：Implementer（sonnet）`feb5b61`／`f52140e`（5.1／5.2）、`8724bcd`／`d9b193e`（5.3／5.4）、補強 `6fe2f28`（英文計時上限改 10 分鐘並以字面量「Recording 08:05 / 10:00」斷言，讓 `{limit}` 寫死的等價變異轉紅）、`5b937bf`（`style:`，`RecordingPanel.tsx` 三處縮排，`git diff -w` 為空）。中文 guard 以不合併空白、不修剪的 normalizer 比對完整句子。
> Stage 1（sonnet）APPROVED：it 名稱逐字；5.1 RED 在副本實跑為真紅（3 failed）；`descriptionRecording`＝「離開後錄影會停止。」＋原 `KEEP_NOTICE`、`descriptionStopped`＝原 `KEEP_NOTICE` 經腳本驗證；接受偏離（`useTranslations("recording")` 搭配樣板字串 key，key 聯集仍受 tsc 檢查）。
> Stage 2（opus）APPROVED：獨立 mutation 約 30 項全部轉紅（含 tsc 對樣板 key 的檢查實測），存活三類皆接受：`discardDialog.confirm`／`result.discard` 等價變異；中文「既有空白加倍」（`limitWarning`、`stayInApp`、`summary`，同 C 組）；en `stopReason.limit` 改值（期望值讀 en.json，英文值由 Stage 1 對 design 表把關）。版面風險（留給合併前 gate）：橫向 `w-52` 錄影中標題列會折兩行、直向右欄降級說明與 stayInApp 會多折一行；**gate 量不到**：存檔畫面橫向的「Download captions (SRT)」為 `whitespace-nowrap` 按鈕，文字區約 168px，請 coordinator 在 gate 時手動看一次。REFACTOR：縮排已以 `5b937bf` 處理，其餘無壞味道。

## 6. 守門固定與 E2E（只寫不跑）

Depends on: §4、§5

- [x] 6.1 RED（regression guard）：新增 `nextjs-pickball/i18n/hardcoded-han-scoreboard.test.ts`，it「計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目」；§3～§5 已逐檔刪完，執行即綠，**誠實標註 regression guard**（固定收窄結果，防止日後改回目錄項目）；並跑 `i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts` 綠；commit（`test:`）
  > regression guard：新檔加入即綠（§3～§5 已逐檔刪完），非 TDD 紅燈；`i18n/hardcoded-han-scoreboard.test.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts` 共 3 檔 7 tests 全綠。
- [x] 6.2 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，六個 test，名稱逐字照 test-plan（「計分板與錄影的翻譯只序列化進計分板頁」「英文計分板的面板、設定列與對話框為英文且不含中日韓字元」「英文計分板與專注模式在四種 viewport 皆零捲動且核心按鈕完整可見」「英文計分板在 390x664 面板內容保留邊界餘量」「英文綁定模式含雙打球員姓名色塊時多 viewport 零捲動」「英文綁定失效畫面多 viewport 零捲動」）；綁定資料以 `addInitScript` 寫 `scoreboard:matches:v1`（沿用 `tests/e2e/specs/scoreboard-binding.spec.ts` 慣例）；SSR 檢查用 `request.get()`；期望文字取自 `@/messages/en.json`；不得用 `waitForTimeout`；只跑 tsc 與 `--list`
  > E2E 驗收（合併前 gate），未執行：tsc exit 0；`playwright test --list tests/e2e/i18n/scoreboard.spec.ts` 列出 6 條，皆為 `[i18n]` project。
  > 修正：頁面沒有 `main` landmark，中日韓檢查改為 body 內 header 以外的可見文字與按鈕 accessible name；錄影字幕 test 的計時等待改為 `Recording 00:0[1-9] /`，並已對照原始碼逐一核對三份 spec 的 locator。
- [x] 6.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts`，test「英文錄影懸浮框在直向與橫向皆完整可見、不遮住贏球鈕且文字不溢出」「英文錄影停止後下載的字幕檔為英文」（量測與下載寫法參考既有 `scoreboard-recording.spec.ts`）；只跑 tsc 與 `--list`
  > E2E 驗收（合併前 gate），未執行：tsc exit 0；`--list` 列出 2 條，皆為 `[recording]` project。
- [x] 6.4 E2E 驗收（合併前 gate）：既有 `nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts` 的中文選取器改為 `@/messages/en.json` 的值、`RECORDING_TIMER` 改為 `/Recording \d{2}:\d{2} \/ \d{2}:\d{2}/`（既有測試檔變動清單第 4 項；test 名稱、導向與 404 排除斷言不變）；只跑 tsc 與 `--list`；commit（`test:`，6.2～6.4 可合併為一個）
  > E2E 驗收（合併前 gate），未執行：tsc exit 0；`--list tests/e2e/recording/i18n-scoreboard-recording.spec.ts tests/e2e/recording/i18n-leave.spec.ts` 共 3 條（2 + 1），皆為 `[recording]` project。

> **E 組紀錄（leader）**：Implementer（sonnet）`f26d475`（6.1，regression guard，加入即綠）、`fe08db3`（6.2～6.4）。leader 審前退回 1 項：計分板頁沒有 `main` landmark（`Scoreboard.tsx` 根節點為 `div`），`page.locator("main")` 在 gate 必失敗 → leader 修正 delta spec 與 test-plan（`f15476a`，design Open Questions 第 9 項），Implementer 改為掃 `body` 內 `header` 以外的可見文字與按鈕名稱（`e69041c`）。
> Stage 1（sonnet）APPROVED：test 名稱逐字、test-plan 各列落實、locator 逐一對照原始碼皆對得上；`--list` 6 條（i18n）／3 條（recording）。
> Stage 2（opus）APPROVED：6.1 獨立 mutation 9 項全部轉紅（其中加回上層目錄 `nextjs-pickball/lib/`、`nextjs-pickball/components/` 只有新 guard 抓得到，既有過期檢查抓不到），對照組（重排順序）綠；E2E 靜態推演（綁定 seed 形狀、hydration 等待、strict mode、SSR 標記、錄影下載、CJK 掃描函式）皆成立。採納可選建議：CJK test 點擊後以 `getByLabel(/^Us: 1 point$/)` 確認得分真的計入（leader，`test:` commit）。**gate 風險**：英文四種 viewport＋專注模式首次量版面；懸浮框 `scrollWidth` 檢查為新增項目、直向右欄約 210px 可能踩線；錄影版面 test 8 輪迴圈在 30 秒逾時下偏緊（同既有中文版）。REFACTOR：無壞味道，skipped。

## 7. 文件（設定層，leader）

Depends on: §2～§6

- [x] 7.1 設定層：`nextjs-pickball/CLAUDE.md`「多語系（i18n）」段增補（不重寫 L1～L3 的段落）：`CLIENT_NAMESPACES.scoreboard` 的事實改為 `sync`、`scoreboard`、`recording`，並把 `scoreboard` 從「只在 server 用的 namespace」列舉中移除（它已成為 client namespace，`metaTitle`／`metaDescription` 隨之送到前端屬刻意接受）；帶參數的 key 以 `@/i18n/message-descriptor` 的 `MessageDescriptor<K>`（`{ key, params? }`，形狀見 design D2）回傳，把「第一個需要的棒在 … 建立」改寫為現況；需要「整段輸出固定語系」的情境（如 SRT）在開始時鎖定翻譯函式；儲存下來的文字以佔位值保存、顯示時翻譯（範例 `lib/scoreboard/missing-player.ts`）；開發者 `console.warn` 不翻譯、以逐檔永久項目登記
- [x] 7.2 驗收（指令）：文件與 design D1～D12 一致；commit（`docs:`）
  > 對照 design：D1（範圍成員）、D2（`MessageDescriptor` 形狀，`params` 值為字串或數字）、D7（數字參數不帶 `number`）、SRT 開始時鎖定翻譯函式、佔位值顯示時翻譯（`missing-player.ts`）、`console.warn` 以逐檔永久項目登記，皆與 `nextjs-pickball/CLAUDE.md`「多語系（i18n）」段一致；只增補，未重寫 L1～L3 段落。

## 8. 指令驗收（leader；8.6、8.7 由 coordinator）

Depends on: §2～§7

- [x] 8.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
  > 2026-12-05 HEAD `33f6980`：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0；雙鎖 lint 0 errors／3 warnings（＝基線）。
- [x] 8.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋15，後端、核心不變
  > 雙鎖 `pnpm test`：前端 181 檔／1358 測試（基線 166＋15）、後端 29／240、核心 13／36，全綠。
- [x] 8.3 驗收（指令）：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；前端路由表與 1.1 相同（`/[locale]/scoreboard` 維持 1.1 的標記，不得退化）；後端 `wrangler deploy --dry-run` 成功
  > 清 `.next` 後雙鎖 `pnpm build` exit 0：前端路由表與 1.1 逐列相同（`ƒ /_not-found`、`● /[locale]`、`ƒ /[locale]/health`、`● /[locale]/login`、`● /[locale]/matchmaker`＋data／history／players／stats、`● /[locale]/quiz`、`ƒ /[locale]/scoreboard`、`● /[locale]/tour`、`ƒ /api/[[...route]]`、`ƒ Proxy (Middleware)`）；後端 `wrangler deploy --dry-run` 成功（Total Upload 2440.66 KiB）。
- [x] 8.4 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 的既有檔只有 design「既有測試檔變動清單」4 項（前三項 diff 只有 import 行）；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md hono-pickball packages 'nextjs-pickball/app'` 無輸出；`git diff main --stat -- nextjs-pickball/lib/matchmaker` 只有 `scoreboard-binding.ts`，且 diff 只有佔位常數的匯入與註解；`messages/en.json` 不含中日韓字元；允許清單相對 `main` 只減不增（涵蓋範圍判定）；閱讀 `i18n/client-namespaces.ts`、`app/site-document.tsx`、`app/[locale]/scoreboard/page.tsx`，確認範圍與成員和 i18n delta Scenario「登記的範圍」一致（恰為 `shell`、`login`、`matchmaker`、`scoreboard` 四個範圍；若他棒已先合併則含其範圍），閱讀紀錄寫在本 task 後方
  > 既有測試檔相對 `main` 只有 4 項：`useRecordingSession.test.tsx`、`captions.test.ts`、`support.test.ts`（diff 皆只有 import 行）與 `tests/e2e/recording/i18n-leave.spec.ts`；新增單元測試檔 15 個、E2E 2 個、`tests/zh-text/` 2 個。`pnpm-lock.yaml`／`package.json`、`openspec/specs`、`openspec/schemas`、`docs`、runbook、`hono-pickball`、`packages`、`nextjs-pickball/app` 皆無 diff。`lib/matchmaker` 只有 `scoreboard-binding.ts`（佔位常數匯入＋註解）。`en.json` 無中日韓字元。允許清單：兩個 `removeIn: "i18n-scoreboard"` 目錄項目刪除，換成 `lib/scoreboard/` 內 3 個逐檔永久項目（範圍收窄、只減不增）。閱讀紀錄：`i18n/client-namespaces.ts` 恰為 `shell`（navbar、account、localFallback）、`login`（account、login）、`matchmaker`（sync、errors）、`scoreboard`（sync、scoreboard、recording）四個範圍；`app/site-document.tsx` 傳 `CLIENT_NAMESPACES.shell`、`app/[locale]/scoreboard/page.tsx` 以巢狀 provider 傳 `CLIENT_NAMESPACES.scoreboard`（另 login 頁、matchmaker layout 各傳自己的範圍），與 i18n delta Scenario「登記的範圍」一致。
- [x] 8.5 驗收（指令）：`playwright test --list tests/e2e/i18n/scoreboard.spec.ts` 列出 6 條、`--list tests/e2e/recording/i18n-scoreboard-recording.spec.ts tests/e2e/recording/i18n-leave.spec.ts` 列出 3 條；`DO_NOT_TRACK=1 openspec validate i18n-scoreboard --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；Final Code Review（opus）APPROVED；commit 本檔（`chore:`）
  > `--list`：`tests/e2e/i18n/scoreboard.spec.ts` 6 條（i18n）、`i18n-scoreboard-recording.spec.ts`＋`i18n-leave.spec.ts` 3 條（recording）；`openspec validate i18n-scoreboard --strict` 通過；勾選 1.1～8.5 共 37 項，與 `git log main..HEAD` 的 task commit 對得上（8.6、8.7 屬 coordinator 未勾）。Final Code Review（opus）APPROVED，無必修：39 個驗收錨點逐字存在、兩語系 key／ICU 參數一致、術語與術語表一致、中文值與 `main` 原字面量逐字相同、範圍外路徑零 diff、commit 無 footer。可選建議（留給後續棒）：① `start()` 鎖定翻譯函式那一行無測試守住（已知存活，見 3.2）；② `lib/matchmaker/{player-stats,export-scene}.ts` 與 `components/matchmaker/{LocalStatsContent,PlayerStatsTable}.tsx` 仍各自寫死「已離開名單」，L6 宜改為匯入 `MISSING_PLAYER_NAME`／`isMissingPlayerName`；③ `ServeIndicator.tsx` 用 hook 但未標 `"use client"`（目前只被 client 元件匯入，無害）。
- [x] 8.6 驗收（指令，coordinator）：在**最終 HEAD**（verify／gate 期間改過程式碼就在新 HEAD 重跑）跑 preview（workerd）curl 矩陣：後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball dev:api`（:8787）；前端 `opennextjs-cloudflare build && opennextjs-cloudflare preview --port 8790`。檢查：
  `/`、`/en`、`/scoreboard`、`/en/scoreboard`、`/matchmaker`、`/en/matchmaker`、`/tour`、`/en/tour`、`/quiz`、`/en/quiz`、`/login`、`/en/login` 皆 200 且 `<html lang>` 與 `<title>` 正確（`/en/scoreboard` 為 `en`／「Scoreboard | Pickleball Guide」）；
  `/en/scoreboard` 的 HTML 含 `en.scoreboard.resetDialog.description` 與 `en.recording.leave.title`、`/en` 不含；`/zh-TW/scoreboard` 307；未知路徑與 `/foo.txt` 為完整 404；`/api/health` 200；全部回應無 `Set-Cookie`
  - 結果（coordinator，最終 HEAD `588f40b`，2026-12-05）：通用 24 網址矩陣全 OK（`/en/scoreboard` 200／`lang="en"`／「Scoreboard | Pickleball Guide」，全部無 `Set-Cookie`、無 `__next_error__`）；補充 `/scoreboard` 200 zh-Hant、`/en/matchmaker` 200 en、`/zh-TW/scoreboard` 307；`/en/scoreboard` HTML 含 `resetDialog.description` 與 `recording.leave.title`，`/en` 皆不含。同 HEAD `pnpm test` 前端 181／1358、後端 29／240、核心 13／36 全綠，tsc／lint exit 0。
- [x] 8.7 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate（runbook「標準流程」5a）；`i18n` project 必須含 `scoreboard.spec.ts` 六條、`recording` project 必須含 `i18n-scoreboard-recording.spec.ts` 兩條與 `i18n-leave.spec.ts` 一條全綠；既有 `scoreboard*.spec.ts`、`scoreboard-recording.spec.ts` 全綠；英文溢出依 design D11 處理；結果記於本 task 後方
  - 結果（coordinator，HEAD `f3599b5`，其後只有文件 commit `588f40b`）：全瀏覽器 gate 12 段全綠——chromium 173、firefox 160（13 skipped）、mobile-chrome 170（3 skipped）、user-data 49、recording 11（含本棒 2＋`i18n-leave` 1）、i18n 32（含 `scoreboard.spec.ts` 6）、webkit 53／50／57、mobile-safari 53／50／57。D11 溢出備案未觸發。
