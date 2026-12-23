# Test Plan: trim-font-css-and-cache-static-assets

> 只寫「測什麼、預期結果、為何先寫」。Test name 為 vitest 的 it 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：實作前執行必定失敗。**regression guard**：行為已存在，加入即綠，不得以改斷言或暫時改實作偽造紅燈。

單檔指令（repo root 執行，`--run` 前不可加 `--`）：

- `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run app/fonts.test.ts`
- `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run static-asset-headers.test.ts`

測試環境：`next/font/google` 在單元測試中沒有實作，以替身直接回傳載入選項；`_headers` 以 `process.cwd()` 為基準讀取實際檔案。

## pickleball-guide-page

### Requirement: 中文字型以單一可變字重載入

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文字型以單一可變字重載入（新增 `nextjs-pickball/app/fonts.test.ts`） | 中文字型只指定可變字重 | 匯入 `fonts.ts` → 傳給 `Noto_Sans_TC` 的選項 `weight` 為 `"variable"` | **真紅燈**（golden path）：目前是 5 個字重的陣列 | unit |
| 三套字型的 CSS 變數名稱、字集與顯示方式不變（同檔） | 三套字型的變數名稱與載入方式一致 | 三套字型的 `variable`、`subsets`、`display` 符合期望值 | **regression guard**：防止改字重時動到其他選項 | unit |
| C1 字型 CSS 量測（指令驗收） | 建置產物不重複宣告中文字型檔 | `font-css.py` exit 0：條數等於檔數、字重只有 `100 900`；記錄各 CSS 的 bytes 與 gzip | 只有建置結果能證明重複宣告消失；改前基線為 exit 1 | integration |
| C3 字重截圖比對（指令驗收） | 固定字重與可變字重的呈現相同 | `font-weight-check.cjs`：Chromium、WebKit 的五種字重，Old 與 New 都相同 | 確認這五種字重的外觀不變 | integration |
| C3 字重截圖比對（同一次執行） | 字重 600 不以 700 代替 | 同腳本：New 的 600 與 700 不同、Old 的 600 與 700 相同，且沒有字型檔載入失敗 | 唯一的外觀差異需要自動驗收；同時是正向對照，字型沒載入而落到同一個後備字型時不會誤判為相同 | integration |

## dev-workflow

### Requirement: 帶雜湊的建置檔以長效快取回應

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 帶雜湊的建置檔設為快取一年且不重新驗證（新增 `nextjs-pickball/static-asset-headers.test.ts`） | 帶雜湊的建置檔設為一年不變 | `/_next/static/*` 的 `Cache-Control` 為 `public,max-age=31536000,immutable` | **真紅燈**（golden path）：`public/_headers` 不存在，讀檔拋出 `ENOENT` | unit |
| 長效快取只套用到 /_next/static/ 的檔案（同檔） | 長效快取不套用到其他路徑 | 所有設定 `Cache-Control` 的規則恰為 `[["/_next/static/*", "public,max-age=31536000,immutable"]]` | **真紅燈**：同上；之後守住規則範圍，設錯路徑時使用者端的舊內容無法收回 | unit |
| C2 preview 標頭（指令驗收） | preview 下只有帶雜湊的檔案為長效快取 | 首頁引用的 CSS、JS、woff2 為 200 且標頭相符；`/icon.svg`、`/`、`/en`、不存在的 chunk 都不含 `immutable`，且不存在的 chunk 不是 200；每一列都印出 HTTP 狀態行，缺少即為失敗 | 只有 workerd 會套用 `_headers` | integration |
| C4 文件檢查（指令驗收） | CLAUDE.md 記載快取規則與確認方式 | `git diff pre-develop -- nextjs-pickball/CLAUDE.md` 恰為 design D4 的兩處，字句一致 | 文件無法以測試驅動 | integration |

## 指令驗收

| 編號 | 做法 | 通過條件 |
|---|---|---|
| C1 | OpenNext build 後 `python3 -I ~/pickball-e2e-resume/font-css.py /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.open-next/assets` | exit 0；記錄 bytes、gzip、條數（改前：514,721／186,055／540） |
| C2 | preview 運作時執行 tasks 5.8 的 `curl` | 如上表 |
| C3 | preview 運作時 `node ~/pickball-e2e-resume/font-weight-check.cjs /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball <preview 網址> ~/pickball-e2e-resume` | exit 0（五種字重 Old 與 New 相同；New 的 600 與 700 不同；Old 的 600 與 700 相同；沒有字型檔載入失敗）；目視兩張 `font-weight-*.png`，600 的 New 比 Old 略細屬預期 |
| C4 | 見上表 | 見上表 |
| C5 | `git diff pre-develop --stat` | 只有 `nextjs-pickball/{app/fonts.ts,app/fonts.test.ts,static-asset-headers.test.ts,public/_headers,CLAUDE.md}` 與本 change 目錄 |

## 既有回歸（不修改，於全套單元測試與 E2E gate 執行）

- 單元：`app/[locale]/layout.metadata.test.ts`（圖示仍為 `/icon.svg`）、`open-next.config.test.ts`
- E2E（字寬敏感）：`specs/scoreboard.spec.ts`、`specs/scoreboard-binding.spec.ts`、`specs/quiz-review.spec.ts`、`specs/navbar-rwd.spec.ts`、`specs/navbar-account-entry.spec.ts`、`specs/navbar-locale-switcher.spec.ts`、`specs/match-stage.spec.ts`、`specs/player-stats.spec.ts`、`specs/guide-skills.spec.ts`、`specs/tour.spec.ts`、`i18n/` 下的 navbar、locale-switcher、guide、tour、quiz、quiz-review、scoreboard、matchmaker 各檔、`specs/visual-export.spec.ts`
- E2E：`i18n/routing.spec.ts`「API 與靜態檔不經語系路由」

不新增 E2E，`playwright test --list` 的數量不變。

---

## Checklist

- [x] 每條 Requirement 至少有一個測試
- [x] 每個 Scenario 至少有一個測試或指令驗收
- [x] 每一列都有 Tier
- [x] 測試名稱描述行為
