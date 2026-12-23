# Test Plan: add-next-step-and-live-share-entry

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不製造假紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；英文用 `setTestLocale("en")`，並以 `CJK_PATTERN`（`@/tests/cjk`）確認不含中日韓字元。
- 四個 `*.next-step.test.tsx`／`ClosingStage.test.tsx` 以 `vi.mock("next/link")` 換成 `<a>` 替身，把 `transitionTypes` 以空白相接寫入 `data-transition`，其餘 props 原樣傳入。連結以 `getAllByRole("link")` 取全部再比對文字、`href`、`data-transition`，不用 `name` 查找，翻譯 key 缺漏時才不會誤過。
- `ClosingStage.test.tsx` 另以 `vi.mock("next/navigation")` 提供 `useRouter`（`push` 為 `vi.fn()`）與 `usePathname`，寫法比照 `app/[locale]/tour/page.zh-text.test.tsx`。
- `LiveShareSection.share.test.tsx` 自備 `useSession`、`fetch` 替身與固定時間，寫法比照 `LiveShareSection.test.tsx`，不抽共用檔。`navigator.share` 以 `Object.defineProperty(navigator, "share", { configurable: true, value })` 設定，`afterEach` 刪除；剪貼簿以 `vi.spyOn(navigator.clipboard, "writeText")` 監看，且 MUST 在 `userEvent.setup()` 之後建立（`setup()` 會換掉 clipboard）。

## match-stage

### Requirement: 文字與網址的分享 helper

檔案：`nextjs-pickball/lib/share/share-text.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 有系統分享時立即呼叫並回傳 shared，不寫入剪貼簿 | 系統分享成功 | 呼叫 `shareText` 後不 `await`，`share` 已被呼叫 1 次且參數等於原內容；`await` 後為 `shared`，`writeText` 未呼叫 | 真紅燈（golden path）：模組不存在；同步呼叫是 iPhone 能否分享的關鍵 | unit |
| 使用者取消時回傳 cancelled 且不改為複製 | 使用者取消 | `share` 以 `new DOMException("", "AbortError")` 拒絕 → `cancelled`，`writeText` 未呼叫 | 真紅燈：取消不可覆寫剪貼簿 | unit |
| 沒有系統分享或分享失敗時複製文字與網址並回傳 copied | 退回複製 | 三種內容 × 兩種失敗來源皆為 `copied`；寫入值為 `url`、`text`、`text\nurl` | 真紅燈：每日挑戰會同時傳文字與網址 | unit |
| 剪貼簿不存在或寫入失敗時回傳 failed | 無法複製 | 無 `writeText`、`writeText` 拒絕 → 皆 resolve 為 `failed` | 真紅燈：呼叫端不必自己攔例外 | unit |
| browserShareDeps 只帶入瀏覽器提供的功能 | 只帶入瀏覽器提供的功能 | 以 `vi.stubGlobal("navigator", …)`：兩者皆有時呼叫回傳的函式會轉呼叫替身；空物件時結果為 `{}` | 真紅燈：畫面以 `share` 是否存在決定顯示分享鈕 | unit |

### Requirement: 分享對話框的系統分享按鈕

檔案：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 支援系統分享時顯示分享鈕與公開範圍提醒，按下即以看板連結分享 | 支援系統分享時以看板連結分享 | 建立分享後有精確名稱「分享」的按鈕，`aria-describedby` 指向內容為 `shareNote` 的元素；`fireEvent.click` 後不 `await`，`share` 已呼叫 1 次，參數等於 `{ url: 輸入框的值 }`；完成後 `role="status"` 為空 | 真紅燈（golden path）：沒有分享鈕 | integration |
| 分享進行中按鈕停用，使用者取消後不顯示任何結果 | 取消分享不視為失敗 | `share` 為未完成的 Promise 時按鈕 `disabled`；以 `AbortError` 拒絕後可按、狀態區為空、`writeText` 未呼叫 | 真紅燈 | integration |
| 分享進行中按了複製，分享取消或完成後仍顯示已複製 | 分享期間的複製結果保留 | 分享未完成時按「複製連結」→ 狀態區為 `copied`；分別以 `AbortError` 拒絕與完成後，狀態區仍為 `copied`、分享鈕可按；第二次按分享時狀態區先清空 | 真紅燈（審查第 1 輪）：結束分享會把結果清成空字串 | integration |
| 系統分享失敗時改為複製連結，連複製也失敗時顯示無法複製 | 系統分享失敗時改為複製 | `share` 以 `NotAllowedError` 拒絕：`writeText` 收到看板連結、狀態區為 `copied`；再讓 `writeText` 拒絕後重按 → `copyFailed` | 真紅燈 | integration |
| 不支援系統分享時對話框的按鈕與變更前相同 | 不支援系統分享時維持原樣 | 未設定 `navigator.share`：對話框內所有按鈕的 `textContent` 依序為 `copy`、`regenerate`、`stop` 與關閉鈕文字；QR code 存在 | regression guard：桌面使用者的畫面不變 | integration |
| 分享途中關閉再重開對話框，晚到的結果不影響新畫面 | 晚到的分享結果不影響新畫面 | 分享未完成時關閉、重開（查詢回相同 `createdAt`）；再以 `NotAllowedError` 拒絕並等待 → 狀態區為空、分享鈕可按 | 真紅燈：守住以 `requestSeq` 丟棄晚到結果 | integration |
| 英文語系的分享鈕與公開範圍提醒為英文 | 英文語系的分享按鈕與提醒 | 按鈕文字與提醒等於 `en` 的值，兩者不命中 `CJK_PATTERN` | 真紅燈 | integration |

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 主持人在手機尺寸按分享會送出看板連結，且對話框可捲到停止分享（`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`） | E2E 手機尺寸下分享與捲動 | 見「E2E 內容」第 4 項 | E2E 驗收：捲動只能在真實瀏覽器判定 | e2e |

## pickleball-guide-page

檔案：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 結語在三張卡之後依序提供測驗、計分板與對戰分配的入口 | 結語提供三個入口 | 三個連結的〔文字、`href`、`data-transition`〕依序相符；第三張卡標題在第一個連結之前（`compareDocumentPosition`） | 真紅燈（golden path）：沒有連結 | unit |
| 英文語系的結語入口為英文 | 英文語系的結語入口 | 三個連結文字等於 `en` 的值，不命中 `CJK_PATTERN` | 真紅燈 | unit |
| 中文首頁的文字與無障礙名稱與變更前逐字相同（`app/[locale]/page.zh-text.test.tsx` 既有，只更新快照） | 中文首頁逐字不變（MODIFIED） | 差異只有三個入口文字 | regression guard：GREEN 後轉紅屬預期，核對差異後以 `-u` 更新 | unit |
| 英文語系的首頁文字與無障礙名稱不含中日韓字元、英文語系的首頁顯示英文的 Part 標題與頁尾（`page.en.test.tsx` 既有，不改） | 英文首頁不含中日韓字元（MODIFIED） | `h2` 仍為 4 個、三張卡標題不變 | regression guard | unit |
| 首頁結語的三個入口導向測驗、計分板與對戰分配（`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`） | E2E 結語入口導向對應頁面 | 見「E2E 內容」第 1 項 | E2E 驗收 | e2e |
| 英文版各頁的下一步入口導向英文頁面（`nextjs-pickball/tests/e2e/i18n/next-step.spec.ts`） | E2E 英文版的入口保留語系 | 見「E2E 內容」第 3 項 | E2E 驗收：語系前綴在單元測試替身中不成立 | e2e |

MODIFIED「首頁的英文語系呈現」其餘四個 Scenario（英文 Hero 與目錄、擊球術語卡片、瀏覽器中沒有中文、關閉 JavaScript）沿用 delta 所列既有測試，不改，皆為 regression guard。

## quiz

檔案：`nextjs-pickball/components/quiz/ResultScreen.next-step.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 結果頁在回到指南之前提供開計分板入口 | 結果頁提供開計分板入口 | 有、無 `onRetryWrong` 各渲染一次：兩個連結依序為計分板（`nav-forward`）與回到指南（`/`）；按鈕數 2 與 1 | 真紅燈（golden path） | unit |
| 英文語系的開計分板入口為英文 | 英文語系的開計分板入口 | 第一個連結文字等於 `en` 的值，不命中 `CJK_PATTERN` | 真紅燈 | unit |
| 互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面（`next-step.spec.ts`） | E2E 結果頁的入口導向計分板 | 見「E2E 內容」第 2 項 | E2E 驗收 | e2e |

## tour-experience

檔案：`nextjs-pickball/components/tour/stages/ClosingStage.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 結尾在返回按鈕之後提供測驗入口 | 結尾提供測驗入口 | 恰 1 個連結，文字、`href`、`data-transition` 相符；`previousElementSibling` 為「回到完整指南」按鈕 | 真紅燈（golden path） | unit |
| 測驗入口的外觀不隨系統深色模式改變 | 測驗入口不受系統深色模式影響 | 連結的 class 沒有 `dark:`（含 `dark:hover:`）開頭的 `bg-`、`border-`、`text-` | 真紅燈（審查第 1 輪）：`outline` 變體內建三個 `dark:` 樣式 | unit |
| 返回按鈕仍以返回過場回到首頁 | 返回按鈕行為不變 | 點擊後 `push` 以 `("/", { transitionTypes: ["nav-back"] })` 呼叫 1 次 | regression guard：把按鈕搬進新容器時不改到行為 | unit |
| 英文語系的測驗入口為英文 | 英文語系的測驗入口 | 連結文字等於 `en` 的值，不命中 `CJK_PATTERN` | 真紅燈 | unit |
| 中文互動體驗頁的文字與無障礙名稱與變更前逐字相同（`app/[locale]/tour/page.zh-text.test.tsx` 既有，只更新快照） | 中文互動體驗逐字不變（MODIFIED） | 差異只有結尾入口文字 | regression guard，處理方式同首頁快照 | unit |
| 互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面（`next-step.spec.ts`） | E2E 結尾入口導向測驗 | 見「E2E 內容」第 2 項 | E2E 驗收 | e2e |
| 320px 寬時互動體驗不裁切且不與跳過按鈕重疊、320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊（既有，不改） | E2E 320px 寬時入口不裁切 | helper 掃描 stage 內所有含直接文字的元素 | regression guard（gate）：自動涵蓋新入口 | e2e |

MODIFIED「互動體驗的英文語系呈現」其餘五個 Scenario 沿用 delta 所列既有測試，不改，皆為 regression guard。

## live-board

檔案：`nextjs-pickball/components/live-board/LiveBoardView.next-step.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 看板有內容與連結失效時底部提供開場入口，載入中不顯示 | 有內容與連結失效時提供開場入口 | `ready`、`retrying`、`unavailable` 各恰 1 個連結，文字、`href`、`data-transition` 相符，且為最外層容器的 `lastElementChild`；`loading` 沒有連結 | 真紅燈（golden path） | unit |
| 英文語系的開場入口為英文 | 英文語系的開場入口 | `unavailable` 的連結文字等於 `en` 的值，不命中 `CJK_PATTERN` | 真紅燈 | unit |
| 連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示（`LiveBoardView.test.tsx` 既有，不改） | 連結無法使用與讀取失敗（MODIFIED） | 失效畫面沒有場地、預估與頁首說明 | regression guard | unit |
| 互動體驗結尾、測驗結果頁與失效看板的入口導向對應頁面（`next-step.spec.ts`） | E2E 失效看板的入口導向對戰分配 | 見「E2E 內容」第 2 項 | E2E 驗收 | e2e |

MODIFIED「看板頁的唯讀呈現」其餘五個 Scenario 沿用 delta 所列既有測試，不改，皆為 regression guard。

## E2E 內容

文案取自翻譯檔；第 1～3 項的導向判定與作答步驟由中英共用的 `tests/e2e/helpers/next-step.ts` 提供；不用 `waitForTimeout`；連結一律以 `exact: true` 定位；計分板頁以 `scoreboard.teams.us` 的精確文字、測驗頁以第 1 題題號、對戰分配頁以 `level: 1` 標題判定已載入。

1. **首頁結語**（中文，五個瀏覽器）：`/` → 捲到入口並點擊 → 斷言網址與目的頁內容；三個入口各重新開啟 `/` 一次。
2. **互動體驗結尾、測驗結果頁、失效看板**（中文，五個瀏覽器，`test.slow()`，context 設 `reducedMotion: "reduce"`）：以 `test.step` 分三段。`/tour` 捲到最後一個 stage 點測驗入口 → `/quiz` 第 1 題；接著答完 10 題（每題點 `h2 + div` 內第一個選項，再按下一題或看結果），點「開計分板打一場」→ `/scoreboard`；`/live`（無分享碼）點開場入口 → 網址的 `pathname`、`search`、`hash` 為 `/matchmaker`、空、空。
3. **英文版**（`i18n` project）：同 1、2 的六個入口，文案取自 `en.json`，網址為 `/en/...`，每次斷言 `<html lang>` 為 `en`。計分板入口仍由答完 10 題後抵達。
4. **分享**（`user-data` project）：以 `addInitScript` 把 `Navigator.prototype.share` 換成記錄參數後以 `AbortError` 拒絕的替身。產生回合後把視窗設為 375×667，經既有 `createShare` 取得網址，按精確名稱「分享」；以 `expect.poll` 斷言記錄恰為 `[{ url }]`，分享鈕恢復可按、狀態區為空。再對「停止分享」執行 `scrollIntoViewIfNeeded()`，斷言 `toBeInViewport({ ratio: 1 })`，且關閉鈕（`ui.dialog.close`）同時也是 `toBeInViewport({ ratio: 1 })`；對話框外框的上下緣在視窗內。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文名稱為準）
