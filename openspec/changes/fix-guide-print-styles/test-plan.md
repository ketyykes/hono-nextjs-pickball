# Test Plan: fix-guide-print-styles

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不製造假紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。

測試資料：
- 兩個單元測試檔都以 `render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }))` 渲染整個首頁，不 mock motion；錨點取自 `@/data/guide/tocItems`，標題取自 `@/messages/zh-TW.json`。
- `globals.guide-print.test.tsx` 讀 `app/globals.css`，先移除註解，再取出 `@media print` 區塊（找不到或大括號不成對就拋錯）。以逗號拆開選擇器清單，合併所有**完全相同**選擇器的宣告後比對；找不到選擇器時拋錯，不回傳空字串。宣告以分號拆成「屬性名／值」並去除前後空白，逐筆**完全比對**；不對整段宣告文字用 `toContain`，否則 `-webkit-print-color-adjust: exact` 會讓少了標準屬性的情況也通過。下表的「含」都指這種比對。
- 每個以迴圈比對的測試都先斷言數量，避免零筆也通過。

## pickleball-guide-page

### Requirement: 首頁指南的列印呈現

檔案：`nextjs-pickball/app/[locale]/page.print.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 首頁根元素、13 段指南與三個章節分隔都帶列印標記 | 指南內容帶有列印標記 | `container.firstElementChild` 為 `guide`；`tocItems` 共 13 筆，每個 `#id` 為 `guide-section`，其第一個子元素為 `guide-heading` 且含 `h3`；三個 Part 標題 `h2` 的父元素為 `guide-divider` | 真紅燈（golden path）：沒有任何標記，段落印不出來 | integration |
| 目錄列、首屏裝飾與操作入口標為列印時隱藏 | 導覽、裝飾與操作入口標為不印 | `a[href="#court"]` 的 `nav`、首屏內所有 `[aria-hidden]`（先斷言至少 4 個）、首屏的 `/tour` 連結、結語 `/quiz`、`/scoreboard`、`/matchmaker` 三個連結，`closest('[data-print="hide"]')` 皆不為 `null`；`h1` 與結語 `h2` 的則為 `null` | 真紅燈：導覽列每頁重複；反向斷言防止整塊被藏掉 | integration |

檔案：`nextjs-pickball/app/globals.guide-print.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指南段落與章節分隔列印時強制不透明且不位移 | 列印規則覆寫進場動畫的行內樣式 | 兩個選擇器的宣告都含 `opacity: 1 !important` 與 `transform: none !important` | 真紅燈（核心修正）：少了 `!important` 會被行內樣式蓋過 | unit |
| 列印時隱藏全站導覽列的規則以首頁標記限定 | 導覽列只在首頁列印時隱藏 | `body:has([data-print="guide"]) > header` 含 `display: none !important`；列印區塊內所有以 `header` 結尾的選擇器都以 `body:has(` 開頭 | 真紅燈：不可影響其他路由 | unit |
| 首頁用到的列印標記與 globals.css 的列印規則一一對應 | 標記與規則一一對應 | 渲染結果中 `guide` 開頭的 `data-print` 值集合（8 個）等於列印區塊選擇器中的同類值集合 | 真紅燈：CSS 還沒有任何 `guide` 規則；之後任一邊改名即紅 | integration |
| 指南的列印規則只寫在列印區塊內 | 螢幕呈現不受列印規則影響 | 移除註解與列印區塊後不含 `data-print="guide` | regression guard：守住螢幕畫面不變 | unit |

E2E（`nextjs-pickball/tests/e2e/`）：

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 不捲動直接列印首頁時指南全部可見且不印導覽列（`specs/guide-print.spec.ts`） | 不捲動直接列印中文首頁 | 見「E2E 內容」第 1 項，`/` | E2E 驗收：行內樣式與 media query 的優先順序只有真實瀏覽器驗得到 | e2e |
| 不捲動直接列印英文首頁時指南全部可見且不印導覽列（`i18n/guide-print.spec.ts`） | 不捲動直接列印英文首頁 | 同上，`/en` | E2E 驗收 | e2e |
| 非 matchmaker 路由的全站導覽不受列印樣式影響（`specs/visual-export.spec.ts`，授權修改） | 導覽列只在首頁列印時隱藏 | `/quiz` 模擬列印後 `body > header` 仍可見 | regression guard：改用測驗頁為例，斷言不變 | e2e |

### Requirement: 首頁指南列印時的配色與分頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 深底區塊、卡片與球場圖都帶列印標記（`app/[locale]/page.print.test.tsx`） | 深底區塊、卡片與球場圖帶有列印標記 | `h1` 與結語 `h2` 最近的 `section` 為 `guide-ink`；`thead tr` 恰 4 列皆為 `guide-ink`；`[data-slot="card"]` 恰 17 張，`guide-ink` 2 張、`guide-block` 15 張；`#brands` 內 6 張卡片的父元素是同一個 `guide-cards`；`court.diagramLabel` 的 `svg` 位於 `guide-figure` 內 | 真紅燈：白字列印時看不清楚；檢查全部卡片以抓出漏標 | integration |
| 深底區塊列印時改為白底深字，球場圖保留底色（`app/globals.guide-print.test.tsx`） | 列印規則改為白底深字並保留球場圖底色 | `[data-print="guide-ink"]` 與 `[data-print="guide-ink"] *` 都含 `background: transparent`、`color: var(--foreground)`、`transition: none`；`guide-ink` 與 `guide-ink > *` 含 `min-height: 0`；`guide-figure` 含屬性名恰為 `print-color-adjust`、值為 `exact` 的宣告（與 `-webkit-` 前綴的那筆分開檢查） | 真紅燈 | unit |
| 標題、卡片、表格列與球場圖列印時不跨頁切斷（`app/globals.guide-print.test.tsx`） | 列印規則避免區塊跨頁 | 7 個選擇器都含 `break-inside: avoid`；`guide-divider`、`guide-heading` 另含 `break-after: avoid`；`guide-cards` 含 `display: flex`、`flex-wrap: wrap`，`guide-cards > *` 含 `flex: 1 1 16rem` | 真紅燈 | unit |
| 列印首頁時深底改為白底深字且區塊不跨頁切斷（`tests/e2e/specs/guide-print.spec.ts`） | 瀏覽器列印媒體下的配色與分頁 | 見「E2E 內容」第 2 項 | E2E 驗收：Tailwind 分層與過場只有真實瀏覽器驗得到 | e2e |

## E2E 內容

共同規則：不使用 `waitForTimeout`；除 test 名稱與註解外不寫中文字面量；元素存在性在切換媒體**之前**確認，隱藏的元素以 CSS 選擇器或已取得的 locator 判定，不在列印媒體下用 role 查詢（`display: none` 會查到 0 個而空洞通過）。

1. `expectGuidePrintsWithoutScrolling(page, path, messages)`（helper，中英共用）
   - 前往 `path`；確認 `body > header`、`nav:has(a[href="#court"])` 各 1 個且可見；首屏（`h1` 最近的 `section`）內通往 `/tour` 的連結 1 個；結語（以 `conclusion.title` 的 `h2` 找最近的 `section`）內連結 3 個；`tocItems` 長度為 13；`#levels` 的 `opacity` 為 `0`
   - `emulateMedia({ media: "print" })`：13 段與三個章節分隔（沒有 id，以 Part 標題 `h2` 的父元素取得）連同祖先的不透明度乘積為 1、`transform` 為 `none`；`header`、目錄列、`/tour` 連結、三個下一步連結皆 `toBeHidden()`；`window.scrollY` 為 0
   - `emulateMedia({ media: "screen" })`：`header` 與目錄列可見，`#levels` 的 `opacity` 仍為 `0`
2. 「列印首頁時深底改為白底深字且區塊不跨頁切斷」（只測 `/`）
   - 螢幕媒體下：首屏的 `background-color` 不是透明；`[data-print="guide-ink"]` 恰 8 個、`guide-block` 恰 15 個、`guide-heading` 恰 13 個、`guide-divider` 恰 3 個、`guide-figure` 恰 1 個、`guide-cards` 恰 1 個且 `display` 為 `grid`
   - 列印媒體下：每個 `guide-ink` 與其後代的 `background-color` 為 `rgba(0, 0, 0, 0)`、`background-image` 為 `none`、`color` 等於 `body` 的 `color`（在瀏覽器內收集違規清單，斷言為空陣列）；首屏高度小於視窗高度
   - 列印媒體下：上述標記（`guide-cards` 除外）的元素與首頁內所有 `tr`、`li` 的 `breakInside` 為 `avoid`（`tr`、`li` 先斷言數量大於 0）；`guide-heading`、`guide-divider` 的 `breakAfter` 為 `avoid`；`guide-figure` 的 `print-color-adjust` 為 `exact`；`guide-cards` 的 `display` 為 `flex`、`flex-wrap` 為 `wrap`
   - 這裡只驗計算後樣式，驗不到實際分頁；標題是否落單由 tasks 5.5 的 PDF 逐頁確認

## Checklist

- [x] 每條 requirement 至少一個測試
- [x] 每個 Scenario 至少一個測試
- [x] 每列都有 Tier
- [x] 測試名稱描述行為
