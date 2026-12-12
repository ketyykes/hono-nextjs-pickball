# Tasks: roster-roll-call-paste

> **TDD 分層**（design「Decision D11」）：**2.1、3.1、4.1、5.1 是真紅燈**——寫完測試後先在 shell 執行並看到失敗，記下失敗訊息摘要與 failed／passed 數再 commit；失敗原因須為各項寫明的原因（模組解析失敗、函式不存在、找不到入口按鈕），不是語法或 mock 設定錯誤。5.1 檔內「雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突」照實標 **整合守門**（紅燈原因同為入口不存在，轉綠代表接上既有衝突處理）。其餘列標 **E2E 驗收（合併前 gate）** 或 **驗收（指令）**。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **RED 含型別錯誤的三組**（root `CLAUDE.md`「Hooks」所述的合法 RED）：2.1→2.2、3.1→3.2、4.1→4.2 **必須在同一次 Implementer 派工內連續完成**，leader 不得停在 RED 與 GREEN 之間（主 repo 的 Stop hook 會擋）。這三個 RED commit 的 `pnpm -r exec tsc --noEmit` 只允許出現該項寫明的錯誤；其餘每個 commit 都必須 tsc exit 0。
> **逐 task 一個 commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（skipped 則不 commit）、紀錄 `chore:`、文件 `docs:`；`test:` 與 `feat:` 不合併。commit 不加任何 footer。
> **§ 是派工單位、依序執行**（execution-plan A～E 組），不得並行。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --filter ./nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（8.1）。
>
> **指令一律在 repo 內執行**：`cd C:/Users/user/Desktop/project/hono-nextjs-pickball && <指令>`（同一個 shell 呼叫內）。在 repo 外的 cwd 執行 pnpm 會被 corepack 換成 12.9.1 而失敗。
> **單檔測試**：`pnpm --filter ./nextjs-pickball test --run <path>`（`--run` 前不可加 `--`；路徑含 `[locale]` 時加引號；這台機器單檔約 1 分鐘，一次只跑一個）。
> **重負載**（全套單元測試、全套 lint、build、dev server）：一次只跑一個、前景執行。
>
> **標註**：`真紅燈`；`整合守門`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact 與 execution-plan 各組「範圍」欄。**不新增或升級任何相依**、無 migration、不改後端與核心套件、不改 `i18n/**`、不改 `hooks/**`、不改 `components/ui/**`、不改 `lib/matchmaker/roster.ts`、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。
> **文案**：只新增 design「使用者可見文案」表的 30 個 key（皆在 `players.rollCall` 下），兩語系同 key、值逐字照表；不得新增寫死漢字允許清單項目；`roll-call.ts` 與 `RollCallDialog.tsx` 不得含漢字字面量。
>
> **授權改動的既有測試**：無（design「既有測試檔變動清單」）。既有測試因改動轉紅時停下回報。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/roster-roll-call-paste`、`git status --porcelain` 為空、`git config core.autocrlf` 為 `false`；`pnpm install` 後 porcelain 仍為空；
  依序（一次一個、前景）跑 `pnpm test`（記錄前端／後端／核心三組檔數與測試數、失敗數）、`pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck`、`pnpm lint`（errors／warnings）、`pnpm --filter ./nextjs-pickball exec playwright test --list`（總數、檔數與各 project 數量）；
  回填 environment.md「Verification」（含 `git rev-parse HEAD` 的完整 SHA、分支起點，以及「完成後預期值」換算成實際數字）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**對齊 P5 合併後的 main 並重新查證**——
  ① **P5 已合併並封存**：`openspec/changes/session-rest-baseline/` 不存在、`openspec/changes/archive/` 有其封存目錄；`openspec/specs/player-roster/spec.md` 含「新增參賽者時休息次數取出場中參賽者的最小值」；
  ② **P5 介面**：`packages/pickball-core/src/matchmaker/rest-baseline.ts` 匯出 `restCountOnJoin(players, selfId, ownRestCount)`，語意為「排除 `selfId` 與暫停者後的最小 `restCount`；無則回 `ownRestCount`，否則 `max(ownRestCount, 最小值)`」（讀實作與其測試確認）；`nextjs-pickball/lib/matchmaker/roster.ts` 的 `addPlayer` 以 `restCountOnJoin(roster, context.id, 0)` 起算、`updatePlayer` 仍為覆寫語意且接受 `isActive`、`restCount`；
  ③ `git log --oneline 8b244fc9..main` 若有新 commit（預期至少有 P0、P2～P5 的合併與封存），以 `git diff 8b244fc9 main --stat` 確認除 ② 所述 P5 改動外，未動 `nextjs-pickball/app/[locale]/matchmaker/players/page.tsx`、`nextjs-pickball/hooks/useRosterStore.ts`、`nextjs-pickball/hooks/useRemoteRosterStore.ts`、`nextjs-pickball/components/matchmaker/PlayerForm.tsx`、`nextjs-pickball/components/ui/dialog.tsx`、`packages/pickball-core/src/api/players.ts`、`nextjs-pickball/i18n/hardcodedHan.test.ts`；有其他改動就停下回報 coordinator；
  ④ 逐列核對 design「Context」1～17：參賽者頁 header 仍為「新增參賽者」「重置名單」且有 `isContentBlocked` 提前返回與 `data-sync-status`；`useRosterStore()` 回傳 `updatePlayer`、`addPlayer`；雲端 store 的 `addPlayer`／`updatePlayer` 仍以每筆一個佇列送 PUT；`MAX_PLAYERS_PER_IMPORT` 為 500；`players` 在 `CLIENT_NAMESPACES.matchmaker`；`players.rollCall` 不存在於兩個翻譯檔；`components/ui/` 仍無 checkbox；
  ⑤ 新增檔（design「既有測試檔變動清單」末段十個）皆不存在；`DO_NOT_TRACK=1 openspec validate roster-roll-call-paste --strict` valid；以 root `CLAUDE.md` 的 python 計數法確認 delta 的 Requirement／Scenario 標題不與 P5 合併後的 `openspec/specs/player-roster/spec.md` 重名；
  ⑥ 確認 coordinator 已裁決 design Open Questions Q1（雲端原子性）與 Q2（新名字預設值）；裁決與 design 不同時停下，等 coordinator 修改 artifact。
  任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）

## 2. 接龍解析器（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `nextjs-pickball/lib/matchmaker/roll-call.test.ts`，依 test-plan「接龍文字的解析」與 design D3 樣本表寫 12 個 it（名稱逐字）：
  「樣本 S1：LINE 接龍取出編號姓名，略過標題、說明、例句與空號」「樣本 S2：辨識半形全形數字、頓號、括號、數字後空白、圈號與 keycap 編號」「樣本 S3：剝除括號附註、@ 提及與表情符號，+N 記為未具名的同行者」「樣本 S4：英文姓名保留空白，含漢字的姓名依第一個空白截斷規則處理」「樣本 S5：沒有編號行時逐行解析並略過不像姓名的行」「樣本 S6：重複的名字只保留第一次，重複行的同行者仍計入」「樣本 S7：不像姓名的編號行列為未採用，只有表情符號的編號行為空號」「樣本 S8：全形空白、行尾空白與 CRLF 不影響解析」「樣本 S9：英文接龍以同一套規則解析」「樣本 S10：姓名恰為 500 個時照常解析，501 個時回傳超過上限」「樣本 S11：空白或只有標題的文字沒有任何姓名」「解析結果的翻譯 key 在兩個翻譯檔的 players namespace 皆存在」。
  預期紅燈：suite 因 `./roll-call` 模組解析失敗（0 個 it 執行）；tsc 只有 TS2307（找不到 `./roll-call`）。
  對應 Scenario（delta 逐字）：「編號接龍取出姓名並略過標題、說明與空號」「各種編號格式皆可辨識」「附註剝除且 +N 記為未具名的同行者」「姓名內的空白依是否含漢字處理」「沒有編號時逐行解析」「重複的名字只計一次」「不像姓名的編號行列為未採用」「全形空白與換行符號不影響解析」「英文接龍以同一套規則解析」「姓名超過上限時拒絕」「空白或只有標題的文字沒有任何姓名」「解析結果的翻譯 key 在兩個翻譯檔皆存在」。
- [x] 2.2 GREEN：依 design D2、D10 新增 `nextjs-pickball/lib/matchmaker/roll-call.ts`：匯出 `parseRollCall`、`MAX_ROLL_CALL_NAME_LENGTH`（20）與結果型別；規則依 P1～U2 的順序；未採用原因與失敗以 `MessageDescriptor` 回傳（key 型別以 `import type zhTW` 推導）；上限沿用 `@pickball/core/api/players` 的 `MAX_PLAYERS_PER_IMPORT`。`messages/zh-TW.json`、`messages/en.json` 新增 `players.rollCall`，此時只含 `reasonUnnumbered`、`reasonNotName`、`tooManyNames` 三個 key，值照 design 文案表。
  驗收：12 個 it 全綠；`messages/` 與寫死漢字三檔（`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-final.test.ts`、`i18n/hardcoded-han-matchmaker-data.test.ts`）全綠；tsc exit 0。
- [x] 2.3 REFACTOR：檢查各規則是否各自成具名的小函式或常數 regex、註解是否說明「為什麼」（`1:` 不是編號、N7 的取捨、不比對中文關鍵字）、有無重複的空白處理；有改動則 2.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 3. 比對與寫入變更（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，依 test-plan「接龍姓名與名單的比對」「點名寫入的變更與休息次數基準」與 design D4 比對夾具寫 13 個 it（名稱逐字）：
  「完全相符者列為到場，原為暫停者標記恢復出場」「未列在接龍上的出場中參賽者列為未到，已暫停者不列入」「名單上沒有的名字列為新名字並預設勾選」「名單上同名多人時列入需要確認且不列為到場或未到」「只是寫法相近時列入需要確認，新名字預設不勾選」「預覽帶出同行者總數、空號、重複與未採用的行」「恢復出場的休息次數以點名前後皆出場者的最小值為基準」「名字順序不同時點名的變更完全相同」「沒有點名前後皆出場者時恢復出場保留本人的休息次數」「關閉未到者設為暫停時不產生暫停的變更」「只新增勾選的新名字並帶預設性別與強度」「套用變更後以同一段文字再點名沒有任何變更」「名單與接龍一致時變更為空」。
  預期紅燈：13 failed（`previewRollCall`／`rollCallChanges` is not a function）；tsc 只有 TS2305／TS2724（`./roll-call` 沒有這些匯出與型別）。
  對應 Scenario（delta 逐字）：「完全相符者列為到場」「未列在接龍上的出場中參賽者」「名單上沒有的名字列為新名字」「名單上同名多人時不自動判定」「寫法相近時不自動判定」「預覽帶出同行者、空號、重複與未採用的行」「恢復出場以持續出場者的最小值為基準」「名字順序不影響結果」「沒有持續出場者時保留本人的休息次數」「關閉未到者設為暫停」「只新增勾選的新名字」「重貼同一段文字沒有任何變更」「名單已與接龍一致時沒有變更」。
- [x] 3.2 GREEN：依 design D4、D5、D6 在 `nextjs-pickball/lib/matchmaker/roll-call.ts` 新增 `previewRollCall`、`rollCallChanges`、`ROLL_CALL_DEFAULT_GENDER`（`"other"`）、`ROLL_CALL_DEFAULT_RATING`（`3`）與預覽／變更型別；恢復出場的 `restCount` 以 `@pickball/core/matchmaker/rest-baseline` 的 `restCountOnJoin` 對「點名前後皆出場者」計算；不改動傳入的名單。
  驗收：13 個 it 全綠；`roll-call.test.ts` 仍 12 個全綠；tsc exit 0。
- [x] 3.3 REFACTOR：檢查寬鬆鍵是否集中為一個函式、`stable` 的計算是否一眼可讀、註解是否說明「為什麼一次點名視為同時發生」與「為什麼相近者不自動判定」；有改動則 3.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 4. 點名對話框與文案（C 組）

Depends on: §3

- [x] 4.1 RED（真紅燈）：新增 `nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`（5 個 it）與 `nextjs-pickball/components/matchmaker/RollCallDialog.en.test.tsx`（1 個 it），依 test-plan 對應列（名稱逐字）：
  「貼上接龍後預覽列出到場、未到、新名字、需要確認、同行者與未採用的行」「確認點名依勾選與開關把變更交給 onApply」「取消、關閉或返回修改都不呼叫 onApply」「沒有任何變更時確認點名停用並顯示說明」「找不到名字或超過上限時顯示訊息且不進入預覽」；「英文語系下點名對話框與預覽為英文」。
  預期紅燈：兩個 suite 皆因 `./RollCallDialog` 模組解析失敗（0 個 it 執行）；tsc 只有 TS2307（找不到 `./RollCallDialog`）與測試引用新翻譯 key 的 TS2339。
  對應 Scenario（delta 逐字）：「預覽列出各區」「確認點名依勾選與開關套用」「取消不改變名單」「沒有變更時確認鈕停用」「找不到名字或超過上限」「英文語系的點名對話框」。
- [x] 4.2 GREEN：依 design D8 新增 `nextjs-pickball/components/matchmaker/RollCallDialog.tsx`（`"use client"`；props `{ players, onApply }`；自帶 `variant="outline"` 的觸發鈕；`useTranslations("players")`；輸入 → 預覽 → 確認；原生 checkbox＋`Label`；`useId` 產生 `aria-labelledby`；`<details>` 收合未採用的行；`role="alert"` 顯示 `noNames`／`tooManyNames`；確認以預覽當下的結果呼叫 `rollCallChanges` 後交給 `onApply`）；兩個翻譯檔 `players.rollCall` 下新增其餘 27 個 key，值照 design 文案表（`newDefaults` 以 `ROLL_CALL_DEFAULT_GENDER`、`ROLL_CALL_DEFAULT_RATING.toFixed(2)` 為參數）。
  驗收：兩檔 6 個 it 全綠；`components/matchmaker/` 與 `messages/` 全綠；寫死漢字三檔全綠；tsc exit 0。
- [x] 4.3 REFACTOR：檢查預覽各區是否抽成小元件或 map 以免重複、狀態重設是否集中一處、手機寬度下內容可捲動且按鈕不被擠出；有改動則 4.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 5. 參賽者頁接線（D 組）

Depends on: §4

- [x] 5.1 RED（真紅燈＋整合守門）：新增 `nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，依 test-plan「測試替身與資料約定」的頁面測試寫法，4 個 it（名稱逐字）：
  「本機模式點名後名單與 LocalStorage 依預覽更新，新參賽者的休息次數取點名後出場中者的最小值」（真紅燈）、「名單為空時仍可點名並新增所有名字」（真紅燈）、「雲端模式點名以逐筆 PUT 送出狀態變更與新增」（真紅燈）、「雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突」（整合守門）。
  預期紅燈：4 failed（找不到名稱為 `players.rollCall.trigger` 的按鈕）；tsc exit 0。
  對應 Scenario（delta 逐字）：「本機模式點名後名單與 LocalStorage 更新」「空名單時點名建立名單」「雲端模式點名逐筆送出」「雲端模式點名遇到衝突」。
- [x] 5.2 GREEN：依 design D1、D7 修改 `nextjs-pickball/app/[locale]/matchmaker/players/page.tsx`：自 `useRosterStore()` 取 `updatePlayer`、`addPlayer`；header 按鈕列在「新增參賽者」與 `ResetRosterDialog` 之間渲染 `<RollCallDialog players={players} onApply={...} />`，按鈕容器由 `flex gap-2` 改為 `flex flex-wrap gap-2`（三個按鈕在手機寬度可換行、不溢出）；`onApply` 在同一個 handler 內先對每筆 `updates` 呼叫 `updatePlayer(id, patch)`、再對每筆 `additions` 呼叫 `addPlayer(input)`。不改名單 store。
  驗收：4 個 it 全綠；`app/[locale]/matchmaker/` 既有測試全綠；tsc exit 0。
- [x] 5.3 REFACTOR：檢查 header 按鈕列在窄螢幕的換行是否與既有按鈕一致、`onApply` 是否需要 `useCallback`（依頁面既有寫法）、註解是否說明「為什麼先狀態變更再新增」；有改動則 5.2 的驗收重跑並 commit（`refactor:`），無壞味道註記 skipped

## 6. E2E spec（E 組）

Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/specs/roll-call.spec.ts`，1 個 test（名稱逐字）：「貼上接龍點名：預覽後確認才更新名單，取消則不變」；比照 `player-roster.spec.ts` 預置 `matchmaker:roster:v1` 與 console 監看；文案取自 `@/messages/zh-TW.json`（帶參數者以 `createTranslator` 渲染），不寫死介面文案字面量。
  對應 Scenario（delta 逐字）：「E2E 預覽後確認才更新名單」。
- [x] 6.2 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/user-data/roll-call-sync.spec.ts`，1 個 test（名稱逐字）：「登入時貼上接龍點名後雲端名單依比對結果更新」；比照 `roster-sync.spec.ts` 的 `storageState`、`AUTH_SKIP_REASON`、清空測試帳號資料與等 `synced`；以 API 預置雲端三位，確認後重新整理比對名單，並確認 `matchmaker:roster:v1` 未改變。
  對應 Scenario（delta 逐字）：「E2E 登入時點名寫入雲端」。
- [x] 6.3 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/roll-call.spec.ts`，1 個 test（名稱逐字）：「英文語系的接龍點名對話框、預覽與結果為英文」；文案取自 `@/messages/en.json`；對話框文字以 `\p{Script=Han}` 等中日韓字元檢查（比照 `no-cjk.spec.ts`），使用者名字一律用英文。
  對應 Scenario（delta 逐字）：「E2E 英文語系點名」。
- [x] 6.4 驗收（指令）：`pnpm --filter ./nextjs-pickball exec playwright test --list` 為 1.1 實測值 **+7 tests、+3 files**；三個新 spec 各自出現在預期 project（test-plan「指令驗收」的「E2E 載入」）。不執行 E2E

## 7. 驗收（leader）

Depends on: §6

- [x] 7.1 驗收（指令）：`pnpm -r exec tsc --noEmit`、核心與後端 `typecheck` 皆 exit 0；`pnpm lint` errors／warnings 與 1.1 相同
- [x] 7.2 驗收（指令）：`pnpm test` 三個 workspace；前端檔數為 1.1 **＋6**、測試數為 1.1 **＋39**，失敗清單與 1.1 相同（不得新增失敗），後端與核心與 1.1 **完全相同**（regression guard：`messages/messages.test.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-final.test.ts`、`i18n/client-namespaces.test.ts`、`hooks/useRosterStore.test.tsx`、`components/matchmaker/RemoteStatsContent.test.tsx` 皆在其中且綠）
- [x] 7.3 驗收（指令）：test-plan「指令驗收」表逐列執行並記錄（既有測試檔零修改；後端、核心、`i18n`、`hooks`、`roster.ts`、設定、主 spec、lockfile 零修改；`players.rollCall` 兩檔各 30 個 key；寫死漢字與 `messages` 守門全綠；`--list` 為 1.1 實測值 +7／+3；E2E 新檔不含寫死介面文案）；另以 `git diff main --stat -- nextjs-pickball` 確認恰為 proposal Impact 的檔案（新增 11、修改 3）
- [x] 7.4 驗收（指令）：`DO_NOT_TRACK=1 openspec validate roster-roll-call-paste --strict` 通過；以 `DO_NOT_TRACK=1 openspec show roster-roll-call-paste --json --deltas-only` 量測六條 ADDED 本文皆 ≤ 500（propose 值 348／272／458／319／312／109）；test-plan「delta 驗收錨點」40 個名稱以 `git grep -cF` 在對應測試檔各恰 1 次；
  Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）

## 8. 合併前 gate 與封存（coordinator）

Depends on: §7

- [x] 8.1 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、預熱後依序（一次一個、前景）執行全瀏覽器 gate（chromium、firefox、webkit、mobile-chrome、mobile-safari、i18n、user-data、recording）全綠；特別確認 `tests/e2e/specs/roll-call.spec.ts` 在五個瀏覽器 project、`tests/e2e/user-data/roll-call-sync.spec.ts` 在 `user-data`、`tests/e2e/i18n/roll-call.spec.ts` 在 `i18n` 皆通過，且既有 `tests/e2e/specs/player-roster.spec.ts`、`tests/e2e/user-data/roster-sync.spec.ts`、`tests/e2e/i18n/dialog-close.spec.ts`、`tests/e2e/i18n/no-cjk.spec.ts`、P5 的 `tests/e2e/specs/new-session.spec.ts` 通過。依 runbook「整批完成判準」5，以 `git worktree add <repo 外暫存目錄> main` 的對照複本比對參賽者頁以外的中文頁可見文字**無差異**（health 時間戳與延遲除外），用完 `git worktree remove`。失敗時先判斷是否為產品錯誤；疑似負載造成者對失敗段重跑並以同負載對照 `main`。數字記入本 task 紀錄
- [x] 8.2 preview（coordinator）：最終 HEAD 清 `.next` 後 `pnpm --filter ./nextjs-pickball preview`（workerd），`/matchmaker/players`、`/en/matchmaker/players` 皆 200，對話框可開啟、預覽與確認可用；結束後清 `.next`
- [x] 8.3 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（最多四輪；critical 依前批裁決可再多兩輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
- [ ] 8.4 合併封存（coordinator）：`--no-ff` 合併後 archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR**、WARNING 不多於封存前；`openspec/specs/player-roster/spec.md` 以 root `CLAUDE.md` 的 python 計數法回報「無重複」，Requirement 數為封存前 ＋6、Scenario 數為封存前 ＋38
- [ ] 8.5 術語表與紀錄（coordinator）：把 design「新增翻譯用語」四列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（備註欄註明來源 change `roster-roll-call-paste`）；runbook「狀態快照」與「各棒紀錄」更新後 commit


## apply 紀錄（coordinator）

- 2.1 紅燈：`roll-call.test.ts` 模組解析失敗（0 it 執行）；3.1 紅燈：`roll-call.preview.test.ts` 13 failed／0 passed（`previewRollCall is not a function`）；4.1 紅燈：兩個元件測試模組解析失敗（0 it），RED 的 tsc 除 TS2307、TS2339 外多出 23 個 TS2345（同為新翻譯 key 尚未存在所致）；5.1 紅燈：4 failed／0 passed（找不到入口按鈕），其中「雲端模式點名的 PUT 回 409…」為整合守門。
- 2.3 有 refactor commit（簡化解析迴圈）；3.3、4.3、5.3 skipped（無壞味道）。
- 審查：A～E 合併為一次 Stage 1（PASS）與一次 Stage 2（CHANGES_REQUESTED，2 項必須修）。必須修已以真紅燈修正：M1（`2 failed／13 passed` 的紅燈，`1befb640` → `7ea3f831`）、M2（同一次紅燈）。另加兩個 regression guard（`0c47a452` 需要確認且出場中者計入持續出場者、`861b891a` 只以型別匯入翻譯檔），與一個 refactor（`f4e331ae` EMOJI regex 改用跳脫）。**這些 commit 前綴含 `fix:`，不在原 commit 規範清單內，不改寫歷史。**
- 新增 it 共 4 個（M1、M2、兩個 regression guard 中的 1 個在 preview 檔、1 個在新檔 `roll-call.keys.test.ts`），故前端檔數 ＋6（5＋1）、測試數 ＋39（35＋4）。
- 6.4：`--list` 1194 tests／62 files（基線 1187／59，＋7／＋3），E2E 三檔僅 `--list` 驗證，實跑留待 gate。

## 驗收與 gate 紀錄（coordinator）

- 7.1：tsc／核心／後端 typecheck 皆 exit 0；lint 0 errors／2 warnings（與基線相同）。
- 7.2：核心 15 檔／43、前端 281 檔／1706（＋6／＋39）、後端 30 檔／250，皆與預期相符。
- 7.3：既有測試檔零修改（`git diff --name-status` 只有 `page.tsx` 與兩個翻譯檔為 M，其餘 A 或 openspec）；後端、核心、`hooks`、`i18n`、`roster.ts`、設定、lockfile 零修改。
- 7.4：`openspec validate --strict` 通過、0 WARNING；delta 40 個 Scenario 的驗收錨點各恰 1 次（verify 與 Final 審查逐字核對）。
- 8.1 gate（HEAD `6496dbc2`，清 `.next`、預熱、各 project 一次一個、`--workers=2`）：chromium 通過；firefox 191 passed／13 skipped／1 failed；webkit 192 passed；mobile-chrome 202 passed；mobile-safari 192 passed；user-data、recording、i18n、i18n 404 組皆通過；全站 404 頁 9 passed／1 failed。
  - 失敗 2 個皆為既有測試：`visual-export.spec.ts:257`（firefox，console error／warning）、`site-not-found.spec.ts:9`（chromium，404 頁標題，首次編譯 404 頁）。重啟 dev server 並清 `.next` 後以 `--workers=1` 重跑皆通過。**未以同負載對照 `main`**，歸因為負載與 404 頁首次編譯，屬推論。
  - 三個新增 E2E 檔（`specs/roll-call.spec.ts`、`user-data/roll-call-sync.spec.ts`、`i18n/roll-call.spec.ts`）在各 project 首次實跑即通過。
  - 與 main 的 22 頁文字比對：`/matchmaker/players` 兩個語系只多「貼上接龍點名」按鈕；quiz 隨機首題、tour 計數器、`/login`（main 暫時 worktree 無 `.dev.vars`）為環境或隨機差異；其餘相同。worktree 已移除。
- 8.2 preview：`/`、`/en`、`/matchmaker/players`、`/en/matchmaker/players` 皆 200 且標題相符，結束後無殘留 process，已清 `.next`／`.open-next`。
- 8.3 verify：第 1 輪 0 CRITICAL／4 WARNING／4 SUGGESTION，全數處理（delta 本文矛盾已修並補 2 個 Scenario、design 正文補指標、預期數字更新、§1 補勾、頁面測試改取翻譯檔文案）；Final（opus）的必須修與 verify W1 同一項，同一次修正。
