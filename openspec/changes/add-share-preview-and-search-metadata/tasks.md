# Tasks: add-share-preview-and-search-metadata

> **標註**：真紅燈＝實作前執行必定失敗；regression guard＝加入即綠，照實記錄，不偽造紅燈。預期紅燈數寫在各項，數字或失敗原因不符就停下回報。
> **commit**：RED `test:`、GREEN `feat:`、REFACTOR `refactor:`（沒有壞味道就註記 skipped）、文件 `docs:`、紀錄 `chore:`；繁體中文、不加任何 footer；只 `git add` 自己改的檔案。
> **RED 與其 GREEN 在同一次派工內連續完成**：五個 RED 都帶有預期的型別錯誤（模組、匯出或翻譯 key 尚不存在），主 repo 的 Stop hook 會擋。其餘 commit 都必須 `pnpm -r exec tsc --noEmit` exit 0。
> **單檔測試**：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；路徑含 `[locale]` 要加引號）。
> **實作期間不跑 E2E、不啟動 dev server、不 build**，只允許 `playwright test --list`。重負載指令依 environment.md 取鎖。
> **範圍**：只動 proposal Impact 的檔案；既有測試只能依 design「授權修改的既有測試」修改，其他既有測試轉紅時停下回報。
> 路徑未註明者皆在 `nextjs-pickball/` 下。

## 1. 開工檢查（coordinator）

- [x] 1.1 確認起點：`trim-font-css-and-cache-static-assets`、`improve-quiz-answer-feedback-a11y`、`show-hero-before-hydration`、`add-next-step-and-live-share-entry` 都已合併進 `pre-develop` 並封存；分支為 `change/add-share-preview-and-search-metadata`、工作樹乾淨；跑全套單元測試、tsc、lint、`playwright test --list`、`openspec validate --specs --strict`，並保留一次 build 的路由表供 8.4 比對；數字與起點 SHA 填入 environment.md（結果：見 environment.md；疊在 change/add-next-step-and-live-share-entry 之上，前置 change 依序合併）
- [x] 1.2 重新比對主 spec 現文：`i18n` 的三條 MODIFIED（「各頁 metadata 依語系產生」「兩個語系的公開頁開放搜尋索引並宣告語系對應」「對戰分配五頁各有依語系的頁面標題」）、`scoreboard`「`/scoreboard` 之 metadata」、`tour-experience`「`/tour` 之 metadata」、`live-board`「看板頁的路由與不被索引」在 `a33a5dfc` 之後沒有改動；有改動就以現文為底更新 delta 再開始。另確認 design「Context」表仍成立、六個授權修改的測試檔與 `CLAUDE.md` 五處原文仍可對上、`app/[locale]/` 沒有新增頁面（結果：逐條比對，差異只有本 change 要改的句子）

## 2. 正式站網址與分享預覽圖（A 組）
Depends on: §1

- [x] 2.1 RED（真紅燈）：新增 `lib/site-origin.test.ts`，2 個 it：「正式站網址為 https 且不帶路徑與尾斜線」「README 記載的正式站網址與設定相同」。**預期 1 個檔案失敗、0 個 it 執行**，原因為找不到 `@/lib/site-origin`（結果：1 個檔案 failed、0 個 it 執行；`@/lib/site-origin` 無法解析）
- [x] 2.2 GREEN：依 design D1 新增 `lib/site-origin.ts`。2 passed；tsc exit 0（結果：2 passed；tsc exit 0）
- [x] 2.3 RED（2 個真紅燈）：`i18n/seo.test.ts` 兩個既有 it 補參數並改 `toMatchObject`，新增 it「依語系輸出分享預覽圖、網站名稱與類型」；`app/[locale]/layout.metadata.test.ts` 補參數，新增 it「全站預設 metadata 以正式站網址為基準網址」。**預期 `seo.test.ts` 1 failed／2 passed、`layout.metadata.test.ts` 1 failed／2 passed**，原因為沒有 `images` 等欄位、`metadataBase` 為 `undefined`（結果：`seo.test.ts` 1 failed／2 passed（`type`、`siteName`、`images` 為 `undefined`）；`layout.metadata.test.ts` 1 failed／2 passed（`metadataBase` 為 `undefined`））
- [x] 2.4 GREEN：依 design D2 修改 `i18n/seo.ts` 的 `openGraphFor` 與 `app/[locale]/layout.tsx`；兩個翻譯檔加 `site.shareImageAlt`。兩檔 6 passed；`messages` 目錄全綠；tsc exit 0；改動檔 ESLint 0 errors（結果：兩檔 6 passed；`messages` 目錄 7 檔 30 passed；tsc exit 0；ESLint 0 errors）
- [x] 2.5 RED（真紅燈）：新增 `i18n/share-image.test.ts`，1 個 it：「兩語系的分享預覽圖為 1200×630 的 PNG 且不超過 300 KB」。**預期 1 failed／0 passed**，原因為讀檔 `ENOENT`（結果：1 failed／0 passed；`ENOENT`：`public/share-preview-zh-TW.png` 不存在）
- [x] 2.6 GREEN：依 design D2 新增 `scripts/build-share-images.mjs` 並執行（C1），commit 腳本與兩張 PNG。1 passed；目視兩張圖並記錄檔案大小；腳本 ESLint 0 errors。字型取自 `@fontsource-variable/*` 套件、離線產圖；字型沒有載入時腳本會失敗，查明原因，不改用系統字型（結果：腳本 exit 0；中文 90,582 bytes、英文 82,301 bytes；1 passed；ESLint 0 errors；目視兩張圖：站名、說明、品牌文字完整，垂直置中，無切字、孤字或與球重疊；以暫時複本確認缺字與家族名稱錯誤時會失敗且不寫檔）
- [x] 2.7 REFACTOR：檢查 `seo.ts` 的型別與註解；沒有壞味道就註記 skipped（結果：skipped，`seo.ts` 型別與註解符合 design，沒有壞味道）

## 3. 各頁描述（B 組）
Depends on: §2

- [x] 3.1 RED（4 個真紅燈）：依 design「授權修改的既有測試」修改 `app/[locale]/metadata.test.ts`（鍵集合為 `description`、`title`），新增 it「對戰分配五頁的 generateMetadata 依語系回傳頁面描述」；`app/[locale]/live/metadata.test.ts` 新增 it「看板頁依語系輸出自己的描述」。**預期 `metadata.test.ts` 3 failed／2 passed、`live/metadata.test.ts` 1 failed／1 passed**，原因為計分板仍是舊描述、對戰五頁與看板沒有 `description`（結果：`metadata.test.ts` 3 failed／2 passed（計分板為舊描述、對戰五頁缺 `description` 鍵、描述為 `undefined`）；`live/metadata.test.ts` 1 failed／1 passed（`description` 為 `undefined`））
- [x] 3.2 GREEN：依 design D5 逐字修改兩個翻譯檔（新增 6 個 key、改寫 1 個）。兩檔 7 passed；`messages`、`i18n`、`app/[locale]` 目錄全綠；tsc exit 0（結果：兩檔 7 passed；`messages`、`i18n`、`app/[locale]` 目錄全綠；tsc exit 0；ESLint 0 errors）
- [x] 3.3 REFACTOR：只有文案，預期註記 skipped（結果：skipped，只有文案）

## 4. 主要網址（B 組）
Depends on: §3

- [x] 4.1 RED（4 個真紅燈＋1 個 regression guard）：新增 `app/[locale]/canonical.test.ts`，3 個 it：「公開頁的主要網址指向同語系的正式網址」「不公開的頁面、找不到頁面與 layout 不宣告主要網址」（regression guard）「每個頁面檔都列為公開頁或不索引的頁面」；`metadata.test.ts` 的鍵集合加 `alternates`；`layout.metadata.test.ts` 的 `PAGE_GENERATORS` 加首頁。**預期 `canonical.test.ts` 2 failed／1 passed、`metadata.test.ts` 1 failed／4 passed、`layout.metadata.test.ts` 1 failed／2 passed**，原因為 `PUBLIC_PATHS` 與首頁的 `generateMetadata` 不存在、對戰五頁沒有 `alternates`（結果：`canonical.test.ts` 2 failed／1 passed（`PUBLIC_PATHS` 不存在）；`metadata.test.ts` 1 failed／4 passed（缺 `alternates` 鍵）；`layout.metadata.test.ts` 1 failed／2 passed（首頁沒有 `generateMetadata`）；regression guard 加入即綠）
- [x] 4.2 GREEN：依 design D3 修改 `i18n/seo.ts`、`i18n/page-metadata.ts`、首頁與其餘八個檔案的 `generateMetadata`。三檔 11 passed；`i18n`、`app` 目錄全綠，`i18n/page-metadata.test.ts` 不改即綠；tsc exit 0；改動檔 ESLint 0 errors（結果：三檔 11 passed；`i18n`、`app`、`messages` 目錄 56 檔 142 passed，`i18n/page-metadata.test.ts` 未改；tsc exit 0；ESLint 0 errors）
- [x] 4.3 REFACTOR：檢查九頁寫法是否一致；沒有壞味道就註記 skipped（結果：skipped，八頁皆為 `pageMetadata` 加第三個參數、首頁只回傳 `alternates`，寫法一致）

## 5. 網站地圖與 robots（C 組）
Depends on: §4

- [x] 5.1 RED（真紅燈）：新增 `app/sitemap.test.ts`（「網站地圖恰為兩語系的公開頁」「網站地圖不列出不索引的頁面與內部語系路徑」）與 `app/robots.test.ts`（「允許所有爬蟲抓取並指向網站地圖」）。**預期 2 個檔案失敗、0 個 it 執行**，原因為找不到 `./sitemap`、`./robots`（結果：2 個檔案失敗、no tests；`Failed to resolve import "./sitemap"`（`app/robots.test.ts` 同為找不到 `./robots`））
- [x] 5.2 GREEN：依 design D4 新增 `app/sitemap.ts`、`app/robots.ts`。3 passed；tsc exit 0；ESLint 0 errors（結果：3 passed；`app`、`i18n`、`messages` 目錄 60 檔 152 passed；tsc exit 0；ESLint 0 errors）
- [x] 5.3 REFACTOR：預期註記 skipped（結果：skipped，兩檔各只有一個預設匯出，沒有壞味道）

## 6. E2E（C 組，只撰寫不執行）
Depends on: §5

- [x] 6.1 E2E 驗收（合併前 gate）：依 design D7 在 `tests/e2e/i18n/seo.spec.ts` 新增 3 個 test：「公開頁的主要網址指向自己語系的正式網址且不帶參數」「網站地圖與 robots 可直接取得且不經語系路由」「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」；`tests/e2e/i18n/metadata.spec.ts` 的對戰五頁補 `enDescription`。`--list` 比 1.1 多 3 個、檔案數不變；`git diff` 確認既有三個 test 未動；tsc exit 0；ESLint 0 errors。commit `test:`（結果：`--list` 由 1261 tests／68 files 變為 1264／68；`git diff` 確認 `seo.spec.ts` 只新增匯入與 3 個 test、`metadata.spec.ts` 只改五個 `enDescription`；tsc exit 0；ESLint 0 errors；未執行，留待 8.7）

## 7. 文件（C 組）
Depends on: §5

- [x] 7.1 `CLAUDE.md` 依 design D8 改五處，字句逐字照稿。commit `docs:`（結果：`nextjs-pickball/CLAUDE.md` 五處照 D8 修改）

## 8. 驗收（coordinator）
Depends on: §2～§7

- [x] 8.1 型別與 lint：repo root `pnpm -r exec tsc --noEmit` exit 0；`pnpm lint` 0 errors，warnings 不多於 1.1（結果：三項疊合後的 accept offline：tsc 三段 0、lint 0 errors／2 warnings、前端 319 檔／1841、核心 17／53、後端 34／271、離線 build 0）
- [x] 8.2 單元測試：`pnpm test` 全綠；前端比 1.1 **＋5 檔／＋14 個 it**，後端與核心不變（結果：前端 319 檔／1841，後端 34／271，核心 17／53）
- [x] 8.3 範圍：C4 通過；`git diff pre-develop --name-only --diff-filter=M -- '*.test.ts' '*.spec.ts'` 恰為授權的六個檔案；delta 引用的測試名稱在對應檔案各出現一次（結果：審查時核對通過）
- [x] 8.4 build（C2）：確認沒有 dev server 後清除 `.next`，`pnpm --filter ./nextjs-pickball build` exit 0；路由表與 1.1 比對只多 `/robots.txt`、`/sitemap.xml`，頁面的 ●／ƒ 不變；build 輸出沒有 `metadataBase` 警告（結果：離線 build 0，只多 /robots.txt 與 /sitemap.xml，沒有 metadataBase 警告）
- [x] 8.5 validate：`DO_NOT_TRACK=1 openspec validate add-share-preview-and-search-metadata --strict` 0 ERROR、0 WARNING（結果：通過）
- [x] 8.6 verify：Final Code Review 與 `/opsx:verify` 的 critical、warning、suggestion 全部處理完，處置記入 design（結果：審查 2 輪，3→0）
- [x] 8.7 E2E gate：verify 收斂後的 HEAD 執行 `~/pickball-e2e-resume/gate.sh add-share-preview-and-search-metadata`，分批跑全部八個 project 與最後的 404 批次（腳本自行取鎖，執行前不得先持有）。新增的 3 個 test 與 `metadata.spec.ts` 必須通過；失敗先單獨重跑，仍失敗就與 `pre-develop` 對照，不得逕行判定為雜訊（結果：三項疊合後以 change/add-share-preview-and-search-metadata@089e8b3b 分批跑：1208 passed、42 skipped；mobile-safari 的 scoreboard-binding 2 個逾時單獨重跑 32 passed；404 批次 17 passed、1 failed 為 routing.spec.ts 的 /foo.txt 在 next dev 隨機回 500——main@a33a5dfc 冷啟動同樣 4 次有 1 次，正式建置回 404，判定為既有的開發模式問題，另案處理）
- [x] 8.8 preview（C3）：清除 `.next` 後以最終 HEAD 執行 `pnpm --filter ./nextjs-pickball preview`，網址以輸出的 `Ready on` 為準：（結果：八個路徑皆 200 且類型正確；sitemap 18 個 loc；robots 只有 Allow 與 Sitemap；og:image 各 1；Googlebot 的 head 內恰一個 canonical 指向 /en/scoreboard）

  ```bash
  origin=<preview 網址>
  # 變數不可命名為 path：zsh 的 path 與 PATH 連動
  for route in / /en /scoreboard /en/live /sitemap.xml /robots.txt /share-preview-zh-TW.png /share-preview-en.png; do
    curl -s -o /dev/null -w "$route %{http_code} %{content_type}\n" "$origin$route"
  done                                                       # 全部 200，類型正確
  curl -s "$origin/sitemap.xml" | grep -c '<loc>'             # 18
  curl -s "$origin/robots.txt"                                # Allow: / 與正式站的 Sitemap，沒有 Disallow
  # head 內要有預覽圖；各印 1
  for route in / /scoreboard; do
    curl -s -A 'facebookexternalhit/1.1' "$origin$route" | python3 -c \
      "import sys; print(sys.stdin.read().split('</head>')[0].count('property=\"og:image\"'))"
  done
  # Googlebot 不在 Next 等 metadata 完成才輸出 head 的名單上，只看 </head> 之前的內容；恰一個，指向正式站 /en/scoreboard
  curl -s -A 'Mozilla/5.0 (compatible; Googlebot/2.1)' "$origin/en/scoreboard?match=m1" | python3 -c \
    "import re, sys; print(re.findall(r'<link rel=\"canonical\"[^>]*>', sys.stdin.read().split('</head>')[0]))"
  ```

  結果逐項記錄，任一項不符就停下回報；完成後只關閉自己啟動的 preview 並清除 `.next`
- [x] 8.9 合併：`merge --no-ff` 進本機 `pre-develop`（不 push），合併後重跑 8.1 的 tsc 與 8.2（結果：land.sh 以 --no-ff 合併，不 push）
- [x] 8.10 封存：archive 後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於 1.1；`i18n`、`tour-experience`、`scoreboard`、`live-board` 以 root `CLAUDE.md` 的 python 計數法確認無重複標題；design「新增翻譯用語」追加到術語表；提醒 `add-daily-quiz-challenge` 把 `/quiz/daily` 加入 `PUBLIC_PATHS`、`canonical.test.ts` 與 `sitemap.test.ts`；告知使用者 §9（結果：見封存 commit；/quiz/daily 已由 add-daily-quiz-challenge 加入）

## 9. push 後確認（使用者，不計入進度）

- 確認正式站的兩個檔案沒有被 Cloudflare 邊緣改寫（E2E 與 preview 都不經過邊緣；本 change 部署前 `/robots.txt` 是 Cloudflare 代填的內容）：

  ```bash
  origin=https://nextjs-pickball.wedsatcoming.workers.dev
  curl -s "$origin/robots.txt"                                # 含 Allow: / 與 Sitemap: <origin>/sitemap.xml，沒有 Disallow
  curl -s -o /dev/null -w '%{http_code}\n' "$origin/sitemap.xml"   # 200
  curl -s "$origin/sitemap.xml" | grep -o '<loc>' | wc -l      # 18
  ```

  `/robots.txt` 若出現 `Disallow` 或 Content Signals 說明，到 Cloudflare Dashboard 檢查 AI 爬蟲政策與 Bot Preference Sync 的設定。
- 把正式站首頁、計分板、即時看板連結各貼到 LINE 一次，確認圖片、標題與描述。曾經貼過的網址可能仍是舊預覽。
- 是否把 `/sitemap.xml` 提交到 Google Search Console。

## 10. 審查第 1 輪處置（在 8.6 之內，先於 8.7）

處置理由見 design「審查處置」。

- [x] 10.1 守門（regression guard，沒有紅燈）：`app/[locale]/canonical.test.ts` 的不索引頁面合成 `NOINDEX_CASES`，新增 it「不索引的頁面都設定 noindex」，並檢查不索引的頁面不在 `/matchmaker/` 之下（結果：該檔 4 passed，加入即綠；三種探測頁各使 1 個 it 失敗，已刪除；`app/[locale]`、`i18n`、sitemap、robots 共 49 檔 100 passed；tsc exit 0；ESLint 0 errors）
- [x] 10.2 文件：`CLAUDE.md`、design、delta spec、test-plan、environment 同步，§9 加入正式站 `/robots.txt` 與 `/sitemap.xml` 的確認；`openspec validate add-share-preview-and-search-metadata --strict` 通過（結果：valid，0 ERROR、0 WARNING；`i18n` delta 各 Requirement 本文最長 493 字元）
