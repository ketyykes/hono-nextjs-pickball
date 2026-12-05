# Tasks: i18n-guide-tour

> **TDD 三步**（root `CLAUDE.md`）：RED（先寫失敗測試，以單檔指令在 shell 實際看到紅燈並貼出輸出）→ GREEN（最小實作至綠）→ REFACTOR（無壞味道註記 skipped）。
> 單檔測試（免鎖；**`--run` 前不可加 `--`**；**不要用 `pnpm --dir <root> --filter ./<ws>`**，cwd 不在 root 時會 "No projects matched" 且 exit 0）：
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`（本 change 只動前端）。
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
> **紅燈要是真的**：加入即綠者 MUST 誠實標註 regression guard，**SHALL NOT 用「改斷言看紅再改回」偽造紅燈**。紅燈宣稱一律以 `git show <RED commit>^:<path>` 機械複驗（新測試檔在 RED 前不存在；產品檔在 RED 前後內容相同；刪允許清單項目的 RED 只改 `i18n/hardcoded-han-allowlist.ts`）。
> RED 若因匯入尚不存在的符號而成為型別錯誤，主 repo 的 Stop hook 會擋：**RED 與對應 GREEN MUST 在同一個 subagent 任務內連續完成**，組結束時 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` MUST exit 0。
>
> **中文逐字不變**：§2 拍下的兩份中文快照為準，**任何人 SHALL NOT 以 `-u` 更新**；快照轉紅代表中文被改動，修產品程式碼而不是快照。`data/guide/*.ts` 十個中文資料模組 SHALL NOT 修改。
> 英文值以 design「翻譯檔 key」與「英文資料模組」兩表逐字為準；表內沒有的新譯名回報 leader，不得自行定譯名。
>
> **標註**：`TDD`；`regression guard`；`E2E 驗收（合併前 gate）`；`設定層`（文件；TDD 例外層，以指令驗收）；`驗收（指令）C<n>`（定義見 test-plan「指令驗收」）。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、禁止任何遠端 CF 操作、**不 push**。
> **授權改動的既有測試**：無（design「既有測試檔變動清單」為 0 項）。**既有測試檔零修改，既有 it／test 的名稱一律不得修改**；需要修改才能綠時停下回報 coordinator。
> **授權改動的主 spec**：無（delta 在 archive 時同步）。

## 1. 對齊與查證（leader，不寫產品程式碼）

- [x] 1.1 驗收（指令）C1：確認分支為 `change/i18n-guide-tour`、工作樹除本 change artifact 外乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 lockfile 零變動；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、三段型別檢查、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（各 project 數量）；
  清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`，記錄前端路由表，並以 `grep -rlF` 記錄中文 `shotTerms[0].description` 在 `nextjs-pickball/.next/static/chunks` 的命中（C11 對照組）；回填 environment.md Verification 並 commit（`chore:`）
- [x] 1.2 驗收（指令）C2：對齊 `main`（若 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log main --oneline` 找不到 L5 `i18n-matchmaker-play` 的合併與封存 commit，停下回報 coordinator，不得開工）：
  ① **L5 的 skillLevels**：依 design「`skillLevels` 沿用 L5 的雙語模組」三點核對（`data/guide/skillLevels.en.ts` 的 `skillLevelsEn` 存在且型別為 `SkillLevel`、含 10 級說明、L5 的 `skillLevels.en.test.ts` 存在；允許清單中 `data/guide/skillLevels.ts` 仍被涵蓋）；不同時停下回報 coordinator；另核對 L8 若已合併，其 `.en.ts`／選取器寫法與 design 一致，差異記入 Open Questions 第 2 點；
  ② **主 spec**：讀 L6 封存後的 `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」（依 coordinator 裁定，L4 已把本文改為只寫原則並建立 Scenario「登記的範圍」，L5、L6 已在該 Scenario 追加）；本 change 的 MODIFIED **以該主 spec 原文為底重寫**，只做三處追加：Scenario「登記的範圍」的 THEN 追加 `home`（`home`，`app/[locale]/page.tsx`）、`tour`（`tour`，`app/[locale]/tour/page.tsx`）兩個範圍與「`guide` 為 server 專用，不在任何範圍內」並把範圍總數由四改六（其驗收句為各棒逐字相同的中性寫法，不改）；最後加「首頁與互動體驗頁的範圍」（含 it「guide namespace 不登記在任何範圍」）「首頁與互動體驗頁的 HTML 只含該頁的翻譯」兩個 Scenario；**本文不改**，L4～L6 的 Scenario（含 L5 改名後的 errors it 名稱）逐字保留。以 python difflib 確認除此之外逐字相同、本文 ≤ 500 字；主 spec 本文仍逐項列範圍或沒有 Scenario「登記的範圍」時停下回報 coordinator，不得自行改寫其他棒的句子；`pickleball-guide-page`、`tour-experience` 主 spec 若有新 Requirement 與本 change 的 ADDED 重名或矛盾，停下回報；
  ③ **檔案**：依 design「與其他棒重疊的檔案」逐列核對 `i18n/client-namespaces.ts`（其他棒新增的範圍）、`messages/*.json`（`guide`、`home` 未被占用；`tour` 只有 `metaTitle`／`metaDescription`）、`i18n/hardcoded-han-allowlist.ts`（四項 `removeIn: "i18n-guide-tour"` 仍在）、`nextjs-pickball/CLAUDE.md` 多語系段；
  ④ **盤點**：以 `hardcodedHan` 同款 AST 掃描重算 design「檔案 → 行數」表，行數漂移只更新表格；
  ⑤ **既有測試**：重跑 design「既有測試檔變動清單」的 grep（`setTestLocale`、匯入 `@/data/guide/`、`@/components/guide/`、`@/components/tour/` 的測試檔，含 `tests/e2e/**`），其他棒新增的測試若落在本 change 範圍，逐檔判斷是否受影響，需要修改時停下回報；
  ⑥ **術語表**：design「新譯名」已整合進 runbook 術語表「Wave 3 追加」（含術語整合裁定與「Kitchen 全稱規則」）；兩者若仍有出入，以 runbook 為準改 design 的 key 表與英文資料模組表；
  ⑦ **既有 rich 值**：列出 L5 封存後（含 L4、L6）`messages/{zh-TW,en}.json` 中所有含標籤的值（預期至少 `players.form.levelsHint` 的 `<link>`、`<srOnly>`），確認兩語系標籤集合一致、本棒 `rich-tags.test.ts` 的標籤擷取規則（`/<\/?([a-zA-Z][\w-]*)>/g`）不會誤判它們，且沒有其他棒已建立同名測試或同名 Requirement；有衝突時停下回報；
  `DO_NOT_TRACK=1 openspec validate i18n-guide-tour --strict` exit 0 後 commit（`docs(openspec):`），對齊結果記入 design.md Open Questions
- [x] 1.3 驗收（指令）C3：Context7 查證 next-intl 4.16.3（`resolve-library-id` → `query-docs`），design Open Questions 第 6 點的五項逐一記錄結論：
  ① 同步 server component 內的 `useTranslations`／`useLocale`，在 server `page.tsx` 包了巢狀 `NextIntlClientProvider` 之下仍取得 request 語系與完整 messages；
  ② server 端 `t.rich` 回傳的 ReactNode 可作為 `children`／props 傳給 client 元件；
  ③ 測試替身（`tests/i18n-mock.ts` 的 `createTranslator`）支援 `t.rich`，標籤缺處理函式時經 `onError` 丟錯（寫一個不 commit 的暫存測試確認）；
  ④ 撇號緊接 `<`、`{` 時的 ICU 跳脫；
  ⑤ `render(await HomePage(...))` 在 happy-dom 可行（暫存測試確認，不 commit）。
  任一項與 design 不同時停下回報 coordinator，不得自行改設計

## 2. 中文快照與允許清單收窄（A 組）

Depends on: §1

- [x] 2.1 regression guard：新增 `nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it「中文首頁的文字與無障礙名稱與變更前逐字相同」（`zh-TW` 下渲染首頁，`{ text, ariaLabels, emphasis }` 以 `toMatchSnapshot()` 比對；`emphasis` 為選擇器 `strong, h1 span, h2 span, p span` 各元素的 `textContent`，守住 rich text 標籤的位置，見 design「中文逐字守門」）；單檔執行產生 `__snapshots__/page.zh-text.test.tsx.snap`，與測試檔同一個 commit（`test:`）提交。**MUST 是本分支第一個動到 `nextjs-pickball/` 的 commit**。整頁渲染不可行時改為逐元件快照（19 個 guide 元件），理由記入 design Open Questions
- [x] 2.2 regression guard：新增 `nextjs-pickball/app/[locale]/tour/page.zh-text.test.tsx`，it「中文互動體驗頁的文字與無障礙名稱與變更前逐字相同」，同 2.1；commit（`test:`）
- [x] 2.3 RED（TDD）：新增 `nextjs-pickball/i18n/hardcoded-han-guide.test.ts`，it「指南的中文資料模組為 10 個逐檔永久允許項目」（只寫這一條；第二條在 7.3）；單檔執行貼出紅燈（`data/guide/` 仍為目錄項目）
- [x] 2.4 GREEN（TDD）：`nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 收窄（design「`hardcodedHan` 允許清單的收窄步驟」1）：`data/guide/` 目錄項目換成 10 個逐檔永久項目（`removeIn: null`）；`components/guide/` 換成 20 個逐檔項目、`components/tour/` 換成 8 個逐檔項目（皆 `removeIn: "i18n-guide-tour"`，`reason` 沿用原目錄項目）；`app/[locale]/page.tsx` 不動；2.3 綠，既有 `i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts` 綠（零修改）；commit（`test:` 2.3、`feat:` 2.4 各一）

> **A 組紀錄**（2026-12-05）：2.1 `08f23d5c`、2.2 `5a98669b`（regression guard，快照於產品變動前拍下；2.1 為分支上第一個動到 `nextjs-pickball/` 的 commit）；2.3 RED `2cf5fb8a`（`expected [ 'nextjs-pickball/data/guide/' ] to deeply equal [ …(10) ]`，`git show 2cf5fb8a^:` 確認測試檔不存在）；2.4 GREEN `677cf65d`（guide 20、tour 8 逐檔項目，`data/guide/` 10 個永久項目）。Stage 1 sonnet APPROVED；Stage 2 opus APPROVED（獨立 mutation 21 項，`<strong>`→`<span>` 一項綠為守門缺口，列建議）。採納 Stage 2 有時效的建議，在任何產品變動前重拍快照 `3db1826c`：`emphasis` 記錄標籤名、新增 `blocks` 分段（`join` 等於 `text`）、允許清單斷言列出路徑；leader 以 python 機械比對新舊快照 `text`／`ariaLabels` 逐字相同、`emphasis` 去前綴後逐項相同。

## 3. 英文資料模組與選取器（B 組）

Depends on: §2

- [x] 3.1 RED（TDD）：新增 `nextjs-pickball/data/guide/bilingual.test.ts`，四個 it（「英文資料模組與中文版的筆數、順序與識別欄位一致」「英文資料模組只以型別匯入中文模組」「英文資料模組不含中日韓字元」「英文資料模組的 Kitchen 一律首字大寫」；`skillLevels` 不比對，由 L5 的測試綁住）；單檔執行貼出紅燈（9 個 `.en.ts` 不存在）
- [x] 3.2 GREEN（TDD）：新增 `nextjs-pickball/data/guide/{tocItems,courtComparison,kitchenMyths,paddleMaterials,paddleWeights,brands,twMarketPrices,shotTerms,playHabits}.en.ts`，匯出名照 design「結構化資料每語系一個模組」（中文匯出名加 `En`），內容逐字照 design「英文資料模組」表，型別只以 `import type` 取自中文模組（`shotTermsEn` 為 `readonly Omit<ShotTerm, "chinese">[]`）；3.1 綠；既有 `data/guide/*.test.ts`（含金額守門 `priceStars.test.ts` 與 L5 的 `skillLevels.en.test.ts`）、`app/emojiFree.test.ts` 綠；commit（`test:`、`feat:`）
- [x] 3.3 RED（TDD）：新增 `nextjs-pickball/data/guide/guide-data.test.ts`，it「依語系回傳對應語系的指南資料」；單檔執行貼出紅燈（模組不存在）
- [x] 3.4 GREEN（TDD）：新增 `nextjs-pickball/data/guide/guide-data.ts`（`GuideData`、`Record<Locale, GuideData>`、`getGuideData`，英文 `skillLevels` 為 L5 的 `skillLevelsEn`；檔頭繁中註解寫明只在 server 端呼叫；design「結構化資料每語系一個模組」）；3.3 綠；commit（`test:`、`feat:`）

> **B 組紀錄**（2026-12-05）：3.1 RED `3017b79a`（`Failed to resolve import "./tocItems.en"`，`Test Files 1 failed`；`git show 3017b79a^:` 確認測試檔與 `.en.ts` 皆不存在）；3.2 GREEN `6556b827`（9 個 `.en.ts`，`data/guide`＋`app/emojiFree.test.ts` 8 檔 22 tests 綠，含 `priceStars.test.ts`、`skillLevels.en.test.ts`）；3.3 RED `91ce9738`（`Failed to resolve import "./guide-data"`）；3.4 GREEN `e0a50617`。Implementer mutation 18 項符合預期。Stage 1 sonnet APPROVED（英文值與 design 表機械逐字比對全數相同、九檔零 `NT$`、中文模組零變動）。Stage 2 opus CHANGES_REQUESTED（獨立 mutation 56 項）：必修①`GuideData.shotTerms` 改兩語系聯集，否則段落以 `"chinese" in term` 收窄後為 `unknown`（探針 TS2322）；必修②中文模組匯入判定改與 `skillLevels.en.test.ts` 同樣的路徑樣式（`../guide/tocItems` 值匯入原本漏網）；並採納建議：移除「myth 短於 fact」脆弱不變量（合法措辭修訂會誤報）改為非空白且不相等、Kitchen 檢查的 `.id` 豁免收窄至 `tocItemsEn[n].id`、目錄同步檢查、失敗訊息帶欄位名。修正 `f53ff4c6`（fix）、`f19b2785`（test）；Stage 2 複審 APPROVED（10 項 mutation 符合預期）。已知限制（測試註解已寫明）：`kitchenMyths` 的迷思／事實對調與整筆對調、`playHabits` 組內兩條對調不在結構測試範圍，由逐字比對涵蓋。

## 4. Hero、目錄與 client 範圍（C 組）

Depends on: §3

- [x] 4.1 RED（TDD）：新增 `nextjs-pickball/components/guide/Hero.en.test.tsx`（it「英文語系的 Hero 顯示英文標章、標題、統計與 CTA」）與 `nextjs-pickball/messages/rich-tags.test.ts`（it「每個 key 在兩個語系使用相同的 rich text 標籤」；非空轉錨點為 `home.heroTitle` 兩語系皆含 `accent`，故在本組寫；L5 的 `players.form.levelsHint` 已含標籤，一致性部分本身會綠，紅燈只來自 `home.heroTitle` 不存在）；同一個 commit 刪除允許清單的 `components/guide/Hero.tsx`、`components/guide/HeroTourCta.tsx` 兩項；單檔執行 `Hero.en.test.tsx`、`rich-tags.test.ts`（`home.heroTitle` 不存在）與 `i18n/hardcodedHan.test.ts` 貼出紅燈
- [x] 4.2 GREEN（TDD）：`messages/{zh-TW,en}.json` 新增 `home` namespace（`tocLabel` 以外的 11 個 key，逐字照 design 表；`heroTitle` 用 `<accent>`）；`Hero.tsx`、`HeroTourCta.tsx` 改用 `useTranslations("home")`（`heroStats` 常數改為 key 清單）；4.1 三檔綠、`messages/messages.test.ts` 綠、2.1 中文快照綠；commit（`test:`、`feat:`）
- [x] 4.3 RED（TDD）：新增 `nextjs-pickball/components/guide/TocBar.en.test.tsx`，it「英文語系的目錄列出 13 個英文錨點連結且 href 不變」；同一個 commit 刪除允許清單的 `components/guide/TocBar.tsx`；單檔執行貼出紅燈
- [x] 4.4 GREEN（TDD）：`home.tocLabel`；`TocBar.tsx` 依 `useLocale()` 在 `tocItems` 與 `tocItemsEn` 間選取（design「`TocBar` 例外」；`useScrollSpy` 的 id 清單不變）；4.3 綠、既有 `TocBar.test.tsx` 綠（零修改）、2.1 綠；commit（`test:`、`feat:`）
- [x] 4.5 RED（TDD）：新增 `nextjs-pickball/i18n/client-namespaces-guide-tour.test.ts`，it「guide namespace 不登記在任何範圍」（regression guard，加入即綠）與「首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide」（RED）；單檔執行貼出後者紅燈
- [x] 4.6 GREEN（TDD）：`i18n/client-namespaces.ts` 新增 `home: ["home"]`、`tour: ["tour"]`；`app/[locale]/page.tsx` 以 `getMessages()`＋`pickMessages(messages, CLIENT_NAMESPACES.home)` 的巢狀 `NextIntlClientProvider` 包住頁面內容（寫法照抄 `app/[locale]/matchmaker/layout.tsx`）；4.5 綠、既有 `i18n/client-namespaces.test.ts`、`messages/messages.test.ts` 綠、2.1 綠；commit（`test:`、`feat:`）

> **C 組紀錄**（2026-12-05）：4.1 RED `77382ca0`（`Hero.en`：`Cannot read properties of undefined (reading 'heroBadge')`；`rich-tags`：`zh-TW 缺 home.heroTitle`；`hardcodedHan` 列出 Hero.tsx 6 行、HeroTourCta.tsx 2 行）；4.2 GREEN `f9247f28`；4.3 RED `86237830`（`TocBar.en` 因 `home.tocLabel` 不存在而紅、`hardcodedHan` 列出 TocBar.tsx:35）；4.4 GREEN `f92f98aa`；4.5 RED `26b46c89`（「首頁範圍恰為 home…」`expected undefined to deeply equal ['home']`；「guide namespace 不登記在任何範圍」加入即綠，regression guard）；4.6 GREEN `830e22dc`；補強 `7fd11764`（`TocBar.en` 加錨點 id→英文標籤對照，GREEN 後新增，抓 `tocItemsEn` 內只對調 label）。`git cat-file -e <RED>^:<path>` 確認三個 RED 的新測試檔皆不存在、RED commit 只含測試檔與允許清單刪除。Implementer mutation 12 項符合預期。Stage 1 sonnet APPROVED（`home` 12 key 兩語系與 design 表、中文與原 JSX 逐字相同）。Stage 2 opus APPROVED（獨立 mutation 25 項；`page.tsx` 傳錯範圍單元測試抓不到，由 G 組 `guide.spec.ts` 英文首頁 E2E 涵蓋）；採納三項建議由 leader 做 REFACTOR `c7e1ba09`（`TocBar` 以 `Record<Locale, …>`、兩個英文測試改用型別化的 `enMessages.home`、範圍測試拿掉 RED 期的過渡型別）。`HeroTourCta` 的 Button 加 `h-auto min-h-9 max-w-full whitespace-normal` 為英文窄螢幕防溢出（中文快照不變，單行高度同 36px），由 E2E 驗收。

## 5. Part 01 規則段改為 server component（D 組）

Depends on: §4

- [x] 5.1 RED（TDD）：刪除允許清單的 `components/guide/{CourtSection,CourtDiagram,ServeSection,ScoringSection,FoulsSection,KitchenSection}.tsx`、`components/guide/shared/MythRow.tsx` 七項（本 task 不新增測試檔，紅燈來源為既有 `hardcodedHan.test.ts`；英文呈現由 6.3、6.5 的測試涵蓋）；單檔執行 `i18n/hardcodedHan.test.ts` 貼出紅燈並列出七個檔名
- [x] 5.2 GREEN（TDD）：`messages/{zh-TW,en}.json` 新增 `guide` namespace 的 `court.*`、`serve.*`、`scoring.*`、`fouls.*`、`kitchen.*`、`common.mythLabel`、`common.factLabel`（逐字照 design 表；`<br />` 處拆 key）；七個檔移除 `"use client"`，以 `useTranslations("guide")`／`t.rich` 取文案，`CourtSection`、`KitchenSection` 以 `getGuideData(useLocale())` 取 `courtComparison`、`kitchenMyths`；5.1 綠、`messages/rich-tags.test.ts` 與 `messages/messages.test.ts` 綠、2.1 中文快照綠、既有 `MythRow.test.tsx`、`Section.test.tsx` 綠；commit（`test:`、`feat:`）

> **D 組紀錄**（2026-12-05）：5.1 RED `4e00aaf6`（只改允許清單；`hardcodedHan.test.ts` `Tests 1 failed | 4 passed`，未涵蓋恰為七個檔；七個產品檔在 RED 前後相同）；5.2 GREEN `50805252`（`guide` 46 key；七檔移除 `"use client"`，`CourtSection`／`KitchenSection` 以 `getGuideData(useLocale())` 取資料）。Implementer mutation 7 項符合預期，英文渲染探針（未 commit）七個元件無缺 key、無漢字。Stage 1 sonnet APPROVED（46 key 兩語系與 design 表逐字相同；以 `/tmp` 副本對七個元件比對變更前後 zh-TW `innerHTML` 完全相同；RED 樹實跑轉紅）。Stage 2 opus APPROVED（獨立 mutation 18 項）；採納建議 S1 由 leader 做 REFACTOR `324ac864`（新增 `components/guide/shared/rich-text.tsx` 匯出共用 `strong` handler，五個段落改匯入，供 E 組沿用）。已知缺口（不擋）：`<br />` 切點前後移一字（兩個相鄰 key 同時改）中文快照抓不到——快照以 `textContent` 為準；本組 DOM 已由 Stage 1 的 `innerHTML` 比對確認。單元測試抓不到、由 E 組或 E2E 涵蓋：`KitchenSection`／`CourtSection` 固定用中文資料（6.3）、`Court`／`Kitchen` 加回 `"use client"`（6.3 `client-data-imports`）、`Serve`／`Scoring`／`Fouls`／`CourtDiagram`／`MythRow` 加回 `"use client"`（合併前 E2E）。

## 6. Part 02／03、結論與首頁組合（E 組）

Depends on: §5

- [x] 6.1 RED（TDD）：新增 `nextjs-pickball/components/guide/shared/PriceStars.en.test.tsx`（it「英文語系以 aria-label 表達台灣價位星級」）與 `nextjs-pickball/messages/tw-market-label.test.ts`（it「英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變」「翻譯檔不含金額」）；同一個 commit 刪除允許清單的 `components/guide/shared/PriceStars.tsx`、`components/guide/TwMarketSection.tsx`；單檔執行三檔貼出紅燈
- [x] 6.2 GREEN（TDD）：`guide.common.{priceStars,recommended}`、`guide.twMarket.*`；`PriceStars.tsx`、`BrandCard.tsx`、`TwMarketSection.tsx` 移除 `"use client"`，`TwMarketSection` 以 `getGuideData` 取資料（design「台灣在地內容的標示」）；6.1 三檔綠、既有 `PriceStars.test.tsx`、`data/guide/priceStars.test.ts` 綠、2.1 綠；commit（`test:`、`feat:`）
- [x] 6.3 RED（TDD）：新增 `nextjs-pickball/components/guide/sections.en-data.test.tsx`（it「英文語系的擊球術語卡片不顯示中文名稱列」「英文語系的資料驅動段落顯示英文資料」）與 `nextjs-pickball/components/guide/client-data-imports.test.ts`（it「client 元件不匯入指南資料模組（目錄列除外）」）；同一個 commit 刪除允許清單的 `components/guide/{MaterialsSection,SpecsSection,BrandsSection,StarterSection,ShotTermsSection,PlayHabitsSection,SkillLevelsSection}.tsx` 七項；單檔執行三檔貼出紅燈
- [x] 6.4 GREEN（TDD）：`guide.{materials,specs,brands,starter,shots,habits,levels}.*`；七個段落移除 `"use client"`，以 `getGuideData(useLocale())` 取資料；`ShotTermsSection` 以 `"chinese" in term` 決定是否渲染中文名稱列；6.3 三檔綠、既有 `data/guide/*.test.ts`、`app/emojiFree.test.ts` 綠、2.1 綠；commit（`test:`、`feat:`）
- [x] 6.5 RED（TDD）：新增 `nextjs-pickball/app/[locale]/page.en.test.tsx`（it「英文語系的首頁文字與無障礙名稱不含中日韓字元」「英文語系的首頁顯示英文的 Part 標題與頁尾」）；同一個 commit 刪除允許清單的 `components/guide/Conclusion.tsx` 與 `app/[locale]/page.tsx`；單檔執行貼出紅燈
- [x] 6.6 GREEN（TDD）：`guide.{part01Title,part02Title,part03Title,footer}`、`guide.conclusion.*`；`Conclusion.tsx` 移除 `"use client"` 改用 `useTranslations("guide")`；`app/[locale]/page.tsx` 以 `getTranslations("guide")` 取 Part 標題與頁尾；6.5 綠、既有 `Conclusion.test.tsx` 綠、2.1 綠、`i18n/hardcodedHan.test.ts` 綠；commit（`test:`、`feat:`）
- [x] 6.7 REFACTOR：檢查 §4～§6 是否留下未使用的匯入、重複的 `getGuideData(useLocale())` 寫法或過時註解（例如註解仍寫「client component」）；無壞味道註記 skipped

> **E 組紀錄**（2026-12-06）：6.1 RED `e56508e1`（`PriceStars.en` 名稱仍為中文；`tw-market-label` 兩條紅——`en.guide.twMarket` 不存在、「至少一個值含 `NT$`」非空轉斷言失敗；`hardcodedHan` 命中 2 檔 11 行）；6.2 GREEN `b198fc05`；6.3 RED `347acd39`（`sections.en-data` 兩條紅——說明與品牌產地仍為中文；`client-data-imports` 多出 6 個段落以值匯入；`hardcodedHan` 命中 7 檔 32 行）；6.4 GREEN `c2458efd`（同時修正 6.3 測試本身兩處錯：品牌名兩語系相同者不做「中文名不得出現」檢查、好習慣標題改由 `[data-habit-list]` 定位；Stage 1 將 6.4 版測試放回 `347acd39` 產品碼實跑仍全紅，判定非放寬）；6.5 RED `a707839a`（命中 Part 標題、結論、頁尾 5 段中文；`guide.conclusion` 不存在）；6.6 GREEN `ff651614`；補強 `1259fb57`（擊球術語說明特徵片段）。6.7 REFACTOR skipped（無未使用匯入；`getGuideData(useLocale())` 為 design 選定寫法且各取不同欄位；無過時註解；Stage 2 複核同意）。Implementer mutation 16 項符合預期；變更前後 zh-TW `innerHTML` 逐元件比對（九個元件＋整頁）相同，唯一差異為 `PlayHabitsSection` 新增的 `data-habit-list` 測試定位屬性。Stage 1 sonnet APPROVED（44 key 與 design 表逐字相同、D 組 46 key 未動、`NT$` 只在 en.json 一處、三個 RED 實跑為真紅）。Stage 2 opus APPROVED（獨立 mutation 32 項）；採納建議由修正輪 `73b72e9b`：術語卡標題改比對中文模組共用的 `english` 欄位並刪去英文標題副本、說明特徵片段改以英文名稱為 key、`client-data-imports` 改走訪整段 directive prologue 且只豁免 `import type`（inline `type` 計入）、首頁屬性掃描擴及 `title`／`alt`、英文結論三張卡標題依序斷言。已知限制：`playHabitsEn.dos` 組內兩條對調（資料層）由逐字審查涵蓋；`SkillLevelsSection` 英文名稱欄 7rem 在 `sm` 以上會換字、表頭在既有表格捲動容器內，留待合併前 E2E 與目視確認。

## 7. 互動體驗（F 組）

Depends on: §4

- [x] 7.1 RED（TDD）：刪除允許清單的 `components/tour/{TourProgressRail,TourSkipButton}.tsx`、`components/tour/stages/{CourtSizeStage,PlayerGrowthStage,TwoBounceStage}.tsx` 五項（本 task 不新增測試檔，紅燈來源為既有 `hardcodedHan.test.ts`）；單檔執行貼出紅燈並列出五個檔名
- [x] 7.2 GREEN（TDD）：`messages/{zh-TW,en}.json` 的 `tour` 追加 `progressLabel`、`skip`、`courtSize*`、`tennisCourt`、`pickleballCourt`、`players*`、`twoBounce*`（逐字照 design 表）；五個檔改用 `useTranslations("tour")`；`CourtSizeStage` 依 design「SVG 與窄螢幕版面」處理英文場地名稱；7.1 綠、2.2 中文快照綠、`messages/messages.test.ts` 綠；commit（`test:`、`feat:`）
- [x] 7.3 RED（TDD）：新增 `nextjs-pickball/app/[locale]/tour/page.en.test.tsx`（it「英文語系的互動體驗頁文字與無障礙名稱不含中日韓字元」「英文語系的六個 stage 區域名稱為英文」）；`i18n/hardcoded-han-guide.test.ts` 追加 it「允許清單沒有待 i18n-guide-tour 移除的項目」（**regression guard**：與下列刪除同一個 commit，加入即綠，誠實標註）；同一個 commit 刪除允許清單剩餘的 `components/tour/stages/{KitchenViolationStage,MaterialsSpectrumStage,ClosingStage}.tsx` 三項；單檔執行 `tour/page.en.test.tsx` 與 `i18n/hardcodedHan.test.ts` 貼出紅燈，`hardcoded-han-guide.test.ts` 貼出綠燈
- [x] 7.4 GREEN（TDD）：`tour` 追加 `kitchen*`、`net`、`notBounced`、`fault`、`volleyDefinition`、`materials*`、`fiberglass*`、`carbon*`、`kevlar*`、`closing*`、`backToGuide`；三個 stage 改用 `useTranslations("tour")`（`MaterialsSpectrumStage` 的 `cards` 只留 id 與顏色；`KitchenViolationStage` 依 `useLocale()` 調整印章字級）；`app/[locale]/tour/page.tsx` 以 `CLIENT_NAMESPACES.tour` 的巢狀 provider 包住 `TourShell`；7.3 三檔綠、2.2 綠、既有 `components/tour/**` 測試綠；commit（`test:`、`feat:`）

> **F 組紀錄**（2026-12-06）：7.1 RED `63a2059f`（只改允許清單；`hardcodedHan` 列出五檔 13 行）；7.2 GREEN `73ff3515`；7.3 RED `4d8ad9d0`（`tour/page.en.test.tsx` 兩條紅——aria-label 與文字仍為中文；`hardcodedHan` 列出三檔 18 行；`hardcoded-han-guide.test.ts`「允許清單沒有待 i18n-guide-tour 移除的項目」加入即綠，regression guard）；7.4 GREEN `8f0523f6`（含 `tour/page.tsx` 以 `CLIENT_NAMESPACES.tour` 的巢狀 provider 包住 `TourShell`）。Implementer mutation 9 項符合預期；變更前後 zh-TW 逐 stage `outerHTML` 相同，唯一差異為 `TourSkipButton`（fixed 定位，`max-w-[calc(100vw-3rem)]`）與 `ClosingStage` CTA 的防溢出 class。Stage 1 sonnet APPROVED（`tour` 31 key 與 design 表逐字相同、兩個 RED 樹實跑為真紅）。Stage 2 opus CHANGES_REQUESTED（獨立 mutation 26 項；以 Chromium／WebKit 實際字型量測）：英文印章 `FAULT` 縮字級後未右移、與左側 ✕ 只隔 0.2～0.7px；英文 `Kitchen (NVZ)` 與 `Not bounced yet!` 同 baseline 只隔 5.5px；`CourtSizeStage` 註解理由與量測不符。修正 `9a3048a2`（印章 `stampText` 英文 x 21／24px／字距 2、kitchenZone 英文左移 30、場地名稱英文 16px；中文 outerHTML 前後相同）；leader 逐行核對 diff 只動英文分支，由 10.6 Final 審查一併複核。單元測試抓不到、由 G 組 E2E 涵蓋：跳過與返回按鈕的目的網址、`tour/page.tsx` provider 傳錯範圍、英文 stage `h2`；只能靠程式碼審查：中文 `CourtSizeStage` 字級與中文印章字級（屬性不進快照、無中文版面 E2E）。

## 8. E2E spec（G 組，只寫不跑）

Depends on: §6、§7

- [x] 8.1 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，7 條 test，名稱與斷言照 test-plan（`pickleball-guide-page` 的 e2e 列與 `i18n` 的「首頁 HTML 只含…」）；期望值一律由 `@/messages/en.json`、`@/messages/zh-TW.json` 與資料模組匯入，不寫死英文；中日韓判定匯入 `tests/cjk.ts`；「可見文字不含中日韓字元」的斷言 MUST 先移除 `header`、`[role="banner"]`、`script`、`style`、`noscript` 再取 `body` 文字，不得斷言整個 `document.body.innerText`（L9 的語系切換鈕含「繁體中文」）；SHALL NOT 用 `waitForTimeout`；`tsc` exit 0、`playwright test --list tests/e2e/i18n/guide.spec.ts` 列出 7 條；commit（`test:`）
- [x] 8.2 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，5 條 test（`tour-experience` 的 e2e 列；`/tour` 不含中文 `guide.court.p1` 的斷言併入關 JS 那條）；規則同 8.1；`--list` 列出 5 條；commit（`test:`）

> **G 組紀錄**（2026-12-06；E2E 驗收（合併前 gate），未執行、未看過紅綠燈）：8.1 `9a6c7b4b`（`guide.spec.ts` 7 條）、8.2 `44f57cf5`（`tour.spec.ts` 5 條）；`playwright test --list` 共 12 條、全在 `i18n` project，名稱與 test-plan 以 python 逐字比對相同；tsc exit 0、eslint 0。Stage 1 sonnet APPROVED（逐條 Assertion 子斷言皆有；台灣市場段標題實為 `Section` 的 `h3`、`/en` 無 `<main>` 改以 body clone 移除 header 等，判定仍滿足 Scenario）。Stage 2 opus APPROVED（八項 gate 假設逐條評估皆為低風險：hydration 等待、kitchen 圖文字兩兩不重疊、印章 `getBBox` 與 ✕ 間距約 6.2、375px 量測範圍、示意圖 `Net` 右緣約 396～398／400 等）；採納兩項建議由 leader 修正 `56324e2a`：payload 內 `<` 會被跳脫，首頁「不含互動體驗翻譯」改以不含標籤的 `closingLabel`／`backToGuide` 為主並更正註解；兩個 hydration 等待加長至 15 秒。gate 特別留意：示意圖既有 `20 ft (6.10m)` 頂端貼邊（與英文無關，紅了應回報而非放寬容差）；kitchen 圖文字不重疊、印章不壓 ✕ 為新增的嚴格檢查，紅了代表真問題。

## 9. 文件（設定層，leader）

Depends on: §2～§8

- [x] 9.1 設定層：`nextjs-pickball/CLAUDE.md`：目錄約定的 `components/guide/` 改寫 client／server 分界（段落、`Conclusion`、`CourtDiagram`、`BrandCard`、`MythRow`、`PriceStars` 為 server；`Hero`、`HeroTourCta`、`TocBar`、`PartDivider`、`shared/{Section,ComparisonTable,HighlightBox,TipCard}` 為 client），刪除「HeroTourCta 為 server component 例外」的過時敘述；`data/guide/` 補「中文模組原地、英文為同目錄 `<模組>.en.ts`（匯出名加 `En`、只以 `import type` 取型別）、server 端經 `getGuideData(locale)` 選取、client 元件不得以值匯入（`TocBar` 例外）、新增資料欄位 MUST 同步兩語系並更新 `bilingual.test.ts`」；若 L5／L8 已寫入同類慣例，合併為一段不重複；多語系段的 `CLIENT_NAMESPACES` 範圍清單補 `home`、`tour`，並註明 `guide` 為 server 專用；rich text 寫法（`<strong>`、`<accent>`、`<br />` 拆 key、值不得含字面 `<`）
- [x] 9.2 驗收（指令）：文件與 design 的 Decision 逐條一致；只改上述段落，其他棒寫入的文字不動；commit（`docs:`）
  > 紀錄（2026-12-06）：`d3f1317a` 只改 `nextjs-pickball/CLAUDE.md` 四處——目錄約定的 `guide/` client／server 分界（刪除「HeroTourCta 為 server component 例外」；`HeroTourCta` 檔內無 `"use client"` 但只被 `Hero` 匯入、實際在 client 執行，歸 client）、`CLIENT_NAMESPACES` 範圍補 `home`、`tour` 並註明 `guide` 為 server 專用不得登記、英文資料模組段與 L5 既有段落合併為一段（`getGuideData`、client 不得值匯入、`TocBar` 例外、`bilingual.test.ts` 與目錄同步檢查、金額守門）、新增 rich text 段。其他棒文字未動。

## 10. 指令驗收與合併前流程（leader；10.7 起 coordinator）

Depends on: §2～§9

- [x] 10.1 驗收（指令）C4：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball typecheck`、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` 皆 exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` 0 errors、warning 不多於 1.1
  > 紀錄（2026-12-06）：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` 皆 exit 0；雙鎖 `lint` 0 errors／3 warnings（與 1.1 相同，皆為既有檔）。
- [x] 10.2 驗收（指令）C5：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端檔數＝1.1＋15，後端、核心不變
  > 紀錄（2026-12-06，雙鎖）：前端 234 檔／1470 tests（1.1 為 219／1446，＋15 檔＋24 tests）、後端 29／240、核心 13／36（不變），全綠。
- [x] 10.3 驗收（指令）C6、C11：清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`；`/[locale]`、`/[locale]/tour` 兩語系仍為 ●，其餘路由與 1.1 相同；C11 的 chunks 搜尋結果記於本 task 後方
  > 紀錄（2026-12-06，清 `.next` 後雙鎖 build exit 0）：路由表與 1.1 逐列相同（● `/[locale]`、`/[locale]/tour` 兩語系，其餘不變）。C11：中文 `shotTerms[0].description` 在 `.next/static/chunks` 命中 0 個（1.1 為 1 個 `2qulqc-fno8ah.js`），英文說明亦 0 個——指南資料已移出 client bundle。payload（gzip -9）：HTML `/` 21,674→34,802、`/en` 21,780→32,822、`/tour` 8,450→8,802、`/en/tour` 8,340→8,452；RSC `/` 3,318→16,457、`/en` 3,269→15,523、`/tour` 2,896→3,523、`/en/tour` 2,715→3,291。首頁增幅來自段落改為 server component 後渲染結果進入 RSC flight data（HTML 內嵌一份）；`/en` HTML 內 `guide` namespace 的 key（`part01Title`、`mythLabel`、`diagramLabel`、`twMarket`）出現 0 次，`home` 的 key 各 1 次——沒有翻譯檔外洩。首頁 13 個 JS chunk 合計 gzip 265,286（無 1.1 基準可比，交 coordinator 評估是否在 verify 量測 main 的 JS 基準）。
- [x] 10.4 驗收（指令）C7、C9、C10：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 只有新增檔；`git diff main --stat -- pnpm-lock.yaml '**/package.json'` 無輸出；`git diff main -- openspec/specs openspec/schemas docs i18n-runbook-l1-l9.md nextjs-pickball/data/guide/*.ts nextjs-pickball/data/tour` 無輸出；`messages/en.json` 不含中日韓字元；`CLIENT_NAMESPACES` 閱讀紀錄（C9）寫在本 task 後方
  > 紀錄（2026-12-06）：`git diff main --name-status -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` 只有 A（15 個單元測試檔、2 個 E2E spec，另有 2 份快照）；`pnpm-lock.yaml`、`package.json` 無變動；`openspec/specs`、`openspec/schemas`、`docs`、`i18n-runbook-l1-l9.md`、`data/tour` 無變動；`data/guide/*.ts` 只有新增（9 個 `.en.ts`、`guide-data.ts`），十個中文模組零變動；`messages/en.json` 中日韓字元 0。C9 閱讀 `i18n/client-namespaces.ts`：範圍恰 6 個——`shell`（navbar、account、localFallback）、`login`（account、login）、`matchmaker`（11 個，與 L6 相同）、`scoreboard`（sync、scoreboard、recording）、`home`（home，`app/[locale]/page.tsx`）、`tour`（tour，`app/[locale]/tour/page.tsx`），無 `guide`，與 Scenario「登記的範圍」逐項相符。
- [x] 10.5 驗收（指令）C8：`playwright test --list tests/e2e/i18n/guide.spec.ts tests/e2e/i18n/tour.spec.ts` 列出 12 條；`DO_NOT_TRACK=1 openspec validate i18n-guide-tour --strict` 通過；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  > 紀錄（2026-12-06）：`playwright test --list` 兩檔共 12 條、全在 `i18n` project；`DO_NOT_TRACK=1 openspec validate i18n-guide-tour --strict` 通過；本檔勾選 40／44（未勾為 coordinator 的 10.7～10.10），與 `git log main..HEAD` 的各組 commit 對得上（各組紀錄逐一列出 RED／GREEN hash）。
- [x] 10.6 Final Code Review（opus，依 execution-plan）：結論與處置寫在本 task 後方；必修項處理並 commit 後才勾選（產品程式碼有改動時重跑 10.1～10.3）
  > 紀錄（2026-12-06）：Final opus 審查 CHANGES_REQUESTED，必修 1 項——`nextjs-pickball/CLAUDE.md` 寫「server 段落只能傳字串與 `t.rich` 的 ReactNode」比實際窄（`CourtSection` 傳 `<CourtDiagram />`、表格列含 `<PriceStars>`），已更正為「字串、數字、字串陣列與 React 元素，不得傳函式或元件參照」並修正 client 元件理由的括號 `fe84f7f6`。另採納兩項建議：英文擊球術語卡片標題與說明之間缺間距 `0bcf850b`（只動英文分支 class，中文快照綠）、材質表與台灣市場表英文價位欄標題須含 `Taiwan` 的斷言 `e885b40a`（mutation 拿掉 `Taiwan` 轉紅）。跨組一致性、硬規則、六個未複審 commit 逐一核對皆正確；spec 覆蓋缺口與範圍補記寫入 design Open Questions 第 9 點。產品程式碼有改動，雙鎖重跑 10.1～10.3：tsc×3 exit 0、lint 0 errors／3 warnings、`pnpm test` 前端 234／1470、後端 29／240、核心 13／36 全綠；build exit 0、路由表與前次相同、C11 命中 0；HTML gzip `/` 34,805、`/en` 32,836、`/tour` 8,802、`/en/tour` 8,453。未採納（留給後續）：`Hero.en.test.tsx` 標題期望值寫死、`client-data-imports` 未涵蓋無 `"use client"` 但實際在 client 執行的 `HeroTourCta`、兩支 E2E spec 重複 helper。
- [x] 10.7 `/opsx:verify`（coordinator）：critical／warning／suggestion 全部逐項查證並處理（最多四輪，未解項目寫入 design.md `## Verify 處置紀錄`），直到報告全清才勾選
- [x] 10.8 驗收（指令）C12，preview curl 矩陣（coordinator，**在最終 HEAD 跑**；verify 或 gate 期間改過程式碼就在新 HEAD 重跑）：確認 :3005／:8787／:8790 無程序；清 `.next`、`.open-next` 後雙鎖 `opennextjs-cloudflare build`；`pnpm dev:api`（:8787）＋雙鎖 `opennextjs-cloudflare preview --port 8790`，log 有「Populating Workers static assets...」與 `env.HONO_API (hono-pickball) … [connected]`。curl（不跟隨轉址）逐列核對，結果寫在本 task 後方：
  - `/`：200、`<html lang="zh-Hant"`、`<title>` 與 1.1 相同；含「比賽規則完整說明」「台灣購買管道與價位參考」「進入完整體驗」；不含英文 `guide.part01Title`、英文 `shotTerms[0].description`、中文 `tour.closingLabel`；無 noindex
  - `/en`：200、`<html lang="en"`、英文 `<title>`；含 `The Rules, Explained`、`Where to Buy in Taiwan: Taiwan Market Prices (NT$)`、`Start the Tour`、`Taiwan price level: `；不含「比賽規則完整說明」、中文 `shotTerms[0].description`、英文 `tour.closingLabel`；含 noindex；記錄 HTML 內中日韓字元的數量與出處（預期 0）
  - `/tour`：200、`lang="zh-Hant"`、`<title>` 與 1.1 相同；含「比網球更小」「導覽進度」「回到完整指南」；不含中文 `guide.court.p1` 前 40 字元
  - `/en/tour`：200、`lang="en"`、`<title>`「Pickleball for Beginners · Interactive Tour \| Pickleball Guide」；含 `Smaller than tennis`、`Tour progress`、`140,000 players in Taiwan`、`Back to the full guide`；不含「比網球更小」、英文 `guide.court.p1` 前 40 字元；含 noindex
  - `/zh-TW` 與 `/zh-TW/tour`：307，`Location` 分別為 `/` 與 `/tour`
  - 回歸：`/matchmaker`、`/en/matchmaker`、`/scoreboard`、`/en/scoreboard`、`/quiz`、`/en/quiz`、`/login`、`/en/login`、`/health`、`/en/health` 皆 200 且 `lang` 正確（與 L2 C15 相同）
  - `/en/nope` 與 `/foo.txt`：完整 404 頁；`/api/health`：200；以上所有頁面回應無 `Set-Cookie`
  - 結束後只停本次啟動的 wrangler／workerd，確認埠釋放
- [x] 10.9 驗收（指令）C13，全瀏覽器 gate（coordinator，整棒唯一一次 E2E）：verify 收斂後的最新 HEAD 雙鎖，清 `.next` 後依序跑八個 project（runbook「標準流程」5a；webkit／mobile-safari 各分 3 份）；`i18n` project MUST 含本 change 12 條全綠；既有 `tests/e2e/specs/tour.spec.ts`、`guide-skills.spec.ts` 在五個瀏覽器 project 全綠（中文零修改）。失敗不得自行判定為雜訊：先隔離重跑並看 `uptime`；`tour.spec.ts:31`（runbook 後續候選的既有計時問題）照 L3 前例在乾淨狀態整份重跑並記錄。英文 SVG 或 375px 斷言失敗時依 design「SVG 與窄螢幕版面」調整字級後照派工規則修正（Implementer → Stage 1 → Stage 2），並重跑 10.8
> **10.7～10.9 紀錄（coordinator，2026-12-06）**
>
> - 10.7：verify 四輪 1／4／6 → 0／1／1 → 0／0／2 → 0／1／2，全部處置（含不在範圍、轉 runbook 的項目）見 design「Verify 處置紀錄」；第 4 輪後無 critical、無未處理項目。
> - 10.9 首跑（HEAD `444c6d72`）：`i18n` 57 passed（含本 change 12 條）；chromium、firefox、mobile-chrome 各 1 failed——既有 `quiz.spec.ts`「A. 從 Navbar 點「測驗」連結進入 /quiz」從 `/` 出發抓到 3 筆缺 key console 錯誤，根因與修正見 design「合併前 gate 發現」（RED `ef0154b5`、GREEN `cb6ae954`）；webkit／mobile-safari 第 3 份各 1 failed 為 `tour.spec.ts:31`。
> - 10.9 最終 HEAD（`cb6ae954` 起程式碼不變，其後只有 artifact 文件 commit）：清 `.next` 預熱後八個 project 依序：`i18n` 57、chromium 173、firefox 160（13 skipped）、mobile-chrome 170（3 skipped）、user-data 49、recording 11、webkit 1／2 份 53／50、mobile-safari 1／2 份 53／50 皆全綠；webkit／mobile-safari 第 3 份各 1 failed（`tour.spec.ts:31`，點 CTA 後網址停在 `/`）。照 L3 前例乾淨狀態重跑：webkit 3/3 57 passed、mobile-safari 3/3 57 passed、`tour.spec.ts:31` 兩 project `--repeat-each=5` 10 passed。首段曾因 Google 字型暫時失敗被 Turbopack 快取而 webServer 逾時，gate 腳本自動清 `.next` 重新預熱後重跑該 project（非測試失敗）。
> - 10.8（最終 HEAD `59e42c1d`，與 `cb6ae954` 程式碼相同）：清 `.next`、`.open-next` 後雙鎖 `opennextjs-cloudflare build`＋preview（:8790），log 有「Populating Workers static assets...」與 `env.HONO_API (hono-pickball) … local [connected]`。通用矩陣 25 列全 OK（含 `/en/nope`、`/foo.txt` 404、`/api/health` 200、皆無 `Set-Cookie`）。本棒矩陣全部符合：`/` 200、`zh-Hant`、`<title>`「匹克球新手完全入門：規則與球拍選購一次搞懂」（與 1.1 相同）、無 noindex，含三段中文、不含英文 `part01Title`／`shotTerms[0].description`、中文 `tour.closingLabel`；`/en` 200、`en`、noindex，含四段英文、不含三項對照，**HTML 中日韓字元 0**；`/tour` 200、`<title>`「匹克球新手完全入門 · 互動體驗 \| 匹克球指南」（與 1.1 相同）、含三段中文、不含中文 `court.p1` 前 40 字；`/en/tour` 200、noindex、標題相符、含四段英文、不含兩項對照；`/zh-TW`→`/`、`/zh-TW/tour`→`/tour` 皆 307；十個回歸路徑皆 200 且 `lang` 正確、無 `Set-Cookie`。結束後只停本次啟動的程序，埠已釋放。
> - 同 HEAD：`pnpm -r exec tsc --noEmit`、`hono-pickball typecheck`、`pickball-core typecheck` exit 0；lint 0 errors／3 warnings（同基線）；`pnpm test` 前端 235／1478、後端 29／240、核心 13／36 全綠。

- [x] 10.10 合併（coordinator）：在 `main` 執行 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball merge --no-ff change/i18n-guide-tour` → 合併後複驗 tsc 與 `pnpm test` → 清 `.next` → archive；**不 push**

> **10.10 紀錄（coordinator，2026-12-06）**：`main` 上 `merge --no-ff` 為 `423e2979`；合併後 `pnpm -r exec tsc --noEmit` exit 0、雙鎖 `pnpm test` 前端 235／1478、後端 29／240、核心 13／36 全綠；已清 `.next`；未 push。
