# Tasks: ui-small-fixes

> **TDD 分層**（design「Decision D9」）：真紅燈只有四列——`components/ui/dialog.test.tsx`「中文語系的對話框關閉鈕名稱為關閉」、`i18n/client-namespaces.test.ts`、`i18n/client-namespaces-scoreboard.test.ts`、`app/[locale]/metadata.test.ts`「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」。
> 其餘測試列標 **regression guard**（加入即綠，照實寫）或 **E2E 驗收（合併前 gate）**。`/tour` 版面屬純呈現（TDD 例外層），以 E2E 驗收，實作期間以 4.3 版面量測自查。**SHALL NOT 以改斷言、暫時拿掉 key 或 class 等方式偽造紅燈**；RED 必須在 shell 看到失敗並記下失敗摘要。
>
> **實作期間不執行 E2E**（使用者指示）：leader 與所有 subagent 都不跑 `playwright test`，只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查。E2E 由 coordinator 在合併前 gate 一次跑（6.6）。4.3 的版面量測是 `/tmp` 下的一次性腳本，不是 `playwright test`。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔 vitest 不需鎖。
>
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact。**不新增或升級任何相依**、無 migration、不動後端與核心套件、不改 `playwright.config.ts` 與允許清單、禁止任何遠端 CF 操作、**不 push**。
>
> **授權改動的既有測試**：恰為 design「既有測試檔變動清單」十一檔；其他既有測試檔零修改。既有 test／it 名稱除 `client-namespaces-scoreboard.test.ts` 那一條外一律不改。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/ui-small-fixes`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
  - 紀錄：前端 254／1535、後端 29／240、核心 13／36 全綠；tsc exit 0；lint 0 errors／3 warnings；`--list` 1019 tests in 50 files（五瀏覽器各 175、i18n 82、user-data 50、recording 12）；install 後工作樹乾淨。細節見 environment.md Verification
- [x] 1.2 驗收（指令）：**對齊 main**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline f1e7a45c..main` 若有新 commit，以 `git diff f1e7a45c main --stat` 確認未動 proposal Impact 所列檔案與 `messages/*.json`；有動到就停下回報 coordinator；
  ② 逐列核對 design「Context」、D6 表與「既有測試檔變動清單」的行號與原文（`dialog.tsx:76`、`:114`；`TourSkipButton.tsx:22`；六個 stage 檔的行號；`GameOverDialog.test.tsx` 第 38、48、60 行；`scoreboard-binding.spec.ts:574`；`round-sync.spec.ts:198`）；
  ③ 以 grep 重新確認單元與 E2E 測試中以名稱「關閉」或 `Close` 查詢按鈕者恰為 design 所列四檔，且 `components/ui/dialog` 的匯入者仍只有參賽者頁與 `GameOverDialog`；
  ④ **Context7 查證**：以 Context7 查 next-intl 現行文件，確認 `generateMetadata` 內 `getTranslations({ locale, namespace })` 的寫法、`setRequestLocale` 須在 page 與 layout 呼叫且早於 next-intl API；讀本機 `nextjs-pickball/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md` 確認 layout 可匯出 `generateMetadata`、只支援 Server Component；
  ⑤ 以本機 `tailwindcss` 的 `compile().build()`（腳本放 `/tmp`）重跑 design D6 的排序實測：`max-[375px]:w-[288px]` 排在 `max-md:w-[360px]` 之前、加 `!` 後輸出 `!important`。
  任一項不符：停下回報 coordinator，不得自行改寫修法或 delta。結果記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：五項皆與 design 相符（細節見 design.md Open Questions「apply §1.2」條）

## 2. 對話框關閉鈕（i18n）

Depends on: §1

- [x] 2.1 regression guard（RED 前置）：依 design D3 修改既有測試——`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx` 第 38、48、60 行的「關閉」按鈕查詢改在 `[data-slot="dialog-footer"]` 範圍內；`nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx` 的 `getFooterCloseButtons` 改為頁尾範圍查詢並改寫第 10～11 行註解；
  `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts:574` 與 `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts:198` 改為 `page.getByRole("dialog").locator('[data-slot="dialog-footer"]').getByRole("button", { name: "關閉" })`。
  兩個 GameOverDialog 測試檔改動前後皆綠（照實寫「加入即綠」）；E2E 只做 `--list`（數量不變）。commit（`test:`）
  - 紀錄：regression guard，加入即綠——兩個 GameOverDialog 測試檔改前改後皆 2 檔 10 測試綠；兩個 E2E 只做 `--list`（數量不變）。commit `fd33a143`
- [x] 2.2 RED（真紅燈）：新增 `nextjs-pickball/components/ui/dialog.test.tsx`，it「中文語系的對話框關閉鈕名稱為關閉」與「英文語系的對話框關閉鈕名稱為 Close」（斷言見 test-plan）。執行該檔：中文 it 必須紅（名稱為「關閉」的按鈕為 0 個），英文 it 綠（regression guard，照實寫）。記下失敗摘要。commit（`test:`）
  - 紀錄：真紅燈——「中文語系的對話框關閉鈕名稱為關閉」`TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "關閉"`（1 failed／1 passed）；英文 it 為 regression guard（加入即綠）。leader 以 `git show ccbf5871^:` 還原 `dialog.tsx` 與兩個翻譯檔重放，同樣紅。commit `b7784a45`
- [x] 2.3 GREEN：`messages/zh-TW.json` 與 `messages/en.json` 新增頂層 `ui`：`{ "dialog": { "close": "關閉" } }`／`{ "dialog": { "close": "Close" } }`；
  `nextjs-pickball/components/ui/dialog.tsx` 的 `DialogContent`、`DialogFooter` 各以 `useTranslations("ui.dialog")` 取 `t("close")` 取代兩處 `Close`，檔頭加一行註解說明關閉文字取自翻譯檔（重跑 shadcn add 會覆寫）。
  執行 `dialog.test.tsx`、兩個 GameOverDialog 測試檔、`messages/messages.test.ts`、`i18n/hardcodedHan.test.ts` 皆綠。commit（`feat:`）
  - 紀錄：`dialog.test.tsx`、兩個 GameOverDialog 測試、`messages.test.ts`、`hardcodedHan.test.ts` 共 5 檔 23 測試綠。commit `ccbf5871`
- [x] 2.4 RED（真紅燈）：`nextjs-pickball/i18n/client-namespaces.test.ts` 的 `matchmaker` 期望陣列末尾加 `"ui"`（it 名稱不變）；`nextjs-pickball/i18n/client-namespaces-scoreboard.test.ts` 期望改為 `["sync", "scoreboard", "recording", "ui"]`、it 名稱改為「scoreboard 範圍恰為 sync、scoreboard、recording 與 ui，其他範圍不含 scoreboard 與 recording」。執行兩檔必須紅，記下失敗摘要。commit（`test:`）
  - 紀錄：真紅燈——兩檔各 1 failed（期望陣列含 `ui`，實際無）。leader 以 `git show f695014c^:nextjs-pickball/i18n/client-namespaces.ts` 還原重放，2 failed。commit `094d47c1`
- [x] 2.5 GREEN：`nextjs-pickball/i18n/client-namespaces.ts` 的 `matchmaker` 末尾加 `"ui"`、`scoreboard` 改為 `["sync", "scoreboard", "recording", "ui"]`，並同步兩段範圍註解（說明 `ui` 給對話框關閉鈕）。執行 `i18n/client-namespaces.test.ts`、`i18n/client-namespaces-scoreboard.test.ts`、`messages/messages.test.ts` 皆綠。commit（`feat:`）
  - 紀錄：三檔 8 測試綠。commit `f695014c`
- [x] 2.6 E2E 驗收（合併前 gate）：新增 `nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`，test「參賽者頁對話框右上角的關閉鈕依語系命名」與「英文計分板結束對話框右上角的關閉鈕為英文」（斷言見 test-plan；文案一律取自 `@/messages/en.json`、`@/messages/zh-TW.json`）。不執行；tsc exit 0、ESLint 0 errors、`--list` 的 i18n project 增加 2。commit（`test(e2e):`）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈；tsc exit 0、ESLint 0 errors；`--list` 1019 → 1021（i18n 82 → 84）。commit `c278f0bf`
  - A 組審查：Stage 1（sonnet）PASS（7 項全過）；Stage 2（opus）PASS（8 項全過，獨立 mutation 5 次全部轉紅：dialog 兩處、範圍兩處、GameOverDialog 頁尾文字），無必修項
- [x] 2.7 REFACTOR：檢查 2.1 兩個 GameOverDialog 測試檔的頁尾定位寫法是否一致、`dialog.tsx` 兩處 hook 是否可再簡化（不得改 shadcn 結構）；無壞味道註記 skipped
  - 紀錄：skipped——兩檔皆以 `querySelector('[data-slot="dialog-footer"]')`＋`within(footer)` 定位，單複數 helper 差異源於呼叫端（英文檔有 `toHaveLength(1)` 與兩種名稱）；`dialog.tsx` 兩處 hook 分屬兩個函式元件，不可共用。無改動、無 commit；REFACTOR 無 diff，Stage 2 結論沿用 A 組 Stage 2（checklist 1、2 已就這兩點判 PASS）

## 3. 對戰分配五頁的頁面標題（i18n）

Depends on: §2

- [x] 3.1 RED（真紅燈）：`nextjs-pickball/app/[locale]/metadata.test.ts` 新增 it「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」與獨立的五頁案例陣列（取 `./matchmaker/layout`、`./matchmaker/players/layout`、`./matchmaker/history/page`、`./matchmaker/stats/layout`、`./matchmaker/data/page` 的 `generateMetadata`；依 design D9，模組一律在新 it 內以變數路徑動態載入（`const load = (path: string) => import(/* @vite-ignore */ path)`），不可寫檔頂靜態匯入或字串字面值的 `await import("./…")`——後兩者在模組不存在時由 Vite 轉譯階段整檔失敗（`Tests no tests`），既有三個 it 會一起消失；propose 階段已實測變數路徑寫法讓失敗只落在該 it（`Cannot find module`），存在的模組照常載入；期望值為 design「新增中英文案對照」十個字面值；`Object.keys` 恰為 `["title"]`）。既有 `PAGE_CASES` 與三個 it 不動。
  執行該檔：新 it 必須紅（`Cannot find module` 或 `generateMetadata` 不是函式）、既有三個 it 綠；若出現 `Tests no tests` 代表寫成了靜態匯入，須改寫。記下失敗摘要。commit（`test:`）
  - 紀錄：真紅燈——新 it「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」`TypeError: generate is not a function`（首例 `./matchmaker/layout` 已存在但無匯出；test-plan 允許此失敗型態），1 failed／3 passed，無 `Tests no tests`。leader 以 `git show 3c252262^:` 還原五個產品檔、移開兩個新 layout 重放，同樣 1 failed／3 passed。commit `09f598ed`（verify 第 1 輪 S1 已改為檔頭靜態匯入，`ed8a48e7`）
- [x] 3.2 GREEN：依 design D4、D5——兩個翻譯檔在 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 各加 `metaTitle`（該 namespace 第一個 key，值逐字依對照表）；
  `nextjs-pickball/i18n/page-metadata.ts` 的 `PageNamespace` 加入五個 namespace；`app/[locale]/matchmaker/layout.tsx` 匯出 `generateMetadata`（`"matchStage"`）；新增 `app/[locale]/matchmaker/players/layout.tsx`、`app/[locale]/matchmaker/stats/layout.tsx`（`generateMetadata` ＋ 接 `params`、`setRequestLocale(locale)`、只回傳 `children` 的 async layout；檔頭註解說明 page 是 client component 所以 metadata 放這裡）；`history/page.tsx`、`data/page.tsx` 匯出 `generateMetadata`。
  執行 `app/[locale]/metadata.test.ts`、`messages/messages.test.ts`、`i18n/page-metadata.test.ts`，以及對戰分配既有五檔 `'app/[locale]/matchmaker/page.test.tsx'`、`'app/[locale]/matchmaker/page.errors.test.tsx'`、`'app/[locale]/matchmaker/stats/page.test.tsx'`、`'app/[locale]/matchmaker/history/page.en.test.tsx'`、`'app/[locale]/matchmaker/data/page.en.test.tsx'` 皆綠（路徑含 `[` `]`，指令中須加單引號）。commit（`feat:`）
  - 紀錄：`metadata.test.ts`、`messages.test.ts`、`page-metadata.test.ts` 與對戰分配既有五檔 page 測試共 8 檔 22 測試綠。commit `3c252262`
- [x] 3.3 regression guard：`nextjs-pickball/app/[locale]/layout.metadata.test.ts` 的 `PAGE_GENERATORS` 補五筆（名稱 `matchmaker`、`matchmaker/players`、`matchmaker/history`、`matchmaker/stats`、`matchmaker/data`）。執行該檔，加入即綠（照實寫）。commit（`test:`）
  - 紀錄：regression guard，加入即綠（2 passed）。commit `a4cb4a09`
- [x] 3.4 E2E 驗收（合併前 gate）：依 design D8 修改 `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`——`PAGE_CASES` 補五頁（`path` 為 `/en/matchmaker…`、`enTitle` 取 `en.<namespace>.metaTitle`、`enDescription: undefined`、`zhPath`、`zhTitle` 為對照表中文值）；`test.setTimeout(240_000)`；檔頭註解補一句。test 名稱不變。不執行；tsc exit 0、ESLint 0 errors、`--list` 數量不變。commit（`test(e2e):`）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈；tsc exit 0、ESLint 0 errors；`--list` 1021 不變（該 spec 1 test）。commit `1798972f`
  - B 組審查：Stage 1（sonnet）PASS（8 項全過）；Stage 2（opus）PASS（9 項全過，獨立 mutation 7 次全部轉紅：metaTitle 兩語系、layout／page namespace 三處、多回傳 description、多回傳 openGraph），無必修項
- [x] 3.5 REFACTOR：檢查兩個新 layout 與既有 `generateMetadata` 寫法是否一致；無壞味道註記 skipped
  - 紀錄：寫法一致、不抽共用工廠（Next 要求逐段匯出、單次用途）；唯一壞味道為兩個新 layout 註解第二句寫「做什麼」，改寫為原因。commit `c7f793b1`（`refactor:`，只改註解）；Stage 2（opus）PASS（diff 只有註解、內容屬實、兩檔一致、測試綠、tsc exit 0）

## 4. `/tour` 320px 寬版面（tour-experience）

Depends on: §3

- [x] 4.1 RED：不適用——純呈現（TDD 例外層），E2E 驗收（合併前 gate）。依 design D7 新增 `nextjs-pickball/tests/e2e/helpers/tour-narrow-layout.ts`，並新增 test「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」（`tests/e2e/specs/tour.spec.ts`，`/tour`，名稱取 `zhTw.tour.skip`／`zhTw.tour.backToGuide`；檔頭 case 數同步）與「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」（`tests/e2e/i18n/tour.spec.ts`，`/en/tour`）。
  不執行、不宣稱紅燈；tsc exit 0、ESLint 0 errors、`--list` 五個瀏覽器 project 各加 1、i18n 加 1。commit（`test(e2e):`）
  - 紀錄：E2E 驗收（合併前 gate），未執行、不宣稱紅燈。helper 匯出 `NARROW_VIEWPORT`、`expectTourFitsNarrowViewport(page, { skipName, backToGuideName })` 與可交給 `locator.evaluate` 的 `inspectNarrowStage`（verify 第 1 輪 S2 已取消其 export）；hydration 以唯一的 `[role="progressbar"]` `aria-valuenow` 到 6 判定。tsc exit 0、ESLint 0 errors；`--list` 1021 → 1027（五瀏覽器各 176、i18n 85）。commit `a1a6d784`
- [x] 4.2 GREEN：依 design D6 表逐檔加入 `max-[375px]:` token（`TourSkipButton.tsx` 與六個 stage 檔），不刪改任何既有 token、不改其他屬性。
  以腳本比對 `git diff main -- nextjs-pickball/components/tour`：刪除 token 數為 0、新增 token 全部以 `max-[375px]:` 開頭（結果記入紀錄）；tsc exit 0；改動檔 ESLint 0 errors；`app/[locale]/tour/page.en.test.tsx`、`app/[locale]/tour/page.zh-text.test.tsx`（中文快照）皆綠。commit（`fix:`）
  - 紀錄：token 比對（`/tmp/f2-apply/token-diff.py main`）`files=7 removed_tokens=0 added_tokens=45 violations=0`（D6 表合計 45）；tsc exit 0、ESLint 0 errors；`tour/page.en.test.tsx`、`tour/page.zh-text.test.tsx` 2 檔 3 測試綠。commit `8b6e3fdc`
  - C 組審查：Stage 1（sonnet）PASS（D6 表 45 token 逐列核對一致）；Stage 2（opus）PASS（6 項全過；token 比對腳本獨立 mutation 3 次皆報錯，另探出腳本不檢查同行重排與重複 token，已以目視 diff 確認本次無此情形）；建議項（helper 註解提及一次性腳本、`describe` 區域函式命名、320 test 未設 `setTimeout`）列入 Final review 參考
- [x] 4.3 驗收（指令，leader；版面量測，非 E2E）：雙鎖取鎖、load < 20 後在背景起 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball dev`，預熱 `/tour`、`/en/tour`；以 `/tmp` 下的一次性 Playwright 腳本（不 commit），在 **Chromium、Firefox、WebKit** 三個引擎、320×568、`reducedMotion: "reduce"` 下對兩語系執行與 helper 相同的五項檢查並截圖；截圖確認中文標題在 `text-balance` 下沒有單字孤行（court-size 的「烈」）、各 stage `scrollHeight` 仍等於 `clientHeight`；另在 Chromium 375×667 量跳過按鈕與 court-size 圖外框，須與 design「320 寬量測」記錄的變更前值相同（中文：按鈕 `[274, 607, 351, 643]`、court-size 圖 `[8, 228, 368, 408]`、two-bounce 圖 `[8, 310, 368, 510]`）。
  結束後只 kill 路徑含本 repo 的 dev server PID、還原 `next-env.d.ts`（若有變動）、釋放鎖。任一引擎不過：交回 C 組 Implementer（升 `opus`）只在 `max-[375px]:` 範圍內調整數值、同步 design D6 表後重量；兩輪仍不過即停下回報 coordinator。結果（各引擎是否通過、調整內容）記入本 task 並 commit（`chore:`）

  - 紀錄（2026-12-06，雙鎖、load 1.8，dev server :3005，Playwright 1.60 腳本 `/tmp/f2-apply/measure.mjs`，截圖 `/tmp/f2-apply/shots/`）：Chromium、Firefox、WebKit × `/tour`、`/en/tour` 於 320×568 **全部通過**——六個 stage 皆 `scrollHeight` = `clientHeight` = 512、無水平捲動、無左右／上下超出、無與跳過按鈕相交（中文跳過 `[231, 520, 308, 556]`、英文 `[229, 520, 308, 556]`）、「回到完整指南」完整在 `<main>` 內；court-size 中文標題斷行為「比網球更小，」／「但同樣激烈」（無「烈」孤字，三引擎相同）。未調整任何 D6 數值。
  - 375×667：Chromium 中文跳過按鈕 `[274, 607, 351, 643]`、two-bounce 圖 `[8, 310, 368, 510]` 與 design 記錄相同；court-size 以 `[class*="max-md:w-[360px]"]` 量到 `[8, 228, 368, 428]`（design 記為 `408`，推測 propose 量的是另一個元素）。為排除疑義，另以 `/tmp/f2-apply/m375.mjs` 在三引擎 × 兩語系、375×667 量六個 stage 內**每個元素**的外框，HEAD 與暫時切回 `main` 版 `components/tour` 的結果**逐一相同**（量完即 `git checkout HEAD --` 還原，工作樹乾淨）。
  - 收尾：只 kill 路徑含本 repo 的 dev server PID、port 3005 已釋放、`next-env.d.ts` 未變動、鎖已釋放
## 5. 文件（leader）

Depends on: §4

- [x] 5.1 `nextjs-pickball/CLAUDE.md` 多語系節：client namespace 範圍清單的 `matchmaker`、`scoreboard` 加入 `ui`；加一句「`components/ui/dialog.tsx` 的關閉文字取 `ui.dialog.close`，用到對話框的範圍 MUST 含 `ui`」；「key 命名與 metadata」補一句「client page 的 `generateMetadata` 放在該區段的 `layout.tsx`（例：`matchmaker/players/layout.tsx`），同樣加入 `layout.metadata.test.ts` 的 `PAGE_GENERATORS`」。只改這三處。commit（`docs:`）
  - 紀錄：範圍清單 `matchmaker`、`scoreboard` 末尾加 `ui`；client namespace 段末加「`components/ui/dialog.tsx` 的關閉文字取 `ui.dialog.close`，用到對話框的範圍 MUST 含 `ui`」；key 命名與 metadata 段補 client page 的 `generateMetadata` 放區段 `layout.tsx` 並加入 `PAGE_GENERATORS`。commit `c15a55cc`

## 6. 驗收

Depends on: §5

- [x] 6.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄：tsc exit 0；lint 0 errors／3 warnings（與 1.1 相同）
- [x] 6.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠，前端檔數／測試數＝1.1 實測值 +1 檔／+3 測試（依 environment.md 基線預期為 255／1538），後端、核心與 1.1 相同
  - 紀錄：前端 255 檔／1538 測試（1.1 的 254／1535 ＋1 檔／＋3 測試）、後端 29／240、核心 13／36 全綠（雙鎖，load 3.1～3.8）
- [x] 6.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` ⊆ proposal Impact；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 無輸出；
  4.2 的 token 比對在最終 HEAD 重跑仍成立；`playwright test --list` ＝1.1 實測值 +8 tests、+1 file（五瀏覽器各 +1、i18n +3；依基線預期為 1027 tests in 51 files：五瀏覽器各 176、i18n 85、user-data 50、recording 12），並記下 `tour.spec.ts` 首頁 CTA test 在 webkit／mobile-safari 的分片位置供 6.6 使用
  - 紀錄：`diff main --stat` 32 檔全在 proposal Impact 內；禁止路徑 diff 0 行；token 比對在最終 HEAD 重跑 `files=7 removed_tokens=0 added_tokens=45 violations=0`；`--list` 1027 tests in 51 files（五瀏覽器各 176、i18n 85、user-data 50、recording 12）；「首頁有 CTA 並能導向 /tour」在 webkit 與 mobile-safari 皆位於 `--shard=3/3`
- [x] 6.4 驗收（指令）：先停 dev server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表 `/[locale]/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` 皆 ●、預產路徑含 zh-TW 與 en；ƒ 清單與主 spec「頁面維持靜態產出」相同。紀錄路由表相關列；build 後再清 `.next`
  - 紀錄：第一次 build 失敗於 Turbopack 下載 `next/font/google`（Noto Sans TC，`next/font/google queries have exactly one entry`，與本 change 無關；Google Fonts 連線正常），清 `.next` 後重跑 exit 0。路由表：● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`/[locale]/matchmaker/data`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/stats`、`/[locale]/quiz`、`/[locale]/tour`，各含 `/zh-TW/…` 與 `/en/…` 預產路徑；ƒ 只有 `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`，與主 spec「頁面維持靜態產出」相同。build 後已清 `.next`，工作樹乾淨
- [x] 6.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate ui-small-fixes --strict` 通過且 0 WARNING；以 `openspec show ui-small-fixes --json --deltas-only` 量測各 Requirement 本文 ≤ 500；Stage 1（sonnet）、Stage 2（opus）各組結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate ui-small-fixes --strict` valid、issues 0（0 WARNING）；Requirement 本文字數：dev-workflow MODIFIED 496、i18n ADDED 361／430、i18n MODIFIED 469、tour-experience ADDED 333，皆 ≤ 500。
  - 審查結論：A 組 Stage 1（sonnet）PASS、Stage 2（opus）PASS；2.7 REFACTOR skipped（Stage 2 沿用 A 組結論）。B 組 Stage 1（sonnet）PASS、Stage 2（opus）PASS；3.5 REFACTOR 改寫兩個新 layout 註解（`c7f793b1`），Stage 2（opus）PASS。C 組 Stage 1（sonnet）PASS、Stage 2（opus）PASS。無任何退回、無 Escalation、Implementer 皆為 sonnet。Final Code Review（opus）PASS、無必修；兩項「合併前建議處理」記入 design.md Open Questions 交 coordinator 裁定。
  - 勾選對帳：§1～§5 與 6.1～6.5 共 23 項勾選（6.6～6.9 屬 coordinator，未勾）；`git log main..HEAD` 在本 commit 前為 22 個：propose 1、實作 14（A 組 2.1～2.6 各 1＝6；B 組 3.1～3.4 各 1＋3.5 refactor 1＝5；C 組 4.1、4.2 各 1＝2；5.1 docs 1）、leader 紀錄 7（1.1、1.2、§2、§3、§4、§5、6.1～6.4）；2.7 skipped 無 commit，4.3 量測結果併入 §4 紀錄 commit
- [x] 6.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；
  ② 新增的四條 test（`dialog-close.spec.ts` 兩條、兩條 320px test）與 `metadata.spec.ts` 該 test 皆通過；**i18n project 整組連跑兩次**皆全過，記下 `metadata.spec.ts` 該 test 兩次秒數；
  ③ 6.3 記下的首頁 CTA test 所在 webkit／mobile-safari 分片連跑兩次皆全過；
  ④ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：差異只有五個頁面標題與對話框的「關閉」。
  數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
  - 紀錄（2026-12-06～07，產品程式碼與 gate 起跑時 HEAD `8ce10cfb` 相同，之後只有 openspec 文件 commit）：
    ① 第一次整組：i18n 85、chromium 176、firefox 163＋13 skipped、user-data 50、recording 12、webkit 三片 54／51／58、mobile-safari 第 1、3 片 54／58 全過；**mobile-chrome 1 failed**（`site-not-found.spec.ts` 標題，dev server 同時報 `ChunkLoadError`）、**mobile-safari 第 2 片 37 failed**（對戰分配四子頁內容未出現）。重跑：mobile-chrome 該檔 2／2 過；mobile-safari 第 2 片 50 passed、1 failed（`player-roster.spec.ts`「實力分級表連結」新分頁首頁 30 秒內未渲染，load 27～45）。該 test 再以同負載輪流對照 `main` 與 HEAD 各兩輪 ×3 次：main 6／6（2.9～4.9s）、HEAD 6／6（3.0～8.6s），判定為負載與 dev server 狀態造成，非本 change 迴歸。
    ② 新增 test：`dialog-close.spec.ts` 兩條、五瀏覽器 320px test 皆過；i18n 整組第二次 85 passed（第一次補跑因 Google 字型下載失敗使 dev server 卡住而中止，網路恢復後重跑）；`metadata.spec.ts` 兩次 29.8s／14.3s。
    ③ 首頁 CTA test（第 3 片）連跑兩次：webkit 58／58 兩次、mobile-safari 58／58 兩次，CTA test 3.1～5.7s。
    ④ 中文可見文字（`main` 與 HEAD 各起 dev server，12 頁 1280 寬 innerText 逐行比對）：差異只有五個對戰分配頁標題、測驗首題隨機、health 時間戳與延遲；對話框「關閉」因對話框預設未開不在擷取範圍，由 ② 的 E2E 涵蓋。
- [x] 6.7 preview 矩陣（coordinator）：在最終 HEAD（含 verify 修正）清 `.next` 後 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball preview`（workerd），請求 `/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` 與各自的 `/en` 版本共 10 頁：皆 200、`<title>` 為 design 對照表的定稿值；`/tour`、`/en/tour` 皆 200。結果記入本 task
  - 紀錄：`/tmp/f2-preview-check.py` L9 檢查①～⑥ FAILS 無、check_exit=0；十頁標題與 design 對照表相同（`對戰分配 | 匹克球指南`／`Matchmaker | Pickleball Guide` 等五組）
- [x] 6.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task
  - 紀錄：第 1 輪 0／0／3、第 2 輪 0／0／1、第 3 輪 0／0／2、第 4 輪 0／0／1，全部修正，處置見 design「Verify 處置紀錄」；四輪用滿，最後一輪僅文件補註
- [x] 6.9 合併封存（coordinator）：合併後 archive；把 design「新增翻譯用語」追加到 `docs/i18n-runbook-l1-l9.md` 術語表（新開「F2 追加」小節）；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 不多於 164，`i18n`、`tour-experience`、`dev-workflow` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題；runbook「狀態快照」與「各棒紀錄」更新後 commit
  - 紀錄：合併 `87d3fda0`（`--no-ff`）；合併後 `pnpm -r exec tsc --noEmit` exit 0、雙鎖 `pnpm test` 前端 255／1538、後端 29／240、核心 13／36 全綠；封存後 `openspec validate --specs --strict` 0 ERROR／164 WARNING，`i18n`、`tour-experience`、`dev-workflow` 無重複標題；術語表追加「F2 追加」小節
