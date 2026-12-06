# Test Plan: ui-small-fixes

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**只來自標「真紅燈」的單元列，紅燈來源見 design「Decision D9」；標 **regression guard** 的列加入即綠，誠實標註，**不得以改斷言、暫時拿掉 key 或 class 等方式偽造紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外），E2E 由 coordinator 在合併前全瀏覽器 gate 一次執行。
> `/tour` 版面屬純呈現（`nextjs-pickball/CLAUDE.md` TDD 例外：純呈現型元件以 E2E 驗收），不寫 class token 單元測試；實作期間以 tasks 4.3 的版面量測（非 E2E）自查。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`

## i18n

### Requirement: 對話框關閉鈕的可及名稱依語系（ADDED）

測試檔：新增 `nextjs-pickball/components/ui/dialog.test.tsx`。渲染 `<Dialog open>` 包 `<DialogContent>`，內含 `DialogTitle`、`DialogDescription` 與 `<DialogFooter showCloseButton />`（Radix 要求 Title；Description 避免 a11y 警告）。英文以 `tests/i18n-mock.ts` 的 `setTestLocale("en")` 切換。期望值寫字面值「關閉」與 `Close`（spec 定稿值）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文語系的對話框關閉鈕名稱為關閉 | 單元測試下兩個語系的關閉鈕名稱 | `within(dialog).getAllByRole("button", { name: "關閉" })` 恰 2 個，其中一個帶 `data-slot="dialog-close"`、另一個在 `[data-slot="dialog-footer"]` 內；`queryAllByRole("button", { name: "Close" })` 為 0 → 現況兩顆皆為 `Close`，「關閉」為 0 個即紅 | **真紅燈**：golden path，中文報讀念英文是本項的缺陷 | unit |
| 英文語系的對話框關閉鈕名稱為 Close | 單元測試下兩個語系的關閉鈕名稱 | `en` 下名稱為 `Close` 的按鈕恰 2 個（同上兩顆）；`dialog.textContent` 不含中日韓字元（`tests/cjk.ts` 的 `CJK_PATTERN`） | **regression guard**：現況即 `Close`，加入即綠；守住改用翻譯後英文不變 | unit |
| matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors（既有 `i18n/client-namespaces.test.ts`，期望陣列末尾加 `"ui"`） | 登記的範圍（MODIFIED Requirement「client 元件只收到所需的 namespace」） | `CLIENT_NAMESPACES.matchmaker` `toEqual` 既有 11 項＋`"ui"` → 現況無 `ui` 即紅 | **真紅燈**：參賽者頁的對話框需要 `ui` | unit |
| scoreboard 範圍恰為 sync、scoreboard、recording 與 ui，其他範圍不含 scoreboard 與 recording（既有 `i18n/client-namespaces-scoreboard.test.ts`，改名並改期望） | 計分板範圍含計分板與錄影的翻譯（MODIFIED） | `CLIENT_NAMESPACES.scoreboard` `toEqual(["sync", "scoreboard", "recording", "ui"])`；其他範圍 `not.toContain` 兩項照舊 → 現況三項即紅 | **真紅燈**：結束對話框需要 `ui` | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔（既有 `messages/messages.test.ts`，不改檔） | 登記表的 namespace 都存在（MODIFIED） | `ui` 為兩檔頂層 key → 不變 | **regression guard**：先加翻譯 key 再登記範圍 | unit |
| zh-TW 與 en 的 key 集合完全相同／每個 key 在兩個語系的 ICU 參數名稱相同／en 翻譯不含中日韓字元／每個值都是非空字串且不含 TODO（既有 `messages/messages.test.ts`，不改檔） | 單元測試下兩個語系的關閉鈕名稱（翻譯檔一致） | `ui.dialog.close` 與五個 `metaTitle` 兩語系同步 → 不變 | **regression guard** | unit |
| 綁定模式顯示返回對戰連結且不顯示再來一局／綁定模式按關閉後對話框關閉且不呼叫 onPlayAgain／獨立模式顯示再來一局且點擊即呼叫 onPlayAgain 而不經二次確認（既有 `components/scoreboard/GameOverDialog.test.tsx`，改以頁尾範圍定位） | 單元測試下兩個語系的關閉鈕名稱（頁尾關閉鈕不受影響） | 頁尾範圍內名稱為「關閉」的按鈕存在且可點擊關閉對話框 → 改動前後皆綠 | **regression guard**：先於 dialog 實作改好，避免實作後「找到多個元素」 | unit |
| 英文語系的比賽結束對話框顯示英文勝方與動作（既有 `components/scoreboard/GameOverDialog.en.test.tsx`，`getFooterCloseButtons` 改以頁尾範圍定位） | 單元測試下兩個語系的關閉鈕名稱 | 頁尾內名稱為 `en.scoreboard.gameOver.close`／`Close` 的按鈕各 1 個 → 改動前後皆綠 | **regression guard** | unit |
| 參賽者頁對話框右上角的關閉鈕依語系命名 | 參賽者頁對話框的關閉鈕依語系命名 | 新增 `tests/e2e/i18n/dialog-close.spec.ts`：收集 console error 與 pageerror；`/en/matchmaker/players` 點名稱為 `en.players.page.add`（exact）的按鈕 → 對話框內 `[data-slot="dialog-close"]` `toHaveAccessibleName(en.ui.dialog.close)`；`/matchmaker/players` 同法以 `zhTW.players.page.add` 開啟 → `toHaveAccessibleName(zhTW.ui.dialog.close)`；收集到的訊息皆不含 `MISSING_MESSAGE` | E2E 驗收（合併前 gate）：單元替身抓不到範圍漏登記 | e2e |
| 英文計分板結束對話框右上角的關閉鈕為英文 | 英文計分板結束對話框的關閉鈕 | 同檔：`/en/scoreboard` 先點可及名稱符合 `/^Rally to Us/` 的按鈕（比照 `i18n/scoreboard.spec.ts` 的 `RALLY_US`）1 次並等 `getByLabel(/^Us: 1 point$/)` 可見（確認已 hydration、點擊有效，比照該檔第 188～192 行），再點 10 次 → 結束對話框可見；`[data-slot="dialog-close"]` `toHaveAccessibleName(en.ui.dialog.close)`；無 `MISSING_MESSAGE` | E2E 驗收（合併前 gate） | e2e |
| 由計分板判定勝負後返回，比分自動回填且該場轉為已完成（既有 `tests/e2e/specs/scoreboard-binding.spec.ts`，第 574 行；名稱不變） | 英文計分板結束對話框的關閉鈕（中文頁尾關閉鈕仍可操作） | 點擊改為結束對話框頁尾範圍內的「關閉」→ 不再觸發 strict mode | regression guard／E2E 驗收（合併前 gate） | e2e |
| 登入時經計分板完成的場次由雲端寫入評分並清除分槽（既有 `tests/e2e/user-data/round-sync.spec.ts`，第 198 行；名稱不變） | 同上 | 同上 | regression guard／E2E 驗收（合併前 gate） | e2e |


### Requirement: 對戰分配五頁各有依語系的頁面標題（ADDED）

測試檔：既有 `nextjs-pickball/app/[locale]/metadata.test.ts` 新增一個 it 與獨立的五頁案例陣列（既有 `PAGE_CASES` 與三個 it 不動）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 對戰分配五頁的 generateMetadata 依語系回傳頁面標題 | 五頁 generateMetadata 依語系回傳標題 | 對 `./matchmaker/layout`、`./matchmaker/players/layout`、`./matchmaker/history/page`、`./matchmaker/stats/layout`、`./matchmaker/data/page` 的 `generateMetadata`，以 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 呼叫：`title` 依序 `toBe` spec 列出的十個字面值；英文 `title` 不含中日韓字元；`Object.keys(metadata)` `toEqual(["title"])` ；模組在 it 內以變數路徑動態載入（design D9；verify 第 1 輪 S1 已改為檔頭靜態匯入）→ 現況匯出不存在（兩個 layout 檔 `Cannot find module`、兩個既有 page 無此匯出）即紅，既有三個 it 維持綠 | **真紅燈**：golden path | unit |
| 各頁 generateMetadata 不回傳 openGraph（既有 `app/[locale]/layout.metadata.test.ts`，`PAGE_GENERATORS` 補五筆，在 GREEN 之後加） | 五頁 generateMetadata 依語系回傳標題（主 spec「各頁不覆蓋 Open Graph」） | 五個新 generator 兩語系回傳值皆無 `openGraph` → 加入即綠 | **regression guard** | unit |
| 依語系回傳 namespace 的 metaTitle 與 metaDescription／namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入（既有 `i18n/page-metadata.test.ts`，不改檔） | 五頁 generateMetadata 依語系回傳標題（helper 行為） | 不變 | **regression guard**：`PageNamespace` 擴充不改 helper 行為 | unit |
| 英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文（既有 `tests/e2e/i18n/metadata.spec.ts`，`PAGE_CASES` 補五頁、上限 240 秒） | 瀏覽器中的對戰分配頁面標題 | 五頁英文 `toHaveTitle(en.<namespace>.metaTitle)` 且不含中日韓；中文 `toHaveTitle` 為十個字面值中的中文五個；`enDescription` 為 `undefined`（不檢查 description） | E2E 驗收（合併前 gate） | e2e |

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

本 Requirement 只有「登記的範圍」與「計分板範圍含計分板與錄影的翻譯」兩個 Scenario 與本文一句改變；對應測試已列在上方第一張表（`client-namespaces.test.ts`、`client-namespaces-scoreboard.test.ts`）。其餘 Scenario 原文不變，既有測試不改檔、照常為 regression guard：

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 只保留指定的 namespace，未列出的不會出現在結果／未指定任何 namespace 時回傳空物件（既有 `i18n/pick-messages.test.ts`） | pickMessages 只保留指定的 namespace | 不變 | **regression guard** | unit |
| 首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide／guide namespace 不登記在任何範圍（既有 `i18n/client-namespaces-guide-tour.test.ts`） | 首頁與互動體驗頁的範圍 | 不變（`ui` 未登記到 `home`、`tour`） | **regression guard** | unit |
| quiz 範圍恰為 quiz namespace（既有 `i18n/client-namespaces-quiz.test.ts`） | quiz 範圍只含 quiz namespace | 不變 | **regression guard** | unit |
| 頁面 HTML 不含其他路由的翻譯文案／首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案／errors 翻譯只序列化進對戰分配區段的頁面／計分板與錄影的翻譯只序列化進計分板頁／對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面／歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面／首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯／關閉 JavaScript 時英文互動體驗的伺服器輸出為英文，且 HTML 不含指南散文／測驗翻譯只序列化進測驗頁（既有 `tests/e2e/i18n/*.spec.ts`） | 頁面 HTML 不含其他路由的翻譯、首頁不含登入頁與同步提示的翻譯、errors 翻譯只進入對戰分配區段的頁面、計分板與錄影的翻譯只進入計分板頁、對戰頁與參賽者頁的翻譯只進入對戰分配區段的頁面、歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面、首頁與互動體驗頁的 HTML 只含該頁的翻譯、測驗翻譯只進入測驗頁 | 不變 | regression guard／E2E 驗收（合併前 gate） | e2e |
| errors 只登記在對戰分配範圍（同第一張表 `client-namespaces.test.ts`） | errors 只登記在對戰分配範圍 | 期望陣列加 `ui` 後其他範圍仍不含 `errors` | 同第一張表 | unit |

## tour-experience

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊（ADDED）

共用 helper：新增 `nextjs-pickball/tests/e2e/helpers/tour-narrow-layout.ts`（design D7 的五項檢查）。兩條 test 皆以 `browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" })`，`document.fonts.ready` 後等 hydration，按鈕名稱取自翻譯檔。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 320px 寬時互動體驗不裁切且不與跳過按鈕重疊 | 320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊 | `tests/e2e/specs/tour.spec.ts`（五個瀏覽器 project）開 `/tour`，以 `zhTw.tour.skip`、`zhTw.tour.backToGuide` 呼叫 helper（design D7：每個 stage 以 `main.scrollTo({ top: stage.offsetTop, behavior: "instant" })` 捲入並 `expect.poll` 到 stage 上緣與 `<main>` 上緣差 ≤ 1px 才量；`checkVisibility()` 為 false 或寬高為 0 的元素不計）：六個 stage 皆無水平捲動、`scrollHeight ≤ clientHeight`、文字元素與最外層 `<svg>` 外框在 0～320 與 `<main>` 可視範圍內、不與跳過按鈕相交（容差 1px）；「回到完整指南」完整在 `<main>` 可視範圍內 → 現況 court-size 等 stage 違規（design「320 寬量測」） | E2E 驗收（合併前 gate）：純呈現 | e2e |
| 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊 | 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊 | `tests/e2e/i18n/tour.spec.ts` 開 `/en/tour`，以 `en.tour.skip`、`en.tour.backToGuide` 呼叫 helper，檢查同上 → 現況 materials-spectrum 等 stage 違規 | E2E 驗收（合併前 gate） | e2e |
| 375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍（既有，不改） | 375px 以上的版面不變 | 不變 | **regression guard**／E2E 驗收（合併前 gate） | e2e |
| reduced motion 下 6 個 stage 內容仍可讀／捲動到底可見 ClosingStage 與返回按鈕／Skip 按鈕導向 /#court（既有 `tests/e2e/specs/tour.spec.ts`，不改） | 375px 以上的版面不變（桌面預設視窗） | 不變 | **regression guard**／E2E 驗收（合併前 gate） | e2e |

## dev-workflow

### Requirement: E2E 測試的等待上限須涵蓋實際負載（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文（`tests/e2e/i18n/metadata.spec.ts`，`test.setTimeout(240_000)`） | 多頁 metadata test 在整組 i18n project 執行下通過 | coordinator 以 `--project=i18n` 整組連跑兩次皆全過，記錄該 test 秒數 | E2E 驗收（合併前 gate） | e2e |
| 首頁有 CTA 並能導向 /tour（既有，不改） | 首頁 CTA 導向 /tour 在 WebKit 分片執行下通過 | 不變；`specs/tour.spec.ts` 新增 test 後重新確認該 test 仍在 webkit／mobile-safari 的 `--shard=3/3`（分片可能移動，gate 依 `--list` 實況記錄） | regression guard／E2E 驗收（合併前 gate） | e2e |
| （指令驗收）`expectedUserHeaders()` 原文檢查 | session 請求只對 ECONNRESET 重試 | `tests/e2e/helpers/user-data.ts` 不在本 change diff 內 | regression guard | integration |

## 指令驗收（tasks 記錄，非測試檔）

| 項目 | 對應 Scenario | 方法 |
|---|---|---|
| 五頁仍為靜態 | 加上頁面標題後五頁仍為靜態 | 清 `.next` 後雙鎖 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball build`，路由表五個 matchmaker 路由皆 ●、預產路徑含兩語系；ƒ 清單與主 spec「頁面維持靜態產出」相同 |
| 375px 以上不變 | 375px 以上的版面不變 | `git diff main -- nextjs-pickball/components/tour` 以腳本逐行比對 className：刪除 token 數為 0、新增 token 全部以 `max-[375px]:` 開頭 |
| preview 矩陣 | 五頁 generateMetadata 依語系回傳標題、瀏覽器中的對戰分配頁面標題 | coordinator 於最終 HEAD 以 OpenNext preview（workerd）請求五頁兩語系：皆 200、`<title>` 為定稿值；`/tour`、`/en/tour` 200 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)——本專案以繁體中文描述句為 it 名稱（與 spec「驗收」逐字一致）
