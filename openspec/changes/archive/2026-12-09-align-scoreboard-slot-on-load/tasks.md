# Tasks: align-scoreboard-slot-on-load

> **前提**：`align-setup-slot-with-round` 已合併封存（1.2 會核對）。
>
> **TDD 分層**（design D8）：標「真紅燈」的 it 寫完後先在 shell 執行並看到失敗（失敗原因須為行為不存在或行為差異，不是語法或 tsc 型別錯誤），記下失敗的 it 名稱與 failed／passed 數再 commit。標「regression guard」的 it 加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
>
> **每個 commit 都必須 tsc exit 0**（主 repo 的 Stop hook 會擋）。RED 與其 GREEN 須在同一次派工內連續完成。
>
> **實作期間不執行 E2E**（使用者指示）：只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`。E2E 由 coordinator 在合併前 gate 一次跑（7.6）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`。單檔或單目錄 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：proposal Impact 與 design「既有測試檔變動清單」。只改前端；不新增 `nextjs-pickball/hooks/` 下的檔案（design D7）；不改 `components/scoreboard/**`、`lib/scoreboard/**`；不新增或升級任何相依、無 migration、無新文案（`messages/*.json` 不改）、不改 `hono-pickball/**`、`packages/pickball-core/**`、`playwright.config.ts`、`openspec/specs/**`；禁止任何遠端 CF 操作、**不 push**。既有 it／test 的名稱與斷言一律不改。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/align-scoreboard-slot-on-load`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；確認 `/tmp/lock-fast.sh`、`/tmp/heavy-lock.sh` 存在（不存在則停下回報）；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、根目錄 tsc、核心與後端 `typecheck`、雙鎖前端 lint（errors／warnings）、`playwright test --list`（總數與各 project 數量）、`DO_NOT_TRACK=1 openspec validate --specs --strict`（ERROR／WARNING 數）；
  回填 environment.md Verification（含完整起點 SHA）並 commit（`chore:`）
- [x] 1.2 驗收（指令）：**前提與現況查證**——
  ① `DO_NOT_TRACK=1 openspec list --json` 不含 `align-setup-slot-with-round`，`openspec/changes/archive/2026-12-08-align-setup-slot-with-round/` 存在；
  ② 逐列核對 design「Context」表的位置與現況（特別是 `alignSetupSlot` 只讀 seed 的三個欄位、核心 reducer 的 `default: return state`、`useLocalScoreboardStore` 的 read／write effect、`trackedReducer` 對非 `HYDRATE` 一律標 `dirty`、`fetchRemoteRound` 的回應形狀）；
  ③ 以腳本比對本 change 三個 MODIFIED 區塊與主 spec 同名 Requirement（design D9 的預期差異行數）；不符時以最新主 spec 重新產生該區塊並只套用預期的修改，記錄後繼續；
  ④ 讀過 `nextjs-pickball/hooks/useScoreboardStore.test.tsx` 的三個雲端綁定 it（design「既有測試檔變動清單」所列）與 `useRemoteMatchSlotStore.test.tsx` 的佇列替身，確認接線後不需修改；讀過 `nextjs-pickball/tests/e2e/**` 中在計分板頁攔截、等待或計數 `/api/matchmaker/round`、`/api/matchmaker/slots` 的 test，確認計分板頁多一次回合 GET 不改變其斷言；有疑慮的列出檔名與 test 名稱；
  ⑤ `git grep -n "useReducer(scoreboardReducer\|trackedReducer" -- nextjs-pickball/hooks ':!*.test.*'` 的位置與 design 所述一致；
  ⑥ `DO_NOT_TRACK=1 openspec validate align-scoreboard-slot-on-load --strict` valid；ADDED 標題與主 spec 既有標題無逐字重複；四條 ADDED 本文 ≤ 500。
  任一項不符（③ 除外）：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）

## 2. 純函式：alignSlotWithRound 與 applySlotAction（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts` 新增 it「依目前回合對齊尚未開打的綁定槽」「回合為空、槽未綁定、場次不在回合中、已開打或設定相同時不對齊」「對齊動作只在需要對齊時改變狀態，其餘動作交給計分板 reducer」；`alignSlotWithRound`、`applySlotAction` 以 `import * as` 取用後轉型呼叫。
  執行該檔：**預期 3 failed**（TypeError：not a function），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`809c0cb3`；3 failed／40 passed，三個新 it 皆為 `TypeError: binding.alignSlotWithRound is not a function`（第三個為 `applySlotAction`）。leader 以 `git checkout 809c0cb3 -- <兩檔>` 實跑複驗同結果後還原；`git show 809c0cb3^:…/scoreboard-binding.ts` 無兩函式
- [x] 2.2 GREEN：依 design D2、D3，`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 新增並匯出 `alignSlotWithRound`、`SlotAction`、`applySlotAction`；把 2.1 的轉型呼叫改為直接匯入。
  驗收：該檔全綠、既有 it 數量不減；`lib/matchmaker/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`2bebe936`；該檔 43 passed（既有 40）、`lib/matchmaker/` 38 檔 466 passed；tsc exit 0；ESLint 0 errors
- [x] 2.3 REFACTOR：檢查 JSDoc 說明「為何以回合的兩項設定組出比對值交給 `alignSetupSlot`」「場次不在回合中為何不對齊」「不需對齊時為何回傳同一參考」；與 `alignSetupSlot` 的 JSDoc 無矛盾；無壞味道註記 skipped
  - 紀錄：skipped（三點已寫在 `alignSlotWithRound`、`SlotAction`、`applySlotAction` 的 JSDoc，與 `alignSetupSlot` 無矛盾）

## 3. 事件訂閱與雲端讀取器：slot-round-recheck（B 組）

Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的**骨架**（只有 `subscribePageRevisit` 與 `createRemoteRoundReader` 的型別與簽章：前者回傳空的取消函式，後者回傳空的 `read`／`dispose`；不加任何監聽、不發請求、不含分支）；新增 `slot-round-recheck.test.ts`，以 `vi.mock("@/lib/sync/round-api", …)` 替身化 `fetchRemoteRound`，寫入 it「頁面重新可見或取得焦點時通知重讀，隱藏或取消訂閱後不通知」「只在監看本機回合時回應回合 key 的 storage 事件」「雲端回合讀取同一時間只有一個在途請求」「雲端回合讀取成功才交出回合，失敗不交出，未授權時通知」「釋放後才到達的雲端回合讀取結果被忽略」。
  執行該檔：**預期 5 failed**（回呼或請求 0 次）。tsc exit 0；骨架 ESLint 0 errors。記錄後 commit（`test:`）
  - 紀錄：`8582d701`；5 failed／0 passed，五個 it 皆為 `expected "vi.fn()" to be called 1 times, but got 0 times`；骨架無 `addEventListener`、無分支（`git show 8582d701:…/slot-round-recheck.ts`）；骨架 ESLint 0 errors（4 個未使用參數 warning，GREEN 後消失）。leader 以 `git checkout 8582d701 -- <兩檔>` 實跑複驗同結果後還原
- [x] 3.2 GREEN：依 design D4、D5 實作兩個函式。
  驗收：該檔全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`fb9ea5b7`；該檔 5 passed、`lib/matchmaker/` 39 檔 471 passed；tsc exit 0；ESLint 0 errors／0 warnings（leader 複跑）
- [x] 3.3 REFACTOR：檢查監聽函式參考的一致性、結果對應是否可讀；註解說明「為何只在 `visible` 時通知」「為何以單一在途去重而非計時防抖」「讀取失敗為何不提示」；無壞味道註記 skipped
  - 紀錄：初次判定 skipped（三項註解已在 `fb9ea5b7` 寫入；監聽加入與移除使用同一組具名函式）。Stage 2 退回後：`36b916c5` 補 `rejected` 回應與請求次數斷言、afterEach 統一取消訂閱（補測，加入即綠，不影響 3.1 紅燈證據；leader 複驗該 commit 單獨狀態 tsc exit 0）；`e86cf343` refactor：try 只包住請求，處理函式的例外不再被吞掉

## 4. 雲端分槽 store 接受對齊動作（C 組）

Depends on: §2

- [x] 4.1 RED（真紅燈）：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx` 新增 it「對齊動作只在分槽改變時以目前 version 寫入」；對齊動作以 `as unknown as Action` 轉型後 dispatch（design D8）；既有 it 與佇列替身不改。
  執行該檔：**預期 1 failed**（現況 PUT 的資料仍為 11 分制），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`b6cddc85`；1 failed／14 passed，`expected 11 to be 15`（PUT body 的 `data.targetScore`）。leader 以 `git checkout b6cddc85 -- <兩檔>` 實跑複驗同結果；`b6cddc85^` 的 store 無 `applySlotAction`
- [x] 4.2 GREEN：依 design D3，`trackedReducer` 改用 `applySlotAction`，對齊未改變狀態時回傳原物件；dispatch 型別改為 `Dispatch<SlotAction>`；移除 4.1 的轉型。
  驗收：該檔全綠、既有 it 數量不減；`hooks/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`7e4f39f6`；該檔 15 passed（既有 14）、`hooks/` 26 檔 271 passed；tsc exit 0；ESLint 0 errors
- [x] 4.3 REFACTOR：檢查 `trackedReducer` 的 `dirty` 註解涵蓋「對齊未改變狀態不得觸發儲存」；無壞味道註記 skipped
  - 紀錄：skipped（註解已於 `7e4f39f6` 補上）

## 5. 選擇器與本機 store 接線（C 組）

Depends on: §3、§4

- [x] 5.1 RED：`nextjs-pickball/hooks/useScoreboardStore.test.tsx` 新增 it「本機綁定場次載入時依本機回合對齊尚未開打的槽並寫回分槽」（真紅燈）、「本機綁定場次在頁面重新可見、取得焦點或其他分頁改了回合時對齊」（真紅燈）、「已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽」（regression guard）、「雲端綁定場次載入後讀取雲端回合並以目前版本寫入對齊後的分槽，且不讀寫本機回合與分槽」（真紅燈）、「雲端回合讀取在途時開打則不覆寫已開打的分槽，之後也不再讀取回合」（真紅燈）、「雲端回合讀取失敗時計分板照常可用且不改變同步狀態」（真紅燈）；既有 it 與替身不改。
  執行該檔：**預期 5 failed**，其餘綠（含既有的三個雲端綁定 it）。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`e2be65d1`；5 failed／25 passed：本機兩個 it 為 `expected 11 to be 15`，雲端三個 it 為 `expected [] to have a length of 1`（分槽 PUT 或回合 GET 為 0 次）；regression guard 與既有 24 個 it（含三個雲端綁定 it）綠。leader 以 `git checkout e2be65d1 -- <三檔>` 實跑複驗同結果；`e2be65d1^` 的 `useScoreboardStore.ts` 無 `readRound`／`subscribePageRevisit`。`fac8d974`：leader 檢查發現「雲端回合讀取在途時開打…」斷言比分 0-1 與 spec 的 1-0 不符，改為我方先發球並得分、補「分槽 PUT 至少 1 次」斷言（斷言修正，非新紅燈）
- [x] 5.2 GREEN：依 design D3、D6，`useLocalScoreboardStore` 改用 `applySlotAction`；`useScoreboardStore` 以同檔不匯出的內部 hook 接上 `readRound`／`createRemoteRoundReader` 與 `subscribePageRevisit`。
  驗收：該檔全綠、既有 it 數量不減；`hooks/`、`lib/matchmaker/`、`components/scoreboard/` 全綠；`hooks/hooksInventory.test.ts` 綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`5b3872ea`；該檔 30 passed、`hooks/` 277、`lib/matchmaker/` 471、`components/scoreboard/` 56、`hooksInventory.test.ts` 2 皆綠；tsc exit 0；ESLint 0 errors（1 個既有 warning `_arg`）
- [x] 5.3 REFACTOR：檢查 effect 依賴與 design D6 一致、`state.status` 經 ref 讀取、Strict Mode 下取消訂閱與 `dispose` 成對；選擇器頂端註解補上「綁定且未開打時重讀本輪設定」；無壞味道註記 skipped
  - 紀錄：`e7a61822` refactor（選擇器頂端註解）；effect 依賴為 `[source, matchId, userId, isBound, dispatch]`、`status` 經 ref、cleanup 內取消訂閱與 `dispose` 成對

## 6. E2E 撰寫（D 組，不執行）

Depends on: §5

- [x] 6.1 RED（E2E 驗收，合併前 gate）：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` 新增 test「直接輸入網址開啟未開打的場次時採用本輪目前的設定」「計分板頁重新可見時採用另一處改過的本輪設定」「同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用」「已開打的場次在計分板頁重讀本輪設定後仍維持原設定與比分」；`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` 新增 test「登入時直接輸入網址開啟未開打的場次採用雲端本輪設定並寫回分槽」「登入時已開著的計分板頁重新可見後採用雲端本輪設定」。文案取自 `messages/*.json`；種子、登入狀態與等待同步的輔助函式比照同檔既有 test；第二分頁以同一 context 的 `newPage()` 開啟並在 test 結束前關閉；雲端 test 結束時的清理方式比照同檔。
  **不執行**，只跑 `playwright test --list`：總數為 1.1 的值 ＋22、檔數不變。tsc exit 0；改動檔 ESLint 0 errors。commit（`test:`）
  - 紀錄：`99ef2c38`；未執行（E2E 驗收，合併前 gate），未宣稱紅燈；`--list` 為 1144 tests in 53 files（1122＋22），`specs/` 四個 test 各 5 次、`user-data/` 兩個各 1 次；tsc exit 0；兩檔 ESLint 0 errors
- [x] 6.2 GREEN：不需實作（行為已由 §2～§5 提供）；註記 skipped
  - 紀錄：skipped

## 7. 驗收

Depends on: §6

- [x] 7.1 驗收（指令）：根目錄 tsc、核心與後端 `typecheck` 皆 exit 0；雙鎖前端 lint 的 errors／warnings 與 1.1 相同
  - 紀錄（HEAD `3851689d`）：`pnpm -r exec tsc --noEmit`、核心 `typecheck`、後端 `typecheck` 皆 exit 0；雙鎖 lint 0 errors／3 warnings（與 1.1 相同，皆既有 `_arg`）
- [x] 7.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端為 1.1 的 ＋1 檔／＋15 個 it、後端與核心與 1.1 完全相同
  - 紀錄：exit 0；前端 259 檔／1617（1.1 為 258／1602，＋1／＋15）、後端 29／244、核心 13／36（皆與 1.1 相同）
- [x] 7.3 驗收（指令）：`git diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact＋design「既有測試檔變動清單」；`git diff main --stat -- hono-pickball packages nextjs-pickball/messages nextjs-pickball/components/scoreboard nextjs-pickball/lib/scoreboard openspec/specs openspec/schemas docs pnpm-lock.yaml '**/package.json' nextjs-pickball/playwright.config.ts` 無輸出；test-plan「指令驗收」七項通過
  - 紀錄：第一個 stat 為 10 檔（Impact 的 4 個實作檔＋4 個單元測試檔〔含新檔 `slot-round-recheck.test.ts`〕＋2 個 E2E 檔），⊆ Impact＋變動清單；第二個 stat 無輸出。七項：① MODIFIED 比對 `match-stage` 1 行不同、`scoreboard`「對戰場次綁定與失效處理」2 行不同、「登入時獨立計分板以雲端為準」1 行不同＋1 行新增，ADDED 標題與主 spec 無重複；② 後端與核心無輸出；③ 翻譯檔與計分板元件無輸出；④ `hooks/` 無新增檔；⑤ `git grep` 只命中 `lib/scoreboard/storage.test.ts:211` 的既有註解「比照 lib/matchmaker/round-storage.test.ts…」（main 即有，非 import；計分板端無回合模組 import，判定通過，供 verify 參考）；⑥ delta 新增的 26 個驗收錨點（13 unit＋6 E2E＋A、B 組 7 個）以 `git grep -cF` 各為 1；⑦ `--list` 1144 tests in 53 files
- [x] 7.4 驗收（指令）：先停 dev server、清 `.next`，雙鎖前端 build 成功且路由表的 ●／ƒ 與 `main` 相同（`main` 以 APFS 複本 `cp -cR` 至 `/tmp/pickball-main` 對照，主資料夾不切分支）。build 後清 `.next`、刪除複本
  - 紀錄：無殘留 dev server（`lsof -i :3005 -i :8787` 無輸出）；第一次 build 因 Google Fonts（`noto_sans_tc`）下載失敗 540 個 Module not found 而 exit 1（網路暫時性，`curl fonts.googleapis.com` 為 200），清 `.next` 重跑 exit 0；`main`（`18460d6b`）的 APFS 複本 build exit 0；兩者路由表 17 行 `diff` 相同（`/[locale]/scoreboard` 等為 ƒ，其餘頁面 ●）。已清 `.next`、刪除 `/tmp/pickball-main`
- [x] 7.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate align-scoreboard-slot-on-load --strict` 通過；四條 ADDED Requirement 本文 ≤ 500；Stage 1、Stage 2 各組結論與 Final 結論記於本 task；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate align-scoreboard-slot-on-load --strict` valid（`cc84bebc` 修正後重跑）；四條 ADDED 本文 481／489／378／459；ADDED 標題與主 spec 無重複；三個 MODIFIED 與主 spec 差異為 1／2／1＋1 行（同 D9）
  - 審查結論：A 組 S1 APPROVED、S2 APPROVED（3 個 minor 未處理）；B 組 S1 APPROVED、S2 第一次 CHANGES_REQUESTED（補 `rejected` 情況、縮小 try 範圍、afterEach 清理，`36b916c5`、`e86cf343`）後 APPROVED；C 組 leader 先退回「在途開打」it 的比分 0-1（`fac8d974` 改為 1-0）後 S1 APPROVED、S2 APPROVED（2 個 minor 未處理）；D 組 S1 APPROVED、S2 APPROVED（3 個 minor 未處理）；Final 第一次 CHANGES_REQUESTED（delta MODIFIED「對戰場次綁定與失效處理」對齊集中位置敘述比實作窄，只改文件，`cc84bebc`）後複審 APPROVED。未處理 minor 與給 7.6／7.8 的事項見 design「apply 階段紀錄」
  - 勾選與 commit：§1～§6 與 7.1～7.5 共 21 項已勾（7.6～7.9 留給 coordinator），各項紀錄的 commit 皆在 `git log main..HEAD`
- [x] 7.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清殘留 process、清 `.next`、雙鎖、預熱後執行全瀏覽器 gate 全綠；特別確認 6.1 的六個 test、既有的 `scoreboard-binding.spec.ts` 與 `user-data` project（`round-sync.spec.ts`、`account-switch.spec.ts`、`scoreboard-sync.spec.ts`）通過。失敗不得自行判定為雜訊：隔離重跑 → 看負載 → 以 APFS 複本對照 `main`。數字記入本 task
  - 紀錄（`47481b1a`）：i18n 89／89、chromium 198／198、firefox 185 passed＋13 skipped、mobile-chrome 195 passed＋3 skipped、user-data 53／53、recording 12／12、webkit 四片 185 passed＋13 skipped、mobile-safari 四片 185 passed＋13 skipped，皆 0 failed（合計 1144，與 `--list` 相同）；metadata 與 guide／tour console 檢查通過
  - i18n 第二輪 18 failed／71 passed：英文 `/en/matchmaker/{players,history,stats,data}` 回 404（標題 Page Not Found）與逾時，同一 HEAD 第一輪 i18n 89／89 全過，本 change 未改這些頁面。預熱後隔離重跑 i18n project 88 passed＋1 逾時（`matchmaker-data.spec.ts:206`），該檔單獨 `--repeat-each=3` 18／18 全綠，判定為 dev server 編譯路由的環境因素，非迴歸
  - 6.1 六個 test：本機四個於 chromium、firefox、mobile-chrome、webkit、mobile-safari 各 5／5 通過（含「同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用」在 webkit 與 mobile-safari 通過）；登入兩個於 user-data 通過。`scoreboard-binding.spec.ts`、`round-sync.spec.ts`、`account-switch.spec.ts`、`scoreboard-sync.spec.ts` 全數 0 failed
- [x] 7.7 preview（coordinator）：最終 HEAD 清 `.next` 後以 workerd preview 檢查 `/matchmaker`、`/scoreboard` 為 200；訪客走查：產生一輪、進第一場計分板後返回、改目標分數與計分方式，再以①直接輸入網址②另開分頁停在計分板後於原分頁改設定，兩者的設定列皆為新設定；並以桌機瀏覽器的上一頁回到計分板確認同樣對齊（design Risks 的 bfcache 項）。結果記入本 task
  - 紀錄（`47481b1a`，埠 8796）：OpenNext build 前三次因 Google 字型下載逾時（`fonts.gstatic.com` Connection timed out、`next/font/google queries have exactly one entry`）失敗，第四次成功；7 條路徑皆 200。訪客走查：連結進入「本輪 11 分制」→ 返回改 15 分、落地得分 → ①直接輸入網址「本輪落地 15 分制」→ ②另開分頁停在計分板，原分頁改 21 分、發球得分，另一分頁即時顯示「本輪 21 分制」→ ③上一頁回對戰頁改 11 分、落地得分後下一頁回計分板「本輪落地 11 分制」，再一次改 15 分、發球得分後下一頁「本輪 15 分制」；console error 0
- [x] 7.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：第 1 輪 0 critical／1 warning／6 suggestion，全部處理（W1、S4、S5 由 coordinator `94602609`；S1 真紅燈＋實作、S2、S3、S6 由 leader；註解用詞 `95f799f8`）；第 2 輪 0／0／6，全部處理（文件與紀錄 `47481b1a`、E2E 文案改取翻譯檔 `30b4023a`）。第 2 輪無 critical 與 warning，收斂不再跑第 3 輪；第 2 輪唯一的程式改動為 E2E 文案，已由 7.6 gate 實際執行通過
- [x] 7.9 合併封存（coordinator）：合併後複驗 tsc 與單元測試；archive；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於封存前（design D9）；`match-stage`、`scoreboard` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；proposal「已知限制」（含常亮裝置需由主持人提醒重新整理）告知使用者
  - 紀錄：合併 `3800a02e`；合併後複驗 tsc 三段 exit 0、lint 0 errors／3 warnings、單元測試前端 259／1620、後端 29／244、核心 13／36 全綠、build 成功。封存後 `openspec validate --specs --strict` 0 ERROR、161 WARNING（與封存前相同）；`match-stage`、`scoreboard` 無重複標題；無新增翻譯用語

## 8. verify 第 1 輪修正（S1、S2、S3、S6）

Depends on: 7.8 第 1 輪（處置見 design「Verify 處置紀錄」）；W1、S4、S5 已由 coordinator 處理，不在本節

- [x] 8.1 RED（真紅燈，S1）：`nextjs-pickball/hooks/useScoreboardStore.test.tsx` 的「useScoreboardStore 對齊本輪設定」describe 新增 it「本機對齊前重讀分槽，分槽已開打或已移除時不對齊也不寫回」（delta「本機對齊前分槽已在其他分頁開打或移除時不對齊」）。
  執行該檔：**預期 1 failed**（現況會對齊為 15 並把槽寫回 `setup`），其餘綠。tsc exit 0。記錄後 commit（`test:`）
  - 紀錄：`4b9d5b9c`；1 failed／30 passed，`AssertionError: expected 15 to be 11`（第一段事件後 state 的 `targetScore`）。leader 以 `git checkout 4b9d5b9c -- <兩檔>` 實跑複驗同結果後還原；`git show 4b9d5b9c^:nextjs-pickball/hooks/useScoreboardStore.ts` 無 `readMatchSlot`；該 commit tsc exit 0
- [x] 8.2 GREEN（S1）：依 design D10，`nextjs-pickball/hooks/useScoreboardStore.ts` 本機 `check` 在讀回合前重讀該場分槽，分槽不存在或 `status !== "setup"` 時不 dispatch。
  驗收：該檔全綠、既有 it 數量不減；`hooks/`、`lib/matchmaker/` 全綠；tsc exit 0；改動檔 ESLint 0 errors。commit（`feat:`）
  - 紀錄：`56634f32`；以 `lib/scoreboard/match-slots.ts` 的 `readMatchSlot` 重讀（與 mount 時 `readScoreboard` 同一條讀取路徑）；該檔 31 passed、`hooks/` 26 檔 278、`lib/matchmaker/` 39 檔 471；tsc exit 0；ESLint 0 errors（1 個既有 `_arg` warning）
- [x] 8.3 REFACTOR（S1）：檢查註解說明「為何對齊前要重讀分槽」；無壞味道註記 skipped
  - 紀錄：skipped（為何重讀分槽的註解已於 `56634f32` 寫入）。Stage 2 Minor：註解「分頁凍結或背景期間可能漏收事件」可更精準為「本 hook 不監聽分槽的 storage 事件」，coordinator 已於 `95f799f8` 修正註解用詞
- [x] 8.4 regression guard（S6）：同一 describe 新增 it「regression guard：雲端綁定場次的回合 GET 回 401 時呼叫 session.refresh」「regression guard：換帳號後前一帳號在途的雲端回合讀取不套用」，加入即綠、照實標註。tsc exit 0。commit（`test:`）
  - 紀錄：`295edf40`；regression guard，加入即綠：該檔 33 passed／0 failed（31＋2），未製造紅燈；401 的 it 先確認回合 GET 已發出再斷言 `refresh` 1 次、分槽無 PUT；換帳號的 it 確認 user-a 回合 GET 在換帳號前發出、user-b 世代 bound 後才完成，state 仍 11 `sideOut`、無 15 的分槽 PUT。Stage 2 以閱讀推論兩者對「未接 refresh」「未 dispose」皆有鑑別力；tsc exit 0
- [x] 8.5 E2E 調整（S2，E2E 驗收（合併前 gate），不執行）：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`「登入時已開著的計分板頁重新可見後採用雲端本輪設定」在 dispatch `visibilitychange` 前建立等待對齊 PUT（version 非 0 且 ok）的 `waitForResponse`，dispatch 後 await，再斷言 synced；test 名稱不變。commit（`test:`）
  - 紀錄：`a4a7cd90`；`pageB.waitForResponse`（`isSlotPut && ok && version !== 0`）在 dispatch 前建立、之後 await，再斷言 15 分制與 synced；未執行（E2E 驗收，合併前 gate）
- [x] 8.6 E2E 調整（S3，E2E 驗收（合併前 gate），不執行）：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`「計分板頁重新可見時採用另一處改過的本輪設定」的「仍為舊設定」斷言補分槽仍為 11 分制的確認，或註明為前提確認；test 名稱不變。commit（`test:`）
  - 紀錄：`c3947363`；選「補斷言」：`readMatchSlot` 確認分槽仍為 `targetScore` 11、`setup`、`scoringMode` 非 `rally`（型別上 `scoringMode` 為選填，未寫死 `sideOut`）；理由：畫面斷言立即成立，補持久化確認才能把之後的 15 歸因於重新可見的對齊；未執行（E2E 驗收，合併前 gate）
- [x] 8.7 驗收（指令）：`DO_NOT_TRACK=1 openspec validate align-scoreboard-slot-on-load --strict` valid；ADDED 標題與主 spec 無重複；ADDED「本機綁定場次的計分板頁對齊本輪設定」本文 ≤ 500；`useScoreboardStore.test.tsx` 全綠（＋3 個 it，前端預期 259 檔／1620）；tsc 三段 exit 0；改動檔 ESLint 0 errors；`playwright test --list` 仍為 1144 tests in 53 files
  - 紀錄：validate valid；ADDED 標題與主 spec、delta 內皆無重複；該 Requirement 本文 491；`useScoreboardStore.test.tsx` 33 passed；根目錄 tsc、後端與核心 `typecheck` exit 0；四個改動檔 ESLint 0 errors／1 warning（既有 `_arg`）；`--list` 1144 tests in 53 files。全套 vitest 由 coordinator 跑（預期前端 259 檔／1620）
  - 審查結論：S1 Stage 1 APPROVED、Stage 2 APPROVED（Minor 3：註解用詞已由 coordinator 於 `95f799f8` 修正；移除後斷言可改用 `readMatchSlot`、check 到 write effect 間約一個 frame 的跨分頁空檔屬 localStorage 既有通性，兩項未處理）；S6／S2／S3 Stage 1 三項 APPROVED、Stage 2 三項 APPROVED（Minor 1：S3 的 `scoringMode` 斷言比 `toMatchObject` 寬，型別為選填，可接受）
