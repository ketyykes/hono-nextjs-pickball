# Test Plan: post-i18n-cleanup

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。本 change **只改既有測試、不新增 it／test**，所有名稱皆為既有名稱，一律不改。
> **本 change 沒有真紅燈**（design「Decision D11」）：標 **regression guard** 的列加入即綠，照實寫；標 **E2E 驗收（合併前 gate）** 的列實作期間不執行。**不得以改斷言、暫時改實作再改回等 mutation 方式偽造紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外），E2E 由 coordinator 在合併前全瀏覽器 gate 一次執行。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
- 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/matchmaker-score.test.ts`

## i18n

### Requirement: 允許清單的最終狀態（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單的路徑不重複且永久項目寫明理由（既有 `nextjs-pickball/i18n/hardcodedHan.test.ts`；刪 `VALID_REMOVE_IN`，改為逐項斷言 `removeIn` 為 `null`） | 允許清單不再列舉待移除的 change id | 對 `HARDCODED_HAN_ALLOWLIST` 每一項 `expect(item.removeIn, <path> 應為永久項目).toBeNull()`；`path` 不重複、`reason` 非空照舊 → 現況 28 項皆 `null`，加入即綠 | **regression guard**：守住型別收窄後的執行期狀態 | unit |
| 允許清單只剩永久項目且與最終清單完全相同（既有 `nextjs-pickball/i18n/hardcoded-han-final.test.ts`，不改檔） | 允許清單只剩永久項目 | 不變 | **regression guard** | unit |
| 核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目（既有 `hardcoded-han-core.test.ts`，第 32 行改為 `removeIn !== null`） | 允許清單不再列舉待移除的 change id（連動；主 spec「核心套件的項目為逐檔永久項目」） | 全清單 `removeIn !== null` 的項目為空 → 改寫前後皆綠 | **regression guard**：型別收窄後原 `=== "core-error-codes"` 為 TS2367 | unit |
| 允許清單沒有待 i18n-guide-tour 移除的項目（既有 `hardcoded-han-guide.test.ts`，第 53 行） | 同上（主 spec「指南的中文資料模組為逐檔永久允許項目」） | 全清單 `removeIn !== null` 的項目路徑為空 → 改寫前後皆綠 | **regression guard** | unit |
| 對戰分配區段沒有待本棒移除的允許項目且 CSV 中文詞彙為永久逐檔項目（既有 `hardcoded-han-matchmaker-data.test.ts`，第 27 行） | 同上（主 spec「對戰分配區段的允許項目只剩永久逐檔項目」） | 全清單 `removeIn !== null` 的項目為空；其餘斷言不變 → 改寫前後皆綠 | **regression guard** | unit |
| 測驗範圍只剩中文題庫一個永久允許項目（既有 `hardcoded-han-quiz.test.ts`，第 40 行） | 同上 | 全清單 `removeIn !== null` 的項目路徑為空 → 改寫前後皆綠 | **regression guard** | unit |
| 計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目（既有 `hardcoded-han-scoreboard.test.ts`，第 35 行） | 同上 | 全清單 `removeIn !== null` 的項目為空 → 改寫前後皆綠 | **regression guard** | unit |
| 原始碼中寫死的漢字都在允許清單內／允許清單的每一項都還涵蓋含漢字的原始碼（既有 `hardcodedHan.test.ts`，不改這兩個 it） | 允許清單只剩永久項目（`labels.ts` 刪常數後仍含漢字，不得變過期） | 不變 | **regression guard**：確認刪 4 個常數不讓 `labels.ts` 項目過期 | unit |

指令驗收（記入 tasks 紀錄）：

| 檢查 | 指令 | 期望 |
|---|---|---|
| change id 已清除 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n -e I18nChangeId -e VALID_REMOVE_IN -e 'removeIn === "' -- nextjs-pickball` | 無輸出 |
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit` | exit 0 |

### Requirement: 寫死漢字的允許清單只減不增（MODIFIED，verify 第 1 輪 W1 補）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 允許清單的路徑不重複且永久項目寫明理由（既有 `hardcodedHan.test.ts`，即上表第一列的同一個 it） | 路徑不重複且永久項目寫明理由（THEN 改為 `removeIn` 為 `null`） | 同上表第一列 | **regression guard**（同上表，不另改測試） | unit |
| 允許清單沒有過期項目、本 change 已翻譯的檔案不在清單內、核心套件的項目為逐檔永久項目（既有 it，不改） | 其餘 Scenario 原文照抄 | 不變 | **regression guard** | unit |

### Requirement: 英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤（ADDED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文首頁可見文字不含中日韓字元且沒有缺漏翻譯（既有 `nextjs-pickball/tests/e2e/i18n/guide.spec.ts`；斷言改為全部錯誤） | 英文首頁捲到頁尾時 console 沒有錯誤 | `collectBrowserErrors(page)` 收集的訊息（console `error` 與 `pageerror`）`toEqual([])`；既有中日韓與 key 路徑斷言不變 | E2E 驗收（合併前 gate）：L7 的缺 key 警告只有這種檢查抓得到 | e2e |
| 英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯（既有 `nextjs-pickball/tests/e2e/i18n/tour.spec.ts`；同上） | 英文互動體驗逐一捲過六個 stage 時 console 沒有錯誤 | 同上 | E2E 驗收（合併前 gate） | e2e |

## 無 delta 的整理項（design D1、D2、D4、D8、D9、D10）

這些項目不改行為與 spec，沒有 Requirement；列出驗收方式供 apply 對照。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 計算後任一參與球員版本變動時整批守衛使 batch 不寫入任何資料（既有 `hono-pickball/test/matchmaker-score.test.ts:254` 後） | 主 spec `user-data-sync`「錯誤回應附帶核心錯誤碼」：整批守衛 SHALL NOT 帶 `code` | 每輪迴圈 `expect(result).not.toHaveProperty("code")` → 實作已省略，加入即綠 | **regression guard**（D8） | integration |
| 計算後參與球員被刪除時整批守衛使 batch 不寫入任何資料（`:287` 後） | 同上 | 同上 | **regression guard** | integration |
| 計算後回合被刪除時整批守衛使 batch 不寫入任何資料（`:312` 後） | 同上 | 同上 | **regression guard** | integration |
| 計算後回合版本變動時整批守衛使 batch 不寫入任何資料（`:342` 後） | 同上 | 同上 | **regression guard** | integration |
| 歷史主鍵衝突時整批回滾並回報衝突（第二道防線）（`:364` 後） | 同上（主鍵衝突非核心造成） | 同上 | **regression guard** | integration |
| 名單缺少參賽者或回合不存在時回 409 且不寫入（`:535` 後） | 同上（回合不存在） | `await noRound.json()` `toEqual({ error: "VERSION_CONFLICT" })` → 加入即綠 | **regression guard** | integration |
| `nextjs-pickball/i18n/core-error-messages.test.ts` 全部 it（`toSample` 帶索引，it 不變） | —（D9，測試輔助訊息） | 該檔照常全綠；`toSample` 拋錯訊息含 `第 <index> 則` | 不適用 TDD：測試內輔助函式 | unit |
| `nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`、`TeamPanel.en.test.tsx`、`TeamPanel.contract.test.ts` 全部 it（不改檔） | —（D1） | 加 directive 後照常綠 | **regression guard** | unit |
| 匯入 `labels.ts` 的既有測試（`CourtCard.test.tsx`、`PlayerStatsTable.test.tsx`、`RoundControls.test.tsx`、`RoundTimerBanner.test.tsx`、`export-scene.test.ts`、`csv-vocabulary.test.ts`，不改檔） | —（D2） | 刪 4 個零使用者常數、改註解後照常綠 | **regression guard** | unit |
| `nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts` 全部 test（只改註解，名稱不變） | —（D4） | 只做 `--list`，數量不變 | 不適用 TDD：只改註解 | e2e |

D2、D10 的指令驗收（記入 tasks 紀錄）：

| 檢查 | 指令 | 期望 |
|---|---|---|
| 4 個常數零引用 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball grep -n -w -e TEAM_LABELS_BY_KEY -e SWAP_PLAYER_LABEL -e SWAP_PLAYER_NO_CANDIDATE_LABEL -e ROUND_TIMER_OFF_LABEL -- nextjs-pickball packages hono-pickball openspec/specs` | 無輸出 |
| 核心型別（含 `test/`） | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core typecheck` | exit 0 |
| 文件 | `grep -c "兩個 page 都是 client component" /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/CLAUDE.md` | 0 |
