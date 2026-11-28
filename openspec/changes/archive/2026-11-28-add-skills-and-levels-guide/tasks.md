# Tasks: add-skills-and-levels-guide

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔 vitest（免鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
> （**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）。
> 單檔 E2E（雙鎖）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --workers=1 --project=<p> <spec 路徑> [-g <test 名稱>]`。
>
> **重負載雙鎖**（E2E、eslint 全套、全套 vitest、build）：先 `/tmp/lock-fast.sh nextjspickball "<說明>"` →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔 vitest 免鎖。
>
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。
> 紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（產品檔在 RED 前後內容相同）。
>
> **Stop hook**：資料檔的 RED 是型別錯誤（import 尚不存在的模組），主 repo 的 Stop hook 會擋。RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成。
>
> **標註**：`TDD`；`E2E 驗收`（純呈現元件，依前端 CLAUDE.md 不強制單元 TDD，以 Playwright 先紅後綠）；`regression guard`；`改寫既有 it`；`設定層`（文件）；`驗收（指令）`（test-plan C1～C10）。
>
> **範圍**：見 proposal Impact。**不新增相依、無 migration、禁止任何遠端 CF 操作、不 push**。內容文字以 design.md「內容稿」為準，逐字相同；SHALL NOT 新增內容稿以外的條目。
>
> **授權改寫的既有測試**：僅限 test-plan.md 檔頭所列（`PlayerForm.test.tsx` 五個 it、`player-roster.spec.ts` 一個 test 與其上方註解）；其餘既有 it／test 的名稱、斷言與 setup 一律不得修改。

## 1. 對齊與基線（不寫產品程式碼）

- [x] 1.1 確認分支 `change/add-skills-and-levels-guide`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖下跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三個 workspace 的檔數／測試數）、三段 typecheck（test-plan C1）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（errors／warnings 數）、
  `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list`（各 project 數量）；回填 environment.md Verification 並 commit（`chore:`）
  - 結果：見 environment.md Verification（全綠；`/tmp/lock-fast.sh` 已不存在，依原規則重建為每秒輪詢、共用 `/tmp/heavy-compute.lock`）。
- [x] 1.2 對齊 main：以 python difflib 比對 delta spec 的 MODIFIED／REMOVED Requirement 與目前主 spec，除本 change 刻意改寫處外應無差異（**若主 spec 已被其他 change 改動，以主 spec 為底重新套用**）；
  `grep -rn "中階 3.00\|高階 5.00" /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball /Users/m2_24gb/Desktop/project/nextjs-pickball/openspec/specs --exclude-dir=node_modules --exclude-dir=.next` 只命中 test-plan 檔頭授權的檔案、`PlayerForm.tsx` 與主 spec，無其他漏網；
  `DO_NOT_TRACK=1 openspec validate add-skills-and-levels-guide --strict` 通過後 commit（`docs(openspec):`）；差異記入 design.md Open Questions
  - 結果（coordinator，2026-11-28）：difflib 比對——「拆檔結構」只差 10→13 個 Section、7→10 個資料檔、HomePage 不含資料的列舉三處；「快速帶入強度分數」只差級別名稱替換、說明段落與新增的一致性 Scenario；REMOVED 的「首頁顯示完整匹克球指南」在主 spec 存在。舊標籤 grep 只命中 `PlayerForm.tsx`、`PlayerForm.test.tsx`（授權 it 內斷言與註解，含第 93 行 it 上方註解）、`player-roster.spec.ts`（第 57 行註解、第 209 行）與主 spec。validate 通過。主 spec 未被其他 change 改動，Open Questions 無新增。

## 2. Part 03 資料檔
Depends on: §1

- [x] 2.1 RED（TDD）：新增 `nextjs-pickball/data/guide/shotTerms.test.ts`，it「擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明」；單檔 vitest 紅燈（模組不存在）並貼出輸出；commit（`test:`）
  - 結果：`1eeb743`；單檔 vitest `Test Files 1 failed`，無法解析 `./shotTerms`（真紅；`git show 1eeb743^:…/shotTerms.ts` 不存在）。
- [x] 2.2 GREEN（TDD）：新增 `nextjs-pickball/data/guide/shotTerms.ts`（`ShotTerm` 介面＋`shotTerms` 常數，內容逐字照 design「內容稿」）；單檔綠、`tsc` exit 0；commit（`feat:`）
  - 結果：`889ba39`；`Tests 1 passed`；tsc exit 0。
- [x] 2.3 RED（TDD）：新增 `nextjs-pickball/data/guide/playHabits.test.ts`，it「該做與不該做各恰 10 條且組內不重複」；單檔紅燈並貼出；commit（`test:`）
  - 結果：`3a5e62a`；`Failed to resolve import "./playHabits"`，`Test Files 1 failed`（真紅）。
- [x] 2.4 GREEN（TDD）：新增 `nextjs-pickball/data/guide/playHabits.ts`（`PlayHabits` 介面＋`playHabits` 常數）；單檔綠、`tsc` exit 0；commit（`feat:`）
  - 結果：`4054e48`；`Tests 1 passed`；tsc exit 0。
- [x] 2.5 RED（TDD）：新增 `nextjs-pickball/data/guide/skillLevels.test.ts`，it「實力分級恰為 10 級，級別由低到高且分類名稱符合規格」；單檔紅燈並貼出；commit（`test:`）
  - 結果：`a371b3c`；`Failed to resolve import "./skillLevels"`，`Test Files 1 failed`（真紅）。
- [x] 2.6 GREEN（TDD）：新增 `nextjs-pickball/data/guide/skillLevels.ts`（`SkillLevel` 介面＋`skillLevels` 常數，`level` 為字串）；單檔綠、`tsc` exit 0；commit（`feat:`）
  - 結果：`41322de`；`Tests 1 passed`；tsc exit 0。
- [x] 2.7 regression guard：於 `shotTerms.test.ts` 新增 it「Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現」（掃描三個資料檔所有字串）；加入即綠，誠實標註；另跑 `app/emojiFree.test.ts` 單檔綠；commit（`test:`）
  - 結果：`ed905ca`；regression guard，加入即綠（`shotTerms.test.ts` 2 passed），另加 `kitchenCount > 0` 防空轉；`emojiFree.test.ts` 6 passed。Implementer 自跑 mutation 8 次（三重落地、每次還原）：刪術語、對調順序、「初中階」→「中階」、`5.5+`→`5.5`、該做重複、加未附中文的 Kitchen 共 6 條皆轉紅；對照組（屬性順序、拿掉 `as const`）2 條維持綠。
- [x] 2.8 REFACTOR：三個資料檔與測試檢視重複與命名；無壞味道註記 skipped
  - 結果：skipped（無重複或命名壞味道）。
- [x] 2.9 Stage 1（sonnet）→ Stage 2（opus）審查：依 execution-plan 的 checklist，結論與處置寫在本 task 後方；Stage 2 須獨立 mutation
  - Stage 1（sonnet）：PASS，無必修、無建議。四個驗收錨點逐字一致；`git cat-file -e <GREEN>^:<產品檔>` 確認三個 RED 為真紅；python 逐字比對內容稿 60 項全部相符；diff 只有六個新檔。
  - Stage 2（opus）：PASS，無必修。獨立 mutation 17 條＋對照組 3 條：刪術語、對調、改名、`5.5+`→`5.5`、組內重複、加裸 Kitchen（三檔跨檔皆偵測）、空白說明、半形括號皆轉紅（並確認是哪個 it）；對照組（改措辭、原始碼註解含 Kitchen、跨組同字串）皆綠。弱點：小寫／全大寫 kitchen 與缺右括號會漏；`kitchenCount > 0` 會讓「只寫廚房」的合規內容轉紅。
  - 建議處置（coordinator，`affdbe9`）：① Kitchen 掃描改為不分大小寫並要求完整「廚房（Kitchen）」（含右括號）；② `kitchenCount > 0` 上方補防空轉註解並說明改為只寫廚房時須同步調整；③ 迴圈斷言補定位訊息；④ `playHabits.ts` 補 `as const` 與另兩檔一致。自驗：小寫、缺右括號、全大寫三條變異皆轉紅，對照組（改措辭）維持綠；`data/guide` 5 檔 7 tests 綠、eslint 無輸出、tsc exit 0。測試名稱與斷言範圍未放寬，屬 refactor。

## 3. 首頁 Part 03 區塊與 TocBar
Depends on: §2

- [x] 3.1 RED（E2E 驗收）：新增 `nextjs-pickball/tests/e2e/specs/guide-skills.spec.ts`，含 test「Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列」、「該做與不該做各 10 條並以圖示標示」、「實力分級以文字呈現 10 級並附 DUPR 說明」、「375px 寬時實力分級不需水平捲動」；
  雙鎖下以 `--project=chromium` 單檔跑，四條皆紅並貼出摘要；commit（`test:`）
  - 結果：`fa2e263`；chromium 單檔 4 failed（`#levels` 等元素不存在逾時或斷言 false）；RED 前 spec 檔不存在（真紅）。
- [x] 3.2 GREEN（E2E 驗收）：新增 `components/guide/ShotTermsSection.tsx`、`PlayHabitsSection.tsx`、`SkillLevelsSection.tsx`（依 design 的版面 Decision 與段落標題表，標語、DUPR 說明用內容稿原文），`app/page.tsx` 在 `StarterSection` 之後加入 `PartDivider num="03" title="技術與實力進階"` 與三段；
  雙鎖下 `--project=chromium` 與 `--project=mobile-chrome` 跑 `guide-skills.spec.ts` 皆綠；`app/emojiFree.test.ts`、`tocItems.test.ts` 單檔綠；`tsc` exit 0；commit（`feat:`）
  - 結果：`d7e2b46`；chromium 4/4、mobile-chrome 4/4 綠；`emojiFree` 6/6、`tocItems`、`priceStars` 2/2 綠；eslint exit 0；tsc exit 0。實作選擇：組標題 `h4` 與 `ul` 同層；標語以 `HighlightBox` 呈現（title 為前三句、內文為後兩句）；分級 `<ol>` grid `sm` 以上 4rem／7rem／1fr；Conclusion 無 id，E2E 以其 `h2` 文字定位。
- [x] 3.3 RED（TDD＋E2E 驗收）：`nextjs-pickball/data/guide/tocItems.test.ts` 新增 it「TOC 依序列出 Part 01、Part 02、Part 03 共 13 個錨點」；`guide-skills.spec.ts` 新增 test「TocBar 列出 13 個錨點且 Part 03 三項位於最後」；單檔 vitest 紅燈、chromium 單條 E2E 紅燈，皆貼出；commit（`test:`）
  - 結果：`f13aacf`；單元 `Tests 1 failed | 1 passed`（缺 shots、habits、levels）；E2E TocBar 那條 Expected 13、Received 10（真紅）。
- [x] 3.4 GREEN（TDD）：`nextjs-pickball/data/guide/tocItems.ts` 在 `starter` 後加入 `shots`／擊球術語、`habits`／好習慣、`levels`／實力分級；`tocItems.test.ts` 兩個 it 皆綠（含既有 id 耦合 it）；chromium 跑 `guide-skills.spec.ts` 五條皆綠；commit（`feat:`）
  - 結果：`1479402`；`tocItems.test.ts` 兩個 it 綠；chromium `guide-skills.spec.ts` 5/5 綠。Implementer 自跑 mutation 6 條＋對照 1 條（三重落地、還原）：拿掉 `id`、Part 03 移到 Part 02 前、`Check` 換 `✓`（emojiFree 與 E2E 皆紅）、`<ol>` 固定 600px、tocItems 漏項、順序對調皆轉紅；對照組（卡片間距）綠。
- [x] 3.5 REFACTOR：三個 section 元件檢視與既有 section 的樣式一致性、重複的 class；無壞味道註記 skipped
  - 結果：skipped（樣式與既有 section 一致，無值得抽出的重複 class）。
- [x] 3.6 Stage 1（sonnet）→ Stage 2（opus）審查：結論與處置寫在本 task 後方；Stage 2 須在 375px 與桌機寬度各截一張 `#shots`、`#habits`、`#levels` 的圖檢視版面
  - Stage 1（sonnet）：PASS，無必修。七檔範圍正確；RED 前 spec 檔不存在、`f13aacf` 時 tocItems 仍 10 項（真紅）；標題、tag、TOC 標籤、標語、DUPR 說明與內容稿逐字一致；無圖片、無出處、未改共用元件。
  - Stage 2（opus）第一輪：FAIL，必修 1——375px 測試只比 `#levels` 的 scrollWidth，`<ol>` 有 `overflow-hidden` 會遮蔽溢出（`min-w-[480px]`、固定三欄皆綠）。建議：術語卡數未驗、該做／不該做圖示未區分、順序 evaluate 失敗訊息不明、1280px 基線差約 4px（其餘：兩欄 JSX 可抽陣列、`role="list"` 宜全站一起做、改語意化 region 選擇器、Section tag 無守門 → 記錄不做）。截圖：375／1280 三段版面可讀、無橫捲。
  - 修正（Implementer sonnet，`0bce3bb` test、`082d60d` style）：375px 改逐列量測（li 與子元素右緣、說明在第二行且占滿寬、documentElement 不橫捲）；svg class 分驗 `lucide-check`／`lucide-x`；順序 evaluate 回傳第一個失敗步驟；`#shots` 10 張與抽查 Third Shot Drop／第三拍放短（放在「Part 03 位於…」test 尾端，test 數仍 5）；`li` 加 `sm:items-baseline`。屬強化守門，非 TDD 紅燈。自驗 `min-w`、固定三欄、不該做改 Check、術語只渲染 5 張皆轉紅，對照組綠；chromium、mobile-chrome 5/5。
  - Stage 2（opus）複審：PASS。獨立 mutation a、b、c、d、拿掉說明 `col-span-2` 皆紅，說明包一層 div 與色票對照組綠；webkit、mobile-safari 各 3 次、firefox、mobile-chrome 皆 5/5。建議：說明 `whitespace-nowrap` 被裁切仍綠、分類掉到第二行仍綠。
  - 建議處置（coordinator，`af4346e`）：逐列迴圈對子元素加 `scrollWidth <= clientWidth + 1`；第一行改為同時要求分類名稱與級別同行。自驗（雙鎖）：nowrap、分類換行兩條變異皆轉紅；chromium、webkit、mobile-safari、firefox、mobile-chrome 皆 5/5。

## 4. PlayerForm 快速帶入改名與分級表提示
Depends on: §2、§3

- [x] 4.1 RED（TDD、改寫既有 it）：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx` 新增 it「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」，並依 test-plan 檔頭改寫五個既有 it（一個改名、四個只換標籤）；
  `tests/e2e/specs/player-roster.spec.ts` 依檔頭改寫 test「以快速分數新增的參賽者，卡片顯示對應強度」的標籤與上方註解；單檔 vitest 紅燈（6 個 it 紅）並貼出；commit（`test:`）
  - 結果：`0e68c7b`；單檔 vitest `Tests 6 failed | 1 passed (7)`（改名三顆按鈕、一致性、點擊填入、不觸發送出、超出範圍不夾值、編輯模式）；coordinator 複驗 `0e68c7b:PlayerForm.tsx` 仍為舊標籤（真紅）；刪除行只在授權 it 與註解內。
- [x] 4.2 GREEN（TDD）：`PlayerForm.tsx` 的 `RATING_PRESETS` 標籤改為「新手 1.00」「初中階 3.00」「半職業 5.00」（數值不變），同步更新常數上方註解；單檔 vitest 綠；chromium 跑 `player-roster.spec.ts -g "以快速分數新增的參賽者"` 綠；`tsc` exit 0；commit（`feat:`）
  - 結果：`53d9959`；vitest 7/7；chromium「以快速分數新增的參賽者」1 passed；tsc exit 0。
- [x] 4.3 RED（TDD＋E2E 驗收）：`PlayerForm.test.tsx` 新增 it「新增模式在強度分數下方提示參考實力分級表並另開分頁」；`player-roster.spec.ts` 新增 test「新增參賽者時點實力分級表連結，於新分頁開啟首頁分級段落且表單保留」；單檔 vitest 紅燈、chromium 單條 E2E 紅燈，皆貼出；commit（`test:`）
  - 結果：`501390f`；vitest `1 failed | 7 passed`（找不到提示文案）；chromium E2E 等待連結逾時紅燈；coordinator 複驗 `501390f:PlayerForm.tsx` 無提示（真紅）。提示 it 以 `<p>` 整段 `textContent` 比對（連結把句子切成多個文字節點）。
- [x] 4.4 GREEN（TDD）：`PlayerForm.tsx` 在 `mode === "add"` 時於快速帶入按鈕下方顯示提示（文案逐字照 spec，原生 `<a href="/#levels" target="_blank" rel="noopener noreferrer">`，內含視覺隱藏「（另開分頁）」）；單檔 vitest 綠；chromium 跑該條 E2E 綠；`tsc` exit 0；commit（`feat:`）
  - 結果：`1f9e18d`；vitest 8/8；chromium E2E 1 passed；tsc exit 0；eslint 0。採原生 `<a>`（eslint 未擋，未改用 `next/link`）。
- [x] 4.5 regression guard：`PlayerForm.test.tsx` 新增 it「編輯模式不顯示實力分級表提示」；加入即綠，誠實標註；commit（`test:`）
  - 結果：`577b756`；regression guard，加入即綠（9/9），測試上方註解標明。Implementer 自跑 mutation 5 條＋對照 1 條：兩種模式都顯示、拿掉 `target`、`href` 改 `/levels`、標籤改回「中階 3.00」、`skillLevels` 3.0 名稱改字皆轉紅；提示包一層 `<span>` 對照組綠。mobile-chrome `player-roster.spec.ts` 全檔 6 passed；C6 grep 無輸出。
- [x] 4.6 REFACTOR：檢視提示 markup 與表單既有排版的一致性；無壞味道註記 skipped
  - 結果：skipped（提示沿用欄位容器 `flex-col gap-2`，`text-xs text-muted-foreground`，連結樣式比照 `LocalImportNotice`）。
- [x] 4.7 Stage 1（sonnet）→ Stage 2（opus）審查：結論與處置寫在本 task 後方；Stage 2 須獨立 mutation（含：提示改為兩種模式都顯示、`target` 拿掉、`href` 改 `/levels`、任一預設標籤改回舊名）
  - Stage 1（sonnet）：PASS，無必修。七個 it 與兩條 E2E 名稱逐字一致；`0e68c7b`、`501390f` 時產品檔為舊標籤／無提示（真紅）；文案逐字、未宣稱等同等級或 DUPR；刪除行只在授權處；C6 grep 無輸出。建議：一致性 it 以空白拆名稱，名稱含空白時會失效（現況無，不處理）。
  - Stage 2（opus）：FAIL，必修 1——spec 要求「以視覺隱藏文字告知另開分頁」無測試守門：連結以部分比對 `/實力分級表/` 查詢，刪除 sr-only 文字或拿掉 `sr-only` class 皆綠。獨立 mutation：兩模式都顯示、拿掉 target、rel 只剩 noreferrer、href 改 `/levels`、文案改字、標籤改回舊名、`skillLevels` 改名、`value` 改 4 皆紅；等價條件、rel 只剩 noopener、拿掉底線三條對照組綠；E2E 拿掉 target 紅。建議：新分頁 E2E 的 `toBeVisible` 不驗 hash 捲動（首頁 `id` 改名仍綠）→ 加 `toBeInViewport`；提示可加 `aria-describedby`、鍵盤焦點框待手動確認（非 spec 要求，記錄不做）。跨引擎：chromium、webkit、mobile-safari 各 3 次、加 firefox 的試驗版各 2 次全綠。375px 截圖：提示折兩行、不擠壓、連結可辨識。
  - 修正（coordinator，`f815aba`）：連結改以首尾錨定的完整可及名稱 `/^實力分級表\s*（另開分頁）$/` 查詢（happy-dom 計算名稱時會在 span 前後插入空白），並斷言 `.sr-only` 文字為「（另開分頁）」；新分頁 E2E 加 `toBeInViewport`；test-plan 對應兩列同步補上。自驗：刪除 sr-only 文字、拿掉 `sr-only` class、連結內多一段文字三條變異皆紅（單元 9 → 1 failed）；E2E 首頁 `id="levels"` 改名轉紅；新分頁 test 於 chromium、firefox、webkit、mobile-safari、mobile-chrome 各 2 次全綠；`player-roster.spec.ts` chromium 全檔 6 passed。

## 5. 文件
Depends on: §3、§4

- [x] 5.1 設定層（文件）：`nextjs-pickball/CLAUDE.md` 架構總覽中 `/` 的描述由「Hero、TocBar、Part 01/02、Conclusion」改為含 Part 03（擊球術語、好習慣、實力分級）；commit（`docs:`）
  - 結果：`ed893a4`；架構總覽 `/` 條目改為 Part 01/02/03，並記錄資料檔位置、`/#levels` 連結與快速帶入名稱一致性的守門測試。

## 6. 指令驗收與合併前流程
Depends on: §5

- [x] 6.1 驗收（指令）C1：三段 typecheck 皆 exit 0
  - 結果（HEAD `523a688`，雙鎖，2026-11-28）：root、後端、核心三段 typecheck 皆 exit 0。
- [x] 6.2 驗收（指令）C2：lint（雙鎖）0 errors、warning 不多於基線
  - 結果（HEAD `523a688`，雙鎖）：0 errors／3 warnings（＝基線）。
- [x] 6.3 驗收（指令）C3：全套 test（雙鎖）三組皆綠；前端檔數＝基線＋3、測試數＝基線＋8
  - 結果（HEAD `523a688`，雙鎖）：前端 122 檔／1205 tests（＝基線 119／1197 ＋3／＋8）、後端 28／238、核心 10／31 全綠。
- [x] 6.4 驗收（指令）C4：build（雙鎖）exit 0；建置後 `git status --porcelain` 為空
  - 結果（HEAD `523a688`，雙鎖）：build exit 0，建置後 porcelain 空。
- [x] 6.5 驗收（指令）C6、C7、C8：舊標籤清除、`page.tsx` 不含資料、六個新檔存在且資料檔具型別 named export
  - 結果：C6 grep 無輸出（exit 1）；C7 `page.tsx` 不含三個資料識別字，diff 只有 3 個 import 與 Part 03 JSX 組合；C8 六檔存在，三個資料檔皆 `export const` 具型別標註。
- [x] 6.6 驗收（指令）C9、C10：`git diff main --stat` 範圍 ⊆ proposal Impact、既有測試只動授權處、主 spec／schemas／`docs/prd.md` 未動；validate 通過
  - 結果：C9 `git diff main --stat` 共 27 檔——產品 9（三個 section、三個資料檔、`page.tsx`、`PlayerForm.tsx`、`tocItems.ts`）、測試 7（三個資料檔測試、`tocItems.test.ts`、`PlayerForm.test.tsx`、兩個 E2E spec）、`nextjs-pickball/CLAUDE.md` 與本 change artifact；`openspec/specs`、`openspec/schemas`、`docs/` 無改動；既有測試刪除行 17 行，全在 test-plan 授權的 PlayerForm 五個 it（含其註解）與 player-roster 一個 test 及其上方註解內。C10 validate 通過。
- [x] 6.7 驗收（指令）C5，全瀏覽器 gate（coordinator）：`/tmp/cgate-add-skills-and-levels-guide.e2e` 由 coordinator 準備後執行 `/tmp/cgate2.sh add-skills-and-levels-guide`；各 project 數量＝基線＋6 且 0 failed，結果寫在本 task 後方
  - 結果（HEAD `5d433e9`，雙鎖，2026-11-28）：`/tmp/cgate2.sh` 與矩陣檔不存在，改以 coordinator 準備的 `/tmp/cgate-add-skills.sh` 依序跑六個 project（`--workers=2`）。`--list` 總數 chromium、firefox、webkit、mobile-chrome、mobile-safari 各 173（＝基線 167 ＋6）、user-data 49（＝基線）。結果：chromium 173 passed（首輪摘要被 ANSI 碼吃掉，以 `NO_COLOR` 重跑取得）、firefox 160、webkit 160、mobile-safari 160、mobile-chrome 170、user-data 49，皆 0 failed；差額為既有 spec（navbar-rwd、api-health、auth-proxy、navbar-account-entry 等）依瀏覽器條件 `test.skip`，新增兩個 spec 不含 skip。log 中的 Better Auth `State not found`／`Invalid password` 為既有 auth 測試刻意觸發的錯誤路徑。
- [x] 6.8 Final Code Review（opus，依 execution-plan）：結論與處置寫在本 task 後方；必修項處理並 commit 後才勾選（產品程式碼有改動時重跑 6.7）
  - 結果（opus）：PASS，無必修。三組命名與模式一致；`RATING_PRESETS`、`skillLevels`、spec 三方名稱一致；`/#levels`、`id="levels"`、`tocItems` 一致且有三則測試守住；範圍 ⊆ proposal Impact；測試增量 ＋3 檔／＋8 與實跑吻合。建議兩項皆已處理（`c25f940`）：`shotTerms.test.ts` Kitchen it 上方註明涵蓋三個資料檔；delta spec「窄螢幕閱讀實力分級不需水平捲動」THEN 與 test-plan 該列改寫為實際的逐列量測（validate 通過）。僅改註解與 artifact，未動產品碼，不需重跑 6.7。
- [x] 6.9 `/opsx:verify`：critical／warning／suggestion 全部逐項查證並處理（修正 commit 記在本 task 後方），直到報告全清才勾選
  - 結果（HEAD `7fb5e47`）：Completeness 33/35（未勾者為本項與 6.10 合併，屬流程後續）；6 條 Requirement、28 個 Scenario。有驗收行的 21 個 Scenario 其測試名稱逐字存在於指定檔；其餘 7 個為沿用主 spec 的 Scenario，主 spec 亦無驗收行，由 C7／C8 指令驗收與既有測試覆蓋。Correctness、Coherence 經 Stage 1／2、Final Code Review 與本次核對無偏離。CRITICAL 0／WARNING 0／SUGGESTION 0（Final 的兩條建議已於 `c25f940` 處理）。
- [x] 6.10 合併（coordinator）：在 `main` 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball merge --no-ff change/add-skills-and-levels-guide`，合併後由 coordinator 執行 archive；**不 push**（push 即觸發正式站部署，由使用者決定）
