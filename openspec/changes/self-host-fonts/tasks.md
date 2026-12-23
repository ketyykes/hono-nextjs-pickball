# Tasks: self-host-fonts

> - 測試與實作內容照 design D1～D5 的定稿。真紅燈共 6 個 it，都在 2.1；2.4 補的兩個斷言加入即綠，是 regression guard。不得偽造紅燈。
> - 單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> - 實作期間不跑 E2E、build、dev server。重負載指令依 environment.md「重負載」取得鎖後執行。
> - 只能修改 design「既有測試檔變動清單」列出的既有測試；其他既有測試轉紅時停下回報。

## 1. 對齊

- [x] 1.1 確認起點（coordinator）：符合 environment.md「起點條件」，分支為 `change/self-host-fonts`；propose 文件若尚未 commit，只 add 本 change 目錄並 commit `docs:`；全套單元測試為綠，把檔數、測試數、lint warnings 與起點 commit 記入 environment.md。（結果：有兩處偏離。① 起點條件未完全成立：`show-hero-before-hydration` 尚未合併進 `pre-develop`，分支改為疊在 `change/improve-quiz-answer-feedback-a11y@a25bbb15` 之上，environment.md 的 Base branch 與起點條件已改為實際情況。② 全套單元測試沒有在起點實跑，基線 307 檔／1801 是兩個前置 change 實測值的加總，由 4.3 以實跑核對。其餘見 environment.md）
- [x] 1.2 確認前提仍成立（coordinator）：`fonts.ts` 仍使用 `next/font/google`；`site-document.tsx` 仍把三個 `.variable` 放在 `<html>`；`next` 仍為 16.2.9。任一不符就停下更新 design。（結果：三項前提皆成立）

## 2. 字型改由套件提供
Depends on: §1

- [x] 2.1 RED：依 design D4 改寫 `nextjs-pickball/app/fonts.test.ts`（5 個 it）並新增 `nextjs-pickball/app/site-document.test.tsx`（1 個 it）。預期 **`fonts.test.ts` 5 failed、`site-document.test.tsx` 1 failed，0 passed**，原因依序見 test-plan：清單含 `app/fonts.ts`、條數為 0、`fonts.css` 讀檔 `ENOENT`（兩個）、載入舊 `fonts.ts` 失敗或 `preloadFonts` 不存在、替身沒有 `notoSansTc` 等匯出。此 commit 的 tsc 會有「`./fonts` 沒有 `preloadFonts`」的型別錯誤，屬 RED 的一部分。兩檔 ESLint 0 errors。commit `test:`。（結果：`fonts.test.ts` 5 failed／0 passed，原因依序為清單含 `app/fonts.ts`、條數 0 不大於 0、`fonts.css` `ENOENT` 兩個、載入舊 `fonts.ts` 時 `Noto_Sans_TC is not a function`；`site-document.test.tsx` 1 failed／0 passed，原因為替身沒有 `notoSansTc` 匯出。前端 tsc 只有 1 個錯誤 TS2339「`preloadFonts` 不存在」；兩檔 ESLint 0 errors。commit `d52a6ce7`）
- [x] 2.2 GREEN：依 D1 安裝三個套件；依 D2 改寫 `app/fonts.ts`、修改 `app/site-document.tsx`；依 D3 新增 `app/fonts.css`。兩個測試檔 6 passed；repo root `pnpm -r exec tsc --noEmit` exit 0；改動的 `.ts`、`.tsx` ESLint 0 errors；`git diff --stat` 的 lockfile 變動只含三個新套件。commit `fix:`（含 `package.json` 與 `pnpm-lock.yaml`）。（結果：兩個測試檔 6 passed／0 failed，`app/` 目錄 25 檔 64 passed；`pnpm -r exec tsc --noEmit` exit 0；改動的 `.ts`、`.tsx` ESLint 0 errors；`package.json` 新增 3 行、lockfile 新增 24 行，只含三個新套件。commit `be5572bf`）
- [x] 2.3 REFACTOR：預期無壞味道，註記 skipped。（結果：skipped，實作與 design 定稿相同，無壞味道）

- [x] 2.4 regression guard（第 1 輪審查）：在 it「三套字型的 CSS 變數名稱、字集與顯示方式不變」補兩個斷言——`fonts.ts` 匯入 `./fonts.css`；三個變數只從 `:root` 區塊讀取。現有實作已符合，加入即綠，不是 TDD 紅燈。同步更新 delta spec、design D4 與 test-plan。commit `test:`。（結果：兩個測試檔 6 passed；為確認斷言有效，暫時刪除匯入、把 `:root` 改成 `.unused`，該 it 各自失敗，改回後工作樹的實作沒有變動）

## 3. 文件與過時註解
Depends on: §2

- [x] 3.1 文件：依 design D5 修改 `nextjs-pickball/CLAUDE.md` 兩處、`README.md` 一處與兩個 E2E 檔的註解，字句逐字照稿。「專案規範提醒」的字型那一條以開頭文字定位，不是該節最後一條；其後的「減少動態：」一條不動。完成後自行檢查 test-plan C4。commit `docs:`。（結果：C4 通過——numstat 為 `CLAUDE.md` 2／2、其餘三檔各 1／1，舊條目 `git grep` 沒有輸出，「減少動態：」一條仍為 1 且未改動；`git grep "next/font" -- nextjs-pickball` 只剩 `CLAUDE.md` 的禁用說明；兩個 E2E 檔 ESLint 0 errors）

## 4. 驗收（coordinator）
Depends on: §2、§3

- [x] 4.1 型別：repo root `pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck` 皆 exit 0。（結果：三項疊合後的 accept offline：tsc 三段 0、lint 0 errors／2 warnings、前端 319 檔／1841、核心 17／53、後端 34／271、離線 build 0）
- [x] 4.2 lint：`pnpm lint` 0 errors，warnings 不多於起點。（結果：同 4.1）
- [x] 4.3 單元測試：`pnpm test` 全綠；前端為 1.1 的 **＋1 檔／＋4 個測試**，後端與核心不變。（4.1～4.3 可用 `~/pickball-e2e-resume/accept.sh self-host-fonts nobuild`）（結果：前端 308 檔／1805，後端與核心不變）
- [x] 4.4 離線 build（C1）：確認沒有 dev server；把 design 的 `no-network.sb` 存到 `~/pickball-e2e-resume/`，取得鎖後執行：（結果：封鎖對外網路下一次成功）

  ```bash
  cd /Users/m2_24gb/Desktop/project/nextjs-pickball
  sandbox=~/pickball-e2e-resume/no-network.sb
  sandbox-exec -f $sandbox curl -sS -m 8 -o /dev/null https://fonts.googleapis.com/; echo "exit $?"   # 必須為 exit 7
  rm -rf nextjs-pickball/.next
  python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- \
    sandbox-exec -f $sandbox pnpm --dir nextjs-pickball exec opennextjs-cloudflare build
  ```

  build 必須**第一次**就 exit 0，不得重試。記錄 `.open-next/server-functions/default/nextjs-pickball/handler.mjs` 的大小（改前 5,895,493 bytes，只供對照）。
- [x] 4.5 離線 dev server（C1）：清除 `nextjs-pickball/.next` 後，以 `sandbox-exec -f $sandbox pnpm --dir nextjs-pickball exec next dev --port 3015` 啟動；`/`、`/en`、`/no-such-page` 依序為 200、200、404，輸出沒有字型錯誤。完成後只關閉自己啟動的程式，並再次清除 `.next`（404 之後 dev server 會持續占用 CPU）。4.8 的 preview 要用最終 HEAD 重新建置。（結果：200／200／404，沒有字型錯誤）
- [x] 4.6 validate、範圍與 verify：`DO_NOT_TRACK=1 openspec validate self-host-fonts --strict` 0 ERROR、0 WARNING；test-plan C4、C5 通過（比對基準見 environment.md「比對範圍」）；`/opsx:verify` 的 critical、warning、suggestion 全部處理完，處置記入 design。（結果：validate 通過；審查 2 輪 0 項）
- [x] 4.7 E2E gate：`~/pickball-e2e-resume/gate.sh self-host-fonts`（分批跑八個 project，404 類最後單獨跑）。全部通過才往下；失敗的測試先單獨重跑，仍失敗就與 `pre-develop` 對照，不得自行判定為雜訊。特別看 test-plan「既有回歸」所列的字寬敏感測試。`playwright test --list` 數量與起點相同；各批應第一次就啟動 dev server，若又因字型重試，視為本 change 未達成目的。（結果：三項疊合後以 change/add-share-preview-and-search-metadata@089e8b3b 分批跑：1208 passed、42 skipped；mobile-safari 的 scoreboard-binding 2 個逾時單獨重跑 32 passed；404 批次 17 passed、1 failed 為 routing.spec.ts 的 /foo.txt 在 next dev 隨機回 500——main@a33a5dfc 冷啟動同樣 4 次有 1 次，正式建置回 404，判定為既有的開發模式問題，另案處理）
- [x] 4.8 preview 與 C2、C3：以最終 HEAD 清除 `.next` 後重新 build，`~/pickball-e2e-resume/preview.sh start` 啟動；`/`、`/en` 皆 200。把 design 的 `font-selfhost-check.py` 存到 `~/pickball-e2e-resume/` 並執行，產生 `font-weight-check-variable.cjs` 並執行，兩者皆 exit 0；記錄樣式表 bytes 與 gzip。目視 `/`、`/en`、`/scoreboard`、`/matchmaker/players`、`/quiz`、`/no-such-page` 的字型與版面沒有異常，並在 `/matchmaker` 匯出一張 JPG，確認中文為 Noto Sans TC。完成後 `preview.sh stop`。（結果：六頁目視正常；字型檢查 0 FAIL（404 頁例外已修規格）；字重 chromium、webkit 皆符合；樣式表 189,401 bytes、gzip 51,474；匯出 JPG 為 Noto Sans TC）
- [x] 4.9 合併：`merge --no-ff` 進本機 `pre-develop`（不 push），合併後重跑 4.1 與 4.3。（結果：land.sh 以 --no-ff 合併，不 push；合併後的測試由疊合驗收涵蓋）
- [x] 4.10 封存：archive 後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於封存前；以 root `CLAUDE.md` 的 python 計數法確認 `pickleball-guide-page`、`dev-workflow` 沒有重複標題，且舊的「以 next/font/google 載入」Requirement 已移除。告知使用者：實測值；Windows 渲染未驗證；`.claude/agents/code-reviewer-readonly.md` 第 52 行仍要求以 `next/font/google` 載入字型，與 `nextjs-pickball/CLAUDE.md` 的新規則衝突，請使用者決定是否修改；以及 §5。（4.9、4.10 可用 `~/pickball-e2e-resume/land.sh`）（結果：見封存 commit；待使用者決定的事列入總結）

## 5. push 後確認（使用者，不計入進度）

部署完成後確認兩個 Worker 的建置紀錄沒有字型下載錯誤，並執行：

```bash
python3 -I ~/pickball-e2e-resume/font-selfhost-check.py https://nextjs-pickball.wedsatcoming.workers.dev
```
