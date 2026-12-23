# Test Plan: show-hero-before-hydration

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，且原因是行為不存在。**regression guard**：加入即綠，照實標註。不得以改斷言再改回等方式偽造紅燈。
> **E2E 驗收（合併前 gate）**：實作期間不跑 `playwright test`（`--list` 除外），由 coordinator 在 gate 執行。
> 測試輔助寫法見 design D5。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`

真紅燈共 **7 個 it**、分 6 個 RED task；新增的 regression guard 4 個 it；E2E 新增 6 個 test。

## tour-experience

### Requirement: Hero 入場動畫直接顯示全部內容（MODIFIED）

單元測試檔：`components/guide/Hero.test.tsx`；E2E 檔：`tests/e2e/specs/home-motion.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 伺服器輸出的首屏內容不帶 opacity 0 | 伺服器輸出的 Hero 內容不透明 | `renderToString(<Hero />)` → 含一個 `h1`，文字為「匹克球新手完全入門」；所有帶 `style` 的元素都不含 `opacity:0`，失敗訊息列出違規元素的標籤 | **真紅燈**：現況 5 個元素帶 `opacity:0`；golden path | unit |
| 首屏五個項目以短距位移為進場起點 | 一般情況仍以短距位移依序進場 | 同上輸出 → 含 `translateY(20px)` 的元素恰為 5 個 | regression guard：現況即綠；防止修正時把進場整個拿掉 | unit |
| 首屏五個進場項目在減少動態時固定於終點位置 | reduced motion 下 Hero 行為向下相容 | 同上輸出 → 帶 `translateY` 的 5 個元素，`classList` 都含 `motion-reduce:transform-none!` | **真紅燈**：現況沒有此 class | unit |
| 首頁首屏進場播完後內容可見且回到原位 | 載入 `/` 後 Hero 全部內容可見 | 開啟 `/`（未啟用減少動態）→ 5 個項目的 `transform` 變為 `none`、累乘不透明度為 1；標章、副標、三項統計標籤與 CTA 可見 | E2E 驗收：確認 hydration 後動畫有播完 | e2e |
| 關閉 JavaScript 時首頁首屏內容可見 | 關閉 JavaScript 時 Hero 內容可見 | 關閉 JavaScript 開啟 `/` → 5 個項目累乘不透明度皆為 1；標章、副標、三項統計標籤與 CTA 可見 | E2E 驗收：本 change 的主要目標 | e2e |
| 減少動態時首頁首屏不位移且裝飾動畫停止 | 減少動態時 Hero 不位移且裝飾動畫停止 | 減少動態、JavaScript 關與開各一次 → 5 個項目 `transform` 為 `none`；浮球與箭頭的動畫數為 0；箭頭中心與 section 中心相差 1px 內 | E2E 驗收：media query 與優先順序只有瀏覽器驗得到 | e2e |

### Requirement: 首屏裝飾不攔截點擊（ADDED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 裝飾用的向下箭頭不攔截點擊 | 向下箭頭與 CTA 重疊時 CTA 仍可點擊 | `renderToString(<Hero />)` → `.animate-bounce-down` 恰一個且帶 `pointer-events-none` | **真紅燈**：現況沒有此 class | unit |
| 英文首頁 CTA 進入 /en/tour，跳過與返回按鈕回到英文首頁 | 同上 | 既有 E2E（`tests/e2e/i18n/tour.spec.ts`，1280×720、減少動態）| gate 第 1 次實際失敗：箭頭停在 CTA 上方攔截點擊 | e2e |

## pickleball-guide-page

### Requirement: 章節分隔捲入淡入並在減少動態時直接顯示（ADDED）

單元測試檔：`components/guide/PartDivider.test.tsx`；E2E 檔：`tests/e2e/specs/home-motion.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 一般情況下章節分隔以透明與位移為淡入起點 | 一般情況捲入時淡入 | `renderToString(<PartDivider num="01" title="規則" />)` → 最外層元素的 `style` 含 `opacity:0` 與 `translateY(24px)`；`h2` 文字為「規則」 | regression guard：現況即綠；守住一般情況不變 | unit |
| 一般情況下章節分隔以 whileInView 淡入到終點且 viewport.once 為 true | 一般情況捲入時淡入 | 傳給 `motion.div` 的 `whileInView` 為 `{ opacity: 1, y: 0 }`、`viewport.once` 為 `true` | regression guard：加入即綠（第 1 輪審查補上）；`whileInView` 被移除時章節標題會永遠透明，起點的測試抓不到 | unit |
| 減少動態時章節分隔固定於終點狀態 | 減少動態時固定於終點狀態 | 同上輸出 → 最外層元素的 `classList` 含 `motion-reduce:transform-none!` 與 `motion-reduce:opacity-100!` | **真紅燈**：現況沒有這兩個 class | unit |
| 減少動態時章節分隔直接以終點狀態顯示 | 減少動態時章節分隔不捲動也看得到 | 減少動態、JavaScript 關與開各一次，不捲動 → 三個章節分隔累乘不透明度為 1、`transform` 為 `none` | E2E 驗收：單元測試抓不到「hydration 後停在透明」這類問題（design D2） | e2e |

### Requirement: keyframes 與對應 utility 寫在 nextjs-pickball/app/globals.css（MODIFIED）

單元測試檔：`app/globals.reduced-motion.test.ts`（讀原始 CSS，先移除註解）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 減少動態時浮球與向下箭頭停止動畫 | 減少動態時浮球與向下箭頭停止動畫 | 減少動態區塊內，選擇器同時列出 `.animate-float-ball` 與 `.animate-bounce-down` 的規則含 `animation: none` | **真紅燈**：區塊內沒有這條規則 | unit |
| 未啟用減少動態時三個動畫維持原設定 | Hero 浮球持續上下漂浮；scroll indicator 持續上下跳動 | `@layer utilities` 區塊含 `floatBall 4s ease-in-out infinite`、`bounceDown 2s ease-in-out infinite`、`rallyFeedback 1.6s ease-out forwards` | regression guard：現況即綠；守住一般情況不變 | unit |

「不存在零使用的動畫定義」「不存在 fadeUp 動畫」見下方「指令驗收」。

### Requirement: section 捲入視窗時以 motion whileInView 淡入（MODIFIED）

單元測試檔：`components/guide/shared/Section.test.tsx`（既有，只新增一個 it）；E2E 檔：`tests/e2e/specs/home-motion.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 一般情況下以 whileInView 觸發淡入且 viewport.once 為 true | 一般情況以 whileInView 觸發淡入且只播一次 | 既有斷言不變 | regression guard（既有） | unit |
| prefers-reduced-motion 啟用時不套用 initial 位移 | reduced motion 下不套用位移 | 既有斷言不變 | regression guard（既有）；mock 了 motion 與 hook，不涵蓋 hydration，由下兩列補上 | unit |
| 減少動態時段落以 CSS 固定於終點狀態 | hydration 的第一次 render 已帶有減少動態的降級 | hook 回傳 false 時渲染 `<Section id="court" …>` → `#court` 的 `classList` 含 `motion-reduce:transform-none!` 與 `motion-reduce:opacity-100!` | **真紅燈**：現況沒有這兩個 class | unit |
| 減少動態時指南段落直接以終點狀態顯示 | 減少動態時指南段落不捲動也看得到 | 減少動態、JavaScript 關與開各一次，不捲動 → `tocItems` 的 13 個段落累乘不透明度為 1、`transform` 為 `none` | E2E 驗收：現況在三個瀏覽器引擎皆停在透明（design Context），只有瀏覽器驗得到 | e2e |
| 渲染 id、tag 與 title，children 原樣輸出 | Section 結構不受動畫設定影響 | 既有斷言不變 | regression guard（既有） | unit |

## scoreboard

### Requirement: 視覺回饋 Toast（MODIFIED）

單元測試檔：`app/globals.reduced-motion.test.ts`；E2E 檔：`tests/e2e/specs/scoreboard.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 減少動態時計分板提示只淡入淡出並保留置中 | 減少動態時 toast 改用只改透明度的動畫 | 減少動態區塊內 `.animate-rally-feedback` 含 `animation-name: rallyFeedbackFade` 與 `transform: translate(-50%, 0)`；`@keyframes rallyFeedbackFade` 含 `opacity`、不含 `transform` 與 `translate` | **真紅燈**：規則與 keyframes 都不存在；漏掉置中會偏移 | unit |
| 減少動態時換發提示只淡入淡出且維持置中 | 減少動態時 toast 在瀏覽器中不位移且置中 | 減少動態、對方贏第一球 → 動畫暫停在 0、800、1600ms 取樣：上緣相差 1px 內、中心與視窗中心相差 1px 內、不透明度為 0、1、0 | E2E 驗收：實際位置只有瀏覽器量得到 | e2e |
| 中文語系的 Side Out 與換發球員提示與變更前逐字相同 | Side-out toast；換發球員 toast | 既有斷言不變（`Scoreboard.en.test.tsx`） | regression guard（既有） | unit |
| 落地得分制下接發方贏球直接得分並取得發球權 | 得分不顯示 toast | 既有斷言不變（`scoreboard.spec.ts`） | regression guard（既有） | e2e |

## 指令驗收

在 repo root 執行：

| # | 驗收 | 指令 | 預期 |
|---|---|---|---|
| 1 | 每個 `animate-*` utility 都有使用處 | `for n in float-ball bounce-down rally-feedback; do grep -rl "animate-$n" nextjs-pickball/components --include='*.tsx'; done` | 每個名稱至少一個檔案；`globals.css` 沒有其他 `animate-*` utility |
| 2 | 沒有 fadeUp 動畫 | `grep -nE "fadeUp\|animate-fade-up" nextjs-pickball/app/globals.css`（`\|` 在 shell 中寫成 `|`） | 零命中 |
| 3 | E2E 可載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 比分支起點多 30 個（6 個 test × 5 個瀏覽器 project）、多 1 個檔案 |

## Checklist

- [x] 每個 requirement 至少一個測試
- [x] 每個 Scenario 至少一個測試或指令驗收
- [x] 每列都有 Tier
- [x] 測試名稱描述行為
