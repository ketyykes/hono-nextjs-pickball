# Test Plan: scoreboard-wake-lock

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：標「**真紅燈**」的列在寫測試當下（實作前）執行必定失敗，預期失敗內容見各列與 design D7。
> **regression guard**：行為已存在，照實寫「加入即綠／不改即綠」。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E spec 在實作期間撰寫，但任何角色都不執行 `playwright test`（`--list` 除外），由 coordinator 在合併前全瀏覽器 gate 一次執行。

單檔指令（cwd 必須在 repo 內；`--run` 前不可加 `--`）：
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run lib/scoreboard/screen-wake-lock.test.ts`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/scoreboard/Scoreboard.wake-lock.test.tsx`

測試替身約定（只描述測試環境，不描述實作）：
- `lib/scoreboard/screen-wake-lock.test.ts`：比照 `nextjs-pickball/hooks/useRecordingSession.test.tsx:120-149`——以 `Object.defineProperty(document, "visibilityState", { configurable: true, get })` 控制可見性並手動 dispatch `visibilitychange`；以 `vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: { request } }))` 換上假 `wakeLock`（「不支援」則換成不含 `wakeLock` 的物件或 `wakeLock: undefined`）；假 sentinel 為帶 `release`（`vi.fn`）、`addEventListener`、`removeEventListener` 的物件，`release` 事件以取出 `addEventListener` 註冊的 listener 直接呼叫來觸發；`afterEach` 以 `vi.unstubAllGlobals()` 與 `Reflect.deleteProperty(document, "visibilityState")` 還原。等待申請完成以 `await Promise.resolve()` 數次或 `await new Promise((r) => setTimeout(r, 0))` 讓微任務跑完。
- 未處理 rejection 的偵測：在 it 內以 `process.on("unhandledRejection", handler)` 註冊、結束前 `process.off`，跑完至少一個 macrotask（`setTimeout(…, 0)`）後斷言 `handler` 未被呼叫。
- `components/scoreboard/Scoreboard.wake-lock.test.tsx`：比照 `Scoreboard.test.tsx` mock `next/navigation`、`@/hooks/useScoreboardStore`（回傳 `[state, vi.fn(), binding, syncStatus]`，三者用檔內可變變數，`rerender` 前替換）與 `@/hooks/useRecordingSession`（snapshot 的 `phase` 為 `"closed"`、`stream` 為 `null`）；另以 `vi.mock("@/lib/scoreboard/screen-wake-lock", () => ({ holdScreenWakeLock: vi.fn() }))` 讓 `holdScreenWakeLock` 回傳停止函式替身 `stop = vi.fn()`。計分狀態以 `createInitialState()` 加上 `status` 覆寫產生。

## scoreboard

### Requirement: 計分進行中保持螢幕常亮

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 計分進行中申請螢幕常亮，回到 setup 或比賽結束時釋放（新增 `nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`） | 計分進行中持有螢幕常亮，離開進行中即停止持有 | 獨立、本機；依序 `rerender` 計分狀態 `setup` → `playing` → `setup` → `playing` → `finished`：`holdScreenWakeLock` 呼叫數依序 0、1、1、2、2；`stop` 呼叫數依序 0、0、1、1、2 | **真紅燈**（golden path）：接線前 `holdScreenWakeLock` 從未被呼叫，第一次 `playing` 的斷言即失敗 | unit |
| 卸載計分板時釋放螢幕常亮（同檔） | 卸載計分板時停止持有螢幕常亮 | `playing` 渲染後 `holdScreenWakeLock` 呼叫 1 次；`unmount()` 後 `stop` 呼叫 1 次 | **真紅燈**：接線前呼叫數為 0 | unit |
| 綁定場次與雲端模式計分進行中同樣申請螢幕常亮（同檔） | 綁定場次與雲端模式的計分進行中同樣持有螢幕常亮 | `playing`；三種組合各自 render 再 unmount：`matchId="m1"`＋`bound`＋`local`、`matchId="m1"`＋`bound`＋`synced`、`matchId=null`＋`standalone`＋`synced`；每種組合後 `holdScreenWakeLock` 呼叫數各 +1（共 3） | **真紅燈**：接線前呼叫數為 0；確保條件不綁定獨立或本機模式 | unit |
| 提示畫面取代計分板時不申請螢幕常亮，回到計分畫面才申請（同檔） | 提示畫面取代計分畫面時不持有螢幕常亮 | `playing`：`matchId="m1"`＋`missing`＋`local` render 後呼叫數 0，unmount；`standalone`＋`loading` render 後呼叫數 0；改 `synced` 再 `rerender` 後呼叫數 1、`stop` 呼叫數 0；再改 `load-failed` 並 `rerender` 後 `stop` 呼叫數 1、呼叫數仍 1 | **真紅燈**：接線前「不申請」部分會通過，但同一個 it 的「回到計分畫面才申請」斷言失敗（design D7）。結尾「改 `load-failed` 後停止」為 apply 後 verify 前追加的 regression guard（行為已由接線實作，加入即綠） | unit |
| 計分進行中持有螢幕常亮，重置比賽後釋放（新增 `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`） | E2E 計分進行中持有螢幕常亮且重置比賽後釋放 | 探針模式 `record`：載入後 `requests.length` 為 0；按我方贏一球（名稱 `winRallyLabel` `{team:"us",score:0}`）後 `expect.poll(active)` 為 1，`requests` 至少 1 筆且全為 `"screen"`；按 `resetLabel` 並在確認框按 `resetDialog.confirm` 後 `expect.poll(active)` 為 0；`pageerror`（過濾 `KNOWN_DEV_ONLY_NOISE`）為空、未處理 rejection 的原因（以同一個噪音過濾後）為空 | E2E 驗收（合併前 gate）：真實瀏覽器下的接線與時序 | e2e |

### Requirement: 計分板螢幕常亮的申請與重新申請

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 頁面可見時以 screen 申請螢幕常亮，停止時釋放自己的 sentinel（新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`） | 頁面可見時以 screen 申請並於停止時釋放 | 可見；`const stop = holdScreenWakeLock()`、等微任務 → `request` 以 `"screen"` 呼叫 1 次；`stop()` → sentinel `release` 呼叫 1 次 | **真紅燈**（golden path）：模組尚不存在（design D7） | unit |
| 頁面隱藏時不申請，回到可見時才申請（同檔） | 頁面隱藏時延後到重新可見才申請 | 隱藏時 `holdScreenWakeLock()` → `request` 0 次；改可見並 dispatch `visibilitychange` → 1 次 | **真紅燈**：同上 | unit |
| 瀏覽器自行釋放後回到可見時重新申請，停止後不再申請（同檔） | 瀏覽器自行釋放後回到可見時重新申請 | 已持有後呼叫 sentinel 的 `release` listener、改隱藏並 dispatch → `request` 仍 1 次；改可見並 dispatch → 2 次；`stop()` 後隱藏、可見各 dispatch → 仍 2 次 | **真紅燈**：同上；背景後重新申請是本功能在手機上的核心 | unit |
| 申請尚未完成就停止時，晚到的 sentinel 立即釋放（同檔） | 申請尚未完成就停止時立即釋放晚到的 sentinel | `request` 回傳手動控制的 promise；`holdScreenWakeLock()` 後立即 `stop()`，再 resolve 假 sentinel、等微任務 → 該 sentinel `release` 呼叫 1 次 | **真紅燈**：同上；React Strict Mode 的「掛載→清除→再掛載」會走到這條路徑 | unit |

### Requirement: 計分板螢幕常亮不支援或被拒時靜默降級

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 不支援螢幕常亮時靜默略過（同檔 `screen-wake-lock.test.ts`） | 不支援螢幕常亮時靜默略過 | `navigator` 不含 `wakeLock`；`holdScreenWakeLock()`、隱藏與可見各 dispatch `visibilitychange`、`stop()` 全程以 `expect(() => …).not.toThrow()` 包住 | **真紅燈**：同上（模組尚不存在）；happy-dom 預設就是這個情境，既有 `Scoreboard.en.test.tsx` 接線後也會走到 | unit |
| 申請或釋放被拒時靜默略過，回到可見時再試（同檔） | 申請或釋放被拒時不留下未處理的 rejection | 第一次 `request` 以 `new DOMException("denied", "NotAllowedError")` 拒絕、第二次回傳 `release` 會拒絕的假 sentinel；`holdScreenWakeLock()` → 等候 → 隱藏、可見各 dispatch → `request` 2 次；`stop()` → sentinel `release` 1 次；跑完 macrotask 後 `unhandledRejection` handler 0 次、全程不拋出 | **真紅燈**：同上；確保「靜默」不只是不顯示、也不在 console 留下未處理的 rejection | unit |
| 瀏覽器不支援螢幕常亮時計分照常且頁面無錯誤（新增 `tests/e2e/specs/scoreboard-wake-lock.spec.ts`） | E2E 瀏覽器不支援螢幕常亮時計分照常 | 探針模式 `unsupported`：按我方贏兩球後 `getByLabel(scoreLabel {team:"us",score:2})` 可見；`pageerror`（過濾後）為空、未處理 rejection 的原因（以同一個噪音過濾後）為空 | E2E 驗收（合併前 gate）：五個瀏覽器實測不支援路徑 | e2e |
| 螢幕常亮申請被拒時計分照常且頁面無錯誤（同檔） | E2E 螢幕常亮申請被拒時計分照常 | 探針模式 `reject`：按我方贏兩球後比分 2 可見；`expect.poll(requests.length)` ≥ 1；`pageerror`（過濾後）為空、未處理 rejection 的原因（以同一個噪音過濾後）為空 | E2E 驗收（合併前 gate）：被拒路徑在真實瀏覽器的未處理 rejection 偵測 | e2e |

### Requirement: 計分板螢幕常亮與錄影螢幕常亮各自持有

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 兩個持有者各自持有 sentinel，停止其中一個不釋放另一個（同檔 `screen-wake-lock.test.ts`） | 兩個持有者各自持有 sentinel | `request` 每次回傳新的假 sentinel；`stopA = hold()`、`stopB = hold()`、等候 → `request` 2 次；`stopA()` → sentinel A `release` 1 次、B 0 次；`stopB()` → B 1 次 | **真紅燈**：同上（模組尚不存在）；並存是本 change 唯一跨功能的約束 | unit |
| 開啟相機且頁面可見時申請螢幕常亮，關閉後釋放（既有 `nextjs-pickball/hooks/useRecordingSession.test.tsx`，不改） | 錄影的螢幕常亮行為與提示維持不變 | 不變 | **regression guard**（不改即綠）：錄影實作與測試零修改，全套單元測試時照常綠 | unit |

## 指令驗收（記入 tasks 紀錄）

| 檢查 | 指令（皆先 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball`） | 期望 |
|---|---|---|
| 錄影與 hooks 零修改 | `git diff main --stat -- nextjs-pickball/hooks` | 無輸出 |
| 不新增 hook 檔 | `git diff main --name-status --diff-filter=A -- nextjs-pickball/hooks` | 無輸出 |
| 文案、設定零修改 | `git diff main --stat -- nextjs-pickball/messages nextjs-pickball/i18n nextjs-pickball/playwright.config.ts openspec/specs pnpm-lock.yaml package.json nextjs-pickball/package.json hono-pickball packages` | 無輸出 |
| E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | `Total: 1159 tests in 54 files`（基線 1144／53＋本 change 3 test × 5 project） |
| E2E 不含寫死中文 | 逐行檢視 `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`（Stage 1 審查同步確認） | 除 `test(...)`／`test.describe(...)` 名稱與註解外，字串字面量不含中文；文案皆取自 `zh`／`createTranslator` |
| delta 驗收錨點 | delta 中每個「it 名稱」「test 名稱」以 `git grep -cF "<名稱>"` 在對應測試檔各恰 1 次 | 全部恰 1 次（15 個：新增 it 11、新增 E2E test 3、既有 it 1） |
| 型別 | `pnpm -r exec tsc --noEmit` | exit 0 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文 it／test 名稱為準）
