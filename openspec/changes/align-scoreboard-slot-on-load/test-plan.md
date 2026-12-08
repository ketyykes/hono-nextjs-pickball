# Test Plan: align-scoreboard-slot-on-load

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，失敗原因須為行為不存在或行為差異（含「不是函式」的執行期 TypeError、骨架造成的「回呼未被呼叫／請求數為 0」；不是語法或 tsc 型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。
> **regression guard**：加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外）。
> 每個 RED commit 都必須 `pnpm -r exec tsc --noEmit` exit 0（design D8）。
> 事件測試：happy-dom 下以 `Object.defineProperty(document, "visibilityState", …)` 設定可見性（比照 `hooks/useRecordingSession.test.tsx`），`storage` 事件以 `new StorageEvent("storage", { key })` 在 `window` 上 dispatch。

單檔指令（`--run` 前不可加 `--`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`

## match-stage

### Requirement: 依目前回合判定綁定槽是否需要對齊

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依目前回合對齊尚未開打的綁定槽 | 依目前回合對齊尚未開打的綁定槽 | `setup`、`matchId` `"m1"`、11、`sideOut`、雙打、`firstServer` `"them"` 的槽；含 `m1` 的回合為 15、`rally` → `alignSlotWithRound` 回傳 `targetScore` 15、`scoringMode` `"rally"`、`serverNumber` 1、`firstServer` `"them"`、`matchId` `"m1"`、`status` `"setup"`、比分 0-0 | **真紅燈**：函式尚不存在（`import * as` 後轉型呼叫，執行期 TypeError）；golden path | unit |
| 回合為空、槽未綁定、場次不在回合中、已開打或設定相同時不對齊 | 回合缺少該場或槽不需對齊時不對齊 | 回合 `null`／槽 `matchId` `null`／回合不含該場／`playing` 且設定不同／`setup` 且設定相同 → 五者皆 `null` | **真紅燈**（TypeError）；邊界 | unit |
| 對齊動作只在需要對齊時改變狀態，其餘動作交給計分板 reducer | 對齊動作不改變已開打的狀態 | `applySlotAction(playing, ALIGN)` 回傳值 `toBe` 輸入；`applySlotAction(setup 需對齊, ALIGN)` `toEqual` `alignSlotWithRound` 的結果；`applySlotAction(state, RALLY_WON)` `toEqual` `scoreboardReducer(state, RALLY_WON)` | **真紅燈**（TypeError）；競態防護的根基（已開打不被覆寫） | unit |

### Requirement: 尚未開打的計分板槽對齊該輪設定（MODIFIED）

只改本文最後一句（加入計分板頁為共用者、指向 `scoreboard` 的重讀時機）；既有 5 個 Scenario 與其測試不變，新規則的驗收見本 change 的 ADDED。

## scoreboard

### Requirement: 綁定場次的計分板頁重讀本輪設定的時機

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 頁面重新可見或取得焦點時通知重讀，隱藏或取消訂閱後不通知 | 頁面重新可見或取得焦點時通知重讀 | `watchLocalRound: false` 訂閱；`visible` 時 `visibilitychange` → 1；`hidden` 時 `visibilitychange` → 仍 1；`focus` → 2；呼叫取消函式後 `focus` → 仍 2 | **真紅燈**：骨架不加監聽，回呼 0 次 | unit |
| 只在監看本機回合時回應回合 key 的 storage 事件 | 只有監看本機回合時回應 storage 事件 | `watchLocalRound: true`：key `matchmaker:round:v1` → 1、key `scoreboard:matches:v1` → 仍 1；`watchLocalRound: false`：兩個 key 皆 0 | **真紅燈**：骨架回呼 0 次；「雲端不回應 storage」的根基 | unit |
| 本機綁定場次在頁面重新可見、取得焦點或其他分頁改了回合時對齊 | 本機綁定場次在切回頁面或其他分頁改設定時重讀 | 訪客；`m1` 槽 `setup`、11、`sideOut`，回合同設定；mount 後：回合改 15＋`visibilitychange`（visible）→ state 與槽 15；改 `rally`＋`focus` → 15、`rally`；改 21＋`storage`（回合 key）→ 21、`rally`；`status` 皆 `setup` | **真紅燈**：現況 mount 後不再讀回合 | unit |

### Requirement: 本機綁定場次的計分板頁對齊本輪設定

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 本機綁定場次載入時依本機回合對齊尚未開打的槽並寫回分槽 | 本機綁定場次載入時對齊並寫回分槽 | 訪客；`m1` 槽 `setup`、11、`sideOut`、`firstServer` `"them"`；回合含 `m1`、15、`rally` → mount 後 `bindingStatus` `bound`；state 與 `readMatchSlot("m1")` 皆 15、`rally`、`serverNumber` 1、`firstServer` `"them"`、`setup` | **真紅燈**：現況原樣顯示舊槽；golden path | unit |
| 已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽 | 已開打、場次失效或獨立計分板時不受本輪設定影響 | 回合含 `m1`、`m2`，15、`rally`；`m1` 槽 `playing` 3-1、11；無 `m2` 槽；`scoreboard:current:v1` 為 11 的 `setup` → 三種 mount 各 dispatch `visibilitychange`、`focus`、回合 key 的 `storage` 後：`m1` state 與槽維持 11、3-1；`m2` 為 `missing` 且 `readMatchSlot("m2")` 為 `null`；獨立計分板 state 與 `scoreboard:current:v1` 維持 11 | regression guard：現況即不讀回合，加入即綠 | unit |
| 本機對齊前重讀分槽，分槽已開打或已移除時不對齊也不寫回 | 本機對齊前分槽已在其他分頁開打或移除時不對齊 | 訪客；`m1` 槽 `setup`、11、`sideOut`，回合同設定；mount 後（`bound`、`setup`）不發 `storage` 事件直接把槽改為 `playing` 3-1、11，回合改 15＋`visibilitychange`（visible）→ state 仍 11、`sideOut`、`setup`，槽仍 `playing` 3-1、11；移除 `m1` 槽、回合改 `rally`＋`focus` → state 仍 11、`sideOut`、`setup`，`scoreboard:matches:v1` 不含 `m1` | **真紅燈**（verify 第 1 輪 S1）：現況只看記憶體狀態，會對齊為 15 並把槽寫回 `setup` | unit |
| 直接輸入網址開啟未開打的場次時採用本輪目前的設定 | 直接輸入網址開啟未開打的場次時採用本輪設定 | 訪客：產生 11、發球得分的一輪 → 進第一場計分板（確認「本輪 11 分制」）→ 返回 → 改 15、落地得分 → `page.goto` 該場 `/scoreboard?match=<id>` → 設定列「本輪落地 15 分制」、名稱行含「落地 15 分制」；`scoreboard:matches:v1` 該場 15、`rally`、`setup` | E2E 驗收（合併前 gate） | e2e |
| 計分板頁重新可見時採用另一處改過的本輪設定 | 計分板頁重新可見時採用改過的本輪設定 | 訪客開著某場 `setup` 計分板（本輪 11）→ `page.evaluate` 改寫 `matchmaker:round:v1` 為 15、`rally` → 仍為「本輪 11 分制」→ `page.evaluate` dispatch `visibilitychange` → 「本輪落地 15 分制」 | E2E 驗收（合併前 gate） | e2e |
| 同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用 | 同一瀏覽器另一分頁改了本輪設定時即時採用 | 分頁 A 開著 `setup` 計分板（本輪 11）；同一 context 分頁 B 開對戰頁改 15、落地得分；分頁 A 不操作 → 「本輪落地 15 分制」 | E2E 驗收（合併前 gate） | e2e |
| 已開打的場次在計分板頁重讀本輪設定後仍維持原設定與比分 | 已開打的場次重讀後仍維持原設定與比分 | 訪客開著某場計分板（本輪 11）得 1 分 → `page.evaluate` 改回合為 15、`rally` → dispatch `visibilitychange` → 再得 1 分 → 「我方目前 2 分」、「本輪 11 分制」可見、「本輪落地 15 分制」數量 0；槽 11、`sideOut` | E2E 驗收（合併前 gate）；第二次得分確保事件已被處理後才斷言，不用固定等待 | e2e |

### Requirement: 雲端綁定場次的計分板頁對齊本輪設定

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雲端回合讀取同一時間只有一個在途請求 | 雲端回合讀取同一時間只有一個在途請求 | `fetchRemoteRound` 替身（`vi.mock("@/lib/sync/round-api", …)`）回延遲完成的 promise；`read()` ×2 → 呼叫 1 次、參數 `"user-a"`；完成後 `read()` → 2 次 | **真紅燈**：骨架 `read` 不發請求（0 次）；「focus 與 visibilitychange 同時觸發只送一次」 | unit |
| 雲端回合讀取成功才交出回合，失敗不交出，未授權時通知 | 雲端回合讀取成功才交出回合 | 六種回應依序：`ok`＋回合 → `onRound(回合)` 1 次；`ok`＋`data: null`、`ok`＋`value: undefined`、`failed`、`rejected` → 無呼叫；`unauthorized` → `onUnauthorized` 1 次 | **真紅燈**：骨架不呼叫任何處理函式 | unit |
| 釋放後才到達的雲端回合讀取結果被忽略 | 釋放後才到達的讀取結果被忽略 | `read()` → 請求 1 次 → `dispose()` → 以成功回應完成 → `onRound` 0 次；之後 `read()` → 請求仍 1 次 | **真紅燈**：骨架請求 0 次（斷言釋放前已發出 1 次）；帳號世代 | unit |
| 對齊動作只在分槽改變時以目前 version 寫入 | 分槽 store 只在對齊改變狀態時寫入 | 載入 version 4 的 `m1`（`setup`、11、`sideOut`）→ dispatch 對齊（15、`rally` 回合）→ PUT 1 次、`version` 4、資料 15、`rally`；PUT 回 version 5 → `synced`；再 dispatch 同一對齊 → PUT 仍 1 次 | **真紅燈**：現況未知 action 被標 dirty，PUT 的資料仍為 11（RED 以 `as unknown as Action` 轉型，design D8） | unit |
| 雲端綁定場次載入後讀取雲端回合並以目前版本寫入對齊後的分槽，且不讀寫本機回合與分槽 | 雲端綁定場次載入後對齊並以目前版本寫入 | 已登入（mock `useSession`）；fetch 依路徑：分槽 GET → version 4 `setup` 11 `sideOut`；回合 GET → 含 `m1` 的 15 `rally`；分槽 PUT → version 5；本機預置 `m1` 舊槽與舊回合 → 分槽 PUT 1 次、`version` 4、資料 15 `rally`；state 15 `rally`、`synced`；回合 GET 帶 `X-Expected-User-Id` `u1`；dispatch 回合 key 的 `storage` 後回合 GET 次數不變；本機兩個 key 的字串與預置相同 | **真紅燈**：現況不發回合 GET、不 PUT | unit |
| 雲端回合讀取在途時開打則不覆寫已開打的分槽，之後也不再讀取回合 | 讀取回合期間開打則不覆寫 | 回合 GET 延遲；分槽 `setup` 11 → `bound` 後 dispatch `RALLY_WON` → 回合 GET 以 15 `rally` 完成 → dispatch `focus` → state `playing`、11、1-0；所有分槽 PUT 資料皆 11、`playing`；回合 GET 共 1 次 | **真紅燈**：現況回合 GET 為 0 次（斷言「載入時發出 1 次」）；競態 | unit |
| 雲端回合讀取失敗時計分板照常可用且不改變同步狀態 | 雲端回合讀取失敗時計分板照常可用 | 分槽 GET 成功（`setup`）、回合 GET 回 500 → 等回合 GET 被發出 1 次後 `syncStatus` 仍 `synced`；dispatch `RALLY_WON` → 分槽 PUT 送出、最後 `synced` | **真紅燈**：現況回合 GET 為 0 次；離線不阻塞 | unit |
| regression guard：雲端綁定場次的回合 GET 回 401 時呼叫 session.refresh | 雲端回合讀取成功才交出回合（`unauthorized` 的 hook 接線） | 已登入（mock `useSession`，`refresh` 為 spy）；分槽 GET 成功（`setup`）、回合 GET 回 401 → `refresh` 被呼叫 1 次；分槽未被 PUT、state 維持 11 | regression guard（verify 第 1 輪 S6）：讀取器層級已測，補 hook 接線；加入即綠 | unit |
| regression guard：換帳號後前一帳號在途的雲端回合讀取不套用 | 釋放後才到達的讀取結果被忽略（帳號世代的 hook 接線） | 以 `user-a` 載入 `m1`（`setup`、11），`user-a` 的回合 GET 延遲；改為 `user-b` 重新 render（新世代載入 `setup` 11 的分槽）→ 以 15 `rally` 完成 `user-a` 的回合 GET → state 仍 11、`sideOut`；沒有帶 15 的分槽 PUT | regression guard（verify 第 1 輪 S6）：讀取器以世代 `dispose`，行為已存在；加入即綠 | unit |
| 登入時直接輸入網址開啟未開打的場次採用雲端本輪設定並寫回分槽 | 登入時直接輸入網址開啟未開打的場次採用雲端本輪設定 | 已登入：產生一輪 → 進第一場計分板 → 返回 → 改 15、落地得分並等回合 PUT 與 synced → `page.goto` 該場 → 等非 0 version 的分槽 PUT 成功 → 「本輪落地 15 分制」；API 讀分槽 15、`rally`、`setup`；本機 `scoreboard:matches:v1` 為 `null` | E2E 驗收（合併前 gate） | e2e |
| 登入時已開著的計分板頁重新可見後採用雲端本輪設定 | 登入時已開著的計分板頁重新可見後採用新設定 | 已登入：產生一輪；同一 context 第二分頁經場地卡進入第一場計分板並停留（「本輪 11 分制」）→ 第一分頁改 15、落地得分並等同步 → 第二分頁 dispatch `visibilitychange` → 「本輪落地 15 分制」、`synced` | E2E 驗收（合併前 gate） | e2e |

### Requirement: 對戰場次綁定與失效處理（MODIFIED）

只改「綁定的建立」一段與其後的理由一段（回合讀取的唯一例外與相依界線）；既有 8 個 Scenario 與其測試不變。

### Requirement: 登入時獨立計分板以雲端為準（MODIFIED）

只改本機實作的一句（接受對齊動作）並在雲端分槽的差異清單加一條（對齊寫入是「載入後不立即寫回」的例外）；既有 Scenario 與其測試不變（「雲端分槽載入後為 bound 並以目前 version 儲存」的「載入後沒有立即寫回」在該 hook 單獨測試時仍成立：分槽 store 本身不讀回合）。

### Requirement: 綁定場次的隊伍標示（MODIFIED）

只改相依界線半句（verify 第 1 輪 W1）；既有 4 個 Scenario 與其測試不變。

## 指令驗收

| 檢查 | 指令 | 預期 |
|---|---|---|
| MODIFIED 區塊只改預期行 | tasks 1.2 的比對腳本（delta 的四個 MODIFIED 區塊對主 spec） | `match-stage`「尚未開打的計分板槽對齊該輪設定」1 行不同；`scoreboard`「對戰場次綁定與失效處理」2 行不同；「登入時獨立計分板以雲端為準」1 行不同＋1 行新增；「綁定場次的隊伍標示」1 行不同 |
| 後端與核心未改 | `git diff main --stat -- hono-pickball packages` | 無輸出 |
| 翻譯檔與計分板元件未改 | `git diff main --stat -- nextjs-pickball/messages nextjs-pickball/components/scoreboard nextjs-pickball/lib/scoreboard` | 無輸出 |
| 未新增 hook 檔 | `git diff main --stat --diff-filter=A -- nextjs-pickball/hooks` | 無輸出 |
| 計分板端不 import 回合 | `git grep -nE "from ['\"].*(round-storage|round-api|slot-round-recheck)" -- nextjs-pickball/components/scoreboard nextjs-pickball/lib/scoreboard` | 無輸出 |
| delta 驗收錨點 | 新增的 it／test 名稱以 `git grep -cF` 在對應測試檔各恰 1 次 | 皆為 1 |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 1.1 的總數 ＋22（`specs/` 4 個 × 5 個 project＋`user-data/` 2 個），檔數不變 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
