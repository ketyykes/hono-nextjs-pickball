# Test Plan: add-roll-call-to-empty-stage

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗。**regression guard**：加入即綠，照實標註，不偽造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；英文用 `setTestLocale("en")`，不含中日韓字元用 `@/tests/cjk` 的 `CJK_PATTERN`。
- `makePlayer`、貼上並確認的 `rollCall(user, value)`、`storedPlayers()`、session 物件：寫法同 `app/[locale]/matchmaker/players/page.roll-call.test.tsx`，各檔自備，不另抽共用檔。
- `EmptyStage` 的焦點測試用檔內 `Harness`：`useState<Player[]>([])`，`onRollCallApply` 把 `additions` 轉成出場中的參賽者存入，`hasActivePlayers` 由名單推導。焦點斷言前先 `await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); })`，讓 Radix 的關閉流程跑完，才驗得到焦點沒有被搶走。
- 對戰頁測試：`vi.mock("@/hooks/useSession", …)` 與 `vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))` 同 `page.test.tsx`；名單與回合 store 用真的。
- 雲端夾具 `stubCloud`：以記憶體保存名單（依 id）與回合。`GET` 名單回 `{ items }`；`GET /api/matchmaker/round` 回 `{ data, version }`，沒有回合時為 `{ data: null, version: 0 }`；`GET /api/matchmaker/slots` 回 `{ items: [] }`；`PUT` 成功時存入並回 `version + 1`；其他請求一律 reject。可選擇「名單 `PUT` 先扣住」，由測試呼叫 `releasePlayers()` 放行。
- 每個 it 前後清空 `localStorage`，`afterEach` 執行 `vi.unstubAllGlobals()`。

## match-stage

### Requirement: 空白球場狀態

檔案：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 名單為空時以貼上接龍點名為主要動作並保留加入參賽者連結 | 名單為空時以貼上接龍為主要動作 | 「貼上接龍點名」按鈕的 class 含 `bg-primary`；連結在其後、`href` 為 `/matchmaker/players`、class 不含 `bg-primary`；顯示 `noPlayersDescription`；沒有「建立第一輪」 | 真紅燈：找不到按鈕 | unit |
| 全員暫停出場時同樣提供貼上接龍點名並可恢復出場 | 全員暫停出場時同樣可貼上接龍 | 兩位暫停者；預覽後對話框內有 `restoreTag`；連結仍在 | 真紅燈：同上 | unit |
| 有可出場參賽者時只提供建立第一輪 | 有可出場者時只有建立第一輪 | 按下後 `onGenerate` 恰呼叫 1 次；沒有「貼上接龍點名」與「加入參賽者」 | regression guard | unit |

既有 E2E（不修改）：`tests/e2e/specs/match-stage.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 有可出場參賽者但尚無回合時顯示空白球場與建立第一輪入口 | 有參賽者但尚無回合 | 既有 | regression guard | e2e |
| 名單為空時空白狀態提供前往參賽者名單的入口 | 名單為空時導向加入參賽者 | 既有 | regression guard | e2e |
| 空白狀態不顯示任何球員色塊或比分欄位 | 空白狀態不顯示假資料 | 既有 | regression guard | e2e |

### Requirement: 對戰頁與區段導覽依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的空白球場以英文提供貼上接龍與加入參賽者（`components/matchmaker/EmptyStage.en.test.tsx`） | 英文語系的空白球場入口 | 按鈕、連結、說明等於 `en.json` 的值；區塊文字不含 `CJK_PATTERN` | 真紅燈：找不到按鈕 | unit |
| 英文語系下區段導覽的可及名稱與五個分頁名稱為英文（`MatchmakerTabs.en.test.tsx`，既有） | 英文語系的區段導覽 | 既有 | regression guard | unit |
| 「目前路徑對應的分頁為 active，其餘分頁為非 active」「分頁清單依序為對戰、參賽者、歷史、資料與統計五筆」「統計頁路徑下只有統計分頁為 active」（`lib/matchmaker/section-nav.test.ts`，既有） | 中文分頁清單與 active 判定不變 | 既有 | regression guard | unit |
| 英文對戰頁的標題、區段導覽與空白球場為英文（`tests/e2e/i18n/matchmaker-play.spec.ts`，既有） | 英文對戰頁的標題與空白球場 | 既有；說明的期望值取自 `en.json`，隨文案更新 | regression guard | e2e |

## player-roster

### Requirement: 對戰頁的接龍點名入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 先依序套用狀態變更，再依序新增參賽者（`lib/matchmaker/roll-call.apply.test.ts`） | 套用順序 | 兩個 mock 寫入同一個陣列，內容 `toEqual` 為 update、update、add、add 與原參數 | 真紅燈：`applyRollCallChanges` 不存在 | unit |
| 名單為空時在對戰頁點名後可直接建立第一輪（`app/[locale]/matchmaker/page.roll-call.test.tsx`） | 空名單時在對戰頁點名並建立第一輪 | 確認後 `storedPlayers()` 的名字為甲、乙、丙，`matchmaker:round:v1` 沒有回合（不存在或 `round` 為 null）；按下後 `empty-stage` 消失，儲存的回合內出場與休息者的 id 集合等於名單 id 集合 | 真紅燈：找不到按鈕 | integration |
| 全員暫停時在對戰頁點名會先恢復出場再新增（同檔） | 全員暫停時在對戰頁點名 | D `isActive: true, restCount: 3`；E `isActive: false, restCount: 5`；新人 `isActive: true, restCount: 3`（順序顛倒時會是 0） | 真紅燈：同上 | integration |
| 在對戰頁取消點名時名單與空白狀態不變（同檔） | 取消點名 | 預覽後取消；儲存的名單為空，兩個入口仍在，對話框已關閉 | 真紅燈：同上 | integration |
| 訪客在對戰頁貼上接龍後不換頁就能建立第一輪（`tests/e2e/specs/match-stage-roll-call.spec.ts`） | E2E 訪客在手機上貼名單並排出第一輪 | 見「E2E 內容」1 | E2E 驗收 | e2e |
| 英文對戰頁的接龍點名為英文且窄螢幕不溢出（`tests/e2e/i18n/match-stage-roll-call.spec.ts`） | E2E 英文語系在對戰頁點名 | 見「E2E 內容」2 | E2E 驗收 | e2e |

### Requirement: 對戰頁點名後的焦點

檔案：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 確認點名後焦點移到建立第一輪 | 確認點名後焦點移到建立第一輪 | 關閉流程跑完後 `document.activeElement` 為「建立第一輪」 | 真紅燈：焦點沒有移動 | unit |
| 不是點名造成的名單變動不移動焦點 | 其他原因造成的名單變動 | 先聚焦旁邊的 `<input>`，以 `rerender` 改為有可出場者；「建立第一輪」出現，焦點仍在 input | regression guard | unit |
| 焦點在文件本身時，不是點名造成的名單變動也不移動焦點 | 焦點在文件本身時的名單變動 | `rerender` 與直接掛載兩種情況，`document.activeElement` 皆為 `document.body` | regression guard（審查補充）：上一列的焦點在輸入框，測不到「沒有點名過」這個條件 | unit |
| 點名未套用且焦點已移到其他控制項時不移動焦點 | 點名未套用且焦點已在其他控制項 | 不用 `Harness`：`onRollCallApply` 為不改名單的 mock。點名並確認，等關閉流程跑完，確認 mock 呼叫 1 次、焦點在「貼上接龍點名」；再聚焦旁邊的 `<input>`，以 `rerender` 改為有可出場者；「建立第一輪」出現，焦點仍在 input | regression guard：焦點處理還沒加入時也會通過；4.2 之後守住「不搶焦點」的判斷 | unit |

### Requirement: 雲端模式在對戰頁點名後立刻建立回合

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雲端模式點名後立刻建立第一輪，回合先送達時重新載入仍一致（`app/[locale]/matchmaker/page.roll-call.test.tsx`） | 回合先於名單送達 | 扣住三筆名單 `PUT`；等回合 `PUT` 存入後才放行；回合的出場與休息者 id 集合等於三筆名單 `PUT` 的 id 集合；沒有 `/import` 請求；等 `synced` 後 unmount 再 render，三個名字都在畫面上，回合內容相同 | regression guard：入口完成後才能寫，順序由既有佇列保證 | integration |
| 登入時在對戰頁點名並立刻建立第一輪，重新整理後名單與回合一致（`tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`） | E2E 登入時點名後立刻建立第一輪 | 見「E2E 內容」3 | E2E 驗收 | e2e |

## data-transfer

### Requirement: 對戰頁的本機資料匯入提示

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雲端名單為空且本機有資料時對戰頁顯示匯入提示（`app/[locale]/matchmaker/page.roll-call.test.tsx`） | 雲端名單為空且本機有資料時提示 | `local-import-notice` 在 `empty-stage` 之前，連結 `href` 為 `LOCAL_IMPORT_HREF`；「貼上接龍點名」可用 | 真紅燈：找不到提示 | integration |
| 訪客、雲端名單非空或本機無資料時對戰頁不顯示匯入提示（同檔） | 不需要提示的情況 | 依序渲染三種情況，各等空白球場出現（雲端另等 `synced`）後斷言提示不存在 | regression guard | integration |
| 雲端名單為空且本機有資料時對戰頁顯示匯入提示，點名後消失（`tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`） | E2E 對戰頁的匯入提示 | 見「E2E 內容」4 | E2E 驗收 | e2e |

## E2E 內容

共通：名字一律用英文字母；文案取自 `messages/*.json`；收集 console 時先過 `isBrowserNoise`，`pageerror` 另以 `KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/` 排除（寫法同 `tests/e2e/specs/roll-call.spec.ts` 的 `trackConsoleIssues`；WebKit 在換頁或重新整理中斷 dev server 的延遲載入時才出現）；等待以可見性、response 或 `expect.poll` 為準，不用固定延遲；不修改既有 E2E 檔。

1. **訪客**（五個瀏覽器）：viewport 390×844，開 `/matchmaker`，等 `empty-stage`。量「貼上接龍點名」與「加入參賽者」的 `boundingBox().height` ≥ 44，`scrollWidth <= clientWidth + 1`。貼上 `1. Amy` 到 `4. Dan`、預覽、確認；對話框消失，`建立第一輪` `toBeFocused()` 且高度 ≥ 44。按 `page.keyboard.press("Enter")`，`empty-stage` 消失，`match-stage-courts` 內有 1 個場地；`expect.poll` 讀 LocalStorage 的名單為四個名字。記下回合內容，`page.reload()` 後場地仍在、回合內容相同。URL 全程為 `/matchmaker`，console 無錯誤。不用 `addInitScript` 種資料，否則重新整理會被蓋掉。
2. **英文**（`i18n` project）：viewport 320×640，開 `/en/matchmaker`。空白球場的按鈕、連結、說明為 `en.json` 的值；頁面無水平捲動；開啟對話框後 `innerText()` 不含 `CJK_PATTERN`；貼上兩個英文名字並確認，「Create first round」取得焦點，空白球場不含中日韓字元，頁面仍無水平捲動。
3. **登入、立刻建立**（`user-data` project）：`clearTestAccountUserData()` 後開 `/matchmaker` 等 `synced`。先註冊 response 監聽，點名四位並確認，不等同步就按「建立第一輪」。`expect.poll` 等到 4 筆名單 `PUT` 與 1 筆回合 `PUT` 都成功，再等 `synced`。以 API 讀雲端：名單恰為四個名字，回合的出場與休息者 id 都在名單內。`page.reload()` 後等 `synced`，場地仍在；雲端回合內容不變。
4. **匯入提示**（`user-data` project）：清空雲端後先到 `/quiz` 寫入一位訪客名單到 LocalStorage，再開 `/matchmaker` 等 `synced`；提示可見、連結為 `/matchmaker/data#local-import`。讀一次本機名單為基準，點名並確認後提示消失；等 `synced` 後本機名單與基準逐字相同。

## Checklist

- [x] 每個 Requirement 至少一個測試
- [x] 每個 Scenario（####）至少一個測試
- [x] 每一列都有 Tier
- [x] 測試名稱描述行為，與 delta 逐字一致
