# Test Plan: align-setup-slot-with-round

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，失敗原因須為行為不存在或行為差異（含「不是函式」的執行期 TypeError、骨架拒絕的 promise；不是語法或 tsc 型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。
> **regression guard**：加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外）。
> 每個 RED commit 都必須 `pnpm -r exec tsc --noEmit` exit 0（design D5）。

單檔指令（`--run` 前不可加 `--`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`

## match-stage

### Requirement: 尚未開打的計分板槽對齊該輪設定

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 尚未開打的槽再次進入時對齊該輪的目標分數與計分方式 | 未開打的槽對齊目標分數與計分方式 | 先寫入 `setup`、11、`sideOut`、雙打的槽；seed 為 15、`rally` → `ensureMatchSlot` 的回傳值與 `readMatchSlot` 皆為 `targetScore` 15、`scoringMode` `"rally"`、`serverNumber` 1、`isFirstServiceOfGame` false、`status` `"setup"`、比分 0-0 | **真紅燈**：現況原樣回傳舊槽 | unit |
| 對齊時保留先發球方、球員顯示資訊與場地編號 | 對齊時保留先發球方與球員顯示資訊 | 槽的 `firstServer` `"them"`、`courtNumber` 3、`teamPlayers` 為甲組內容；seed 的 `teamPlayers` 為乙組、`courtNumber` 1、目標分數不同 → 結果 `firstServer`、`servingTeam` 皆 `"them"`，`teamPlayers`、`courtNumber`、`mode`、`matchId` 等於原槽，`targetScore` 為 seed 的值；另以對戰方式改為單打的 seed 呼叫 `alignSetupSlot`，結果的 `mode` 仍為 `"doubles"` | **真紅燈**：`targetScore` 現況不變（`mode` 來源的斷言為 verify 第 1 輪補入，屬 regression guard） | unit |
| 該輪設定與槽相同時不重寫槽 | 設定相同時不重寫 | `setup` 槽與 seed 的兩項設定相同 → 回傳值 `toEqual` 原槽；`localStorage.setItem` 的 spy 在呼叫期間未被呼叫 | regression guard：現況即不寫入 | unit |
| alignSetupSlot 對已開打或設定相同的槽回傳 null | 不需對齊時 alignSetupSlot 回傳 null | `playing`＋設定不同、`finished`＋設定不同、`setup`＋設定相同 → 皆 `null` | **真紅燈**：函式尚不存在（`import * as` 後轉型呼叫，執行期 TypeError） | unit |
| 進過計分板但未開打的場次改了本輪設定後再進入採用新設定 | 進過計分板但未開打的場次改設定後再進入採用新設定 | 訪客：產生 11 分、發球得分的一輪 → 進第一場計分板 → 返回 → 改 15 分、落地得分 → 再進 → 設定列含「本輪落地 15 分制」、名稱行含「落地 15 分制」 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 場地區塊的計分板入口（MODIFIED）

既有 8 個 Scenario 與其測試不變；「已有進度時再次進入不覆蓋」（槽為 `playing`）在新規則下仍須為綠，作為「已開打的槽不變更」的驗收。

### Requirement: 計分板入口的 seed 帶入該輪計分方式（MODIFIED）

只改本文「已有條目時」一句（改為指向「場地區塊的計分板入口」與「尚未開打的計分板槽對齊該輪設定」）；既有 2 個 Scenario 與其測試不變，新規則的驗收見本 change ADDED 的「尚未開打的計分板槽對齊該輪設定」。

## round-lifecycle

### Requirement: 雲端模式進入計分板時對齊尚未開打的分槽

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 分槽建立成功時不再讀取並回報可導向 | 分槽建立成功時不再讀取 | `putRemoteSlot` 回 `ok` → 結果 `"ready"`；`putRemoteSlot` 1 次（version 0、資料為 seed）、`fetchRemoteSlot` 0 次 | **真紅燈**：骨架拒絕 | unit |
| 分槽已存在且尚未開打時以讀回的版本寫入對齊後的分槽 | 分槽已存在且尚未開打時寫入對齊後的分槽 | PUT① `conflict`；GET 回 version 3 的 `setup` 槽（11、`sideOut`、`firstServer` `"them"`）；seed 15、`rally`；PUT② `ok` → `fetchRemoteSlot` 1 次且以（userId、matchId）呼叫；第二次 `putRemoteSlot` 的 version 為 3，資料 `targetScore` 15、`scoringMode` `"rally"`、`firstServer` `"them"`；結果 `"ready"` | **真紅燈**（`fetchRemoteSlot` 呼叫參數的斷言為 verify 第 1 輪補入，屬 regression guard） | unit |
| 分槽已存在且已開打或設定相同時不寫入直接可導向 | 已開打或設定相同時不寫入 | PUT① `conflict`；GET 回 `playing` 槽（另一段：設定相同的 `setup` 槽）→ 兩段皆 `putRemoteSlot` 1 次、結果 `"ready"` | **真紅燈** | unit |
| 分槽已不存在時仍可導向由計分板頁說明失效 | 分槽已不存在時仍可導向 | PUT① `conflict`；GET 回 `{ data: null, version: 0 }` → `"ready"`、`putRemoteSlot` 1 次 | **真紅燈** | unit |
| 對齊寫入遇到版本衝突時仍可導向 | 對齊寫入遇到版本衝突 | PUT① `conflict`；GET 回需對齊的槽；PUT② `conflict` → `"ready"`、`putRemoteSlot` 2 次 | **真紅燈**（PUT 次數的斷言為 verify 第 1 輪補入，屬 regression guard） | unit |
| 任一步驟未授權時回報未授權，其他失敗回報失敗 | 未授權與其他失敗 | PUT① `unauthorized` → `"unauthorized"`；GET `unauthorized` → `"unauthorized"`；GET `failed` → `"failed"`；PUT② `failed` → `"failed"`；PUT① `rejected` → `"failed"` | **真紅燈** | unit |
| 對齊寫入未授權時回報未授權，讀回結果缺少內容時回報失敗 | 未授權與其他失敗 | PUT① `conflict`；GET 回需對齊的槽；PUT② `unauthorized` → `"unauthorized"`、`putRemoteSlot` 2 次；PUT① `conflict`；GET 回 `{ kind: "ok", value: undefined }` → `"failed"`、`putRemoteSlot` 1 次 | regression guard：verify 第 1 輪補測，行為已實作，加入即綠 | unit |
| 雲端分槽已存在且尚未開打時對齊該輪設定後才導向 | 場地卡片對齊後才導向 | 已登入；`putRemoteSlot` 依序回 `conflict`、`ok`；`fetchRemoteSlot` 回 version 2、設定不同的 `setup` 槽；點該場的計分板入口 → `putRemoteSlot` 共 2 次、第二次 version 2；`remoteNavigate` 以 `/scoreboard?match=<id>` 被呼叫 1 次 | **真紅燈**：現況 409 後直接導向、只有 1 次 PUT | unit |
| 雲端對齊分槽失敗時不導向並提示 | 對齊失敗時不導向 | `putRemoteSlot` 回 `conflict`、`fetchRemoteSlot` 回 `failed` → 顯示「無法建立計分板，請稍後再試」；`remoteNavigate` 未被呼叫 | **真紅燈**：現況直接導向 | unit |
| 登入時進過計分板但未開打的場次改了本輪設定後再進入採用新設定 | 登入時改設定後再進入採用新設定 | 已登入：產生一輪 → 進第一場計分板 → 返回 → 改 15 分、落地得分並等同步完成 → 再進 → 設定列含「本輪落地 15 分制」；以 API 讀該分槽 `targetScore` 15、`scoringMode` `"rally"`、`status` `"setup"` | E2E 驗收（合併前 gate） | e2e |

### Requirement: 登入時回合與場次分槽以雲端為準（MODIFIED）

既有 17 個 Scenario 與其測試不變。

## 指令驗收

| 檢查 | 指令 | 預期 |
|---|---|---|
| MODIFIED 區塊只改一句 | tasks 1.2 的比對腳本（delta 的三個 MODIFIED 區塊對主 spec） | 每個區塊恰一行不同 |
| 後端與核心未改 | `git diff main --stat -- hono-pickball packages` | 無輸出 |
| 翻譯檔未改 | `git diff main --stat -- nextjs-pickball/messages` | 無輸出 |
| delta 驗收錨點 | 新增的 it／test 名稱以 `git grep -cF` 在對應測試檔各恰 1 次 | 皆為 1 |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 1.1 的總數 ＋6（`specs/` 1 個 × 5 個 project＋`user-data/` 1 個），檔數不變 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
