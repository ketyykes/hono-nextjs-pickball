# Tasks: show-hero-before-hydration

> 單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> 實作期間不跑 E2E、不啟動 dev server；重負載（全套測試、lint、build）依 `~/pickball-e2e-resume/brief.md` 先取鎖。
> RED 必須在 shell 實際看到紅燈，記下失敗的 it 與 failed／passed 數後以 `test:` 單獨 commit；GREEN 以 `feat:`／`fix:` commit。commit 不加 footer，只 `git add` 自己改的檔案。
> 標註：**真紅燈**、**regression guard**（加入即綠）、**E2E 驗收（合併前 gate）**。不得偽造紅燈。
> 本 change 共 5 個 RED task，預期真紅燈合計 6 個 it。既有測試只能依 design「既有檔案變動清單」修改；其他既有測試轉紅時停下回報。
> 路徑未註明者皆在 `nextjs-pickball/` 下。

## 1. 對齊與基線

- [x] 1.1 （leader）執行 environment.md 的 Setup commands，把基線測試數與起點 commit 填回 environment.md；記錄 lint 的 errors／warnings 數與 `playwright test --list` 總數。確認 design「Context」表所列檔案與描述一致，不一致就停下回報。開工前確認 coordinator 已同意納入 `Section`（design「Open Questions」末段），結果記入本 task（同意納入 Section，2026-12-23；起點 `3acbfc74`、單元測試 298／1773、lint 0 errors／2 warnings、`--list` 1214／64，皆已填入 environment.md）
- [x] 1.2 （coordinator，沒有 E2E 執行時）在分支起點建立 preview，以 design D6 的腳本量 `/` 5 次，記下 FCP 與 LCP 中位數作為「改動前」（結果：起點（含已合併的字型縮減）FCP 1476ms、LCP 9348ms（5 次中位數，390×844、1.6Mbps、CPU 4 倍降速））

## 2. 首屏在 JavaScript 載入前可見

- [x] 2.1 RED（**真紅燈** 1 個，另含 regression guard 1 個）：新增 `components/guide/Hero.test.tsx`，寫 it「伺服器輸出的首屏內容不帶 opacity 0」與「首屏五個項目以短距位移為進場起點」。預期 **1 failed／1 passed**，失敗原因為 5 個元素帶 `opacity:0`（結果：RED 實際結果 1 failed／1 passed（5 個元素帶 opacity:0），`3effe981`）
- [x] 2.2 GREEN：依 design D1 修改 `components/guide/Hero.tsx` 的 `heroItemVariants` 與其註解。預期 2 passed；`Hero.en.test.tsx` 仍綠（結果：2 passed，`Hero.en.test.tsx` 綠，`569568df`）
- [x] 2.3 RED（**真紅燈** 1 個）：同檔新增 it「首屏五個進場項目在減少動態時固定於終點位置」。預期 **1 failed／2 passed**，失敗原因為元素沒有 `motion-reduce:transform-none!`（結果：RED 實際結果 1 failed／2 passed（缺 `motion-reduce:transform-none!`），`f08c5def`）
- [x] 2.4 GREEN：依 design D2 在五個進場元素加上 `motion-reduce:transform-none!`，並補註解。預期 3 passed（結果：`Hero.test.tsx` 3 passed（連同 `Hero.en.test.tsx` 共 4 passed），`1f4e3b0a`）
- [x] 2.5 REFACTOR：檢查 `Hero.tsx` 註解是否仍提到淡入或 fadeUp，更正過時敘述；沒有就註記 skipped（結果：skipped：GREEN 時已改寫 fadeUp 註解，無其他過時敘述）
- [x] 2.6 RED／GREEN（**真紅燈** 1 個，gate 第 1 次後補上）：`Hero.test.tsx` 新增 it「裝飾用的向下箭頭不攔截點擊」，1 failed／3 passed；`Hero.tsx` 的向下箭頭加 `pointer-events-none` 後 4 passed，`components/guide` 全綠

## 3. 章節分隔與指南段落尊重減少動態

- [x] 3.1 RED（**真紅燈** 1 個，另含 regression guard 1 個）：新增 `components/guide/PartDivider.test.tsx`，寫 it「減少動態時章節分隔固定於終點狀態」與「一般情況下章節分隔以透明與位移為淡入起點」。預期 **1 failed／1 passed**，失敗原因為外層元素沒有兩個 `motion-reduce:` class（結果：RED 實際結果 1 failed／1 passed（缺 `motion-reduce:` class），`06867730`）
- [x] 3.2 GREEN：依 design D2 修改 `components/guide/PartDivider.tsx`，只改 `className` 與註解。預期 2 passed（結果：2 passed，`b8cd1475`）
- [x] 3.3 RED（**真紅燈** 1 個）：在 `components/guide/shared/Section.test.tsx` 新增 it「減少動態時段落以 CSS 固定於終點狀態」，寫法見 design D5，既有三個 it 與 mock 不動。預期 **1 failed／3 passed**，失敗原因為元素沒有兩個 `motion-reduce:` class（結果：RED 實際結果 1 failed／3 passed（缺 `motion-reduce:` class），`595dbf80`）
- [x] 3.4 GREEN：依 design D2 修改 `components/guide/shared/Section.tsx`，只加兩個 class 與改寫註解。預期 4 passed；以檔頭的單檔指令執行 `components/guide` 整個目錄，全綠（結果：4 passed；`components/guide` 目錄 13 檔／33 測試全綠，`11fa5433`）
- [x] 3.5 REFACTOR：無壞味道則註記 skipped（結果：skipped：無壞味道）
- [x] 3.6 第 1 輪審查補上（**regression guard** 1 個，加入即綠，不是紅燈）：`components/guide/PartDivider.test.tsx` 新增 it「一般情況下章節分隔以 whileInView 淡入到終點且 viewport.once 為 true」，產品程式碼不動（結果：3 passed；`components/guide` 與 `app/globals` 共 15 檔／40 測試全綠）

## 4. 裝飾動畫與換發提示尊重減少動態

- [x] 4.1 RED（**真紅燈** 2 個，另含 regression guard 1 個）：新增 `app/globals.reduced-motion.test.ts`，寫 it「減少動態時浮球與向下箭頭停止動畫」「減少動態時計分板提示只淡入淡出並保留置中」「未啟用減少動態時三個動畫維持原設定」，區塊擷取用 design D5 的 `readBlock`。預期 **2 failed／1 passed**，失敗原因為減少動態區塊內沒有對應規則（結果：RED 實際結果 2 failed／1 passed（減少動態區塊沒有對應規則），`33d935a5`）
- [x] 4.2 GREEN：依 design D3 修改 `app/globals.css`（減少動態區塊、新 keyframes、兩處註解）。預期 3 passed；`app/globals.print.test.ts` 仍綠（結果：3 passed，`app/globals.print.test.ts` 綠；另跑 tsc exit 0、改動檔案 eslint exit 0）
- [x] 4.3 REFACTOR：無壞味道則註記 skipped（結果：skipped：無壞味道）

## 5. E2E（只撰寫，不執行）
Depends on: §2、§3、§4

- [x] 5.1 依 design D4 修改 `tests/e2e/i18n/guide.spec.ts` 的 `waitForHydratedHero`（測試基礎建設，改動前後的產品都成立，不列為紅燈）（結果：測試基礎建設，不列紅燈；只改斷言與註解，`1610c609`）
- [x] 5.2 新增 `tests/e2e/specs/home-motion.spec.ts`（**E2E 驗收（合併前 gate）**），依 design D5 寫 5 個 test：「關閉 JavaScript 時首頁首屏內容可見」「首頁首屏進場播完後內容可見且回到原位」「減少動態時首頁首屏不位移且裝飾動畫停止」「減少動態時章節分隔直接以終點狀態顯示」「減少動態時指南段落直接以終點狀態顯示」（結果：5 個 test 已撰寫、未執行，`0c8c7879`；tsc exit 0、eslint exit 0）
- [x] 5.3 在 `tests/e2e/specs/scoreboard.spec.ts` 新增 test「減少動態時換發提示只淡入淡出且維持置中」（**E2E 驗收（合併前 gate）**），寫法照 design D5（結果：1 個 test 已撰寫、未執行，既有 test 不動，`0c8c7879`）
- [x] 5.4 `playwright test --list` 比 1.1 多 30 個、多 1 檔；`grep -n waitForTimeout tests/e2e/specs/home-motion.spec.ts` 零命中；`git diff` 確認兩個既有 spec 只有授權的改動（結果：1214 tests／64 files → 1244 tests／65 files（+30、+1 檔），其中新增 test 恰 30 個；`waitForTimeout` 零命中；兩個既有 spec 的 diff 只有 D4 的斷言與註解、D5 新增的一個 test）

## 6. 文件

- [x] 6.1 `CLAUDE.md`「專案規範提醒」末尾加一條：「減少動態：伺服器輸出就要生效的進場動畫，用 `motion-reduce:transform-none!`／`motion-reduce:opacity-100!` 覆寫 motion 的行內樣式，不要只靠 `useReducedMotion` 切換 `initial`——`initial` 只在掛載時讀取一次，而該 hook 在 hydration 的第一次 render 固定為 `false`，整頁載入時內容會停在透明的起點（`Section` 曾因此讓減少動態的訪客看不到指南段落，它保留的 hook 只用來省去 client 端掛載時的動畫）；CSS 動畫的降級寫在 `app/globals.css` 的減少動態區塊」（結果：已加在「專案規範提醒」末尾，內容與本 task 相同）

## 7. 驗收

- [x] 7.1 （leader）repo root 執行 `pnpm -r exec tsc --noEmit`，exit 0（結果：exit 0）
- [x] 7.2 （leader）取鎖執行 `pnpm lint`：0 errors，warnings 不多於 1.1（結果：0 errors／2 warnings）
- [x] 7.3 （leader）取鎖執行 `pnpm test`：前端比基線 +3 檔／+10 個 it，後端與核心不變，全綠（結果：前端 301／1783（+3 檔／+10），後端 34／271、核心 17／53 不變，全綠）
- [x] 7.4 （leader）執行 test-plan「指令驗收」第 1～3 列；`git diff --name-only` 只有 execution-plan 列出的檔案與本 change 文件（結果：動畫 utility 三個名稱各有使用處、無 fadeUp；--list 1207＋42；改動範圍 12 檔，其中 Hero.tsx 的 pointer-events-none 為 2.6 追加）
- [x] 7.5 （leader）取鎖、清 `.next` 後執行 `pnpm build`，exit 0；再確認預產 HTML：`nextjs-pickball/.next/server/app/zh-TW.html` 與 `en.html` 的 `style="opacity:0` 由 21 處減為 16 處，且 `h1` 不帶 `opacity:0`（結果：OpenNext build exit 0（先前三次因 Google 字型下載失敗，與本 change 無關）；兩檔 opacity:0 皆 16 處，h1 只有 translateY(20px)）
- [x] 7.6 （leader）`DO_NOT_TRACK=1 openspec validate show-hero-before-hydration --strict` 為 valid，0 ERROR／0 WARNING（結果：valid，0 ERROR／0 WARNING）
- [x] 7.7 （coordinator）verify：`/opsx:verify` 的 critical／warning／suggestion 全部處理，結果記入本 task（結果：兩位獨立審查者兩輪：第 1 輪 2 warning、1 suggestion 全部處理，第 2 輪 0 項）
- [x] 7.8 （coordinator）E2E gate：verify 收斂後的最新 HEAD，執行 `~/pickball-e2e-resume/gate.sh show-hero-before-hydration` 分批跑全部八個 project 與 404 批次，數字記入本 task。新增的 6 個 test 在五個瀏覽器皆須通過；`i18n` 的 `guide.spec.ts` 須全綠。失敗時先隔離重跑，再與 `pre-develop` 對照，不得逕行判定為雜訊（結果：第 1 次 i18n tour.spec.ts:296 失敗，為真回歸，2.6 修正；第 2 次以疊上 improve-quiz 的 a25bbb15 跑全部批次：1207 passed／42 skipped／0 failed）
- [x] 7.9 （coordinator）preview：`/`、`/en`、`/scoreboard` 回 200；以 Chromium 截圖比對 `/` 首屏（一般與減少動態）、減少動態下未捲動的整頁（13 個段落皆可見）及換發提示；以 design D6 的腳本量「改動後」FCP 與 LCP，與 1.2 並列記錄（只記錄，不作為門檻）（結果：三頁皆 200；減少動態下 13 段皆可見；改動後 FCP 1476ms、LCP 1476ms（改動前 LCP 9348ms））
- [x] 7.10 （coordinator）`merge --no-ff` 進本機 `pre-develop`（不 push），合併後重跑 tsc 與單元測試（結果：已合併進本機 pre-develop；合併內容與已驗收的 HEAD 相同（pre-develop 無其他新 commit））
- [x] 7.11 （coordinator）封存：archive 後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR、WARNING 不多於封存前；三份主 spec 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；確認 design「Open Questions」向下箭頭偏移的後續處理（結果：封存時執行，結果見封存 commit；箭頭偏移另開小修 change）
