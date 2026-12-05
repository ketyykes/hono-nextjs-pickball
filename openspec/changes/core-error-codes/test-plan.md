# Test Plan: core-error-codes

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest／Playwright 的 it／test 名稱（繁體中文，與 delta spec 的「驗收」一致）。
> **E2E 只寫、只做 `playwright test --list` 載入檢查，不執行**；執行集中在合併前由 coordinator 跑的全瀏覽器 gate，標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
> 真紅燈只來自單元測試。若某列在實作前執行就綠燈，誠實改標 regression guard，不得改斷言偽造紅燈。

單檔指令（`--run` 前不可加 `--`）：
- 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`
- 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/<檔>`（沙箱噴 `listen EPERM 127.0.0.1` 時放行重跑）
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`

## pickball-core

### Requirement: 核心錯誤帶穩定錯誤碼

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 核心錯誤碼目錄為 28 個不重複的點分隔錯誤碼 | 錯誤碼目錄為點分隔且不重複 | `CORE_ERROR_CODES` 長度 28、`new Set` 大小 28、每個符合 `/^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*$/`、領域集合恰為 `{round, score, swap, transfer}`，且與 design 盤點表的 28 個值完全相等（排序後比對）→ 實作前匯入失敗即紅 | golden path：後面所有測試與翻譯 key 都以此目錄為準 | unit |
| 回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變 | 回合、比分與換人的每條失敗路徑都帶錯誤碼且訊息不變 | 表格驅動 23 列（每列：觸發方式 → 期望 `code`、`errorCode`、`message` 字面量）。例：`createRound({ players: [] … })` → `code` 為 `ROUND_FAILURE_CODE.EMPTY_ROSTER`、`errorCode` 為 `round.emptyRoster`、`message` 為「目前名單尚無任何參賽者，請先新增參賽者後再產生本輪對戰。」；`resetIncompleteMatches` 的損壞資料路徑 → `round.invalidCourtCount`；`submitScore` 空白比分 → `score.emptyField`；`swapMatchPlayer` 不存在的場次 → `swap.matchNotFound` → 實作前 `errorCode` 為 `undefined` 即紅 | golden path：D5 的核心承諾；同時鎖住訊息逐字不變 | unit |
| 人數不足的錯誤帶對戰方式與所需人數參數 | 人數不足的錯誤帶對戰方式與所需人數 | 單打 1 位可出場 → `errorParams` 為 `{ format: "singles", required: 2 }`；雙打 3 位 → `{ format: "doubles", required: 4 }`；其他 22 條失敗路徑（21 個錯誤碼）的失敗結果沒有 `errorParams` 鍵 → 實作前紅 | edge case：唯一帶參數的回合錯誤，參數名稱決定 ICU 介面 | unit |
| 每則匯入匯出訊息都對應一個 transfer 錯誤碼 | 匯入匯出訊息都對應一個錯誤碼 | `Object.keys(TRANSFER_ERROR_CODE)` 排序後等於 `Object.keys(TRANSFER_MESSAGES)`；每個值都在 `CORE_ERROR_CODES` 且以 `transfer.` 開頭；`TRANSFER_MESSAGES` 的值與本 change 前逐字相同（固定字面量比對 5 則固定訊息與 `missingRosterCsvHeaders(["名稱","性別"])`）→ 實作前匯入失敗即紅 | golden path：L6 接線的前提 | unit |
| 缺少 CSV 標題欄的參數為以頓號連接的欄位名稱 | 匯入匯出訊息都對應一個錯誤碼 | `missingRosterCsvHeadersParams(["名稱", "性別"])` → `{ headers: "名稱、性別" }`；`missingRosterCsvHeadersParams(["名稱"])` → `{ headers: "名稱" }` → 實作前紅 | edge case：參數須能重組出核心原訊息 | unit |

## user-data-sync

### Requirement: 錯誤回應附帶核心錯誤碼

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 送出比分的格式錯誤回 400、場次不存在或已完成回 409，且皆不寫入（**既有 it，只改 `toEqual` 期望值一處**，見 design「既有測試檔變動清單」） | 送出比分的核心失敗回應帶錯誤碼 | 六個請求的 body 依序 `toEqual` `{ error: "INVALID_BODY", code: "score.emptyField" }`、`…"score.invalidNumber"`、`…"score.negativeScore"`、`…"score.tie"`、`{ error: "VERSION_CONFLICT", code: "score.matchNotFound" }`、`…"score.alreadyCompleted"`；狀態碼與快照斷言不變 → 實作前 body 沒有 `code` 即紅 | golden path：後端唯一轉送核心失敗的端點 | integration |
| 評分失敗時 409 回應帶 score.scoringFailed | 評分失敗的回應帶錯誤碼 | 名單只剩 `m1-a`、回合 `m1` 為單打 → 合法比分送出 → 409、body `toEqual` `{ error: "VERSION_CONFLICT", code: "score.scoringFailed" }`、資料快照不變 → 實作前紅 | edge case：核心 try/catch 防禦路徑也要帶碼 | integration |
| 版本不符與 schema 不符的錯誤回應不帶 code | 非核心造成的錯誤不帶錯誤碼 | `roundVersion` 不符 → 409、body 恰為 `{ error: "VERSION_CONFLICT" }`（`"code" in body` 為 false）；`roundVersion: 0` → 400、body 恰為 `{ error: "INVALID_BODY" }` → 實作前即綠：**regression guard**（防止實作時把 `code` 一律帶上） | regression guard：界定 `code` 只屬核心失敗 | integration |

## round-lifecycle

### Requirement: 回合操作的失敗訊息依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下產生本輪與重排的失敗顯示英文訊息 | 英文語系下產生本輪與重排的失敗顯示英文 | `setTestLocale("en")`；替身 `useRoundStore` 的 `generateRound` 回傳 `createRound({ players: [] … })` 的結果、`resetIncompleteMatches` 回傳 `resetIncompleteMatches(null, [], …)` 的結果；經 `RoundControls`／`EmptyStage` 替身觸發 → `role="alert"` 文字依序等於 `en.errors.round.emptyRoster`、`en.errors.round.noRoundToReset`，不命中 `CJK_PATTERN` → 實作前顯示中文即紅 | golden path：本棒使用者可見的成果 | unit |
| 英文語系下送出比分與換人的失敗訊息為英文 | 英文語系下送出比分與換人的失敗訊息為英文 | `setTestLocale("en")`；替身 `submitScore` 回傳核心 `submitScore` 以空白比分產生的結果、`swapMatchPlayer` 回傳核心 `swapMatchPlayer` 以不存在場次產生的結果；`MatchStage` 替身把收到的 `submitError.message`、`swapError.message` 輸出到 `data-testid` 元素 → 文字依序等於 `en.errors.score.emptyField`、`en.errors.swap.matchNotFound` → 實作前紅 | golden path | unit |
| 中文語系下四種失敗訊息與核心 message 逐字相同 | 中文語系下的失敗訊息與核心 message 逐字相同 | 預設語系，替身同上 → 四則顯示文字各自 `toBe(result.message)` → 實作前即綠：**regression guard**（防止接線後中文改變） | regression guard：整批判準 1「中文零迴歸」 | unit |
| 沒有錯誤碼的失敗在英文語系仍顯示原訊息 | 沒有錯誤碼的失敗原樣顯示 message | `setTestLocale("en")`；替身 `generateRound` 回傳 `{ ok: false, code: "empty-roster", message: "雲端資料尚未載入完成，請稍後再試。" }` → `role="alert"` 文字恰為該字串 → 實作前即綠：**regression guard**（防止把 hooks 借用的 `code` 拿去查表） | regression guard：Context 1 的 hooks 借用代碼陷阱 | unit |
| 英文對戰頁送出空白比分顯示英文錯誤，中文對戰頁不變 | 英文對戰頁送出空白比分顯示英文錯誤 | 以 `addInitScript` 寫入本機名單（2 位）與回合（1 場單打未完成）→ `/en/matchmaker` 在 `[data-testid="court-<id>-score-entry"]` 內點 `button[type=submit]` → 該區 `role="alert"` 為「Enter scores for both teams, then try again.」；`/matchmaker` 同操作為「兩隊比分皆須填寫，請輸入完整比分後再試一次。」；選擇器不依賴按鈕文字 → **E2E 驗收（合併前 gate）** | 唯一能證明巢狀 provider 真的送到 client 的測試 | e2e |

## i18n

### Requirement: 錯誤訊息依錯誤碼取當前語系文案

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 有錯誤碼時回傳目前語系的文案 | 有錯誤碼時回傳目前語系的文案 | `createTranslator({ locale: "en", messages: en, namespace: "errors" })` → `describeError(t, { errorCode: "round.emptyRoster", message: <中文> })` 等於 `en.errors.round.emptyRoster` 且不含中日韓字元 → 實作前模組不存在即紅 | golden path | unit |
| 帶參數的錯誤碼以參數渲染且英文單複數正確 | 帶參數的錯誤碼以參數渲染且英文單複數正確 | `round.insufficientPlayers` 搭 `{ format: "singles", required: 2 }` → 含「a singles match」「at least 2 players」；搭 `{ format: "doubles", required: 4 }` → 含「a doubles match」「at least 4 players」→ 實作前紅 | edge case：ICU select＋plural | unit |
| 沒有錯誤碼時回傳 message | 沒有錯誤碼時回傳 message | `describeError(t, { message: "雲端資料尚未載入完成，請稍後再試。" })` → 恰為該字串 → 實作前紅（模組不存在） | edge case：hooks 自組失敗的退回路徑 | unit |
| 翻譯檔查不到錯誤碼時回傳 message | 翻譯檔查不到錯誤碼時回傳 message | `createTranslator({ locale: "en", messages: { errors: {} }, namespace: "errors", onError: () => {} })` → `describeError(t, { errorCode: "score.tie", message: "X" })` 為 `"X"`、不拋例外 → 實作前紅 | edge case：D5「查不到退回 message」 | unit |

### Requirement: 核心錯誤碼與 errors 翻譯一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每個核心錯誤碼在兩個翻譯檔都有 key 且沒有多餘的 key | 每個核心錯誤碼都有翻譯且沒有多餘的 key | 攤平 `zhTW.errors`、`en.errors` 的葉節點路徑（`round.emptyRoster` 形式）→ 兩者排序後皆等於排序後的 `CORE_ERROR_CODES` → 實作前 `errors` 不存在即紅 | golden path：錯誤碼＝key 的保證 | unit |
| 中文翻譯以參數渲染後與核心訊息逐字相同 | 中文翻譯以參數渲染後與核心訊息逐字相同 | 呼叫核心純函式產生 23 條路徑的失敗結果（`round.insufficientPlayers` 單打、雙打各一則，共 24 則）＋6 則 transfer 樣本（`{ errorCode: TRANSFER_ERROR_CODE[k], message: TRANSFER_MESSAGES[k] }`，CSV 缺欄一則帶 `missingRosterCsvHeadersParams(["名稱","性別"])`）；先斷言樣本 `errorCode` 集合等於 `CORE_ERROR_CODES`；再以 zh-TW 翻譯函式：每則 `t.has(errorCode)` 為真且 `describeError` 結果 `toBe(message)` → 實作前紅 | golden path：「中文值與核心逐字相同」的機械保證 | unit |
| 英文翻譯以參數渲染後不含中日韓字元 | 英文翻譯以參數渲染後不含中日韓字元 | 同上樣本（CSV 缺欄改 `{ headers: "Name" }`），en 翻譯函式：每則 `t.has` 為真、結果不命中 `CJK_PATTERN`、不等於 `message` → 實作前紅 | golden path：防止英文值漏翻或沿用中文 | unit |

### Requirement: client 元件只收到所需的 namespace（MODIFIED，以 L2 改寫後的文字為底）

前四列為 L2 封存後主 spec 既有的 Scenario 與既有測試，本棒不改檔，列出以滿足「每個 Scenario 都有測試」；本棒新增後兩列。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 只保留指定的 namespace，未列出的不會出現在結果／未指定任何 namespace 時回傳空物件（既有 `i18n/pick-messages.test.ts`，不改檔） | pickMessages 只保留指定的 namespace | 本棒不改 `pick-messages.ts` → 全程綠：**regression guard** | regression guard | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔（既有 `messages/messages.test.ts`，不改檔） | 登記表的 namespace 都存在 | `matchmaker` 追加 `errors` 後，`errors` 必須已是兩個翻譯檔的頂層 key（§4 先完成）→ 全程綠：**regression guard** | regression guard：防止先登記後補翻譯 | unit |
| 頁面 HTML 不含其他路由的翻譯文案（既有 `tests/e2e/i18n/routing.spec.ts`，不改檔） | 頁面 HTML 不含其他路由的翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案（L2 的 `tests/e2e/i18n/namespaces.spec.ts`，不改檔） | 首頁不含登入頁與同步提示的翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors | errors 只登記在對戰分配範圍 | `CLIENT_NAMESPACES.matchmaker` `toEqual(["sync", "errors"])`；走訪其餘範圍（`shell`、`login`、`scoreboard` 等）皆不含 `"errors"` → L2 合併後 `matchmaker` 為 `["sync"]`，實作前斷言失敗即紅 | golden path：巢狀 provider 整包取代，`errors` 漏列會讓對戰頁默默退回中文；多列則序列化進不需要的頁面 | unit |
| errors 翻譯只序列化進對戰分配區段的頁面 | errors 翻譯只進入對戰分配區段的頁面 | `request.get("/en")` 的 HTML 不含 `en.errors.score.emptyField`；`request.get("/en/matchmaker")` 的 HTML 含之 → **E2E 驗收（合併前 gate）** | 驗證 namespace 範圍而非只看單元替身 | e2e |

### Requirement: 寫死漢字的允許清單只減不增（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單的每一項都還涵蓋含漢字的原始碼（既有，不改檔） | 允許清單沒有過期項目 | 收窄後的 9 個核心項目各自仍涵蓋含漢字的檔案 → 全程綠：**regression guard** | regression guard | unit |
| 允許清單的路徑不重複且永久項目寫明理由（既有，不改檔） | 路徑不重複且永久項目寫明理由 | 9 個新項目 `path` 不重複、`reason` 非空、`removeIn` 為 `null` → 全程綠：**regression guard** | regression guard | unit |
| 原始碼中寫死的漢字都在允許清單內（既有，不改檔） | 本 change 已翻譯的檔案不在清單內 | 刪掉兩個核心目錄項目後（尚未加逐檔項目）此 it 轉紅、列出的檔案恰為 design 的 9 個檔；加入逐檔項目後轉綠 → 紅燈為**核對盤點用**，不另計 TDD 循環 | 確認盤點表沒有漏檔 | unit |
| 核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目 | 核心套件的項目為逐檔永久項目 | 篩出 `path` 以 `packages/pickball-core/src/` 開頭的項目：無一以 `/` 結尾、`removeIn` 皆 `null`、`path` 集合恰為 9 個檔；整份清單無 `removeIn === "core-error-codes"` → 實作前兩個目錄項目仍在即紅 | golden path：固定收窄結果，防止日後改回目錄項目 | unit |

---

## 指令驗收（tasks §8，非 RED）

| 檢查 | 預期 |
|---|---|
| `pnpm --dir <repo> -r exec tsc --noEmit` | exit 0 |
| `pnpm --dir <repo>/hono-pickball typecheck` | exit 0（含 `test/` 型別，Stop hook 查不到） |
| `pnpm --dir <repo>/packages/pickball-core typecheck` | exit 0（含 `test/` 型別） |
| `pnpm --dir <repo>/nextjs-pickball lint` | 0 errors，warning ≤ tasks 1.1 基線（L2 合併後重量） |
| `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；檔數＝tasks 1.1 基線（L2 合併後重量；L1 後參考值前端 151／1294、後端 28／238、核心 10／31）＋前端 5、後端 1、核心 3 |
| `rm -rf nextjs-pickball/.next && pnpm build`（雙鎖） | 前端路由表 `/[locale]/matchmaker`（含 data／history／players／stats）兩語系仍為 ●；後端 `wrangler deploy --dry-run` 成功 |
| `playwright test --list tests/e2e/i18n/core-errors.spec.ts` | 列出 2 條（`i18n` project） |
| `git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` | 既有測試檔只有 `hono-pickball/test/matchmaker-score.test.ts` 與 `nextjs-pickball/lib/matchmaker/round.test.ts`（各 1 處，見 design「既有測試檔變動清單」） |
| `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| `DO_NOT_TRACK=1 openspec validate core-error-codes --strict` | 通過 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致）
