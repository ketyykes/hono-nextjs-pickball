# Tasks: i18n-acceptance-fixes

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
>
> **只改英文，中文逐字不變**：`messages/zh-TW.json`、`data/quiz/questions.ts` 零變動。英文值一律**逐字照 design「修正項目與定稿」**（含 `<strong>` 標籤與 ICU 結構），不得自行潤飾；只以精準字串替換修改，不得整檔重新格式化；key 名稱不變。
>
> **實作期間不執行 E2E**（使用者指示）：本 change 不新增、不修改 E2E；leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（3.5），標「E2E 驗收（合併前 gate）」，**不得宣稱看過紅燈**。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同）。
> 新測試只以值匯入既有模組，RED 不是型別錯誤；仍依 runbook R10，**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：無（design「既有測試檔變動清單」為空）。既有 it／test 的名稱一律不得修改。
> **授權改動的主 spec**：無（A12 以 delta MODIFIED 表達，archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/i18n-acceptance-fixes`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification 並 commit（`chore:`）
  - 紀錄：見 environment.md Verification（前端 253／1530、後端 29／240（首跑一則高負載逾時，重跑全綠）、核心 13／36；tsc exit 0；lint 0／3；E2E list 1019）。
- [x] 1.2 驗收（指令）：**對齊 main**——
  ① 以 python 從 design「修正項目與定稿」取出 A1～A11 的「現有原文」，逐字確認存在於分支起點的 `messages/en.json` 對應 key 值內（在該值內恰好 1 次；檔案層級可能多次，如 `on the roster page` 全檔 2 次）與 `data/quiz/questions.en.ts` 的 `score-04` 解說內；
  ② 以 python 比對 `specs/pickleball-guide-page/spec.md` 的 MODIFIED 與分支起點主 spec 原文：除被刪的括註外逐字相同，六個 Scenario 無一遺失；以 openspec parser（`/tmp/r2-scripts/reqlen.mjs`）量測模擬封存後的兩條 Requirement 本文字數（預期 496、479）；
  ③ 以 design「既有測試檔盤點」的舊片段關鍵字重新 grep `nextjs-pickball/`、`openspec/specs/`，確認沒有清單外的新命中；
  ④ **Context7 查證**：以 Context7 查 next-intl 現行文件，確認 (a) 訊息中的單引號（如 `player's`）在 ICU 語法下不需跳脫、(b) `select`／`plural` 子訊息的寫法，與 design 假設「只改字面文字、不動 ICU 結構與撇號寫法即安全」一致。
  任一項不符：停下回報 coordinator，不得自行改寫定稿或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：①～④ 全部相符，詳見 design.md「Open Questions／apply 1.2 對齊與查證結果」；Context7 查證與 design 假設一致，無需調整。

## 2. 英文文案修正（i18n）

Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/messages/en-acceptance.test.ts`，五個 it 名稱逐字照 test-plan（「名單頁的英文稱呼統一為 the Players page」「台灣在地價位與全球品牌的英文描述與中文一致」「指南段落標題使用 sentence case」「指南與測驗的英文敘述不弱化或漏譯中文原意」「資料工具的英文說明與錯誤訊息符合中文所述條件」），斷言片段逐項照 design「斷言片段」表；以值匯入 `@/messages/en.json` 與 `@/data/quiz/questions.en`（`QUESTION_BANK_EN`）；key 路徑 helper 與 id 取題 helper 寫在檔內，找不到或非字串時以帶 key／id 的訊息失敗；每個斷言的失敗訊息帶 key 路徑或題目 id。
  單檔執行貼出紅燈：五個 it 全部失敗（列出 it 名稱）。commit（`test:`）
  - 紀錄：`ebefb33f` test: 新增英文文案驗收的內容守門測試（只新增 1 檔，104 行；五個 it 在 `describe("英文文案驗收")` 下）。單檔 `Tests 5 failed (5)`，五個 it 全紅，失敗皆為斷言層級（例如 `guide.twMarket.title: expected 'Where to Buy…' to be 'Where to buy…'`）。機械複驗：`git show ebefb33f^:nextjs-pickball/messages/en-acceptance.test.ts` 回 `exists on disk, but not in 'ebefb33f^'`（RED 前不存在）；`git diff main ebefb33f -- nextjs-pickball/messages/en.json nextjs-pickball/data` 為 0 位元組（產品檔未動）；Stage 1 以 `git archive ebefb33f` 副本實跑 5 failed，Stage 2 以 `git show 3abd0d2f^:` 還原產品檔實跑 5 failed。五個 it 皆為真紅燈，無 regression guard。
- [x] 2.2 GREEN（TDD）：依 design「修正項目與定稿」A1～A11 逐字修改 `nextjs-pickball/messages/en.json` 的 13 個值（`guide.twMarket.title`、`guide.levels.title`、`guide.serve.p1`、`guide.scoring.tip`、`guide.brands.title`、`guide.twMarket.p1`、`tour.carbonDesc`、`matchStage.controls.insufficientPlayers`、`matchStage.emptyStage.noPlayersDescription`、`matchStage.emptyMatches.description`、`matchStage.emptyMatches.goToRoster`、`matchmakerData.appendRuleSamePerson`、`errors.transfer.invalidJson`）與 `data/quiz/questions.en.ts` 的 `score-04` 解說。
  單檔跑 2.1 轉綠；另單檔跑既有 `messages/messages.test.ts`、`messages/rich-tags.test.ts`、`messages/guide-rules.test.ts`、`messages/tw-market-label.test.ts`、`data/quiz/questions.rules.test.ts`、`data/quiz/questions.en.test.ts`、`components/guide/sections.en-data.test.tsx`、`"app/[locale]/tour/page.en.test.tsx"`、`components/matchmaker/RoundControls.en.test.tsx`、`components/matchmaker/JsonBackupSection.en.test.tsx`、`"app/[locale]/page.zh-text.test.tsx"` 皆綠；
  以 python 比對 `git show main:` 與工作樹：`en.json` 除上列 13 個 key 外完全相同、13 個值與 design 定稿逐字相同；`questions.en.ts` 只差 `score-04` 解說；`zh-TW.json`、`questions.ts` 無差異（輸出記於本 task 後方）；`pnpm -r exec tsc --noEmit` exit 0。commit（`fix(i18n):`）
  - 紀錄：`3abd0d2f` fix(i18n): 修正英文文案的稱呼、價位標示與漏譯（`en.json` 13／13、`questions.en.ts` 1／1）。單檔：`en-acceptance` 5、`messages` 6、`rich-tags` 1、`guide-rules` 9、`tw-market-label` 2、`questions.rules` 9、`questions.en` 3、`sections.en-data` 2、`tour/page.en` 2、`RoundControls.en` 4、`JsonBackupSection.en` 6、`page.zh-text` 1，皆綠；tsc exit 0；新測試檔 eslint 0 errors。
  - python 比對（Implementer；leader 以 `/tmp/r2-scripts/simulate.py` 的 EDITS 對 `git show main:` 套用定稿後獨立重算）：`en.json` 工作樹與「main＋13 項定稿替換」完全相等（True）、key 集合相同、值不同的 key 恰為 13 個；`questions.en.ts` 與「main＋A8 替換」完全相等（True）；`zh-TW.json`、`questions.ts` 對 main 0 位元組差異。撇號與 `<strong>` 保留字面、無轉義。
  - mutation：Implementer 20 次（13 key＋`score-04` 各改回舊值、全檔插入 `roster page`、helper 找不到 key／id 兩種，皆依預期轉紅；`guide.court.p1` 對照組維持綠）；Stage 2 獨立 29 次（每個正向片段、負向片段（保留定稿另插舊片段）、`toBe`、`startsWith` 開頭定位、全檔走訪三種深度與大小寫、helper 找不到 key／非字串（數字、物件）／找不到 id、對照組、以 parent 產品檔複驗紅燈），全部依預期；三重落地檢查全通過，結束時工作樹乾淨。
  - 審查：Stage 1（sonnet）PASS，無必修；Stage 2（opus）PASS，無必修。非阻擋建議：① `score-04` 的斷言訊息用語意描述而非「應含「片段」」格式；② `toBe` 的自訂訊息只帶 key，vitest 摘要行會截斷長字串（下方完整 diff 仍可辨識）——兩者不影響定位，交 2.3 評估後維持現狀。
- [x] 2.3 REFACTOR：檢查新測試有無可抽出的重複樣板（限檔內，不新增共用模組、不改既有測試）；無壞味道註記 skipped
  - 紀錄：skipped。key 路徑 helper、id 取題 helper、`mustInclude`／`mustExclude`、`findKeysMatching` 皆單一用途、無重複樣板；`score-04` 與 `appendRuleSamePerson` 首句各只一處使用，行內 `expect` 較清楚。Stage 2 的兩項非阻擋建議屬訊息格式偏好，維持現狀（既有範本 `guide-rules.test.ts` 的 `toBe` 同樣只帶 key）。

## 3. 指令驗收（leader；3.5～3.8 由 coordinator）

Depends on: §2（3.5～3.8 另須等 §4 完成）

- [x] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
  - 紀錄（HEAD `3abd0d2f`）：`pnpm -r exec tsc --noEmit` exit 0；雙鎖 lint exit 0、0 errors／3 warnings（＝1.1 基線）。
- [x] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋1、測試數＝基線＋5；後端、核心與基線相同
  - 紀錄（HEAD `3abd0d2f`，雙鎖）：前端 254 檔／1535 測試（基線 253／1530，＋1 檔、＋5 測試）、後端 29／240、核心 13／36，全綠，exit 0。
- [x] 3.3 驗收（指令）：
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' '*.snap' 'nextjs-pickball/tests/**'` 只有新增的 `messages/en-acceptance.test.ts`；
  `git diff main -- nextjs-pickball/messages/zh-TW.json nextjs-pickball/data/quiz/questions.ts` 無輸出；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md` 無輸出；
  `git diff main --numstat` 的產品檔恰為 `messages/en.json`（13／13）、`data/quiz/questions.en.ts`（1／1）；`messages/en.json` 的值不含中日韓字元；`playwright test --list` 總數與各 project 數量與 1.1 相同
  - 紀錄（HEAD `3abd0d2f`）：測試檔 diff 只有新增的 `messages/en-acceptance.test.ts`（104 行）；`zh-TW.json`、`questions.ts`、`pnpm-lock.yaml`／`**/package.json`、`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md` 對 main 皆 0 位元組；產品檔 numstat 恰為 `en.json` 13／13、`questions.en.ts` 1／1；`en.json` 含中日韓字元的值 0 個；`playwright test --list` 為 1019 tests in 50 files（＝基線）。
- [x] 3.4 驗收（指令）：`DO_NOT_TRACK=1 openspec validate i18n-acceptance-fixes --strict` 通過；以 openspec parser 模擬封存後主 spec，「首頁的英文語系呈現」本文 496、「英文文案與中文原意及站內稱呼一致」本文 ≤ 500，`--specs --strict` 預期 WARNING 165 → 164 且無 capability 增加；Final Code Review（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄（HEAD `3abd0d2f`）：`openspec validate i18n-acceptance-fixes --strict` 為 valid；暫存副本 `/tmp/r2-sim2` 實跑 `openspec archive` 後 `validate --specs --strict` WARNING 164（主 repo 現為 165），只有 `pickleball-guide-page` 9 → 8、其他 capability 不變；openspec parser 量測「首頁的英文語系呈現」本文 496、「英文文案與中文原意及站內稱呼一致」本文 479。
  - 勾選數對照 `git log main..HEAD`：勾選 9 項（1.1～1.2、2.1～2.3、3.1～3.4），對應 commit——propose `4bd8779c`、1.1～1.2 `3ca0bf7c`、2.1 `ebefb33f`、2.2 `3abd0d2f`、2.3 skipped（無 commit）、3.1～3.4 為本 commit；3.5～3.8 留給 coordinator。
  - Final Code Review（opus）：PASS，無必修。the Players page 在 `en.json` 5 處一致、其餘 roster 皆指名單本身；`serve.p1` 符合 R1 守門；`score-04` 新句尾與中文、`serve.p3`、`scoring.p1`、`score-01` 一致；`scoring.tip` 文法正確；三個標題的渲染元件無長度或大小寫相依；`carbonDesc` 手機卡片估算 2 行仍在 `h-[120px]` 內（以 E2E 窄螢幕 gate 為準）；新測試 helper 與既有守門一致、無矛盾；diff 13 檔皆在範圍內；ADDED／MODIFIED 與實作一致。非阻擋建議：`findKeysMatching` 與 `tw-market-label.test.ts` 的 `collectStrings` 功能重疊（repo 慣例各檔自帶 helper，維持現狀）。範圍外觀察見 design「Open Questions／交 coordinator」。Final 自述一次單檔測試指令誤加 `cd` 到主 repo 目錄（無狀態變動）。
- [x] 3.5 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate；本 change 不新增 E2E，重點為零迴歸——`i18n` project 的 `guide.spec.ts`、`tour.spec.ts`、`matchmaker-play.spec.ts` 全綠，英文窄螢幕不溢出的測試全綠
  - 紀錄：HEAD `e0d90738`（其後只改文件），雙鎖、預熱：chromium 175 passed；mobile-chrome 172 passed／3 skipped；firefox 162 passed／13 skipped；user-data 50 passed；recording 12 passed；webkit 三份 54＋50＋58、mobile-safari 三份 54＋50＋58 passed（skipped 5＋8）。i18n 兩次 81 passed／1 failed，皆為 `metadata.spec.ts:56`「英文各頁的標題…」30 秒逾時（無斷言失敗）。診斷（同條件、預熱、load 11～14）：單獨跑 main 4.2s／本分支 4.9s；整個 i18n project 一起跑 main 31.8s **失敗**、本分支 28.7s 通過（82 passed）。判定為 main（L9 起）既有的順序相關計時問題（L8 3.4s → L9 19.5s），非本 change 迴歸，列 runbook 後續候選；本分支最終 HEAD 的 i18n 已有一次全綠
- [x] 3.6 preview 矩陣（coordinator）：在最終 HEAD 跑 preview（workerd）curl 矩陣；勘誤內容：`/en` 的 HTML 含 `Where to buy in Taiwan: Taiwan market prices (NT$)`、`it is not allowed in some events`、不含 `may not.`；`/en/tour` 含 `mid-to-high price in Taiwan`、`Affordable in Taiwan`；`/en` 另含 `Conclusion: key decisions from rules to gear`、`Well-known global brands`、`the most convenient option`；`/` 與 `/tour` 的中文內容不變
  - 紀錄：main `77162282` OpenNext preview（:8790）＋後端 :8787：L9 11.4 矩陣 ①～⑥ 全符（FAILS 為空）；S1 走查兩語系各 12 頁 × 1280／390 寬共 48 次全 OK（狀態碼、lang、無水平溢出、無 console 錯誤）；名單切換語系（中→英、英→中）資料仍在；錄影存檔畫面 390 寬「Download captions (SRT)」未截斷
- [x] 3.7 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存
  - 紀錄：verify 第 1 輪 0／0／2：S1 Scenario 標題與 it 名稱逐字一致（`d34a5fba`）、S2 維持 A16 定稿不改；收斂。處置見 design「Verify 處置紀錄」
- [x] 3.8 合併封存（coordinator）：合併後 archive，封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 的 WARNING 總數為 164、無 capability 增加

## 4. coordinator 第 2 輪追加：A13～A16（只改英文）

Depends on: §3.4

> 裁決全文見 design「Open Questions／coordinator 第 2 輪裁決」；定稿見 design「修正項目與定稿」A13～A16。只擴充本 change 新增的 `messages/en-acceptance.test.ts`（不新增 it、不改 it 名稱），既有測試檔仍零修改；中文逐字不變。
  - 紀錄：merge `77162282`；合併後 `pnpm -r exec tsc --noEmit` exit 0、`pnpm test` 核心 13／36、前端 254／1535、後端 29／240 全綠；archive 後 `validate --all` 24/24、`--specs --strict` 0 ERROR／164 WARNING（= 本批開始前基線 164）；`i18n`、`pickleball-guide-page` 零重複標題；未 push
- [x] 4.1 RED（TDD）：依 design「斷言片段」表擴充 `messages/en-acceptance.test.ts`：第 2 個 it 加 `tour.fiberglassDesc` `toBe`、`guide.brands.title` 改為 A15a 定稿；第 3 個 it 加 `guide.conclusion.title` `toBe`；第 4 個 it 的 `guide.twMarket.p1` 正向片段改為 A15b 定稿並加排除 `the most convenient place to buy`；第 5 個 it 加 `localStorageUnavailable`、`unsupportedVersion` 各含 `, so no data was imported.`、不含 `, and no data was imported`。
  單檔執行貼出紅燈：第 2～5 個 it 失敗、第 1 個 it 綠（列出 it 名稱與失敗訊息）。commit（`test:`）
  - 紀錄：`bf9f967b` test: 擴充英文文案驗收（只改 `messages/en-acceptance.test.ts`，+11／−3；it 數仍 5、名稱不變）。單檔 `Tests 4 failed | 1 passed (5)`：第 2～5 個 it 紅（`tour.fiberglassDesc`、`guide.conclusion.title` 的 `toBe` 與 `twMarket.p1`、`localStorageUnavailable` 的 mustInclude 失敗），第 1 個 it 綠。機械複驗：`git diff bf9f967b^ bf9f967b -- nextjs-pickball/messages/en.json` 為 0 位元組（`bf9f967b^`＝`48eac299`）；leader 與 Stage 2 各自以 `git show bf9f967b^:nextjs-pickball/messages/en.json` 暫時覆蓋工作樹實跑，皆得 `4 failed | 1 passed (5)` 後還原。四個 it 的新斷言皆為真紅燈，無 regression guard。
- [x] 4.2 GREEN（TDD）：依 design A13～A16 逐字修改 `messages/en.json` 6 個值（`guide.conclusion.title`、`tour.fiberglassDesc`、`guide.brands.title`、`guide.twMarket.p1`、`errors.transfer.localStorageUnavailable`、`errors.transfer.unsupportedVersion`），精準字串替換。
  單檔跑 4.1 轉綠；另單檔跑 2.2 列出的既有測試、`"app/[locale]/page.en.test.tsx"`、`lib/matchmaker/backup-error-codes.test.ts`、`lib/matchmaker/backup.test.ts`、`lib/matchmaker/transfer-storage.test.ts`、`i18n/core-error-messages.test.ts` 皆綠；
  python 比對：工作樹 `en.json` 與「`96fb39fa`＋6 項定稿替換」完全相等、值不同的 key 恰為 6 個；與 `main` 相比值不同的 key 恰為 17 個；`zh-TW.json`、`questions.ts`、`questions.en.ts` 對 `96fb39fa` 無差異；`pnpm -r exec tsc --noEmit` exit 0。commit（`fix(i18n):`）
  - 紀錄：`290ee051` fix(i18n): 只改 `messages/en.json` 6 個值（6／6）。單檔 17 檔／86 測試全綠（含 en-acceptance 5、`page.en`、`backup-error-codes`、`backup`、`transfer-storage`、`core-error-messages`）；python：工作樹與「`48eac299`＋6 項定稿」完全相等、對 `48eac299` 值不同 6 個、對 main 17 個、key 集合相同；`zh-TW.json`、`questions.ts`、`questions.en.ts` 對 `48eac299` 無差異；tsc exit 0；新測試檔 eslint 0 errors。
  - mutation：Implementer 9 次（6 key 改回舊值、`twMarket.p1` 另插舊片段、A16 另插 `, and no data was imported`、`guide.court.p1` 對照組），皆依預期；Stage 2 獨立 17 次（另含刪除正向片段、`toBe` 值的大小寫／標點細微變異、兩個 A16 key 各自受檢），每次只讓預期的 it 轉紅、對照組全綠，三重落地檢查全過，結束時工作樹乾淨。
- [x] 4.3 REFACTOR：檢查擴充後的測試有無重複樣板（限檔內）；無壞味道註記 skipped
  - 紀錄：skipped。擴充只在既有斷言旁加行，兩個 A16 key 以 `forEach` 收斂，與檔內 helper 寫法一致；Stage 2 認可。
- [x] 4.4 驗收（指令）：`pnpm -r exec tsc --noEmit` exit 0；雙鎖全套前端單元測試全綠（檔數 254、測試數 1535，與 3.2 相同）；`DO_NOT_TRACK=1 openspec validate i18n-acceptance-fixes --strict` 通過；openspec parser 量測 ADDED 本文 ≤ 500；暫存副本實跑 archive 後 `--specs --strict` WARNING 164；Stage 1（sonnet）、Stage 2（opus）、Final（opus）結論記於本 task 後方；commit 本檔（`chore:`）
  - 紀錄（HEAD `290ee051`）：`pnpm -r exec tsc --noEmit` exit 0；雙鎖全套前端 254 檔／1535 測試全綠（＝3.2，未新增 it）；`openspec validate i18n-acceptance-fixes --strict` valid；openspec parser 量測 ADDED 本文 464、「首頁的英文語系呈現」496；暫存副本 `/tmp/r2-sim2` 實跑 archive 後 `--specs --strict` WARNING 164（主 repo 165）。
  - 審查：Stage 1（sonnet）PASS，無必修；非阻擋：Scenario 2 標題與 it 名稱非逐字相同（第 1 輪即如此，Scenario 的驗收行已指名 it，維持現狀）。Stage 2（opus）PASS，無必修。Final（opus）PASS，無必修；非阻擋建議 artifact 過時描述（proposal Capabilities 標題數、design A1 理由／Goals 1／Risks、overview 數量）與 3.6 preview 矩陣補 A13～A16 字串，皆已於本 commit 修正；範圍外觀察：`localStorageUnavailable` 以推測句接 `so` 語意稍跳，屬 coordinator 定稿句型，只記錄。
  - 勾選數對照：本檔勾選 13 項（1.1～1.2、2.1～2.3、3.1～3.4、4.1～4.4），§4 對應 commit——docs `48eac299`、4.1 `bf9f967b`、4.2 `290ee051`、4.3 skipped、4.4 為本 commit；3.5～3.8 留給 coordinator。
