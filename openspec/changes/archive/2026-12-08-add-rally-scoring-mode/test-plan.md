# Test Plan: add-rally-scoring-mode

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，失敗原因須為行為差異（不是語法或型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。
> **regression guard**：加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外），由 coordinator 在合併前一次執行。
> 每個 RED commit 都必須 `pnpm -r exec tsc --noEmit` exit 0（design D8）。

單檔指令（`--run` 前不可加 `--`）：
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`
- 後端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/hono-pickball test --run test/scoreboard-current.test.ts`

## scoreboard

### Requirement: 計分規則 — 落地得分制

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 落地得分制：發球方贏球 +1 且續發 | 發球方贏球得分且續發 | 落地得分制、我方發球 3：2，我方贏 → 4：2、`servingTeam` 為 `us` | regression guard：發球得分制下同樣成立，加入即綠 | unit |
| 落地得分制：接發方贏球 +1 並取得發球權 | 接發方贏球得分並取得發球權 | 落地得分制、我方發球 3：2，對方贏 → 3：3、`servingTeam` 為 `them` | **真紅燈**：現況接發方贏球不得分 | unit |
| 落地得分制：雙打連續失球都直接換發，發球員編號維持 1 | 雙打沒有第二發球員 | 雙打落地得分制、我方發球；對方贏、我方贏 → `servingTeam` 依序 `them`、`us`，`serverNumber` 皆為 1 | **真紅燈**：現況雙打 #1 失球只換 #2 | unit |
| 落地得分制雙打起手為發球員 1 且沒有 0-0-2 | 雙打起手沒有 0-0-2 | `createInitialState({ mode: "doubles", scoringMode: "rally" })` → `serverNumber` 1、`isFirstServiceOfGame` false | **真紅燈**：現況雙打起手為 2／true | unit |
| 落地得分制：接發方取得致勝分時比賽結束 | 接發方取得致勝分 | 落地得分制、對方發球、10：9，我方贏 → 11：9、`status` 為 `finished`、`winner` 為 `us` | **真紅燈**：現況只換發不得分 | unit |
| 落地得分制：取得發球權後依該隊分數決定發球位置 | 取得發球權後依該隊分數決定發球位置 | 落地得分制、我方發球 2：0，對方贏 → `getServeSide(scores.them)` 為 `left` | regression guard：接在上列 GREEN 之後加入即綠 | unit |

### Requirement: 計分方式設定與階段鎖定

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| setup 階段可切換計分方式並重建起手狀態 | setup 階段切換計分方式 | 雙打 setup；`SET_SCORING_MODE` rally → `scoringMode` rally、`serverNumber` 1、`isFirstServiceOfGame` false；再改 sideOut → 2／true；`mode`、`firstServer`、`targetScore` 不變 | **真紅燈**：現況 action 落入 `default`，state 不變 | unit |
| playing 與 finished 階段忽略 SET_SCORING_MODE | 比賽開始後不可切換 | `playing`、`finished` 各一筆，dispatch 後 `toBe` 原 state | regression guard：防止 GREEN 漏寫階段判斷 | unit |
| 綁定對戰場次時任何階段都忽略 SET_SCORING_MODE | 綁定對戰場次時不可切換 | `matchId: "m1"` 的 setup state，dispatch 後 `toBe` 原 state | regression guard：防止 GREEN 漏寫綁定判斷 | unit |
| 落地得分制下 Undo 與重置後仍為落地得分制 | Undo 與重置保留計分方式 | 落地得分制打三球後 UNDO → `scoringMode` rally、比分等於重播前兩球；RESET → rally、0：0、`status` setup | regression guard：`settingsOf` 在 2.2 已帶入欄位 | unit |
| 變更比賽形式、先發球方或目標分數時保留計分方式 | 變更其他設定時保留計分方式 | 落地得分制 setup，依序三個 action，每次之後 `scoringMode` 皆為 rally | regression guard：同上 | unit |

### Requirement: 計分方式的設定控制項

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 未綁定時顯示計分方式下拉並在比賽開始後停用 | 未綁定時顯示並隨比賽開始鎖定 | `matchId` null；`locked` false → 有 `combobox`「計分方式」且未停用；`locked` true → 停用 | **真紅燈**：現況沒有這個控制項（props 以展開物件傳入，tsc 不報錯） | unit |
| 綁定對戰場次時不顯示計分方式下拉 | 綁定對戰場次時不顯示 | `matchId: "m1"` → 查無名稱「計分方式」的控制項 | regression guard：現況本來就沒有 | unit |
| 落地得分制下接發方贏球直接得分並取得發球權 | 選擇落地得分後依落地得分制計分 | `/scoreboard` 選「落地得分」，按對方贏球 → 對方 1 分、發球指示在對方面板、無 Side Out 提示 | E2E 驗收（合併前 gate） | e2e |
| 計分方式在比賽開始後鎖定且重置後保留 | 比賽開始後鎖定、重置後保留 | 選「落地得分」打一球 → 下拉 disabled；確認重置 → 可操作且值仍為「落地得分」 | E2E 驗收（合併前 gate） | e2e |
| 計分方式下拉展開時不被 navbar 遮擋 | 計分方式下拉展開時不被 navbar 遮擋 | 1280x800、先選第二項「落地得分」再展開 → `expect.poll` 量 listbox top − navbar bottom ≥ 0（verify 補） | E2E 驗收（合併前 gate） | e2e |

### Requirement: 落地得分制的發球指示與提示

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 落地得分制雙打的發球指示不顯示發球員編號 | 落地得分制雙打不顯示發球員編號 | 雙打落地得分制、我方發球 2 分 → 面板含「右場」、不含「Server #」 | **真紅燈**：現況雙打一律顯示編號 | unit |
| 發球得分制雙打的發球指示仍顯示發球員編號 | 發球得分制雙打仍顯示發球員編號 | 雙打發球得分制起手 → 面板含「Server #2 · 右場」 | regression guard | unit |
| 落地得分制下接發方贏球直接得分並取得發球權 | 落地得分制換發時不顯示提示 | 同上方 E2E：斷言頁面沒有「Side Out」與「換發球員」文字 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分方式可見性

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 落地得分制的名稱行顯示落地與目標分數 | 落地得分制的名稱行 | 落地得分制、15 分制 → 名稱行含「落地 15 分制」 | **真紅燈**：現況只有「15 分制」 | unit |
| 發球得分制的名稱行維持只顯示目標分數 | 發球得分制的名稱行不變 | 發球得分制、15 分制 → 含「15 分制」、不含「落地」 | regression guard | unit |
| 專注模式下名稱行仍顯示落地得分制 | 專注模式下仍看得出落地得分制 | 選「落地得分」、21 分制，進入專注模式 → 兩面板名稱行含「落地 21 分制」 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分方式欄位的向後相容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 舊版資料缺 scoringMode 時補為 sideOut 且不清除 key | 舊資料補為發球得分制 | 寫入不含 `scoringMode` 的進行中狀態，`readScoreboard()` → `toMatchObject({ scoringMode: "sideOut" })`、比分不變、key 仍在 | **真紅燈**：現況讀回的物件沒有這個欄位 | unit |
| scoringMode 為未知值時 read 回 null 並清 key | 未知的計分方式視為損壞 | 寫入 `scoringMode: "freeze"` → 回 `null`、key 被清 | **真紅燈**：現況未知欄位被剝除、讀取成功 | unit |
| PUT 落地得分制的狀態後 GET 取回 scoringMode 為 rally | 雲端保存落地得分制 | PUT `{ ...createInitialState({ scoringMode: "rally" }) }` 後 GET → `data.scoringMode` 為 `rally` | regression guard：後端產品程式碼不改，核心完成後加入即綠 | integration |
| PUT 不含 scoringMode 的狀態仍被接受並視為 sideOut | 雲端接受不含計分方式的舊版請求 | PUT 去掉 `scoringMode` 的狀態 → 200；GET 的 `data` 經 `ScoreboardStateSchema.parse` 後 `scoringMode` 為 `sideOut` | regression guard：同上 | integration |
| 重新整理後保留落地得分制 | 重新整理後保留落地得分制 | 選「落地得分」打兩球後 reload → 下拉值「落地得分」、比分與發球指示位置不變 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 落地得分制的英文呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文計分方式下拉的名稱為 Scoring | 英文設定列的計分方式下拉 | 英文語系、未綁定 → 有 `combobox`「Scoring」，顯示「Side-out」 | **真紅燈**：現況沒有這個控制項 | unit |
| 英文落地得分制的名稱行顯示 Rally to 與目標分數 | 英文落地得分制的名稱行 | 英文、落地得分制、15 分制 → 名稱行含「Rally to 15」 | **真紅燈**：現況為「Play to 15」 | unit |
| 英文計分板切換為 Rally 後名稱行顯示 Rally to | 英文計分板切換為落地得分 | `/en/scoreboard` 在「Scoring」選「Rally」→ 兩面板含「Rally to 11」；頁面無 CJK 字元 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 加入計分方式後的版面

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 加入計分方式後 390 寬設定列仍為兩列 | 390 寬設定列仍為兩列 | 390x844：計分方式下拉、目標分數 radiogroup、專注模式按鈕的 boundingBox 垂直範圍兩兩重疊，且三者的 top 皆大於比賽形式下拉的 bottom − 1 | E2E 驗收（合併前 gate） | e2e |
| 落地得分制在 390x664 面板內容保留邊界餘量 | 落地得分制保留邊界餘量 | `setViewportSize(390, 664)`、選「落地得分」→ 兩面板名稱行與贏球鈕距面板上下緣 ≥ 4px；`scrollHeight <= clientHeight + 1` | E2E 驗收（合併前 gate） | e2e |
| 英文落地得分制在四種 viewport 皆零捲動且核心按鈕完整可見 | 英文落地得分制多 viewport 零捲動 | 四種 viewport 開 `/en/scoreboard` 選「Rally」→ 零捲動、四顆核心按鈕在 viewport 內 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分規則 — Traditional Side-Out（MODIFIED）

本文只加上「發球得分制下適用」的限定，11 個 Scenario 與其驗收錨點不變。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `rules.test.ts`、`reducer.test.ts` 的全部既有 it（不改斷言） | 該 Requirement 的 11 個既有 Scenario | 兩檔既有 it 在每個 GREEN 之後全綠、數量不減 | regression guard：預設值為發球得分制，既有行為不得改變 | unit |

### Requirement: RWD 排版（MODIFIED）

只把「三個控制項」的計數敘述改為未綁定時的設定控制項組成（verify W2），8 個 Scenario 與其驗收錨點不變；加入計分方式後的版面另由「加入計分方式後的版面」的 E2E 驗收。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 該 Requirement 既有驗收錨點的全部 test／it（不改） | 該 Requirement 的 8 個既有 Scenario | 合併前 gate 全瀏覽器全綠（含「多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」「面板內容不得貼齊邊界：底部餘量須保留安全值」） | regression guard：只改計數文字，行為不變 | e2e |

### Requirement: 賽前設定與階段鎖定（MODIFIED）

只改計數相關文字並補列計分方式（aria-label、popper、RESET 保留清單；verify W2），14 個 Scenario 與其驗收錨點不變；計分方式本身的設定與鎖定由「計分方式設定與階段鎖定」「計分方式的設定控制項」驗收。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `reducer.test.ts`、`radio-navigation.test.ts` 與 `scoreboard.spec.ts`、`scoreboard-binding.spec.ts` 中該 Requirement 既有錨點的全部 it／test（不改） | 該 Requirement 的 14 個既有 Scenario | 單元測試全綠；E2E 於合併前 gate 全綠 | regression guard：只改計數文字，行為不變 | unit／e2e |
| 計分方式在比賽開始後鎖定且重置後保留 | 目標分數控制項於比賽中為 disabled（計分方式部分） | 見「計分方式的設定控制項」 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分板英文語系呈現（MODIFIED）

只在「英文設定列」的 accessible name 清單補「Scoring」（verify W2），8 個 Scenario 與其驗收錨點不變。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的設定列控制項與綁定模式標示為英文 | 英文設定列 | 既有斷言不改 | regression guard | unit |
| 英文計分方式下拉的名稱為 Scoring | 英文設定列（計分方式部分） | 見「落地得分制的英文呈現」 | 已於 tasks 5.1 寫成（真紅燈）；此處只是補錨點 | unit |

## scoreboard-recording

### Requirement: 比分字幕檔（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 落地得分制雙打字幕不顯示發球員編號 | 落地得分制雙打字幕不顯示發球員編號 | 雙打落地得分制、7：5、對方發球 → `describeScoreCaption` 第二項 `toStrictEqual({ key: "servingSingles", params: { team: "them", side: "left" } })` | **真紅燈**：現況回傳 `servingDoubles` | unit |
| `captions.test.ts`、`message-keys.test.ts` 的全部既有 it（不改） | 其餘 7 個既有 Scenario | 兩檔既有 it 全綠 | regression guard | unit |

## 指令驗收

| 檢查 | 指令 | 預期 |
|---|---|---|
| 翻譯檔 key 一致 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run i18n/` | 全綠（`messages.test.ts`、寫死漢字守門） |
| delta 驗收錨點 | delta 中每個 it／test 名稱以 `git grep -cF` 在對應測試檔各恰 1 次 | 皆為 1 |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 1.1 的總數 ＋37（`specs/` 7 個 × 5 個 project＋`i18n/` 2 個；第 7 個為 verify 補的「計分方式下拉展開時不被 navbar 遮擋」），檔數不變（1095 tests in 53 files） |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
