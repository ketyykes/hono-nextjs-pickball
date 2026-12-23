# Tasks: add-error-pages-and-landmarks

> **標註**：真紅燈＝寫入當下執行必定失敗。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:` 或 `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server。** 既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 共 18 個新 it，全部是真紅燈。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：排在前面的 change 都已合併進 `pre-develop`；確認分支為 `change/add-error-pages-and-landmarks`、工作樹乾淨；記錄起點 SHA、前端單元測試檔數／it 數、lint errors／warnings、E2E `--list` 總數、`openspec validate --specs --strict` 的 ERROR／WARNING 到 environment.md「Verification」（數字可取前一個 change 的驗收紀錄）（結果：前置 change 尚未全部合併，依序相疊於 `change/fix-guide-print-styles`；數字見 environment.md）
- [x] 1.2 重新比對，任一項不符時先改 design 或 delta 再開工：（結果：差異與所列相符；首頁最外層元素已多了 `data-print="guide"`，改標籤時保留）
  - `add-player-type-quiz` 已封存；ADDED 的 5 條 Requirement 不與主 spec 重名；兩條 MODIFIED 與主 spec 現文的差異恰為：
    - `i18n`「client 元件只收到所需的 namespace」：情境「登記的範圍」的 `shell` 加入 `errorPage`；新增情境「文件外殼範圍含錯誤頁的翻譯」
    - `tour-experience`「互動體驗的英文語系呈現」：本文的例外加上僅供報讀器的 `h1`；情境「中文互動體驗逐字不變」的 THEN 與驗收說明同步
  - `openspec/changes/*/specs` 沒有其他未封存的 change 修改這兩條（`improve-tour-two-bounce-and-landscape` 除外，它以本 change 為底）
  - design D4、D5、D6 列出的檔案與 class 仍與現況相符；`CLIENT_NAMESPACES.shell` 仍是三項
  - `i18n/seo.ts` 的 `PUBLIC_PATHS` 每一頁都有 `main` 與 `h1`，或已列在 design D4

## 2. 頁面錯誤頁（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `i18n/client-namespaces-shell.test.ts`（1 個 it「shell 範圍恰為 navbar、account、localFallback 與 errorPage，其他範圍不含 errorPage」）與 `app/[locale]/error.test.tsx`（3 個 it：「錯誤頁以中文顯示說明、重試與回首頁，不顯示錯誤內容」「按重試會重新取得並繪製這一頁」「英文語系的錯誤頁為英文，回首頁連結帶 /en」）。**預期前者 1 failed（缺 `errorPage`）；後者整檔失敗，原因為 `./error` 不存在**（結果：前者 1 failed；後者整檔失敗，`./error` 不存在）
- [x] 2.2 GREEN：依 design D7 新增 `errorPage` 的 4 個 key（兩個翻譯檔），依 D1、D2 新增 `components/layout/ErrorPanel.tsx`、`app/[locale]/error.tsx`，並改 `i18n/client-namespaces.ts`。驗收：1 passed、3 passed；`i18n`、`messages` 目錄全綠；共同驗收（結果：34 檔 84 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.3 REFACTOR：檢查命名與註解；沒有壞味道就註記 skipped（結果：skipped）

## 3. 全站錯誤頁（A 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：依 test-plan 新增 `app/global-error.test.tsx`，3 個 it：「全站錯誤頁是完整文件且中英文並列」「兩個語系都有可用的重試與首頁連結」「全站錯誤頁的文案與翻譯檔相同，且不匯入整份翻譯檔」。**預期整檔失敗，原因為 `./global-error` 不存在**（結果：整檔失敗，`./global-error` 不存在）
- [x] 3.2 GREEN：依 design D3 新增 `app/global-error.tsx`、`app/global-error-messages.json`。驗收：3 passed；`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-final.test.ts`、`app/emojiFree.test.ts`、`app/fonts.test.ts` 不改即綠；共同驗收（結果：11 檔 29 passed；tsc exit 0；ESLint 0 errors）
- [x] 3.3 E2E（不執行）：依 design D9 新增 `tests/e2e/i18n/error-pages.spec.ts`，2 個 test：「頁面內容出錯時顯示該語系的錯誤頁，按重試後恢復」「導覽列出錯時顯示中英文並列的全站錯誤頁，按重試後恢復」。驗收：tsc exit 0、ESLint 0 errors；commit `test:`（結果：未執行，由 7.6 驗收）
- [x] 3.4 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 4. 各頁的 main 與 h1（B 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：依 test-plan 新增 `app/[locale]/page-structure.test.tsx`，6 個 it：「首頁的內容放在 main 內且只有一個 h1」「計分板頁有 main 與僅供報讀器的 h1」「登入頁有僅供報讀器的 h1」「互動體驗頁有僅供報讀器的 h1」「即時看板頁的內容放在 main 內」「英文語系的計分板、登入與互動體驗頁標題為英文」。**預期 6 failed**，原因為找不到 `main` 或 `h1`（結果：6 failed，皆為沒有 `main`）
- [x] 4.2 GREEN：依 design D4、D7 修改五個 `page.tsx` 並新增 `tour.heading`。先執行 `app/[locale]/tour/page.zh-text.test.tsx`，預期 1 failed；核對差異只有「匹克球互動體驗」後以 `-u` 更新該單一檔案，與產品程式碼同一個 commit。驗收：6 passed；`app/[locale]` 目錄全綠（`page.zh-text.test.tsx` 的首頁快照不得改變）；共同驗收（結果：快照差異只有「匹克球互動體驗」；68 檔 203 passed；tsc exit 0；ESLint 0 errors）
- [x] 4.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 5. 跳到主要內容與標誌連結（B 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `components/layout/SkipToContentLink.test.tsx`（2 個 it：「按下後焦點移到 main，網址不變」「英文語系的連結文字為英文」）；`app/site-document.test.tsx` 新增 it「文件外殼把跳到主要內容放在導覽列之前，並提供錨點」。**預期兩檔整檔失敗，原因為 `SkipToContentLink` 不存在**（結果：兩檔整檔失敗，元件不存在）
- [x] 5.2 GREEN：依 design D5、D7 新增 `components/layout/SkipToContentLink.tsx` 與 `navbar.skipToContent`，修改 `app/site-document.tsx`、`app/globals.css`。驗收：2 passed、2 passed（含既有 1）；`app/globals*.test.ts` 不改即綠；共同驗收（結果：49 檔 155 passed；tsc exit 0；ESLint 0 errors）
- [x] 5.3 RED（真紅燈）：`components/layout/SiteNavbar.test.tsx` 新增 it「標誌連結以品牌名稱作為無障礙名稱」、`components/layout/SiteNavbar.en.test.tsx` 新增 it「英文語系的標誌連結以英文品牌名稱作為無障礙名稱」。**預期各 1 failed，既有全過**，原因為沒有 `aria-label`（結果：各 1 failed，既有 19 passed）
- [x] 5.4 GREEN：依 design D6 修改 `components/layout/SiteNavbar.tsx`。驗收：`components/layout` 目錄全綠；既有 class 沒有刪改；共同驗收（結果：10 檔 48 passed；既有 class 未刪改）
- [x] 5.5 E2E（不執行）：依 test-plan 新增 `tests/e2e/i18n/page-structure.spec.ts`，3 個 test：「每個公開頁恰有一個 main 與一個 h1」「第一次按 Tab 出現跳到主要內容，按下後焦點在 main 且不被導覽列蓋住」「窄螢幕的標誌連結有品牌名稱且點擊範圍放大」。驗收：tsc exit 0、ESLint 0 errors；commit `test:`（結果：未執行，由 7.6 驗收；`--list` 1371 tests in 83 files，多 5 個、2 檔）
- [x] 5.6 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 6. 文件（B 組）
Depends on: §5

- [x] 6.1 依 design D8 修改 `nextjs-pickball/CLAUDE.md` 兩處；commit `docs:`（結果：兩處）
- [x] 6.2 驗收（指令）：`grep -rn "<main" app components --include=*.tsx` 逐一核對：每個公開頁路徑同一時間只輸出一個 `main`（結果：每頁同一時間只有一個 `main`；`matchmaker/page.tsx`、`players/page.tsx` 各有兩個互斥分支，`stats` 的 `main` 分別在頁面與 `LocalStatsContent` 的互斥分支）
- [x] 6.3 驗收（閱讀）：`i18n/client-namespaces.ts` 對照 delta 情境「登記的範圍」，記錄範圍數與各範圍成員（結果：`shell` 四項，其餘不變）

## 7. 驗收（coordinator）
Depends on: §6

- [x] 7.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh add-error-pages-and-landmarks offline`。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 5 個檔、18 個 it，後端與核心套件數量不變；離線 build 為 0（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 7.2 validate（指令）：`DO_NOT_TRACK=1 openspec validate add-error-pages-and-landmarks --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 7.3 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 7.4 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：warning 2、suggestion 6；S6 不改，其餘採納，見 design D11）
- [x] 7.5 verify：`/opsx:verify` 同上處理；有修改程式碼時重跑 7.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 7.6 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/add-error-pages-and-landmarks add-error-pages-and-landmarks`。`--list` 比 1.1 多 2 個檔、5 個 test；`specs/navbar-rwd`、`specs/scoreboard*`、`specs/tour`、`specs/visual-export`、`i18n` 與 `recording` 都須通過；失敗先判斷是否為產品錯誤，疑似負載者單獨重跑並記錄；`/foo.txt` 回 500 依 design D10 處理（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 7.7 preview：`~/pickball-e2e-resume/preview.sh start`；`/`、`/en`、`/scoreboard`、`/login`、`/tour`、`/live` 皆 200 且外觀與之前相同。另以一支不納入 repo 的 Playwright 腳本連到 preview，用 design D9 的兩段 `addInitScript` 製造錯誤並截圖，目視 `/scoreboard` 的頁面錯誤頁與 `/en/quiz` 的全站錯誤頁：字型與按鈕樣式正常、沒有除錯視窗、重試後恢復。以鍵盤走一次「跳到主要內容」。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。在 preview 製造錯誤：頁面錯誤頁與中英雙語的全站錯誤頁字型與按鈕正常，重試後恢復；第一個 Tab 為「跳到主要內容」，Enter 後焦點在 main。首頁 JS（gzip）整批共增 12.3 KB，其中約 9 KB 為全站錯誤頁造成的重新切檔，沒有誤帶大型套件。）
- [x] 7.8 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh add-error-pages-and-landmarks "出錯能重試，鍵盤與報讀器能直達內容"`，由 stdin 帶入驗收結果；在複本以 `--no-ff` 合併並封存，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 7.9 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`site-error-pages` 2 條 Requirement、9 個 Scenario，`site-page-structure` 2 條、11 個，`site-navbar` 多 1 條、3 個，`i18n` 多 1 個 Scenario，`tour-experience` 數量不變；沒有重複標題；design D7「新增翻譯用語」3 列追加到術語表；再執行 `~/pickball-e2e-resume/land.sh --finish add-error-pages-and-landmarks`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 7.10 回報使用者（不阻擋合併）：沒有做真機報讀器測試；錯誤頁不會回報錯誤給任何服務（結果：列入本次工作的最終回報）
