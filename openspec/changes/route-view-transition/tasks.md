# Tasks: route-view-transition

> **TDD 分層**（design「Decision D6」）：本 change 沒有單元測試；**2.1 是 E2E 真紅燈**——寫完 helper 與兩個 spec 後，在**未修正**的 HEAD 上實跑兩個新 spec，看到失敗（失敗訊息須為 helper 的「3 次嘗試皆未啟動 view transition」判定，不是逾時、選擇器或型別錯誤），記下每條結果與 failed／passed 數再 commit。「瀏覽器上一頁不播放過場」是 **regression guard**（HEAD 上即綠）。**SHALL NOT 以暫時拿掉或加回 `update`、改斷言等 mutation 方式製造或宣稱紅燈**。
> **GREEN 只有一個（2.2）**：只在 `site-document.tsx` 加 `update` prop 與改該處註解。2.1～2.2 須在同一次派工內連續完成，不得停在紅燈。
>
> **E2E 限定例外**（design D6；使用者「實作期間不執行 E2E」規則的例外，待 coordinator 確認，見 design Open Questions 2）：只有 2.1、2.2 以雙鎖跑兩個新 spec——
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test tests/e2e/specs/route-view-transition.spec.ts --project=chromium` 與
> `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test tests/e2e/i18n/route-view-transition.spec.ts --project=i18n`；
> 跑前跑後依 runbook 教訓 24 清光殘留 server（只 kill cwd 在本 repo 的 PID，`lsof -a -p <pid> -d cwd -Fn`；禁止 `pkill -f`）。**任何角色都不得跑其他 E2E、其他 project 或全套**；其餘時間只做 `playwright test --list` 載入檢查。全瀏覽器 E2E 由 coordinator 在合併前 gate 一次跑（3.6）。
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
- [ ] 1.2 驗收（指令）：**對齊 main 與重新查證**——
  ① `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball log --oneline 74f09d80..main` 若有新 commit，以 `git diff 74f09d80 main --stat` 確認未動 proposal Impact 所列檔案、design「Context」列的呼叫端與 `tour-experience`、`site-navbar` 兩份主 spec；有動到就停下回報 coordinator；
  ② 核對 design「Context」的行號與現況：`site-document.tsx:40-54`（`<ViewTransition>` 只有 `enter`、`exit`、`default="none"`）、`globals.css:158-163`（過時註解）與 `:209-217`（reduced motion 區塊）、`TourSkipButton.tsx:7-9`（過時註解）；
  ③ 重跑 grep（排除 `node_modules`、`.next`）：`transitionTypes`、`addTransitionType`、`nav-forward`、`nav-back`、`ViewTransition` 在 `nextjs-pickball/{app,components,lib,hooks,i18n}` 的出現位置與 design「Context」所列相同，且沒有任何直接呼叫 `addTransitionType` 或 `startTransition` 之處；
  ④ `DO_NOT_TRACK=1 openspec validate route-view-transition --strict` valid、0 WARNING。
  任一項不符：停下回報 coordinator，不得自行改寫 design 或 delta。結果與 coordinator 對 design Open Questions 1、2 的裁決記入 design.md Open Questions 並 commit（`docs:`）

## 2. 換頁過場（A 組）

Depends on: §1

- [ ] 2.1 RED（真紅燈）：依 design D5 新增 `nextjs-pickball/tests/e2e/helpers/view-transition-probe.ts`、`nextjs-pickball/tests/e2e/specs/route-view-transition.spec.ts`（6 條）、`nextjs-pickball/tests/e2e/i18n/route-view-transition.spec.ts`（1 條）；test 名稱與 delta「驗收」行逐字相同，文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`，不使用 `waitForTimeout`。
  `playwright test --list` 為 **1058 tests in 53 files**；tsc exit 0；三個新檔 ESLint 0 errors。
  在**未修正**的 HEAD 上以雙鎖執行 E2E 限定例外的兩個指令：**預期 specs（chromium）5 failed／1 passed**——失敗恰為「首頁 CTA 進入 /tour 播放前進過場」「跳過按鈕回到首頁播放返回過場」「ClosingStage 返回按鈕回到首頁播放返回過場」「導覽列的計分板與首頁連結播放對應方向的過場」「reduced motion 下換頁過場時長為 0」，通過的是「瀏覽器上一頁不播放過場」（regression guard）；**i18n 1 failed**（「英文首頁 CTA 與跳過按鈕播放與中文相同方向的過場」）。失敗訊息皆為 3 次嘗試皆無 view transition 紀錄（記下訊息首行與每條耗時）。清光殘留 server 後 commit（`test:`）
- [ ] 2.2 GREEN：依 design D1，在 `nextjs-pickball/app/site-document.tsx` 的 `<ViewTransition>` 加 `update={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}`（`enter`、`exit`、`default="none"` 不動），並把第 35～39 行註解改為說明「外殼跨導覽保留，換頁對它是 update；enter／exit 保留給邊界本身掛載或卸載的情況；無 type 的 transition 一律 none」。
  以雙鎖再跑 E2E 限定例外的兩個指令：**specs 6 passed、i18n 1 passed**；記下每條 test 的 `vt-attempts` annotation（JSON reporter 或 list 輸出）——若任一條用滿 3 次仍失敗或出現方向相反的紀錄，停下回報（execution-plan Escalation）。
  tsc exit 0；`site-document.tsx` ESLint 0 errors；`git diff HEAD~1 --stat -- nextjs-pickball` 只有 `site-document.tsx`。清光殘留 server 後 commit（`fix:`）
- [ ] 2.3 REFACTOR：更正過時註解（不改任何規則或邏輯）——`nextjs-pickball/app/globals.css` 第 158～163 行改為指向 `app/site-document.tsx`，說明 `enter`／`exit`／`update` 皆把 `nav-forward`／`nav-back` 對應到同名 class、由 `<Link transitionTypes>` 與 `router.push(href, { transitionTypes })` 帶入；`nextjs-pickball/components/tour/TourSkipButton.tsx` 第 8～9 行改為「傳入 `transitionTypes: ["nav-back"]`，由文件外殼的 `<ViewTransition>` 播放返回過場」。
  `git diff HEAD~1 -U0 -- nextjs-pickball/app/globals.css nextjs-pickball/components/tour/TourSkipButton.tsx` 的增刪行皆為註解行；`TourSkipButton.tsx` ESLint 0 errors；tsc exit 0。同時檢查新 helper 與兩個 spec 有無重複邏輯（例如三條返回 test 的「經 CTA 進入 `/tour`」步驟應共用 helper），有則一併整理；無壞味道則只做註解並註記。commit（`refactor:`）

## 3. 驗收

Depends on: §2

- [ ] 3.1 驗收（指令）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` exit 0；雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball lint` errors／warnings 與 1.1 相同
- [ ] 3.2 驗收（指令）：雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test` 三個 workspace 全綠；前端、後端、核心的檔數與測試數皆與 1.1 **完全相同**（依 environment.md 預期為前端 255／1542、後端 29／240、核心 13／36）
- [ ] 3.3 驗收（指令）：`git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat -- nextjs-pickball hono-pickball packages` 恰 6 檔（產品 3、新測試 3，見 proposal Impact）；
  `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main -- openspec/specs openspec/schemas docs followup-runbook-f1-f4.md pnpm-lock.yaml package.json '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/next.config.ts nextjs-pickball/messages hono-pickball packages` 無輸出；
  `git diff main --diff-filter=M --name-only -- nextjs-pickball` 恰為 `app/site-document.tsx`、`app/globals.css`、`components/tour/TourSkipButton.tsx` 三檔（既有測試檔零修改）；`playwright test --list` 為 1058 tests in 53 files
- [ ] 3.4 驗收（指令）：先停 dev server、清殘留 server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`，雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`：路由表的 ●／ƒ 與 V2（`guide-rule-errata`）封存 tasks 3.4 紀錄相同（design D7 列有完整清單）。紀錄路由表；build 後再清 `.next`
- [ ] 3.5 驗收（指令）：`DO_NOT_TRACK=1 openspec validate route-view-transition --strict` 通過且 0 WARNING；以 `DO_NOT_TRACK=1 openspec show route-view-transition --json --deltas-only` 量測四條 delta Requirement 本文 ≤ 500（propose 值 `tour-experience` MODIFIED 487、ADDED 458／218，`site-navbar` MODIFIED 481，design D3）；delta 中每個新 test 名稱以 `git grep -cF` 在對應 spec 檔各恰 1 次；
  Stage 1（sonnet）、Stage 2（opus）結論與 Final（opus）結論記於本 task 後方；本檔勾選數與 `git log main..HEAD` 對得上；commit 本檔（`chore:`）
- [ ] 3.6 E2E 驗收（合併前 gate，coordinator）：verify 收斂後的最新 HEAD，依 runbook 教訓 24 清光殘留 server、清 `.next`、雙鎖、預熱後執行——
  ① **全瀏覽器 gate 全綠**（chromium、firefox、webkit 三分片、mobile-chrome、mobile-safari 三分片、i18n、user-data、recording）；新 spec 在五個瀏覽器 project 都實際執行（不得 skip；skip 代表該瀏覽器不支援 View Transition，與 propose 實測不符，停下查明），並從 JSON reporter 彙整各 project 的 `vt-attempts` 分布記入紀錄；
  ② 特別確認 `tests/e2e/specs/tour.spec.ts`、`site-not-found.spec.ts`、`navbar-*.spec.ts`、`tests/e2e/i18n/routing.spec.ts`、`tests/e2e/i18n/tour.spec.ts` 在各瀏覽器通過；**i18n project 整組連跑兩次**皆全過；
  ③ 依 runbook「整批完成判準」4，以兩份 APFS 複本（`main` 與最終 HEAD）各起 dev server 比對中文頁可見文字：除測驗首題隨機、health 時間戳與延遲外**無差異**（本 change 不改文案，design D8）。
  失敗時照 F2、F3、V5、V2 慣例：先判斷是否為產品錯誤；疑似負載或網路造成者對失敗段重跑，並依 runbook 教訓 26 在同條件下輪流對照 `main` 與 HEAD；新 spec 若出現「3 次嘗試皆未啟動」，對照 annotation 與 design D4 判斷，連 preview（3.7）也漏播時視為產品問題。數字記入本 task 紀錄（coordinator 另寫回 runbook「各棒紀錄」）
- [ ] 3.7 preview（coordinator，**必跑**）：本 change 改的是文件外殼，且 dev server 有 design D4 的漏播競態，必須在 production 模式確認過場第一次就播放。在最終 HEAD：清殘留 server、`rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`；背景啟動後端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball dev`（:8787）與前端 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare build && pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec opennextjs-cloudflare preview --port 8790`（雙鎖）；
  ① `curl` `http://localhost:8790/`、`/en` 皆 200；
  ② 在 `nextjs-pickball/` 建立**不 commit** 的暫時設定檔 `playwright.vt-preview.config.ts`：`import base from "./playwright.config"`，覆寫 `use.baseURL` 為 `http://localhost:8790`、`webServer: undefined`、`globalSetup: undefined`、`projects` 只留 `chromium` 與 `i18n`、reporter 加 JSON 輸出到 `/tmp/vt-preview-results.json`；以 `playwright test -c playwright.vt-preview.config.ts tests/e2e/specs/route-view-transition.spec.ts tests/e2e/i18n/route-view-transition.spec.ts` 執行；
  ③ 判定：7 條全過，**且每條 `vt-attempts` annotation 皆為 `1`**（以 python 讀 JSON 列出）；
  ④ 結束後刪除暫時設定檔、依 PID 結束 preview 與 workerd 子程序（runbook 第 1009 行）、清 `.next`，`git status --porcelain` 為空。
  結果記入本 task；任一條需要第 2 次嘗試即停下回報（正式站行為與 design D4 的 `next start` 實測不符）
- [ ] 3.8 verify（coordinator）：`/opsx:verify` 的 critical／warning／suggestion 全部處理後才封存（重跑最多四輪），各輪數字記入本 task，處置記入 design「Verify 處置紀錄」
- [ ] 3.9 合併封存（coordinator）：合併後 archive；封存後實測 `DO_NOT_TRACK=1 openspec validate --specs --strict` **0 ERROR／161 WARNING**（propose 演練值，不得多於 161）；`tour-experience`、`site-navbar` 以 root `CLAUDE.md` 的 python 計數法回報無重複標題，Requirement／Scenario 數為 `tour-experience` 12／35、`site-navbar` 10／60（propose 演練值）；本 change 無新增翻譯用語，術語表不追加；runbook「狀態快照」與「各棒紀錄」更新後 commit
