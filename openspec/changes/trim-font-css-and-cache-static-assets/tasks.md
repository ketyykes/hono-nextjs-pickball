# Tasks: trim-font-css-and-cache-static-assets

> - 測試與實作內容照 design D1、D4、D6 的定稿。真紅燈共 2 個 task（2.1、3.1），預期 failed 數寫在各項；不得偽造紅燈。
> - 單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。
> - 兩個 RED 都不含型別錯誤，每個 commit 的 `pnpm -r exec tsc --noEmit` 都應為 exit 0。
> - 實作期間不跑 E2E、build、dev server。重負載指令依 environment.md「重負載」取得鎖後執行。
> - 不修改任何既有測試；既有測試轉紅時停下回報。

## 1. 對齊

- [x] 1.1 確認起點（coordinator）：符合 environment.md「起點條件」，分支為 `change/trim-font-css-and-cache-static-assets`；本 change 的 propose 文件若尚未 commit，只 add 本 change 目錄並 commit `docs:`；全套單元測試為綠，把檔數、測試數與起點 commit 記入 environment.md。
- [x] 1.2 確認前提仍成立（coordinator）：`fonts.ts` 的 Noto Sans TC 仍為 5 個字重、`public/_headers` 不存在、`wrangler.jsonc` 沒有 `run_worker_first`；任一不符就停下更新 design。

## 2. 中文字型只宣告一次
Depends on: §1

- [x] 2.1 RED：新增 `nextjs-pickball/app/fonts.test.ts`，兩個 it：「中文字型以單一可變字重載入」「三套字型的 CSS 變數名稱、字集與顯示方式不變」。預期 **1 failed | 1 passed**：前者因 `weight` 是陣列而失敗；後者為 regression guard，加入即綠。commit `test:`。
- [x] 2.2 GREEN：`nextjs-pickball/app/fonts.ts` 的 `notoSansTc` 改為 `weight: "variable"` 並補註解（design D1）。同檔 2 passed；`tsc` exit 0；兩檔 ESLint 0 errors。commit `feat:`。
- [x] 2.3 REFACTOR：預期無壞味道，註記 skipped。

## 3. 帶雜湊的建置檔長效快取
Depends on: §1

- [x] 3.1 RED：新增 `nextjs-pickball/static-asset-headers.test.ts`，兩個 it：「帶雜湊的建置檔設為快取一年且不重新驗證」「長效快取只套用到 /_next/static/ 的檔案」。預期 **2 failed**，原因皆為讀不到 `public/_headers`（`ENOENT`）。commit `test:`。
- [x] 3.2 GREEN：新增 `nextjs-pickball/public/_headers`（design D4 全文）。同檔 2 passed；`git ls-files --eol nextjs-pickball/public/_headers` 為 `i/lf w/lf`；測試檔 ESLint 0 errors。commit `feat:`。
- [x] 3.3 REFACTOR：預期無壞味道，註記 skipped。

## 4. 文件
Depends on: §2、§3

- [x] 4.1 文件：`nextjs-pickball/CLAUDE.md` 依 design D4 改兩處，字句逐字照稿。commit `docs:`。

## 5. 驗收（coordinator）
Depends on: §2～§4

- [x] 5.1 型別：repo root `pnpm -r exec tsc --noEmit`、`pnpm --filter ./packages/pickball-core typecheck`、`pnpm --filter ./hono-pickball typecheck` 皆 exit 0。（結果：三項皆 exit 0）
- [x] 5.2 lint：`pnpm lint` 0 errors，warnings 不多於起點。（結果：0 errors、2 warnings，與起點相同）
- [x] 5.3 單元測試：`pnpm test` 全綠；前端為 1.1 的 **＋2 檔／＋4 個測試**，後端與核心不變。（結果：前端 300／1777（+2 檔／+4）、核心 17／53、後端 34／271，全綠）
- [x] 5.4 build 與 C1：確認沒有 dev server 後清除 `nextjs-pickball/.next`，執行 `pnpm --dir nextjs-pickball exec opennextjs-cloudflare build`，exit 0；把 design 的 `font-css.py` 存到 `~/pickball-e2e-resume/` 並執行，exit 0。記錄 CSS 的 bytes、gzip 與 `@font-face` 數，與改前 514,721／186,055／540 對照；若 gzip 沒有明顯減少（仍高於 60 KB），停下查明原因。確認 `.open-next/assets/_headers` 存在。（結果：build exit 0；字型 CSS 104,699 bytes、gzip 37,389，Noto Sans TC 108 條／108 檔、字重 100 900；`_headers` 已在 `.open-next/assets`）
- [x] 5.5 validate 與範圍：`DO_NOT_TRACK=1 openspec validate trim-font-css-and-cache-static-assets --strict` 0 ERROR、0 WARNING；test-plan C4、C5 通過。（結果：valid，0 ERROR／0 WARNING）
- [x] 5.6 verify：`/opsx:verify` 的 critical、warning、suggestion 全部處理完，處置記入 design。（結果：兩位獨立審查者（規格、對抗）皆 0 critical／0 warning／0 suggestion）
- [x] 5.7 E2E gate：`~/pickball-e2e-resume/gate.sh trim-font-css`（分批跑八個 project，404 類最後單獨跑）。全部通過才往下；失敗的測試先單獨重跑，仍失敗就與 `pre-develop` 對照，不得自行判定為雜訊。特別看 test-plan「既有回歸」所列的字寬敏感測試。`playwright test --list` 數量與起點相同。（結果：1172 passed、42 skipped、0 failed；recording 第一次因字型下載逾時、dev server 沒起來而自動重跑）
- [x] 5.8 preview 與 C2、C3：清除 `.next` 後以最終 HEAD 執行 `pnpm --filter ./nextjs-pickball preview`，網址以輸出的 `Ready on` 為準。`/`、`/en` 皆 200，然後：（結果：19 個雜湊檔皆 200 與 immutable，icon.svg、/、/en 不含，404 為 no-store；C3 在 Chromium、WebKit 皆符合預期；截圖無版面異常）

  ```bash
  origin=<preview 網址>
  # 變數不可命名為 path：zsh 的 path 與 PATH 連動，賦值後找不到 curl
  # 應全部印出 200 與 public,max-age=31536000,immutable
  curl -s "$origin/" | grep -oE '/_next/static/[^"\\]+\.(css|js|woff2)' | sort -u |
    while read -r asset; do
      echo "$asset $(curl -s -o /dev/null -D - "$origin$asset" | tr -d '\r' | grep -iE '^(HTTP|cache-control)' | tr '\n' ' ')"
    done
  # 四個都不含 immutable，最後一個不是 200
  for asset in /icon.svg / /en /_next/static/chunks/does-not-exist.js; do
    echo "$asset $(curl -s -o /dev/null -D - "$origin$asset" | tr -d '\r' | grep -iE '^(HTTP|cache-control)' | tr '\n' ' ')"
  done
  ```

  兩段的每一列都 MUST 印出 HTTP 狀態行；任一列沒有狀態行，代表指令沒有正常執行，C2 視為失敗，不得當成「不含 immutable」。第一段的清單須同時含 `.css`、`.js`、`.woff2`。接著把 design 的 `font-weight-check.cjs` 存到 `~/pickball-e2e-resume/` 並執行，exit 0；目視兩張截圖，以及 `/matchmaker/players`、`/quiz`、`/scoreboard`、`/live` 的中英文頁沒有版面異常。完成後只關閉自己啟動的 preview。
- [x] 5.9 合併：`merge --no-ff` 進本機 `pre-develop`（不 push），合併後重跑 5.1 與 5.3。（結果：合併進本機 pre-develop）
- [x] 5.10 封存：archive 後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 為 0 ERROR，WARNING 不多於封存前；以 root `CLAUDE.md` 的 python 計數法確認 `pickleball-guide-page`、`dev-workflow` 沒有重複標題。告知使用者 5.4 的實測值、600 字重的外觀差異與 §6。（結果：隨封存 commit 完成）

## 6. push 後確認（使用者，不計入進度）

正式站的標頭目前沒有實測。部署完成後執行：

```bash
site=https://nextjs-pickball.wedsatcoming.workers.dev
css=$(curl -s "$site/" | grep -oE '/_next/static/chunks/[^"\\]+\.css' | head -1)
curl -s -o /dev/null -D - "$site$css" | grep -i '^cache-control'       # 應含 immutable
curl -s -o /dev/null -D - "$site/icon.svg" | grep -i '^cache-control'  # 不應含 immutable
```
