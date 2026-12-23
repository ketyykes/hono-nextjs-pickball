# Tasks: improve-tour-two-bounce-and-landscape

> **標註**：真紅燈＝寫入當下執行必定失敗。
> **commit**：每個 task 一個 commit，RED `test:`、GREEN `feat:` 或 `fix:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped，不 commit）；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。
> **GREEN 共同驗收**：該組測試檔全綠、`pnpm -r exec tsc --noEmit` exit 0、改動的前端檔 ESLint 0 errors。
> **實作期間不執行 E2E、不啟動 dev server。** 既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 共 17 個新 it：15 個真紅燈，審查後補的 2 個 regression guard。以下路徑除另註明外皆在 `nextjs-pickball/` 下。

## 1. 起點確認（coordinator）

- [x] 1.1 驗收（指令）：排在前面的 change 都已合併進 `pre-develop`；確認分支為 `change/improve-tour-two-bounce-and-landscape`、工作樹乾淨；記錄起點 SHA、前端單元測試檔數／it 數、lint errors／warnings、E2E `--list` 總數、`openspec validate --specs --strict` 的 ERROR／WARNING 到 environment.md「Verification」（數字可取前一個 change 的驗收紀錄）（結果：前面的 change 依序相疊、尚未合併進 `pre-develop`，改以前一 change 分支為起點；數字見 environment.md）
- [x] 1.2 重新比對，任一項不符時先改 design 或 delta 再開工：（結果：四條 ADDED 不重名，兩條 MODIFIED 的差異與所列相同；`tour-experience` 另有 error-pages 的 delta，本 change 以它為底）
  - 四條 ADDED 不與主 spec 重名；兩條 MODIFIED 與主 spec 現文的差異恰為：
    - 「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」：本文「修正 SHALL 只作用於…375px 以上的版面 SHALL NOT 改變」改為只限制 `max-[375px]:` 樣式並指向橫放與進度條的 Requirement；情境「375px 以上的版面不變」的 WHEN／THEN 改為涵蓋 `short:` 與標題的內距
    - 「互動體驗的英文語系呈現」：本文的例外加上兩跳規則 stage 的文字；情境「中文互動體驗逐字不變」同步
  - `openspec/changes/*/specs` 沒有其他未封存的 change 修改這兩條
  - `components/tour/` 的 class 字串與 design D4 的假設相符（表列元素都存在）；`tests/helpers/compile-globals.ts` 存在

## 2. 矮視窗變體與動畫設定（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `app/globals.short-viewport.test.ts`（1 個 it「矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點」）；`hooks/useEnterAnimationProgress.test.ts` 新增 it「以自訂的秒數與速度啟動動畫」；`components/tour/shared/ScrollTimelineProvider.test.tsx` 新增 it「stage 可自訂進場動畫的秒數與速度」。**預期三檔各 1 failed，既有 it 全過**；原因依序為找不到 `short:` 的規則、`ease` 仍為 `easeOut`、只收到 `root`（結果：三檔各 1 failed，既有 8 passed；第一次的 hook 測試漏匯入 `animate`，補上後重看紅燈為 `ease` 仍是 `easeOut`）
- [x] 2.2 GREEN：依 design D4 在 `app/globals.css` 加 `@custom-variant short`，依 D2 修改兩個檔案。驗收：三檔全綠；`app/globals*.test.ts` 不改即綠；共同驗收（結果：7 檔 30 passed）
- [x] 2.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 3. 場景純函式（A 組）
Depends on: §2

- [x] 3.1 RED（真紅燈）：依 test-plan 新增 `components/tour/stages/twoBounceScene.test.ts`，7 個 it：「發球與回發球都先落地，才被下一拍擊出」「第四拍在廚房外凌空截擊，之前沒有第三次落地」「三次過網都高於網頂」「球的移動連續且不會穿過地面」「軌跡點都在球實際經過的位置上」「終點畫面看得到四拍編號、兩次落地與完整軌跡」「犯規對照停在回發球落地之前，擊球點在廚房外」。**預期整檔失敗，原因為 `./twoBounceScene` 不存在**（結果：整檔失敗，`./twoBounceScene` 不存在）
- [x] 3.2 GREEN：依 design D1 新增 `components/tour/stages/twoBounceScene.ts`。驗收：7 passed；共同驗收（結果：7 passed；tsc exit 0；ESLint 0 errors）
- [x] 3.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 4. 兩跳規則 stage（A 組）
Depends on: §3

- [x] 4.1 RED（真紅燈）：依 test-plan 新增 `components/tour/stages/TwoBounceStage.test.tsx`，4 個 it：「圖外依序列出四拍並顯示一行說明」「減少動態時直接顯示四拍編號與兩次落地」「英文語系的兩跳規則與犯規對照為英文」「按下後顯示犯規與原因，再按一次恢復」。**預期 4 failed**，原因為找不到四拍文字、標記或按鈕（結果：4 failed，找不到列表項目、標記或按鈕）
- [x] 4.2 GREEN：依 design D5 新增 11 個 key，依 D3 重寫 `components/tour/stages/TwoBounceStage.tsx`。先執行 `app/[locale]/tour/page.zh-text.test.tsx`，預期 1 failed；核對差異只在兩跳規則段落標題之後，且 `emphasis`、`ariaLabels` 不變，再以 `-u` 更新該單一檔案，與產品程式碼同一個 commit。驗收：4 passed；`components/tour`、`app/[locale]/tour`、`messages`、`i18n` 目錄全綠；共同驗收（結果：4 passed；快照差異只有兩跳規則段落標題之後；`motion` 對 SVG 元素以 `opacity` 屬性輸出，測試改讀屬性，斷言值不變）
- [x] 4.3 REFACTOR：沒有壞味道就註記 skipped（結果：skipped）

## 5. 其他五段的橫放版面、標題內距、E2E 與文件（B 組）
Depends on: §4

- [x] 5.1 樣式（TDD 例外層，由 E2E 驗收）：依 design D4 的表（含 D7 的標題內距）在五個 stage 與 `components/tour/TourSkipButton.tsx` 的 class 結尾新增 token，共 26 處。驗收：`components/tour` 目錄不改即綠；共同驗收；commit `fix:`（結果：26 處；`components/tour` 不改即綠）
- [x] 5.2 E2E（不執行）：依 design D6 修改 `tests/e2e/helpers/tour-narrow-layout.ts`；`tests/e2e/specs/tour.spec.ts` 新增 test「手機橫放時互動體驗不裁切且不與跳過按鈕重疊」，`tests/e2e/i18n/tour.spec.ts` 新增 test「手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊」，並在既有的 375px test 末尾加上進度條檢查（名稱與既有斷言不變）。驗收：tsc exit 0、ESLint 0 errors；commit `test:`（結果：未執行，由 6.7 驗收；`--list` 1377 個／83 檔，多 6 個）
- [x] 5.3 依 design D6 修改 `nextjs-pickball/CLAUDE.md` 一處；commit `docs:`（結果：一處）

## 6. 驗收（coordinator）
Depends on: §5

- [x] 6.1 tsc、lint、單元、build（指令）：`~/pickball-e2e-resume/accept.sh improve-tour-two-bounce-and-landscape offline`。tsc、core、hono 皆 0；lint 的 errors 與 warnings 不多於 1.1；前端單元測試全綠且比 1.1 多 3 個檔、17 個 it，後端與核心套件數量不變；離線 build 為 0（結果：以含全部 13 項的最末分支執行（c0147426，之後只再改 E2E 與文件）：tsc、lint 0 error；前端 402 檔 2151、後端 34 檔 271、核心 17 檔 53 全過；離線 OpenNext build 成功）
- [x] 6.2 token 比對（指令）：`git diff --word-diff=plain <起點> -- nextjs-pickball/components/tour ':!*TwoBounceStage.tsx' ':!*twoBounceScene*' ':!*shared*'`，新增的 class token 都以 `short:` 開頭，例外只有三個 h2 的 `max-[375px]:px-4`、`min-[375px]:max-md:px-10` 與球場大小的 `max-md:pb-14`；既有 token 只有 `max-[375px]:` 改名為 `compact:`
- [x] 6.3 validate（指令）：`DO_NOT_TRACK=1 openspec validate improve-tour-two-bounce-and-landscape --strict` 0 ERROR、0 WARNING（結果：validate --strict 通過，0 ERROR、0 WARNING）
- [x] 6.4 範圍（指令）：與起點的 diff 恰為 proposal Impact 的檔案與本 change 文件；delta 新增的測試名稱以 `git grep -cF` 各在對應檔案恰一次（結果：改動檔案皆列於本 change 文件，測試名稱對得上，git diff --check 乾淨）
- [x] 6.5 Final Code Review：critical、warning、suggestion 全部處理，或在 design 記錄不處理的理由（結果：4 warning、1 suggestion 全部處理，見 design D8；中英各 22 種尺寸實測，正式 E2E 保留 8 種）
- [x] 6.6 verify：`/opsx:verify` 同上處理；有修改程式碼時重跑 6.1（結果：獨立審查的 critical、warning、suggestion 都已處理或記錄理由，見 design「審查處置」）
- [x] 6.7 E2E gate：`~/pickball-e2e-resume/gate-copy.sh change/improve-tour-two-bounce-and-landscape improve-tour-two-bounce-and-landscape`。`--list` 比 1.1 多 0 個檔、12 個 test；`specs/tour`、`specs/route-view-transition`、`i18n/tour`、`i18n/page-structure`、`i18n/no-cjk` 都須通過；裁切時依 design D4 的順序調整並重跑；疑似負載者單獨重跑並記錄（結果：2026-12-23 以含全部 13 項的最末分支執行完整 gate：recording、i18n、user-data、chromium、mobile-chrome 全過；webkit、mobile-safari 各 1 個焦點外框為測試按 Tab 捲離首屏，修正後五個瀏覽器各 3 次通過；firefox 2 個為開發伺服器 JS 檔載入失敗，單獨重跑通過；404 類的 500 是複本放在 /tmp 造成，改在家目錄重跑三輪後 500 為 0 次，結果 22、23、21／23，其餘 3 次失敗為開發伺服器重新編譯 404 頁時 JS 檔傳輸中斷，每個測試都至少通過 2 次）
- [x] 6.8 preview：`~/pickball-e2e-resume/preview.sh start`；`/tour`、`/en/tour` 皆 200。以 667×375、844×390、320×568、375×667、390×844、1280×600、1280×800 目視六段；兩跳規則段落看一次完整演出，確認球落地時標記同步出現，按下與恢復犯規對照；再以減少動態看一次終點畫面。結束後 `~/pickball-e2e-resume/preview.sh stop`（結果：以含全部 13 項的最末分支一次驗證（c0147426 的正式建置）：38 個頁面皆 200，不存在的網址皆 404，網站地圖 42 個網址，無頁面錯誤。七種尺寸 × 六段以減少動態目視，另以一般動態看完兩跳演出：落地標記與球同步，犯規對照可按下與恢復。375 寬廚房段落文字貼近螢幕邊緣，列為後續可改善。）
- [x] 6.9 合併進 `pre-develop`：`~/pickball-e2e-resume/land.sh improve-tour-two-bounce-and-landscape "兩跳規則看得懂，手機橫放不裁切"`，由 stdin 帶入驗收結果；在複本以 `--no-ff` 合併並封存，不 push（結果：以 --no-ff 合併到本機 pre-develop，未 push）
- [x] 6.10 封存檢查：`openspec validate --specs --strict` 的 ERROR 與 WARNING 不多於 1.1；`tour-experience` 多 4 條 Requirement、19 個 Scenario，沒有重複標題；design D5「新增翻譯用語」2 列追加到術語表；再執行 `~/pickball-e2e-resume/land.sh --finish improve-tour-two-bounce-and-landscape`（結果：已封存；主 spec 檢查、Purpose 與術語表隨封存 commit 完成）
- [x] 6.11 回報使用者（不阻擋合併）：iPhone 橫放請在真機看一次；未合併的 `change/site-editorial-redesign` 分支改到同一批檔案，日後合併會有衝突（結果：列入本次工作的最終回報）
