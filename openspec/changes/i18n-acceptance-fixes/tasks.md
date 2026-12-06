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

- [ ] 2.1 RED（TDD）：新增 `nextjs-pickball/messages/en-acceptance.test.ts`，五個 it 名稱逐字照 test-plan（「名單頁的英文稱呼統一為 the Players page」「台灣在地價位與全球品牌的英文描述與中文一致」「指南段落標題使用 sentence case」「指南與測驗的英文敘述不弱化或漏譯中文原意」「資料工具的英文說明與錯誤訊息符合中文所述條件」），斷言片段逐項照 design「斷言片段」表；以值匯入 `@/messages/en.json` 與 `@/data/quiz/questions.en`（`QUESTION_BANK_EN`）；key 路徑 helper 與 id 取題 helper 寫在檔內，找不到或非字串時以帶 key／id 的訊息失敗；每個斷言的失敗訊息帶 key 路徑或題目 id。
  單檔執行貼出紅燈：五個 it 全部失敗（列出 it 名稱）。commit（`test:`）
- [ ] 2.2 GREEN（TDD）：依 design「修正項目與定稿」A1～A11 逐字修改 `nextjs-pickball/messages/en.json` 的 13 個值（`guide.twMarket.title`、`guide.levels.title`、`guide.serve.p1`、`guide.scoring.tip`、`guide.brands.title`、`guide.twMarket.p1`、`tour.carbonDesc`、`matchStage.controls.insufficientPlayers`、`matchStage.emptyStage.noPlayersDescription`、`matchStage.emptyMatches.description`、`matchStage.emptyMatches.goToRoster`、`matchmakerData.appendRuleSamePerson`、`errors.transfer.invalidJson`）與 `data/quiz/questions.en.ts` 的 `score-04` 解說。
  單檔跑 2.1 轉綠；另單檔跑既有 `messages/messages.test.ts`、`messages/rich-tags.test.ts`、`messages/guide-rules.test.ts`、`messages/tw-market-label.test.ts`、`data/quiz/questions.rules.test.ts`、`data/quiz/questions.en.test.ts`、`components/guide/sections.en-data.test.tsx`、`"app/[locale]/tour/page.en.test.tsx"`、`components/matchmaker/RoundControls.en.test.tsx`、`components/matchmaker/JsonBackupSection.en.test.tsx`、`"app/[locale]/page.zh-text.test.tsx"` 皆綠；
  以 python 比對 `git show main:` 與工作樹：`en.json` 除上列 13 個 key 外完全相同、13 個值與 design 定稿逐字相同；`questions.en.ts` 只差 `score-04` 解說；`zh-TW.json`、`questions.ts` 無差異（輸出記於本 task 後方）；`pnpm -r exec tsc --noEmit` exit 0。commit（`fix(i18n):`）
- [ ] 2.3 REFACTOR：檢查新測試有無可抽出的重複樣板（限檔內，不新增共用模組、不改既有測試）；無壞味道註記 skipped

## 3. 指令驗收（leader；3.5～3.8 由 coordinator）

Depends on: §2

- [ ] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1 基線
- [ ] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1 基線＋1、測試數＝基線＋5；後端、核心與基線相同
- [ ] 3.3 驗收（指令）：
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' '*.snap' 'nextjs-pickball/tests/**'` 只有新增的 `messages/en-acceptance.test.ts`；
  `git diff main -- nextjs-pickball/messages/zh-TW.json nextjs-pickball/data/quiz/questions.ts` 無輸出；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md` 無輸出；
  `git diff main --numstat` 的產品檔恰為 `messages/en.json`（13／13）、`data/quiz/questions.en.ts`（1／1）；`messages/en.json` 的值不含中日韓字元；`playwright test --list` 總數與各 project 數量與 1.1 相同
- [ ] 3.4 驗收（指令）：`DO_NOT_TRACK=1 openspec validate i18n-acceptance-fixes --strict` 通過；以 openspec parser 模擬封存後主 spec，「首頁的英文語系呈現」本文 496、「英文文案與中文原意及站內稱呼一致」本文 ≤ 500，`--specs --strict` 預期 WARNING 165 → 164 且無 capability 增加；Final Code Review（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
- [ ] 3.5 E2E 驗收（合併前 gate）：coordinator 在 verify 收斂後的最新 HEAD 雙鎖跑全瀏覽器 gate；本 change 不新增 E2E，重點為零迴歸——`i18n` project 的 `guide.spec.ts`、`tour.spec.ts`、`matchmaker-play.spec.ts` 全綠，英文窄螢幕不溢出的測試全綠
- [ ] 3.6 preview 矩陣（coordinator）：在最終 HEAD 跑 preview（workerd）curl 矩陣；勘誤內容：`/en` 的 HTML 含 `Where to buy in Taiwan: Taiwan market prices (NT$)`、`it is not allowed in some events`、不含 `may not.`；`/en/tour` 含 `mid-to-high price in Taiwan`；`/` 與 `/tour` 的中文內容不變
- [ ] 3.7 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存
- [ ] 3.8 合併封存（coordinator）：合併後 archive，封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 的 WARNING 總數為 164、無 capability 增加
