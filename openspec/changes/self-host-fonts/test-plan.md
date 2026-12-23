# Test Plan: self-host-fonts

> 只寫「測什麼、預期結果、為何先寫」。Test name 為 vitest 的 it 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：實作前執行必定失敗。本 change 的 6 個 it 都是真紅燈。
> **regression guard**：審查後在「三套字型的 CSS 變數名稱、字集與顯示方式不變」補的兩個斷言（`fonts.ts` 匯入 `./fonts.css`、變數定義在 `:root`），現有實作已符合，加入即綠。

單檔指令（`--run` 前不可加 `--`）：

- `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run app/fonts.test.ts`
- `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run app/site-document.test.tsx`

測試環境：樣式表以安裝後的套件檔案為準，直接解析文字；`react-dom` 只替換 `preload`；`SiteDocument` 以函式呼叫取得元素，不實際渲染。

## pickleball-guide-page

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 三套字型的 CSS 變數名稱、字集與顯示方式不變（改寫 `nextjs-pickball/app/fonts.test.ts`） | nextjs-pickball/app/fonts.ts 匯入三個字型套件 | `fonts.ts` 匯入 `./fonts.css`；`:root` 內三個 CSS 變數的值符合期望；含拉丁字集的家族恰為三套 | **真紅燈**（golden path）：`fonts.css` 不存在，讀檔 `ENOENT`；匯入與 `:root` 兩個斷言為後補的 regression guard | unit |
| 英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant（既有 `tests/e2e/i18n/routing.spec.ts`） | HTML lang 與 metadata title 已設定 | `/` 的 `lang` 為 `zh-Hant` | 既有測試，不修改；在 E2E gate 執行 | e2e |
| 英文首頁的標題與描述為英文，中文首頁維持原文（同上） | HTML lang 與 metadata title 已設定 | `/` 的 `<title>` 與原文相同 | 同上 | e2e |

### Requirement: 中文字型以單一可變字重載入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文字型以單一可變字重載入（`app/fonts.test.ts`） | 中文字型只指定可變字重 | `Noto Sans TC Variable` 條數大於 0、每檔一條、字重只有 `100 900` | **真紅燈**：`fonts.ts` 還沒有匯入套件樣式表，條數為 0 | unit |
| 三套字型的 CSS 變數名稱、字集與顯示方式不變（同檔） | 三套字型的變數名稱與載入方式一致 | 變數恰為三個；所有 `@font-face` 為 `swap` | 見上表 | unit |
| C2 preview 字型檢查（指令驗收） | 建置產物不重複宣告中文字型檔 | 每檔一條、字重 `100 900` | 只有建置結果能證明打包後沒有重複 | integration |
| C3 字重截圖比對（指令驗收） | 固定字重與可變字重的呈現相同 | Chromium、WebKit 的五種字重，兩種宣告的截圖相同 | 確認套件的字型檔在瀏覽器中字重有作用 | integration |
| C3 字重截圖比對（同一次執行） | 字重 600 不以 700 代替 | 可變字重的 600 與 700 不同；固定字重的相同；沒有字型載入失敗 | 同時是字型真的載入的正向對照 | integration |

### Requirement: 拉丁字集預先載入並以調整過度量的後備字型銜接

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 預先載入三套字型宣告的拉丁字集檔案（`app/fonts.test.ts`） | 預先載入的檔案就是樣式表宣告的拉丁字集 | `preload` 收到三個檔案，檔名與順序同樣式表，選項正確 | **真紅燈**：`preloadFonts` 不存在 | unit |
| 文件外殼預先載入字型且 html 不需要字型 class（新增 `app/site-document.test.tsx`） | 文件外殼渲染時呼叫預先載入 | `preloadFonts` 呼叫一次；`className` 為 `antialiased` | **真紅燈**：外殼仍使用 `notoSansTc` 等匯出，替身沒有提供而報錯 | unit |
| C2 preview 字型檢查（指令驗收） | 建置產物的預先載入網址與樣式表一致 | `/`、`/en` 各有三個 preload，404 頁不要求（改動前後皆為 0），網址都在樣式表內、200 且 `immutable` | 雜湊檔名只有打包後才存在；不一致會重複下載 | integration |
| 後備字型以 Arial 調整成網頁字型的度量（`app/fonts.test.ts`） | 後備字型的度量調整值 | 三條 `@font-face` 的來源與四項數值符合期望 | **真紅燈**：`fonts.css` 不存在；之後守住版面不位移 | unit |

## dev-workflow

### Requirement: 建置與開發不連線到字型服務

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 前端程式碼不從 Google 載入字型（`app/fonts.test.ts`） | 前端程式碼不從 Google 載入字型 | 違規檔案清單為空 | **真紅燈**：清單含 `app/fonts.ts` | unit |
| C1 離線建置（指令驗收） | 封鎖對外連線後仍能建置 | 沙箱內 OpenNext build exit 0 | 本 change 的主要目的，只有實際建置能證明 | integration |
| C1 離線 dev server（指令驗收） | 封鎖對外連線後仍能啟動 dev server | `/`、`/en`、不存在的網址為 200、200、404 | dev server 起不來會讓 E2E 無法執行 | integration |
| C4 文件檢查（指令驗收） | CLAUDE.md 記載字型的來源與升級方式 | diff 恰為 design D5 的內容 | 文件無法以測試驅動 | integration |

## 指令驗收

C4、C5 以前置分支為比對基準，原因與前置分支合併後的替代寫法見 environment.md「比對範圍」。

| 編號 | 做法 | 通過條件 |
|---|---|---|
| C1 | tasks 4.4、4.5：以 `no-network.sb` 沙箱執行 build 與 dev server | 沙箱內 `curl https://fonts.googleapis.com/` 先確認為 exit 7；build exit 0；三個網址狀態碼為 200、200、404 |
| C2 | preview 運作時 `python3 -I ~/pickball-e2e-resume/font-selfhost-check.py <preview 網址>` | exit 0、沒有 FAIL；記錄樣式表合計 bytes 與 gzip（改前 188,852／52,914），gzip 高於 55,000 時停下查明 |
| C3 | preview 運作時 `node ~/pickball-e2e-resume/font-weight-check-variable.cjs /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball <preview 網址> ~/pickball-e2e-resume` | exit 0；目視兩張 `font-weight-*.png` 為 Noto Sans TC 而非系統字型 |
| C4 | `git diff change/improve-quiz-answer-feedback-a11y...HEAD -- nextjs-pickball/CLAUDE.md nextjs-pickball/README.md nextjs-pickball/tests/e2e` | 只有 design D5 列出的五處，字句一致；`git diff --numstat` 的增刪行數為 `CLAUDE.md` 2／2、其餘三檔各 1／1；`git grep "透過 .next/font/google. 載入" -- nextjs-pickball/CLAUDE.md` 沒有輸出；`git grep -c "^- 減少動態：" -- nextjs-pickball/CLAUDE.md` 為 1 |
| C5 | `git diff change/improve-quiz-answer-feedback-a11y...HEAD --stat` | 只有 `nextjs-pickball/{app/fonts.ts,app/fonts.css,app/fonts.test.ts,app/site-document.tsx,app/site-document.test.tsx,package.json,CLAUDE.md,README.md}`、兩個 E2E 檔、`pnpm-lock.yaml` 與本 change 目錄 |

## 既有回歸（除 design 列出的註解外不修改）

- 單元：`app/[locale]/layout.metadata.test.ts`、`app/globals.*.test.ts`、`static-asset-headers.test.ts`
- E2E（字寬敏感）：`specs/` 的 navbar 三檔、`scoreboard`、`scoreboard-binding`、`match-stage`、`player-stats`、`guide-skills`、`tour`、`quiz-review`、`visual-export`、`site-not-found`；`i18n/` 全部；`recording/` 全部

不新增 E2E，`playwright test --list` 的數量不變。

---

## Checklist

- [x] 每條 Requirement 至少有一個測試
- [x] 每個 Scenario 至少有一個測試或指令驗收
- [x] 每一列都有 Tier
- [x] 測試名稱描述行為
