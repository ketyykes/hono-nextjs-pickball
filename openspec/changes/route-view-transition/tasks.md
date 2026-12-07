# Tasks: route-view-transition

> **TDD 分層**（design「Decision D6」）：本 change 沒有單元測試；**2.1 是 E2E 真紅燈**，紅燈證據為 propose 在 `main@74f09d80` APFS 複本 `/tmp/pickball-vt`（已刪除）以等價探針實跑的結果（design D1 表、environment.md「propose 時實測」：中文 CTA、跳過、ClosingStage、導覽列計分板、英文 CTA、reduced motion CTA 六個操作 `startViewTransition` **皆 0 次**，`records: []`）。apply 只 commit RED 檔案並以 `playwright test --list` 確認載入，**apply 不聲稱自己看過紅燈**。「瀏覽器上一頁不播放過場」是 **regression guard**。**SHALL NOT 以暫時拿掉或加回 `update`、改斷言等 mutation 方式製造或宣稱紅燈**。
> **GREEN 只有一個（2.2）**：只在 `site-document.tsx` 加 `update` prop 與改該處註解。E2E 綠燈由 coordinator 在合併前 gate（3.6）與 preview（3.7）確認。
>
> **apply 期間不執行任何 E2E**（coordinator 2026-12-07 裁決，design Open Questions 2：「E2E 只在合併前 gate 跑」是使用者規則，不給例外）：任何角色只做 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` 載入檢查；全瀏覽器 E2E 由 coordinator 在合併前 gate 一次跑（3.6）、preview 必跑（3.7）。
>
> **重負載雙鎖**（全套 eslint、全套 vitest、build、dev server、E2E）：`/tmp/lock-fast.sh nextjspickball "<說明>"` → 取鎖後 `uptime` 確認 load < 20 →
> `python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>` → `/tmp/heavy-lock.sh release nextjspickball`；不得在 heavy.py 內再包 heavy.py。單檔或單目錄 vitest 不需鎖。
>
> **標註**：`真紅燈`；`regression guard`；`E2E 驗收（合併前 gate）`；`驗收（指令）`。
>
> **範圍**：見 proposal Impact（產品 3 檔、新測試 3 檔）。**不新增或升級任何相依**、無 migration、不改 `next.config.ts`、不改任何呼叫端的 `transitionTypes`、`globals.css` 與 `TourSkipButton.tsx` 只改註解、不改 `playwright.config.ts`、禁止任何遠端 CF 操作、**不 push**。探針與 test 的行為逐條照 design D5。
>
> **授權改動的既有測試**：無（既有測試檔零修改）；新增測試檔恰為 design「既有測試檔變動清單」三檔。
> **授權改動的主 spec**：無（delta 於 archive 時同步）。

## 1. 對齊與查證（leader，不寫程式碼）

- [x] 1.1 驗收（指令）：確認分支為 `change/route-view-transition`、工作樹乾淨；`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball install` 後 `git status --porcelain` 仍為空；
  雙鎖跑 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（記錄三組檔數／測試數）、`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint`（errors／warnings）、`playwright test --list`（總數與各 project 數量）；
  回填 environment.md Verification（含 `git rev-parse` 的完整起點 SHA）並 commit（`chore:`）
  - 紀錄：分支 `change/route-view-transition`、工作樹乾淨，起點 `768105653228996ebaf5e12c2302128949be882e`；`pnpm install` 後 porcelain 為空；:3005／:8787 無監聽；雙鎖 `pnpm test`（exit 0）前端 255／1542、後端 29／240、核心 13／36；tsc exit 0；雙鎖 lint exit 0，0 errors／3 warnings；`--list` 1027 tests in 51 files（五個瀏覽器 project 各 176、i18n 85、user-data 50、recording 12）。已回填 environment.md
- [x] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline 74f09d80..main` 若有新 commit，以 `git diff 74f09d80 main --stat` 確認未動 proposal Impact 所列檔案、design「Context」列的呼叫端與 `tour-experience`、`site-navbar` 兩份主 spec；有動到就停下回報 coordinator；
  ② 核對 design「Context」的行號與現況：`site-document.tsx:40-54`（`<ViewTransition>` 只有 `enter`、`exit`、`default="none"`）、`globals.css:158-163`（過時註解）與 `:209-217`（reduced motion 區塊）、`TourSkipButton.tsx:7-9`（過時註解）；
  ③ 重跑 grep（排除 `node_modules`、`.next`）：`transitionTypes`、`addTransitionType`、`nav-forward`、`nav-back`、`ViewTransition` 在 `nextjs-pickball/{app,components,lib,hooks,i18n}` 的出現位置與 design「Context」所列相同，且沒有任何直接呼叫 `addTransitionType` 或 `startTransition` 之處；
  ④ `DO_NOT_TRACK=1 openspec validate route-view-transition --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果與 coordinator 對 design Open Questions 1、2 的裁決記入 design.md Open Questions 並 commit（`docs:`）
  - 紀錄：① `git log --oneline 74f09d80..main` 無輸出（main 未前進），不需 diff；② `site-document.tsx:40-54` 的 `<ViewTransition>` 只有 `enter`、`exit`、`default="none"`，註解在 35～39 行；`globals.css:158-163` 過時註解（指向 `app/layout.tsx`、只提 `enter`）、`:209-217` reduced motion 區塊；`TourSkipButton.tsx:7-9` 過時註解——皆與 design 相同；③ grep 結果與 design「Context」相同（`HeroTourCta.tsx:21`、`SiteNavbar.tsx:68`／`:85`、`AccountEntry.tsx:51`、`NotFoundActions.tsx:21`／`:26`、`TourSkipButton.tsx:15`、`ClosingStage.tsx:131`），無直接呼叫 `addTransitionType` 或 `startTransition`；④ `openspec validate route-view-transition --strict` valid、0 WARNING。coordinator 裁決：Open Questions 1 接受 propose（3 次重試＋annotation、方向錯立即失敗、產品不繞道、preview 必跑且每條第 1 次通過）；Open Questions 2 不同意 apply 跑 E2E——已記入 design D4、D6 與 Open Questions，並改寫 tasks 檔頭／2.1／2.2、execution-plan（b、c、self-review、Escalation）、environment、test-plan 中要求 apply 實跑 E2E 的文字（理由：與裁決衝突）。另記：propose 跑的是臨時等價探針、複本已刪除，apply 無法逐字比對，差異記於 design D6

## 2. 換頁過場（A 組）

Depends on: §1

- [x] 2.1 RED（真紅燈）：依 design D5 新增 `nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts`、`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`（6 條）、`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`（1 條）；test 名稱與 delta「驗收」行逐字相同，文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`，不使用 `waitForTimeout`。
  `playwright test --list` 為 **1058 tests in 53 files**；tsc exit 0；三個新檔 ESLint 0 errors。
  **不執行 E2E**（coordinator 裁決）。RED 證明＝propose 在 `/tmp/pickball-vt`（`main@74f09d80` 複本，已刪除）以等價探針實跑：六個操作 `startViewTransition` 皆 0 次（design D1 表）；依此預期未修正 HEAD 上 specs（chromium）5 failed／1 passed（「瀏覽器上一頁不播放過場」為 regression guard）、i18n 1 failed。紀錄須寫明 propose 跑的是「臨時 spec，未進 repo」，與本 task commit 的檔案**不是同一份**（差異照實記下），本檔案在未修正程式上的紅燈未經實跑。commit（`test:`）
  - 紀錄：**未執行 E2E**（coordinator 裁決）。commit `cf609b3d`（`test:`）新增三檔；`--list` 1058 tests in 53 files（五個瀏覽器 project 各 182、i18n 86、user-data 50、recording 12，leader 逐 project 計數）；tsc exit 0；三檔 ESLint 0 errors；7 個 test 名稱以 `git grep -cF` 在對應檔各 1 次。**RED 證明**＝propose 在 `/tmp/pickball-vt`（`main@74f09d80` APFS 複本，已刪除）以等價臨時探針實跑：中文 CTA、跳過、ClosingStage、導覽列計分板、英文 CTA、reduced motion CTA 六個操作 `startViewTransition` 皆 0 次（`records: []`，design D1 表、environment.md）。**差異**：propose 跑的是未進 repo 的臨時 spec，與本 commit 的三檔不是同一份（無法逐字比對，原檔已隨複本刪除）；本 commit 的檔案在未修正程式上的紅燈**未經任何人實跑**，僅依 Stage 1 讀碼推論：records 為空時 `expectTransition` 首先丟 `MissedTransitionError`，三次後以 helper 的判定訊息失敗。另，審查後 `6da08afc` 修改了這三檔（見 2.3），失敗訊息改為「3 次嘗試皆未量到預期的過場」
  - coordinator 補記（合併前 gate 階段）：commit 的 E2E 檔已實跑紅綠——HEAD 副本還原 `site-document.tsx` 為 main 版：chromium＋i18n 6 failed／1 passed（皆「3 次嘗試皆未量到預期的過場」）；HEAD：7 passed（見 design「Verify 處置紀錄」）
- [x] 2.2 GREEN：依 design D1，在 `nextjs-pickball/app/site-document.tsx` 的 `<ViewTransition>` 加 `update={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}`（`enter`、`exit`、`default="none"` 不動），並把第 35～39 行註解改為說明「外殼跨導覽保留，換頁對它是 update；enter／exit 保留給邊界本身掛載或卸載的情況；無 type 的 transition 一律 none」。
  **不執行 E2E**（coordinator 裁決）；E2E 綠燈（specs 6 passed、i18n 1 passed 與 `vt-attempts` 分布）由 coordinator 在 3.6 gate 與 3.7 preview 確認。
  tsc exit 0；`site-document.tsx` ESLint 0 errors；`git diff HEAD~1 --stat -- nextjs-pickball` 只有 `site-document.tsx`；`--list` 仍為 1058 tests in 53 files。commit（`fix:`）
  - 紀錄：**未執行 E2E**（coordinator 裁決；GREEN 待 3.6、3.7）。commit `de6da20b`（`fix:`）只改 `app/site-document.tsx`：加 `update={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}`（`enter`、`exit`、`default="none"` 未動）並改註解；`git diff HEAD~1 --stat -- nextjs-pickball` 只有該檔；tsc exit 0；ESLint 0 errors；`--list` 1058／53
- [x] 2.3 REFACTOR：更正過時註解（不改任何規則或邏輯）——`nextjs-pickball/app/globals.css` 第 158～163 行改為指向 `app/site-document.tsx`，說明 `enter`／`exit`／`update` 皆把 `nav-forward`／`nav-back` 對應到同名 class、由 `<Link transitionTypes>` 與 `router.push(href, { transitionTypes })` 帶入；`nextjs-pickball/components/tour/TourSkipButton.tsx` 第 8～9 行改為「傳入 `transitionTypes: ["nav-back"]`，由文件外殼的 `<ViewTransition>` 播放返回過場」。
  `git diff HEAD~1 -U0 -- nextjs-pickball/app/globals.css nextjs-pickball/components/tour/TourSkipButton.tsx` 的增刪行皆為註解行；`TourSkipButton.tsx` ESLint 0 errors；tsc exit 0。同時檢查新 helper 與兩個 spec 有無重複邏輯（例如三條返回 test 的「經 CTA 進入 `/tour`」步驟應共用 helper），有則一併整理；無壞味道則只做註解並註記。commit（`refactor:`）

  - 紀錄：commit `62361724`（`refactor:`）：`globals.css` 第 158～163 行、`TourSkipButton.tsx` 第 8～9 行註解改指向 `app/site-document.tsx`；`git diff -U0` 增刪行皆為註解；tsc exit 0；ESLint 0 errors。重複邏輯：「經 CTA 進入 `/tour`」已於 2.1 抽成 helper `enterTourViaCta`，三條返回 test 共用，無其他壞味道。Implementer self-review 五項皆通過（6 檔、GREEN 只改 site-document、兩檔只改註解、無 `waitForTimeout`、每 commit tsc／ESLint 綠）。
  - 審查修正：Stage 1（sonnet）通過，0 critical／2 important／2 minor；Stage 2（opus）需修正，0 critical／1 important／6 minor。兩者共同指出 I1（預設 30 秒 test timeout 會讓三次嘗試在判定前逾時）。commit `6da08afc`（`test:`，只改三個新測試檔）：I1 spec describe `timeout: 90_000`、i18n `test.setTimeout(90_000)`；M1 零比對時丟一般 Error；M2 原生 `startViewTransition` 同步丟例外時標記 settled 並重丟；M3 上一頁 test 以 window 旗標確認同文件導覽；M4 導覽列計分板步驟補等「我方」可見；M5 探針未安裝時丟錯而非 skip；M6 落空訊息改「3 次嘗試皆未量到預期的過場」。不採納：Stage 1 minor「new／old 須同時出現」「符合方向紀錄恰 1 筆」（Stage 2 判定單邊即可分辨方向；恰 1 筆增加 dev 雜訊）；Stage 1 important 2（`__NA` 依賴 Next 內部）為 D5 既定取捨，僅記錄。修正後 tsc exit 0、三檔 ESLint 0 errors、`--list` 1058／53
## 3. 驗收

Depends on: §2

- [x] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
  - 紀錄：tsc exit 0；雙鎖 lint（load 3.0）exit 0，0 errors／3 warnings，與 1.1 相同
- [x] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端、後端、核心的檔數與測試數皆與 1.1 **完全相同**（依 environment.md 預期為前端 255／1542、後端 29／240、核心 13／36）
  - 紀錄：雙鎖 `pnpm test`（load 3.1）exit 0：前端 255／1542、後端 29／240、核心 13／36，與 1.1 完全相同
- [x] 3.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` 恰 6 檔（產品 3、新測試 3，見 proposal Impact）；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/next.config.ts nextjs-pickball/messages hono-pickball packages` 無輸出；
  `git diff main --diff-filter=M --name-only -- nextjs-pickball` 恰為 `app/site-document.tsx`、`app/globals.css`、`components/tour/TourSkipButton.tsx` 三檔（既有測試檔零修改）；`playwright test --list` 為 1058 tests in 53 files
  - 紀錄：`diff main --stat -- nextjs-pickball hono-pickball packages` 6 files（463+／7−）；禁改清單 diff 0 行；`--diff-filter=M` 恰為 `app/globals.css`、`app/site-document.tsx`、`components/tour/TourSkipButton.tsx`；`--list` 1058 tests in 53 files
- [x] 3.4 驗收（指令）：先停 dev server、清殘留 server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表的 ●／ƒ 與 V2（`guide-rule-errata`）封存 tasks 3.4 紀錄相同（design D7 列有完整清單）。紀錄路由表；build 後再清 `.next`
  - 紀錄：:3005／:8787 無監聽，無 cwd 在本 repo 或 `pickball-main` 的 workerd／wrangler／next-server；清 `.next` 後雙鎖 build（load 6.2）exit 0；路由表 ● `/[locale]`、`/[locale]/login`、`/[locale]/matchmaker`、`…/data`、`…/history`、`…/players`、`…/stats`、`/[locale]/quiz`、`/[locale]/tour`；ƒ `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]`、`Proxy (Middleware)`——與 design D7（V2 封存 3.4）相同；build 後已清 `.next`，`git status --porcelain` 為空
- [x] 3.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate route-view-transition --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show route-view-transition --json --deltas-only` 量測四條 delta Requirement 本文 ≤ 500（propose 值 `tour-experience` MODIFIED 487、ADDED 458／218，`site-navbar` MODIFIED 481，design D3）；delta 中每個新 test 名稱以 `git grep -cF` 在對應 spec 檔各恰 1 次；
  Stage 1（sonnet）、Stage 2（opus）結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
  - 紀錄：`openspec validate route-view-transition --strict` valid、0 WARNING；`openspec show --json --deltas-only` 量得 `tour-experience` MODIFIED 487、ADDED 458／218，`site-navbar` MODIFIED 481（皆 ≤ 500，與 propose 相同）；7 個新 test 名稱 `git grep -cF` 在對應 spec 檔各 1 次。
  - Stage 1（sonnet）：通過，0 critical／2 important／2 minor（I1 逾時、`__NA` 依賴提醒；minor 為 new／old 須成對、符合紀錄恰 1 筆）。Stage 2（opus）：需修正，0 critical／1 important（同 I1）／6 minor。處置見 2.3（`6da08afc` 修 I1、M1～M6；不採納項與理由已記）。
  - Final（opus）：0 critical；程式碼與三個新測試檔未發現會讓 3.6／3.7 失敗的問題；important 4 項皆為 E2E 例外撤銷後殘留的 artifact 舊文字（design D6 標題與第二點、Risks 舊失敗訊息、execution-plan Stage 1 checklist），minor 2 項（execution-plan Implementer 升級條件以 apply 跑 E2E 為前提；site-navbar Scenario WHEN 含「完整體驗」但 E2E 只驗計分板與首頁——同一 `NAV_LINKS` 迴圈與 type，記錄不改）。已於本 commit 改寫 design、execution-plan 對應文字（主 spec 與 delta 未動）。
  - 勾選與 commit 對照：§1 兩項＝`eb790652`、`08eb01bf`；2.1＝`cf609b3d`、2.2＝`de6da20b`、2.3＝`62361724`＋審查修正 `6da08afc`、紀錄 `27321aed`；3.1～3.4＝`2469f2bd`；3.5＝本 commit。勾選 10 項（1.1～3.5），3.6～3.9 屬 coordinator
- [x] 3.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，依 runbook 教訓 24 清光殘留 server、清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；新 spec 在五個瀏覽器 project 都實際執行（不得 skip；skip 代表該瀏覽器不支援 View Transition，與 propose 實測不符，停下查明），並從 JSON reporter 彙整各 project 的 `vt-attempts` 分布記入紀錄；
  ② 特別確認 `tests/e2e/specs/tour.spec.ts`、`site-not-found.spec.ts`、`navbar-*.spec.ts`、`tests/e2e/i18n/routing.spec.ts`、`tests/e2e/i18n/tour.spec.ts` 在各瀏覽器通過；**i18n project 整組連跑兩次**皆全過；
  ③ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：除測驗首題隨機、health 時間戳與延遲外**無差異**（本 change 不改文案，design D8）。
  失敗時照 F2、F3、V5、V2 慣例：先判斷是否為產品錯誤；疑似負載或網路造成者對失敗段重跑，並依 runbook 教訓 26 在同條件下輪流對照 `main` 與 HEAD；新 spec 若出現「3 次嘗試皆未量到預期的過場」（helper 訊息，原稿稱「3 次嘗試皆未啟動」），對照 annotation 與 design D4 判斷，連 preview（3.7）也漏播時視為產品問題。數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
  - 紀錄：HEAD `e15d07fa`，雙鎖、清殘留 server、預熱後 workers=1——i18n 86 passed；chromium 182 passed；firefox 168 passed／13 skipped／1 failed（`quiz.spec.ts:49` 導覽列進 /quiz，console 100 筆 Noto Sans TC `downloadable font: download failed` status=2152398850，當時 load 17～22）；mobile-chrome 179／3 skipped；user-data 50；recording 12；webkit 三分片 56／53／60（skipped 5／8／0）；mobile-safari 三分片 56／53／60（同）；i18n 第 2 次 86 passed；webkit-3 與 mobile-safari-3 重跑各 60 passed；i18n metadata 與 guide/tour console 兩次皆 13／0。firefox 失敗依教訓 26 同條件對照：`quiz.spec.ts` firefox `--repeat-each=5` HEAD 20 passed、main `74f09d80` 20 passed，判定為負載造成的字型下載中斷，非本 change 產品錯誤。新 spec 在五個瀏覽器 project 皆實際執行、未 skip；`vt-attempts` 分布（JSON reporter）：chromium 1×5、firefox 1×5、mobile-chrome 1×5、webkit 1×3／2×2、mobile-safari 1×4／2×1、i18n 兩次各 1×1（「瀏覽器上一頁不播放過場」不經重試 helper，無 annotation），dev 漏播僅出現在 WebKit 系，符合 design D4。中文可見文字比對（main 首次 dump 404 頁逾時，預熱後重抓）：main 524 行／HEAD 522 行，差異 18 行僅測驗首題隨機、health timestamp 與 latency，無其他差異
- [x] 3.7 preview（coordinator，**必跑**）：本 change 改的是文件外殼，且 dev server 有 design D4 的漏播競態，必須在 production 模式確認過場第一次就播放。在最終 HEAD：清殘留 server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；背景啟動後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball dev`（:8787）與前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare build && pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare preview --port 8790`（雙鎖）；
  ① `curl` `http://localhost:8790/`、`/en` 皆 200；
  ② 在 `nextjs-pickball/` 建立**不 commit** 的暫時設定檔 `playwright.vt-preview.config.ts`：`import base from "./playwright.config"`，覆寫 `use.baseURL` 為 `http://localhost:8790`、`webServer: undefined`、`globalSetup: undefined`、`projects` 只留 `chromium` 與 `i18n`、reporter 加 JSON 輸出到 `/tmp/vt-preview-results.json`；以 `playwright test -c playwright.vt-preview.config.ts tests/e2e/specs/route-view-transition.spec.ts tests/e2e/i18n/route-view-transition.spec.ts` 執行；
  ③ 判定：7 條全過，**且每條 `vt-attempts` annotation 皆為 `1`**（以 python 讀 JSON 列出）；
  ④ 結束後刪除暫時設定檔、依 PID 結束 preview 與 workerd 子程序（runbook 第 1009 行）、清 `.next`，`git status --porcelain` 為空。
  結果記入本 task；任一條需要第 2 次嘗試即停下回報（正式站行為與 design D4 的 `next start` 實測不符）
  - 紀錄：HEAD `e15d07fa`，雙鎖；opennextjs-cloudflare build exit 0；preview :8790 `/` 200、`/en` 200；暫時設定檔（chromium＋i18n、baseURL :8790、無 webServer／globalSetup）跑兩個新 spec：7 passed，6 條經 helper 者 `vt-attempts` 皆為 `1`，「瀏覽器上一頁不播放過場」無 annotation（不經重試 helper）；結束後刪除暫時設定檔、依 cwd 結束 preview 與 workerd、清 `.next`／`.open-next`，`git status --porcelain` 為空
- [x] 3.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
  - 紀錄：第 1 輪（HEAD `80206d5a`）0／0／3、第 2 輪（`f76c24dc`）0／0／3、第 3 輪（`642bfcb0`）0／0／0 收斂；處置見 design「Verify 處置紀錄」
- [ ] 3.9 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／161 WARNING**（propose 演練值，不得多於 161）；`tour-experience`、`site-navbar` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題，Requirement／Scenario 數為 `tour-experience` 12／35、`site-navbar` 10／60（propose 演練值）；本 change 無新增翻譯用語，術語表不追加；runbook「狀態快照」與「各棒紀錄」更新後 commit
