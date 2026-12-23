# Tasks: add-serve-rotation-demo

> **標註**：真紅燈＝寫入當下執行必定失敗；「整檔載入失敗」＝模組不存在，vitest 顯示 1 個 failed suite、0 個 it。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）、文件 `docs:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server**，只允許 `playwright test --list`。既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 共 13 個新 it，全部是真紅燈。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：排在前面的 change 都已合併進 `pre-develop` 並封存；確認分支為 `change/add-serve-rotation-demo`、工作樹乾淨；記錄起點 SHA、前端單元測試檔數／it 數、`playwright test --list` 的 test 數／檔數、lint errors／warnings、`openspec validate --specs --strict` 的 ERROR／WARNING 到 environment.md「Verification」（數字可取前一個 change 的驗收紀錄）（結果：前面的 change 依序相疊、尚未合併進 `pre-develop`，改以前一 change 分支為起點；數字見 environment.md）
- [x] 1.2 重新比對，任一項不符時先改 design 或 delta 再開工：（結果：四項皆相符）
  - ADDED 不重名；MODIFIED「首頁的英文語系呈現」與主 spec 現文的差異恰為：本文的例外加入「雙打發球輪轉互動」、縮短中文文案的舉例、刪去「主 spec」二字；情境「中文首頁逐字不變」的快照說明加入互動區與球場圖的無障礙名稱
  - `openspec/changes/*/specs` 沒有其他 change 修改這條，`add-score-call-drill` 除外（它以本 change 為底）
  - `ServeSection.tsx` 的 p3、p4 仍相鄰；`home` 沒有 `rotation`；`resolveServeSide`、`playRallies` 與 `rules.test.ts` 的追蹤器仍與 design 相符
  - 首頁的列印測試仍以 `data-print="hide"` 表示隱藏

## 2. 站位與說明（A 組）
Depends on: §1

- [x] 2.1 REFACTOR（行為不變）：依 design D4 新增 `tests/helpers/court-tracker.ts` 並修改 `lib/scoreboard/rules.test.ts`。驗收：`rules.test.ts` 的 passed 數與搬移前相同；共同驗收（結果：28 passed，與搬移前相同）
- [x] 2.2 RED（真紅燈）：新增 `lib/guide/serve-rotation.test.ts`，6 個 it：「開局由 A1 站右側發球給 B1，報 0-0-2」「發球方得分後同隊互換左右，同一人續發」「換邊發球與換第二發球員時四個人的站位不變」「十球以內的所有局面都與四人站位追蹤器一致」「每一球的說明對應實際發生的變化」「這局結束後沒有發球員，只報兩隊分數」。**預期整檔載入失敗**（結果：整檔失敗，`./serve-rotation` 不存在）
- [x] 2.3 GREEN：依 design D1 新增 `lib/guide/serve-rotation.ts`。驗收：6 passed；共同驗收（結果：6 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.4 REFACTOR：檢查命名與註解；沒有壞味道就註記 skipped（結果：skipped）

## 3. 互動元件與接線（B 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：新增 `components/guide/ServeRotationDemo.test.tsx`，6 個 it：「初始畫面就是 0-0-2 的完整站位」「按下哪隊贏球後更新報分、說明與站位」「上一步回到前一個局面，重來回到開局」「這局結束後不能再計分，仍可回上一步」「英文語系的畫面文字與無障礙名稱為英文」「移動過場在減少動態時關閉，列印時整塊隱藏」。**預期整檔載入失敗**（結果：整檔失敗，`./ServeRotationDemo` 不存在）
- [x] 3.2 GREEN：兩個翻譯檔加入 design 的 16 個 `home.rotation` key；依 D2 新增 `components/guide/ServeRotationDemo.tsx`。驗收：6 passed；`messages`、`i18n` 目錄全綠；共同驗收（結果：34 檔 87 passed；tsc exit 0；ESLint 0 errors）
- [x] 3.3 RED（真紅燈）：新增 `components/guide/ServeSection.rotation.test.tsx`，1 個 it：「輪轉互動位於雙打輪轉說明之後、單打說明之前」。**預期 1 failed**，原因為找不到 `role="group"`（結果：1 failed，找不到 `role="group"`）
- [x] 3.4 GREEN：依 design D3 修改 `components/guide/ServeSection.tsx`。先執行 `app/[locale]/page.zh-text.test.tsx`，預期 1 failed；核對差異只有授權的內容後，以 `-u` 更新該單一檔案，與接線同一個 commit。驗收：3.3 為 1 passed；`components/guide`、`app/[locale]/page*`、`app/globals*` 的測試不改即綠；共同驗收（結果：快照差異以腳本逐字比對，只有互動區文字與球場圖名稱）
- [x] 3.5 REFACTOR：檢查元件與測試；沒有壞味道就註記 skipped（結果：skipped）

## 4. E2E 與文件（B 組）
Depends on: §3

- [x] 4.1 E2E 驗收（合併前 gate）：新增 `tests/e2e/specs/serve-rotation.spec.ts`，2 個 test：「在指南以鍵盤選哪隊贏球後更新報分」「手機寬度下互動區不溢出且按鈕不跳動」。不執行；驗收：`--list` 比 1.1 多 10 個 test、1 個檔；共同驗收（結果：未執行，由 5.6 驗收；`--list` 1387 個／84 檔）
- [x] 4.2 文件：依 design D5 修改 `CLAUDE.md` 與 `i18n/client-namespaces.ts` 的一行註解。驗收：`i18n` 目錄測試全綠；共同驗收（結果：兩處）

## 5. 驗收（coordinator）
Depends on: §4

- [x] 5.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-serve-rotation-demo offline`。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 3 個檔、13 個 it，後端與核心套件數量不變；離線 build 為 0。比較首頁載入的 JavaScript 大小與前一個 change 的 build，記錄 gzip 增量（預估約 3 KB，超過 5 KB 先查原因）（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 5.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-serve-rotation-demo --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 5.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次；兩個翻譯檔的 16 個 key 以腳本與 design 逐字比對（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 5.4 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：1 warning、1 suggestion 全部處理，見 design D6）
- [x] 5.5 verify：`/opsx:verify` 同上處理；有修改程式碼時重跑 5.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 5.6 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-serve-rotation-demo add-serve-rotation-demo`（自行管理鎖）。`serve-rotation.spec.ts` 在五個瀏覽器皆通過，`guide*.spec.ts` 與 `i18n` project 通過；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 5.7 preview：`~/pickball-e2e-resume/preview.sh start`；`/`、`/en` 皆 200。中英各在 375 寬目視：依序按 A、B、A、A，核對報分 1-0-2、0-1-1、0-1-2、1-0-1 與站位；開啟減少動態再按一次，球員直接到位；列印預覽沒有互動區。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。中英各依序按 A、B、A、A，報分為 1-0-2、0-1-1、0-1-2、1-0-1；減少動態時結果相同；列印沒有互動區。互動本身約增加 3 KB（gzip）。）
- [x] 5.8 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh add-serve-rotation-demo "指南新增雙打發球輪轉互動"`，由 stdin 帶入驗收結果；不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 5.9 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`pickleball-guide-page` 多 1 條 Requirement、13 個 Scenario；沒有重複標題；design「新增翻譯用語」3 列追加到 `docs/i18n-runbook-l1-l9.md`「術語表」；再執行 `~/pickball-e2e-resume/land.sh --finish add-serve-rotation-demo`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
