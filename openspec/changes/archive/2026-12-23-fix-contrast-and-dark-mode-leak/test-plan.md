# Test Plan: fix-contrast-and-dark-mode-leak

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不製造假紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。

合計：新增 24 個 it（全部真紅燈）、修改 5 個既有 it（全部轉紅）、4 個 E2E test，並改 2 個既有 E2E test 的斷言。

共同規則：
- 樣式一律檢查 `compileGlobals`（design D8）編譯後的結果，不比對原始碼文字；找不到選擇器時拋錯。
- 對比以 `themeColor` 的色值與 `contrastRatio` 計算，不寫死色碼。
- 以迴圈比對時先斷言數量，避免零筆也通過。

## site-appearance

### Requirement: 全站只有淺色外觀

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| dark 樣式只在有 .dark 時生效，不看系統設定（`app/globals.appearance.test.ts`） | dark 樣式不看系統設定 | 編譯 `dark:bg-red-950`、`dark:hover:bg-input/50`：兩者的規則都含 `:where(.dark, .dark *)`，全文不含 `prefers-color-scheme` | 真紅燈（核心修正）：現在編成 media query | unit |
| components/ui 以外的元件不使用 dark 樣式（同檔） | 自己的元件不寫 dark 樣式 | 掃描 `app`、`components` 的 `.tsx`（排除 `components/ui/`、`*.test.tsx`；路徑以 `/` 正規化），含 `dark:` 的檔案清單為空陣列；掃描檔數先斷言大於 50 | 真紅燈：現有 4 檔 | unit |
| 系統為深色模式時測驗、計分板與資料頁的顏色和淺色模式相同（`tests/e2e/specs/appearance.spec.ts`） | 系統為深色模式時畫面顏色不變 | 「E2E 內容」第 1 項 | E2E 驗收：只有真實瀏覽器能確認整頁結果 | e2e |

### Requirement: 鍵盤焦點框清楚可見

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 焦點框顏色不透明且對淺色底至少 3:1（`app/globals.appearance.test.ts`） | 焦點框顏色的對比 | `ring` 對白色、對 `lime-50` 皆 ≥ 3；`*` 規則的 `outline-color` 為 `var(--ring)`，不含 `color-mix` | 真紅燈：現為 2.63:1 再加 50% 透明 | unit |
| 鍵盤焦點的預設外框為 2px 實線（同檔） | 沒有自訂焦點樣式的元素 | `:focus-visible` 規則含 `outline: 2px solid var(--ring)`、`outline-offset: 2px` | 真紅燈：沒有這條規則 | unit |
| 深色底區塊的焦點框為白色（同檔） | 深色底的區塊改用白色 | 編譯 `focus-on-dark`：規則內 `--ring: white` | 真紅燈：沒有這個 class | unit |
| 共用控制項的焦點框都是不透明的同一個顏色（`components/ui/focus-ring.test.tsx`） | 共用控制項 | `buttonVariants` 的每個 variant 與渲染後的 `Input`、`Textarea`、`SelectTrigger`：class 含 `focus-visible:ring-ring`、`focus-visible:ring-[3px]`；沒有任何不以 `dark:` 開頭、又符合 `ring-<顏色>/<透明度>` 的 class | 真紅燈：全部都是 `/50` 或 `/20` | unit |
| 首屏、結語與互動體驗使用白色焦點框（`components/layout/focus-on-dark.test.tsx`） | 深色底的區塊改用白色 | `Hero`、`Conclusion` 的 `section`、`TourShell` 的 `main`、`TourSkipButton` 的按鈕都帶 `focus-on-dark` | 真紅燈 | unit |
| 導覽列與目錄列只在首屏範圍內使用白色焦點框（同檔） | 深色底的區塊改用白色 | mock `useScrolledPast` 為 `false`／`true`：前者 `header`（路徑 `/`）與目錄 `nav` 帶 `focus-on-dark`，後者不帶；目錄的每個連結帶 `-outline-offset-2` | 真紅燈；反向斷言防止捲離首屏後白框配白底 | unit |
| 參賽者卡片按鈕的焦點框與卡片底色之間有白色間隔（`components/matchmaker/focus-visibility.test.tsx`） | 參賽者卡片的按鈕 | 以深色（`#0E6B63`／`#134E4A`）與淺色（`#FDE68A`／`#FEF3C7`）配色各渲染一張卡片，先斷言各有 3 顆按鈕；每顆都帶 `focus-visible:ring-offset-2`、`focus-visible:ring-offset-background`、`focus-visible:ring-[3px]`；`ring` 對 `background` 的色值 ≥ 3 | 真紅燈：沒有間隔，光環直接壓在卡片底色上 | unit |
| 貼上接龍對話框的捲動區保留焦點框的空間（同檔） | 貼上接龍對話框不裁切焦點框 | 開啟對話框，輸入框最近的 `overflow-y-auto` 容器（不是 `dialog` 本身）帶 `-m-1` 與 `p-1` | 真紅燈：容器沒有內距 | unit |
| 對話框關閉鈕取得焦點時不淡化焦點框（`components/ui/focus-ring.test.tsx`） | 淡化的控制項取得焦點 | 關閉鈕帶 `focus:opacity-100`、`focus:ring-ring`、`focus:ring-[3px]` | 真紅燈：沒有 `focus:opacity-100` | unit |
| 揭曉後的選項不淡化焦點框（`components/quiz/focus-visibility.test.tsx`） | 淡化的控制項取得焦點 | 四個選項都沒有 `opacity-*` | 真紅燈：未選的選項有 `opacity-50` | unit |
| 分享進行中的按鈕不淡化焦點框（同檔） | 淡化的控制項取得焦點 | 分享選單保持開啟：按鈕 `aria-disabled` 為 `true` 且沒有 `opacity-*`（`disabled:` 除外） | 真紅燈：有 `aria-disabled:opacity-50` | unit |
| 分頁列的焦點框畫在連結內側，不被導覽列蓋住（`components/matchmaker/focus-visibility.test.tsx`） | 對戰分配的分頁列 | 五個連結都帶 `-outline-offset-2` | 真紅燈 | unit |
| 可捲動的比較表焦點框畫在外框內側（`components/guide/shared/ComparisonTable.focus.test.tsx`） | 可捲動的比較表 | 外框帶 `*:-outline-offset-2`，捲動容器是它的直接子元素；編譯後外框距離為 -2px | 真紅燈 | unit |
| 鍵盤焦點框在淺色底與深色底都清楚可見（`tests/e2e/specs/appearance.spec.ts`） | 瀏覽器中的焦點框 | 「E2E 內容」第 2 項 | E2E 驗收：樣式分層的最終結果只有瀏覽器算得出來 | e2e |

mock 寫法沿用 `components/guide/TocBar.test.tsx` 與 `components/layout/SiteNavbar.test.tsx`。參賽者卡片不列入 E2E：間隔讓結果與卡片配色無關，單元測試即可守住，實際畫面由 tasks 7.5 目視確認。

### Requirement: 標題平衡斷行

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| h1 到 h3 的標題平衡斷行（`app/globals.appearance.test.ts`） | 標題套用平衡斷行 | 編譯結果中存在選擇器恰為 `h1, h2, h3` 且含 `text-wrap: balance` 的規則（Tailwind 預設樣式另有 `h1`～`h6` 的規則，不可誤取） | 真紅燈 | unit |

## scoreboard

### Requirement: 發球方面板的標示與可讀性

檔案：`components/scoreboard/TeamPanel.contrast.test.tsx`。以我方發球的雙打初始狀態渲染兩隊面板。

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 發球方與非發球方的分數都是深色字 | 兩隊分數都是深色字 | 以 `aria-label` 找分數元素；`classColor(…, "text")` 皆為 `foreground` 的色值，對 `effectiveBackground` 皆 ≥ 4.5 | 真紅燈（核心修正）：發球方為 lime-400，1.54:1 | unit |
| 發球方面板以底色與不佔版面的外框標示 | 以底色與外框標示發球方 | 只有我方根元素有 `data-serving`；`classColor(…, "bg")` 為 `lime-50`；`classColor(…, "inset-ring")` 對白色、對底色皆 ≥ 3；含 `inset-ring-4`；兩個根元素的 class 差集恰為 `bg-lime-50`、`inset-ring-4`、`inset-ring-lime-700`（即沒有 `border`、`padding` 差異） | 真紅燈 | unit |
| 名稱行與發球指示的文字對面板底色至少 4.5:1 | 名稱行與發球指示的文字清楚 | 名稱行與發球指示文字的顏色對底色 ≥ 4.5；名稱行與其所有後代沒有 `opacity-` 開頭的 class | 真紅燈：「11 分制」有 `opacity-70` | unit |
| 落地得分制下接發方贏球直接得分並取得發球權（`tests/e2e/specs/scoreboard.spec.ts`，授權修改） | 發球權轉移後標示跟著移動 | `[data-serving]` 恰 1 個且含 `zh.scoreboard.teams.them`；其他斷言不動 | E2E 驗收：原斷言綁分數顏色 | e2e |
| 重新整理後保留落地得分制（同檔，授權修改） | 同上 | 同上 | E2E 驗收 | e2e |

### Requirement: 計分板的中文用語

| Test name | Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 撤銷與重置按鈕的名稱以可見文字開頭（`components/scoreboard/ActionBar.en.test.tsx`） | 撤銷按鈕的可見文字與名稱一致 | 中英各渲染一次：撤銷鈕可見文字為「撤銷」／「Undo」；兩顆按鈕的 `aria-label` 皆以自己的 `textContent` 開頭 | 真紅燈：中文名稱「撤銷上一分」不以「Undo」開頭 | unit |
| 中文語系的發球指示與變更前逐字相同（`components/scoreboard/ServeIndicator.en.test.tsx`，授權修改） | 中文發球指示 | 兩處改為「發球員 #2 · 左場」「發球員 #1 · 右場」 | 真紅燈 | unit |

### MODIFIED Requirements

| Test name | Requirement | 修改 | Why first | Tier |
|---|---|---|---|---|
| 中文語系的動作列與重置確認對話框與變更前逐字相同（`ActionBar.en.test.tsx`） | 計分板英文語系呈現 | 撤銷鈕文字改「撤銷」 | 真紅燈 | unit |
| 發球得分制雙打的發球指示仍顯示發球員編號（`TeamPanel.test.tsx`） | 落地得分制的發球指示與提示 | 改「發球員 #2 · 右場」 | 真紅燈 | unit |
| 落地得分制雙打的發球指示不顯示發球員編號（同檔） | 同上 | 反向斷言改「發球員 #」 | regression guard：改完仍為綠；不改會變成永遠成立的空洞斷言 | unit |
| 換發後的第一發球員顯示右場（同檔，由 `fix-doubles-serve-side` 新增） | 發球得分制雙打的發球位置 | 改「發球員 #1 · 右場」 | 真紅燈 | unit |
| 第二發球員接手後顯示另一側（同上） | 同上 | 改「發球員 #2 · 左場」 | 真紅燈 | unit |

「Undo 機制」只改 Scenario 的用詞（「按下「Undo」」改「按下撤銷按鈕」），reducer 的既有測試不改。其餘 Scenario 的既有測試不改即綠。

## pickleball-guide-page

| Test name | Requirement／Scenario | Assertion | Why first | Tier |
|---|---|---|---|---|
| 向下箭頭的動畫只移動垂直位置（`app/globals.appearance.test.ts`） | 首屏向下箭頭…／動畫不影響水平位置 | 編譯 `animate-bounce-down`：`@keyframes bounceDown` 含 `translateY(10px)`，不含 `translateX` 與 `%)` | 真紅燈：與元素的位移疊加 | unit |
| 首屏內容下方保留向下箭頭的空間（`components/guide/Hero.test.tsx`） | 同上／內容下方保留箭頭的空間 | `h1` 最近的 `min-h-screen flex` 容器帶 `pb-20` | 真紅燈 | unit |
| 首屏向下箭頭水平置中且不與按鈕重疊（`tests/e2e/specs/appearance.spec.ts`） | 同上／各種視窗下箭頭置中且不重疊 | 「E2E 內容」第 3 項 | E2E 驗收：happy-dom 沒有版面 | e2e |
| 橘色小字標籤對底色至少 4.5:1，色邊維持原色（`components/guide/shared/label-contrast.test.tsx`） | 指南小字標籤的對比／橘色小字標籤清楚可讀 | 渲染 `Section`、`MythRow`、`TipCard variant="warn"`：三個標籤的顏色對 `effectiveBackground` 皆 ≥ 4.5；迷思格與提示卡仍有 `border-l-orange-500` | 真紅燈：2.89:1 與 2.73:1 | unit |
| 寬度小於 375px 時不顯示浮球（`components/guide/Hero.test.tsx`） | Hero 浮球…／極窄視窗不顯示浮球 | 浮球（帶 `animate-float-ball`）的 class 含 `max-[375px]:hidden` | 真紅燈 | unit |
| 寬度小於 375px 時首屏不顯示浮球（`tests/e2e/specs/appearance.spec.ts`） | 同上 | 「E2E 內容」第 4 項 | E2E 驗收 | e2e |

「Hero 浮球…」其餘 Scenario 為既有的版面要求，驗收方式不變。

## tour-experience

「首屏裝飾不攔截點擊」只改敘述：Scenario「向下箭頭與 CTA 重疊時 CTA 仍可點擊」的 GIVEN 改寫為重疊只在例外情況發生，名稱與驗收測試不變。由既有測試守住，不改即綠（regression guard）：`components/guide/Hero.test.tsx` 的「裝飾用的向下箭頭不攔截點擊」、`tests/e2e/i18n/tour.spec.ts` 的「英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁」。

## E2E 內容

檔案 `tests/e2e/specs/appearance.spec.ts`，`specs/` 的 5 個瀏覽器 project 都會跑（共 20 個）。文案匯入 `messages/*.json`；不使用 `waitForTimeout`，等待一律用 `expect.poll`。

1. **深色模式**：以 `browser.newContext({ colorScheme })` 開 `light`、`dark` 兩個環境，視窗、語系等其餘選項由 Playwright 自動沿用 project 設定。每個環境先確認 `matchMedia("(prefers-color-scheme: dark)").matches` 符合設定。
   - `/quiz/daily`：兩邊都選第一題的第一個選項並等解說出現；`/scoreboard`：沒有標題，等隊名出現；`/matchmaker/data`：等標題出現。`/quiz/daily` 的題目依日期決定，兩個環境先開好頁面再作答，並斷言題目文字相同
   - 以 `addStyleTag` 關閉過場與動畫後，收集 `body` 內所有元素（排除 `nextjs-portal` 與不會畫出來的 `script`、`style`、`template`）的標籤與 `color`、`background-color`、`border-top-color`；等登入狀態確認且連續兩次讀到的結果相同才採用，先斷言數量大於 30，再以 `toEqual` 比較兩邊
2. **焦點框**：每個目標先 `scrollIntoViewIfNeeded()`，在頁面按一次 `Tab` 讓瀏覽器進入鍵盤模式，再以 `locator.focus()` 移到目標並斷言符合 `:focus-visible`（不靠 Tab 走到連結，WebKit 預設會略過連結）。
   - 量測依樣式分兩類，不依角色：導覽連結、目錄連結、結語連結讀 `outline-color`，並斷言 `outline-style` 為 `solid`、寬度與 2px 相差小於 0.5px（Pixel 5 的像素比為 2.75，瀏覽器可能把寬度貼齊實體像素）；計分制下拉、專注模式按鈕、「進入完整體驗」（DOM 是連結，樣式是 `Button`，沒有 outline）、「跳過」從 `box-shadow` 取擴散 3px 那一層的顏色。`Button` 的光環有過場，以 `expect.poll` 讀到穩定為止。顏色畫進 1×1 的 canvas 後讀回 RGBA，斷言 alpha 為 255，再算對比
   - 淺色底（對白色 ≥ 3）：`/scoreboard` 的一個導覽連結、計分制下拉、專注模式按鈕
   - 深色底（對 slate-900 ≥ 3）：`/` 首屏的一個導覽連結、第一個目錄連結、「進入完整體驗」、結語第一個連結；`/tour` 的「跳過」。導覽與目錄連結要在捲動之前量
3. **箭頭**：`/` 與 `/en` 各以 1280×720、1280×600、375×667 開啟，不啟用減少動態。等「進入完整體驗」可見、且它所在的最後一個進場項目 `transform` 為 `none` 後（hydration 前位置也不變，只看位置會量到進場起點），以 `boundingBox()` 量：`.animate-bounce-down` 與首屏 `section` 的水平中心差 ≤ 1px；箭頭上緣 > 按鈕下緣
4. **浮球**：320×568 時 `.animate-float-ball` 為 `toBeHidden()`（先斷言元素恰 1 個）；375×667 時 `toBeVisible()`

## 不改即綠的既有測試

`components/scoreboard/TeamPanel.contract.test.ts`（字級）、E2E「面板內容與面板邊界的餘量」相關 test（390×664、餘量 ≥ 4px）、`tests/e2e/specs/home-motion.spec.ts`（減少動態時箭頭置中）、`app/[locale]/page.zh-text.test.tsx`（中文快照不得更新）、`app/globals.reduced-motion.test.ts`、`app/globals.print.test.ts`。

## Checklist

- [x] 每條 requirement 至少一個測試
- [x] 每個 Scenario 至少一個測試（沿用現文的 Scenario 由既有測試涵蓋）
- [x] 每列都有 Tier
- [x] 測試名稱描述行為
