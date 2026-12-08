# Test Plan: add-round-scoring-mode

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，失敗原因須為行為不存在或行為差異（含「函式不存在」的執行期 TypeError；不是語法或 tsc 型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。
> **regression guard**：加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外）。
> 每個 RED commit 都必須 `pnpm -r exec tsc --noEmit` exit 0（design D8）：尚不存在的欄位、函式與 props 以未標型別的物件、展開運算或 `import * as` 取用。

單檔指令（`--run` 前不可加 `--`）：
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
- 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/matchmaker-round.test.ts`

## round-lifecycle

### Requirement: 計分方式為每輪設定

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| scoringMode 僅接受 sideOut 與 rally | 計分方式僅接受兩個值 | `RoundSchema.safeParse` 對 `"sideOut"`、`"rally"` 成功；對 `"freeze"`、`1` 失敗 | **真紅燈**：現況未知欄位被剝除、`"freeze"` 也通過 | unit |
| 計分方式選項與 scoreboard 的 ScoringModeSchema 值域一致 | 選項與計分板值域一致 | `new Set(ROUND_SCORING_MODE_OPTIONS)` 等於 `new Set(ScoringModeSchema.options)` | regression guard：常數於 2.2 加入後才寫，加入即綠；防日後值域漂移 | unit |
| 產生本輪時決定計分方式，未指定時採發球得分制 | 產生本輪時決定計分方式 | `createRound` 帶 `scoringMode: "rally"`（以展開物件傳入）→ `round` `toMatchObject({ scoringMode: "rally" })`；不帶 → `"sideOut"` | **真紅燈**：現況回合沒有這個欄位 | unit |
| 重排未完成場次與臨時換人時保留計分方式 | 重排與換人保留計分方式 | 落地得分制回合經 `resetIncompleteMatches`、`swapMatchPlayer` → 結果回合 `scoringMode` 皆為 `"rally"` | regression guard：兩者以 `...round` 沿用 | unit |

### Requirement: 開始計分後鎖定本輪計分方式

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 所有場次皆為 pending 時可改計分方式，已有場次離開 pending 時拒絕 | 尚未開始計分時可改計分方式，已開始後拒絕 | 全 `pending` → `ok: true`、`round.scoringMode` 為 `"rally"`、其餘欄位 `toStrictEqual` 原值、原回合未變；有 `completed` → `ok: false`、`code: "scoring-started"` | **真紅燈**：`setScoringMode` 尚不存在 | unit |
| setScoringMode 的失敗結果不帶 errorCode | 失敗結果不帶錯誤碼 | 有 `scoring` 場次 → `message` 為非空字串；`Object.keys(result)` 不含 `errorCode`、`errorParams` | **真紅燈**：同上 | unit |

### Requirement: 回合計分方式欄位的向後相容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 缺少 scoringMode 的回合資料補為 sideOut | 舊回合資料補為發球得分制 | 不含該欄位的合法回合 → `safeParse` 成功且 `data` `toMatchObject({ scoringMode: "sideOut" })` | **真紅燈**：現況輸出沒有這個欄位 | unit |
| 不含 scoringMode 的舊備份可被還原且回合為發球得分制 | 舊備份可還原 | 回合不含該欄位的備份 JSON → `parseBackup` 成功、回合 `toMatchObject({ scoringMode: "sideOut" })` | **真紅燈**：同上 | unit |
| PUT 落地得分制的回合後 GET 取回 scoringMode 為 rally | 雲端保存落地得分制的回合 | PUT `scoringMode: "rally"` 的回合後 GET → `data.scoringMode` 為 `"rally"` | regression guard：後端產品程式碼不改，核心完成後加入即綠 | integration |
| PUT 不含 scoringMode 的回合仍被接受並補為 sideOut | 雲端接受不含計分方式的舊版請求 | PUT 去掉該欄位的回合 → 200，回應的回合 `scoringMode` 為 `"sideOut"` | regression guard：同上 | integration |

### Requirement: 回合 store 的計分方式入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| setScoringMode 成功時更新回合，沒有回合時回傳 noActiveRound | 本機 store 更改計分方式 | 有全 `pending` 回合 → 呼叫後 `round.scoringMode` 為 `"rally"`、`matchmaker:round:v1` 內亦同；無回合 → `ok: false`、`messageKey: "noActiveRound"`、無 `message` 欄位 | **真紅燈**：store 尚無此方法 | unit |
| 產生本輪時帶入設定的計分方式 | 產生本輪時帶入計分方式 | `generateRound` 輸入含 `scoringMode: "rally"` → 回合 `scoringMode` 為 `"rally"` | regression guard：`generateRound` 以 `...input` 交給 `createRound`，核心完成後即綠 | unit |
| 雲端回合 store 的 setScoringMode 更新回合並寫入雲端 | 雲端 store 更改計分方式 | 已同步、全 `pending` → 呼叫後 `round.scoringMode` 為 `"rally"`，回合 PUT 的 body `data.scoringMode` 為 `"rally"` | **真紅燈**：store 尚無此方法 | unit |
| 已有場次完成時 setScoringMode 失敗且回合不變 | 本機 store 在已開始計分時拒絕更改 | 產生一輪並完成一場 → `ok: false`、`code: "scoring-started"`、`round` 參考不變、`scoringMode` 與 `matchmaker:round:v1` 內皆為 `"sideOut"` | regression guard（verify 補入，加入即綠）：store 委派核心 `setScoringMode`，行為已存在 | unit |
| 雲端資料尚未就緒時 setScoringMode 回傳 cloudNotReady 且不送出 PUT | 雲端資料尚未就緒時拒絕更改 | 已同步後回合 PUT 回 409、重載 GET 掛住（衝突重載中，回合非 null）→ `ok: false`、`code: "scoring-started"`、`messageKey: "cloudNotReady"`、無 `message` 欄位、`round` 參考不變且仍為 `"sideOut"`、回合 PUT 數與 fetch 呼叫數不變 | regression guard（verify 補入，加入即綠）：`notReady()` 分支與 `setTargetScore` 相同，行為已存在 | unit |

## match-stage

### Requirement: 計分方式選擇器

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 計分方式選項為發球得分與落地得分且預設選中發球得分 | 選項與預設值 | 無回合 → `radiogroup`「計分方式」內兩顆 `radio`，`aria-checked="true"` 者為「發球得分」 | **真紅燈**：現況沒有這個群組 | unit |
| 計分方式 radiogroup 支援方向鍵導覽與 roving tabindex | 計分方式方向鍵導覽與 roving tabindex | 右鍵 → `onSettingsChange` 收到 `scoringMode: "rally"`；再右鍵循環回 `"sideOut"`；僅選中項 `tabIndex` 為 0 | **真紅燈**：同上 | unit |

### Requirement: 計分方式選擇器的鎖定與變更委派

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 本輪已開始計分時計分方式選擇器 disabled 並顯示鎖定原因 | 本輪已開始計分時鎖定計分方式 | 落地得分制回合、一場 `completed` → 兩顆 `disabled`、選中「落地得分」、顯示「本輪已開始計分，計分方式不可更改。」 | **真紅燈** | unit |
| 回合存在但尚未開始計分時變更計分方式委派 setScoringMode | 尚未開始計分時變更委派回合 store | 全 `pending` 回合，點「落地得分」→ `setScoringMode` 以 `"rally"` 被呼叫一次、`onSettingsChange` 未被呼叫 | **真紅燈** | unit |
| 尚無回合時變更計分方式只更新本輪設定 | 尚無回合時只更新本輪設定 | 無回合，點「落地得分」→ `onSettingsChange` 收到 `scoringMode: "rally"`、`setScoringMode` 未被呼叫 | **真紅燈** | unit |
| 本輪開始計分後計分方式控制項停用並說明原因 | 開始計分後對戰頁鎖定計分方式 | 落地得分制回合，某場槽為 `playing` → 對戰頁兩顆選項 disabled、顯示鎖定原因 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 本輪設定的計分方式跟隨目前回合

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每輪設定預設計分方式為發球得分制 | 預設為發球得分制 | `createRoundSettings()` `toMatchObject({ scoringMode: "sideOut" })` | **真紅燈**：現況沒有這個欄位 | unit |
| 回合存在時計分方式取回合，沒有回合時取變更過的設定 | 回合存在時取回合 | draft `sideOut`＋回合 `rally` → `rally`；無回合＋draft `rally` → `rally` | **真紅燈**：同上 | unit |
| 產生本輪前選擇落地得分後新回合為落地得分制且重新整理後保留 | 選擇落地得分後產生的回合為落地得分制 | 對戰頁選「落地得分」→ 產生本輪 → reload → 選中「落地得分」、localStorage 回合 `scoringMode` 為 `"rally"` | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分板入口的 seed 帶入該輪計分方式

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| seed 帶入該輪的計分方式 | seed 帶入計分方式 | 落地得分制雙打回合 → seed `scoringMode` `"rally"`、`serverNumber` 1、`isFirstServiceOfGame` false；發球得分制 → `"sideOut"`、2、true | **真紅燈**：現況 seed 一律為預設值 | unit |
| 落地得分制的回合進入計分板後以落地得分制計分並回填比分 | 落地得分制的回合在計分板以落地得分制計分並回填 | 落地得分制 11 分制回合，進計分板按對方贏球 11 次 → 比賽結束 0：11；返回對戰頁該場已完成、比分 0：11 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分方式選擇器依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的計分方式選擇器與鎖定原因為英文 | 英文選擇器與鎖定原因 | 英文、已鎖定 → `radiogroup`「Scoring」、選項「Side-out」「Rally」、鎖定原因等於 `en.json` 的值且不含 CJK | **真紅燈** | unit |
| 英文對戰頁選擇 Rally 後進入計分板顯示 Round: rally to | 英文對戰頁選擇 Rally 後進入計分板 | `/en/matchmaker` 390 寬選「Rally」產生本輪 → 無水平捲動；進計分板 → 設定列含「Round: rally to 11」、頁面無 CJK | E2E 驗收（合併前 gate） | e2e |

## scoreboard

### Requirement: 綁定場次顯示該輪的計分方式

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 綁定落地得分制的場次時唯讀文字顯示本輪落地與目標分數 | 綁定落地得分制的唯讀文字 | `matchId: "m1"`、`scoringMode: "rally"`、15 → 含「本輪落地 15 分制」、無「計分方式」控制項 | **真紅燈**：現況顯示「本輪 15 分制」 | unit |
| 綁定發球得分制的場次時唯讀文字維持本輪與目標分數 | 綁定發球得分制的唯讀文字不變 | `scoringMode: "sideOut"` → 含「本輪 15 分制」、不含「落地」 | regression guard | unit |
| 英文綁定落地得分制的唯讀文字為 Round: rally to | 英文綁定落地得分制的唯讀文字 | 英文、綁定、落地得分制、15 → 含「Round: rally to 15」 | **真紅燈** | unit |
| 綁定落地得分制含球員姓名色塊時多 viewport 仍零捲動 | 綁定落地得分制多 viewport 零捲動 | 四種 viewport，落地得分制雙打槽含色塊 → 零捲動、四顆核心按鈕在 viewport 內、名稱行含「落地」 | E2E 驗收（合併前 gate） | e2e |

## MODIFIED Requirements（apply 1.2 與 verify 補入，沿用既有錨點、不新增測試）

只改主 spec 中會因本 change 過時的列舉與舊模組路徑（見 design Open Questions 3），Scenario 與驗收錨點逐字沿用主 spec，以下既有測試為其對應，屬既有覆蓋。

| Requirement | 對應的既有測試（皆為既有 it／test，不改） | Tier |
|---|---|---|
| round-lifecycle「回合資料模型」 | `round-types.test.ts` 的「合法回合通過驗證，roundNumber 非正整數時失敗」「場次狀態僅接受 pending、scoring、completed」「completed 場次缺少比分、勝方或完成時間時驗證失敗」「回合資料缺少 timer 欄位時以 null 通過驗證，向後相容既有資料」「winner 欄位新增 draw 列舉值且 completed 場次可帶 draw」；新增欄位的行為由本檔 round-lifecycle「計分方式為每輪設定」「回合計分方式欄位的向後相容」各列覆蓋 | unit |
| match-stage「本輪設定跟隨目前回合」 | `round-settings.test.ts` 四個既有 it、`RoundControls.test.tsx`「目標分數方向鍵以畫面選中值起算，而非以尚未同步的 settings 起算」、`match-stage.spec.ts` 兩個既有 test；計分方式的部分由本檔 match-stage「本輪設定的計分方式跟隨目前回合」各列覆蓋 | unit／e2e |
| pickball-core「核心錯誤帶穩定錯誤碼」（verify 補入，只改例外句） | `packages/pickball-core/test/api/core-error-codes.test.ts`「核心錯誤碼目錄為 28 個不重複的點分隔錯誤碼」；`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」「人數不足的錯誤帶對戰方式與所需人數參數」；`packages/pickball-core/test/matchmaker/transfer-error-codes.test.ts`「每則匯入匯出訊息都對應一個 transfer 錯誤碼」「缺少 CSV 標題欄的參數為以頓號連接的欄位名稱」；例外句涵蓋的 `setScoringMode` 不帶碼由本檔 round-lifecycle「setScoringMode 的失敗結果不帶 errorCode」覆蓋 | unit |
| round-lifecycle「登入時回合與場次分槽以雲端為準」（verify 第 2 輪補入，只改操作計數與第 3 點列舉） | 主 spec 該 Requirement 全部 17 個 Scenario 的既有錨點，逐字沿用：`nextjs-pickball/lib/sync/round-api.test.ts`（1）、`nextjs-pickball/lib/sync/round-command-queue.test.ts`（3）、`nextjs-pickball/hooks/useRoundStore.test.tsx`（2）、`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx`（7）、`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`（4）；Scenario「停用時不發回合請求」寫「呼叫各操作」，不寫操作數，維持為真；`setScoringMode` 走命令佇列由本檔 round-lifecycle「雲端回合 store 的 setScoringMode 更新回合並寫入雲端」覆蓋 | unit／e2e |
| user-data-sync「資料來源確定前的等待中畫面」（verify 第 2 輪補入，只改「七個操作」為「八個操作」） | 主 spec 該 Requirement 全部 23 個 Scenario 的既有錨點，逐字沿用（含 `nextjs-pickball/hooks/useRoundStore.test.tsx`「session 等待中時不回傳本機回合與歷史、syncStatus 為 pending 且操作不生效」，該 it 只呼叫 `generateRound`，不列舉操作數，維持為真）；等待中選擇器回傳停用的雲端 store，`setScoringMode` 走與載入中相同的 `notReady()` 分支，由本檔 round-lifecycle「雲端資料尚未就緒時 setScoringMode 回傳 cloudNotReady 且不送出 PUT」覆蓋 | unit／e2e |

## 指令驗收

| 檢查 | 指令 | 預期 |
|---|---|---|
| 既有 fixture 只補一行 | `git diff main -U0 -- <design 清單的 19 檔>`，排除新增 it 的區塊後 | 只有新增 `scoringMode: "sideOut"` 的行 |
| 翻譯檔 key 一致 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run i18n/` | 全綠 |
| 核心錯誤碼未變 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/api/core-error-codes.test.ts` | 全綠（仍為 28 個） |
| delta 驗收錨點 | delta 中每個 it／test 名稱以 `git grep -cF` 在對應測試檔各恰 1 次 | 皆為 1 |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 1.1 的總數 ＋21（`specs/` 4 個 × 5 個 project＋`i18n/` 1 個），檔數不變；1.1 實測 1095，預期 **1116 tests in 53 files** |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
