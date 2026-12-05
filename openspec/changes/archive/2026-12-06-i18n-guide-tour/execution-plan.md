<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: i18n-guide-tour

## Mode

`subagent-driven`

本 change 分七組實作，依序各派一個全新 Implementer，逐 task commit（`test:`（RED）、`feat:`（GREEN））：

| 組 | tasks | 內容 | 主要檔案 |
|---|---|---|---|
| A | §2 | 中文快照 guard（兩份）、允許清單收窄 | `app/[locale]/{,tour/}page.zh-text.test.tsx`、`i18n/hardcoded-han-allowlist.ts` |
| B | §3 | 英文資料模組、`getGuideData` | `data/guide/*.en.ts`（9 檔）、`data/guide/guide-data.ts` |
| C | §4 | `home` namespace、Hero、目錄、client 範圍、首頁巢狀 provider | `components/guide/{Hero,HeroTourCta,TocBar}.tsx`、`i18n/client-namespaces.ts`、`app/[locale]/page.tsx` |
| D | §5 | Part 01 七檔改為 server component、`guide` 的規則段 key | `components/guide/{Court,Serve,Scoring,Fouls,Kitchen}Section.tsx`、`CourtDiagram.tsx`、`shared/MythRow.tsx` |
| E | §6 | Part 02／03、結論、價位星級、首頁 Part 標題與頁尾 | 其餘 guide 段落、`shared/{PriceStars,BrandCard}.tsx`、`Conclusion.tsx`、`app/[locale]/page.tsx` |
| F | §7 | 互動體驗六個 stage、進度條、跳過鈕、`/tour` 巢狀 provider | `components/tour/**`、`app/[locale]/tour/page.tsx` |
| G | §8 | E2E spec（只寫不跑） | `tests/e2e/i18n/{guide,tour}.spec.ts` |

每組完成後跑 Stage 1 → Stage 2；七組都完成後，§9 文件由 leader 自己寫，再由 Final Code Review 一次看完整個 diff（10.6）。§1、§9、10.1～10.5 由 leader 自己執行；10.7 起由 coordinator 執行。
**前提**：L5（`i18n-matchmaker-play`）已合併封存（skillLevels 英文模組由 L5 建立）；§1.2 完成對齊後才派 A 組。
**不用 git worktree**：在主 repo 的 `change/i18n-guide-tour` 分支上依序進行，**不可並行**（共用同一個工作樹）。順序 A → B → C → D → E → F → G（F 只依賴 C，但共用工作樹，仍序列）。
**A 組 2.1 MUST 是分支上第一個動到 `nextjs-pickball/` 的 commit**（中文快照在任何產品變動前拍下）。
新測試檔匯入尚不存在的符號時 RED 是型別錯誤；同一組內 RED → GREEN MUST 連續完成，組結束時 `pnpm -r exec tsc --noEmit` MUST exit 0（Stop hook 會擋主 worktree）。
**實作期間不執行 E2E**：G 組只寫 spec、跑 tsc 與 `playwright test --list`，不得執行 `playwright test`。

## Per-task contract

subagent 不繼承主對話 context。派工時 MUST **逐字貼進 prompt**：

1. **tasks.md 該組完整文字**，連同檔頭全部說明（TDD 規則、實作期間不執行 E2E、雙鎖、`.next` 清除、Stop hook、中文逐字不變、標註、範圍、授權改動）。
2. **test-plan.md 對應列**（五欄一字不改）＋檔頭全部說明：
   - A：`pickleball-guide-page`「中文首頁的文字與無障礙名稱與變更前逐字相同」、`tour-experience`「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」、`i18n`「指南的中文資料模組為逐檔永久允許項目」第一列
   - B：`pickleball-guide-page`「指南資料每語系一個模組並以結構一致性綁住」前五列（unit）
   - C：`pickleball-guide-page`「英文語系的 Hero…」「英文語系的目錄…」兩列、`i18n`「client 元件只收到所需的 namespace（MODIFIED）」整節、「翻譯的 rich text 標籤兩語系一致」整節
   - D：同 C 的 rich text 一節（作為已存在的守門）；`pickleball-guide-page`「中文首頁…」一列
   - E：`pickleball-guide-page`「首頁的英文語系呈現」unit 列、「指南資料每語系一個模組…」的 `client 元件不匯入…` 與 `英文語系的資料驅動段落…` 兩列、「英文版的台灣價位標示為台灣行情」unit 列
   - F：`tour-experience`「互動體驗的英文語系呈現」unit 列、`i18n`「指南的中文資料模組為逐檔永久允許項目」第二列
   - G：所有 Tier 為 e2e 的列（`pickleball-guide-page` 9 列中的 e2e、`tour-experience` 全部 e2e、`i18n` 兩列新 e2e）
   - 全組：「指令驗收」表
3. **相關 spec 片段**（`specs/<capability>/spec.md`，含全部 Scenario）：
   - A：`pickleball-guide-page`「首頁的英文語系呈現」、`tour-experience`「互動體驗的英文語系呈現」、`i18n`「指南的中文資料模組為逐檔永久允許項目」
   - B：`pickleball-guide-page`「指南資料每語系一個模組並以結構一致性綁住」「英文版的台灣價位標示為台灣行情」
   - C：`pickleball-guide-page`「首頁的英文語系呈現」、`i18n`「client 元件只收到所需的 namespace」（1.2 重貼後的版本）「翻譯的 rich text 標籤兩語系一致」
   - D、E：`pickleball-guide-page` 全文、`i18n`「翻譯的 rich text 標籤兩語系一致」
   - F：`tour-experience` 全文、`i18n`「指南的中文資料模組為逐檔永久允許項目」
   - G：三份 delta 全文
4. **相關 design 片段**：
   - 全組：Context、Goals、Non-Goals、「既有測試檔變動清單」、「與其他棒重疊的檔案」、Risks 全文、tasks 1.2／1.3 記入 Open Questions 的結論
   - A：「中文逐字守門——實作前拍下整頁快照」「`hardcodedHan` 允許清單的收窄步驟」「檔案 → 行數」表
   - B：「結構化資料『每語系一個模組』」「`skillLevels` 沿用 L5 的雙語模組」「台灣在地內容的標示」「英文資料模組」表全文、「新譯名」表
   - C：「段落改為 server component」「`TocBar` 例外」「namespace 與 client 範圍」「rich text 寫法」、`home` key 表、「新譯名」表
   - D、E：「段落改為 server component」「rich text 寫法」「台灣在地內容的標示」「SVG 與窄螢幕版面」（`CourtDiagram`）、「檔案 → 行數」表、`guide` key 表全文、「新譯名」表
   - F：「namespace 與 client 範圍」「rich text 寫法」「SVG 與窄螢幕版面」、`tour` key 表全文、「新譯名」表
   - G：「E2E 與執行時機」「SVG 與窄螢幕版面」「台灣在地內容的標示」
5. **既有介面與範本**（全文貼上）：
   - A：`app/[locale]/page.tsx`、`app/[locale]/tour/page.tsx`、`i18n/hardcoded-han-allowlist.ts`、`i18n/hardcodedHan.test.ts`、`app/[locale]/not-found.en.test.tsx`（渲染 async 頁面的範本）、`tests/i18n-mock.ts`
   - B：`data/guide/*.ts` 十個中文模組、`data/guide/{shotTerms,tocItems,priceStars}.test.ts`、`tests/cjk.ts`、`i18n/routing.ts`、`lib/sync/sync-status.keys.test.ts`（AST 匯入檢查範本）、L5 合併後的 `data/guide/skillLevels.en.ts` 與 `skillLevels.en.test.ts`（`.en.ts` 寫法範本）
   - C：`components/guide/{Hero,HeroTourCta,TocBar}.tsx`、`TocBar.test.tsx`、`messages/{zh-TW,en}.json`、`messages/messages.test.ts`、`i18n/{client-namespaces,pick-messages}.ts`、`i18n/client-namespaces.test.ts`、`app/[locale]/matchmaker/layout.tsx`（巢狀 provider 範本）、`tests/i18n-mock.ts`
   - D：七個目標檔、`shared/{Section,TipCard,HighlightBox,ComparisonTable}.tsx`、`MythRow.test.tsx`、B 組的 `guide-data.ts`、`messages/*.json`
   - E：十個目標檔、`app/[locale]/page.tsx`、`PriceStars.test.tsx`、`Conclusion.test.tsx`、`data/guide/priceStars.test.ts`、`app/emojiFree.test.ts`、B 組的 `guide-data.ts` 與 `data/guide/*.en.ts`
   - F：`components/tour/**` 非測試檔、`app/[locale]/tour/page.tsx`、C 組改過的 `app/[locale]/page.tsx`（巢狀 provider 寫法）、`messages/*.json`
   - G：`tests/e2e/i18n/{routing,namespaces,core-errors}.spec.ts`、`tests/e2e/specs/tour.spec.ts`、`playwright.config.ts`、`tests/cjk.ts`
6. **「不給你」清單**：其他組的 task、與本組無關的 capability spec、過去 change 的 artifact、overview.md、其他 `openspec/changes/i18n-*/`、`i18n-runbook-l1-l9.md`（leader 依需要摘錄術語表與硬規則）。缺 context 回報 `NEEDS_CONTEXT`。
7. **工作位置**：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/i18n-guide-tour`（environment.md）。禁止 `git worktree add`、切換分支、`git merge`、`git push`。

### 派工單必帶（逐條原樣貼進每一張派工單）

a. **指令裡禁止 `cd`，一律用絕對路徑**（`pnpm --dir <workspace 絕對路徑>`、`git -C <repo>`）。單檔測試照 tasks.md 檔頭（**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**）。
b. Implementer 交件前 MUST 自跑 mutation 並列出「幾次／改什麼／是否轉紅」。各組必做變異：
   - A：在 `CourtSection.tsx` 的一段中文多加一個空白、把某個 `<strong>` 的結束位置往後移一個字（全文不變，靠 `emphasis` 轉紅）、把 `ClosingStage.tsx` 的 aria-label 改一個字（2.1／2.2 應轉紅，驗完還原）；允許清單加回 `data/guide/` 目錄項目、10 項之一的 `removeIn` 改為 `"i18n-guide-tour"`、少列一個中文模組、多列 `data/guide/brands.en.ts` 或 `data/guide/guide-data.ts`（2.3 應轉紅）。對照組：允許清單項目重新排序，須維持綠。
   - B：英文模組刪一筆、兩筆對調、某 `priceStars` 改值、某 `recommended` 拿掉、表頭少一欄、某字串插入一個中文字、某字串改為小寫 `kitchen`、品牌名改為非中文名前綴、某 `.en.ts` 的 `import type` 改為值匯入（3.1 應轉紅）；某字串加 `NT$`（既有 `priceStars.test.ts` 應轉紅）；`getGuideData` 對 `en` 回傳中文、回傳展開後的複本（3.3 應轉紅）。對照組：英文模組改用不同的縮排與換行，須維持綠。
   - C：`Hero` 標章寫死中文；`home.heroTitle` 英文值拿掉 `<accent>`、或兩語系都拿掉（`rich-tags` 應轉紅；後者驗非空轉錨點不依賴 L5 的 `levelsHint`）；`TocBar` 固定用中文模組；`TocBar` 的 `href` 改用英文 `label`；`CLIENT_NAMESPACES.home` 加入 `"guide"`、`tour` 改為 `["tour", "sync"]`（4.5 應轉紅）。對照組：`Hero` 內抽出區域變數，須維持綠。`page.tsx` 傳錯範圍（例如 `CLIENT_NAMESPACES.shell`）單元測試抓不到，記錄為「由 E2E 涵蓋」。
   - D：`zh-TW.json` 的 `guide.court.p1` 多一個空白、`<strong>` 位置移一個字（2.1 應轉紅）；`en.json` 某值留一個中文字（`messages.test.ts` 應轉紅）；英文 `guide.serve.tip` 拿掉 `<strong>`（`rich-tags` 應轉紅）；`KitchenSection` 固定用中文 `kitchenMyths`（本組無測試轉紅，記錄為「由 6.3 涵蓋」）。對照組：調整 JSON key 順序，須維持綠。
   - E：`PriceStars` 英文名稱拿掉 `Taiwan`；英文 `twMarket.title` 拿掉 `NT$`；英文某值加 `NT$ 1,000`；`ShotTermsSection` 對英文也渲染中文模組同索引的 `chinese`；`BrandsSection` 固定用中文 `brands`；任一段落加回 `"use client"`（`client-data-imports` 應轉紅）；`page.tsx` 的 Part 標題寫死中文（6.5 應轉紅）。對照組：段落內抽出區域變數，須維持綠。
   - F：任一 stage 的 `ariaLabel` 寫死中文；英文 `playersLabel` 拿掉 `Taiwan`；`MaterialsSpectrumStage` 的 `cards` 留一個中文描述；允許清單加回任一 tour 項目（7.3 第二條 it 應轉紅）。對照組：stage 內抽出區域變數，須維持綠。印章字級與 provider 的錯誤單元測試抓不到，記錄為「由 E2E 涵蓋」。
   - G：不執行 E2E，免 mutation；改以 `--list` 確認 12 條名稱與 test-plan 逐字一致。
c. mutation harness 三重落地檢查：`src.count(old) == 1`、替換後 `new != old`、`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball --no-pager diff --stat -- <file>` 有輸出；每次變異後還原並確認 `git status` 乾淨。單檔測試輸出須含 `Test Files`。**快照檔（`__snapshots__/**`）在 mutation 期間 SHALL NOT 被重寫**：Vitest 不得帶 `-u`，變異後 `git status` 不得出現 `.snap` 變動。
d. Stage 2 Reviewer MUST 獨立再做 mutation，逐檔逐 key 機械盤點，不採信 Implementer 自述。
e. 紅燈宣稱一律用 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；刪允許清單項目的 RED commit 只改 `i18n/hardcoded-han-allowlist.ts` 與新測試檔）；查核不過改標 regression guard。**嚴禁改斷言偽造紅燈**。
f. **重負載雙鎖**：全套 eslint、全套 vitest、build 一律先 `/tmp/lock-fast.sh nextjspickball "<說明>"`（每秒輪詢 mkdir 鎖 `/tmp/heavy-compute.lock`）→ 取鎖後 `uptime` 確認 load < 20 → `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py；單檔測試免鎖。
g. **實作期間不執行 E2E**：任何角色都不跑 `playwright test`；E2E spec 只做 tsc 與 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`。清殘留 process 只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，**禁止 `pkill -f`**。E2E spec SHALL NOT 使用 `waitForTimeout`。
h. **`.next` 清除**：每次 build 前先停 dev server 再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`。
i. 編輯器診斷不可信，以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` 的 exit code 為準。測試一律顯式匯入 `describe`／`it`／`expect`／`vi`（`beforeEach`／`afterEach` 亦同）。
j. **禁止任何遠端 CF 操作**（deploy、d1 create、`--remote`、secret put）；只允許 `--local`、`--dry-run`。**測試帳密禁止寫進任何會被 commit 的檔案或 commit 訊息**。
k. **SHALL NOT 新增或升級任何相依**；SHALL NOT 改動 `openspec/specs/**`、`openspec/schemas/**`、其他 `openspec/changes/i18n-*/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`nextjs-pickball/data/guide/*.ts`（十個中文資料模組）、`data/tour/**`、`hooks/**`、`lib/**`、`components/tour/{TourShell,TourStage}.tsx`、`components/tour/shared/**`、`components/tour/stages/{kitchenScene,closingScene}.ts`、`components/guide/{PartDivider,shared/Section,shared/ComparisonTable,shared/HighlightBox,shared/TipCard}.tsx`、`app/site-document.tsx`、`app/[locale]/layout.tsx`、`middleware.ts`、`tests/setup.ts`、`tests/i18n-mock.ts`。需要時回報 `BLOCKED`。
l. **既有 it／test 的名稱一律不得修改；既有測試檔零修改**（design「既有測試檔變動清單」為 0 項）。中文以 §2 快照為準，**快照 SHALL NOT 以 `-u` 更新**；英文以 design 的 key 表與英文資料模組表逐字為準。介面文字不得含 emoji（產地國旗沿用中文模組的成對國旗）。
m. next-intl 只能在 React 元件與 `i18n/` 基礎建設內使用；`lib/**`、`hooks/**`、`data/**`、`@pickball/core` 不得匯入 next-intl。server 段落用 `useTranslations`／`useLocale`（同步）或 `getTranslations`（async），**不得**為了取翻譯而加 `"use client"`；client 元件不得匯入 `@/data/guide/`（`TocBar` 例外）。
n. Commit：Conventional Commits、繁體中文；**commit 訊息不得加任何 attribution／footer 行**（不加 Claude-Session、Generated、Co-Authored-By）。註解只寫「為什麼」，用繁體中文（台灣用語），不寫 change 名稱、task 編號或審查流程。
o. **本批（雙語系）硬規則與術語表**：runbook「本批（雙語系）硬規則——原樣寫進每一張派工單」十條與「術語表」整段，由 leader 逐字貼進每一張派工單（Implementer 與兩階段 Reviewer 皆同）；表內沒有的新術語以 design「新譯名」表為準（coordinator 若已裁定不同譯名，以裁定為準），兩者都沒有的回報 leader，不得自行定譯名。
p. 派出 subagent 之後不可結束回合；脈絡將盡就在派下一組**之前**乾淨停止，狀態寫進 design.md `## Open Questions` 並 commit 後回報。

## Roles

**任何角色 SHALL NOT 使用 `fable`；不使用 `haiku`。** 每次呼叫 Agent tool MUST 明確帶 `model`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：每組都有明確範本（L2 的巢狀 provider、L1～L3 的翻譯檔與測試替身、既有中文元件）與逐字的 key 表，sonnet 足以勝任。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**:
  - 同一組被同一 reviewer 連續退回 3 次（與 Escalation 一致）
  - A 組整頁渲染在 happy-dom 失敗且改逐元件快照仍無法穩定
  - D、E 組段落移除 `"use client"` 後 build 報 server／client 邊界錯誤（例如 server 元件被 client 元件匯入）且原因不明
  - C、F 組加入巢狀 provider 後 build 路由表出現非預期的 ƒ
  - F 組英文 SVG 文字無法在不改圖形座標的前提下放進框內
- **self-review checklist**（自查準則，不逐項勾選；實際結果見 tasks.md 各 task 紀錄）：
  - [ ] 每個 RED 的紅燈輸出已貼出；regression guard 已誠實標註
  - [ ] 2.1／2.2 中文快照綠，且 `git status` 沒有 `.snap` 變動
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` 只含本組 tasks 列出的檔案與本 change artifact
  - [ ] `tsc` exit 0；改動的前端檔 ESLint 0 errors

### Spec Reviewer（Stage 1）

- **default_model**: `sonnet`
- **rationale**：對照 Scenario 與測試名稱、檢查是否越界、逐條核對譯文與中文字面量，需要中等判斷力。
- **required first action**：覆述收到的 spec／test-plan 片段標題；對不上回報 `NEEDS_CONTEXT`。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 每個 Scenario 都有對應測試，it／test 名稱與 spec 驗收錨點逐字一致
  - [ ] RED 對應正確 Scenario 且為真紅（依 e 機械複驗）；regression guard 有標註
  - [ ] 沒有做 spec 沒要求的事：改中文資料模組、改中文文案（快照未更新）、把 `guide` 登記進 client 範圍、為段落加 `"use client"`、在翻譯檔放金額、改動既有測試、修內容勘誤
  - [ ] 「不改」清單中的檔案未改動；既有測試檔零修改
  - [ ] 英文值與 design key 表、英文資料模組表、術語表逐字一致；`en` 與 `zh-TW` 的 key 集合、ICU 參數、rich text 標籤一致
- **SHALL NOT**：評論命名與結構。

### Code-Quality Reviewer（Stage 2）

- **default_model**: `opus`
- **rationale**：server／client 元件邊界、巢狀 provider 的範圍、`t.rich` 與 JSX 空白規則、SVG 版面與 mutation 守門強度，需要最強判斷力。
- **required first action**：同 Stage 1。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 各組審查紀錄）：
  - [ ] 獨立 mutation（b～d），含對照組
  - [ ] 指南資料只有 `getGuideData` 一個選取入口；沒有第二份語系對照（例如元件內 `locale === "en" ? … : …` 選資料）
  - [ ] server 段落沒有 hook 以外的 client 依賴；client 外框（`Section`、`TipCard` 等）只收 ReactNode，不收翻譯函式
  - [ ] rich text 處理函式沿用原本的 class 與元素，沒有改變中文 DOM 結構（快照與既有 `Conclusion.test.tsx` 的 `parentElement` 斷言佐證）
  - [ ] 測試失敗訊息足以定位（一致性測試列出模組、索引、欄位；rich text 測試列出 key）
- **SHALL NOT**：重新爭論規格。風格分歧時既有 codebase 風格勝出。

### Final Code Reviewer

- **default_model**: `opus`
- **rationale**：七組橫跨資料、翻譯、元件、頁面與 E2E，需要一次看完整個 diff，確認 L8 會照抄的資料模組寫法一致。
- **when**：§2～§9 全部勾完後一次（tasks 10.6）。
- **review checklist**（審查準則，不逐項勾選；實際結論見 tasks.md 10.6 紀錄）：
  - [ ] 各段落取翻譯與資料的寫法一致（同一種 `useTranslations("guide")`＋`getGuideData(useLocale())` 形式），可直接作為 L8 範本
  - [ ] `guide`／`home`／`tour` 的 key 命名一致（`*Label` 為 region 名稱、`*Title` 為含 `<accent>` 的標題、`tag`／`title`／`p<n>`／`tip`／`tipLabel` 段落慣例）
  - [ ] `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main...HEAD --stat` ⊆ proposal Impact；主 spec、schemas、`docs/`、lockfile、中文資料模組無改動
  - [ ] 測試檔數＝基線＋前端 15；既有測試檔 0 變動；允許清單沒有 `removeIn: "i18n-guide-tour"` 項目
- **SHALL NOT**：重審單一 task 細節。

## Escalation

- 同一組被同一 reviewer **連續退回 3 次** → Implementer 升 `opus` 重派。
- Spec Reviewer 判斷前後不一致 → 升級給人類，結論補進 design.md Open Questions。
- Code-Quality 與 Implementer 風格分歧 → 既有 codebase 風格勝出。
- 任一階段 BLOCKED 超過 30 分鐘 → 升級給人類。
- **本 change 專屬**：
  - 1.2 發現 L5 尚未合併封存，或 L5 的 skillLevels 形狀與 design 不同且無法依 design 備案處理 → 停止並回報 coordinator
  - 1.2 發現 L6 封存後的主 spec「client 元件只收到所需的 namespace」本文仍逐項列範圍、沒有 Scenario「登記的範圍」（L4 未照裁定改結構），或追加後本文超過 500 字 → 停止並回報 coordinator，不得自行改寫其他棒的句子
  - 1.3 查證結果與 design 不同（server 段落在巢狀 provider 下取不到 request 語系、`t.rich` 結果不能傳給 client 元件、替身不支援 `t.rich`）→ 停止並回報 coordinator
  - 中文快照轉紅而原因是 JSX 空白規則與翻譯值不一致以外的事（例如 motion 渲染差異）→ 停止回報，不得更新快照
  - 需要修改任何既有測試檔才能綠 → 停止回報，屬範圍變更
  - 發現必須改中文資料模組、`Section` 等 client 外框、`hooks/**`、`lib/**` 或新增相依才能達成 → 停止並升級

## 合併前流程（coordinator）

1. 獨立驗證（runbook「標準流程」4；不含 E2E）。
2. `/opsx:verify`（10.7）：critical／warning／suggestion 全部處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`）。
3. 最終 HEAD 的 preview curl 矩陣（10.8，含 `/en`、`/en/tour`）。
4. 全瀏覽器 gate（10.9；整棒唯一一次 E2E）。gate 期間改過程式碼就重跑 10.8。
5. `git merge --no-ff change/i18n-guide-tour`（在 `main`）→ archive（10.10）。**不 push**（D3）。

## Model selection principle

用能勝任該角色的最弱模型；Implementer 下限 `sonnet`、審查 `sonnet`／`opus`，**任何情況不得使用 `fable`、不使用 `haiku`**。每次 Agent 呼叫明確帶 `model`。
