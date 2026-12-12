# Design: scoreboard-wake-lock

## Context

來源：`session-ops-runbook-p1-p7.md`「P2 `scoreboard-wake-lock`」（使用者 2026-12-10 選入，行為已由 coordinator 定案）。以下現況皆以 `main@3ce367f0` 為準，propose 時逐項以 grep、讀檔與實際執行查證。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 既有螢幕常亮 | 只有 `nextjs-pickball/hooks/useRecordingSession.ts:84-134`：effect 依 `cameraOn`（`snapshot.stream !== null`）申請，`visibilitychange` 回到可見時重新申請，sentinel 的 `release` 事件清參照，`cancelled` 旗標處理晚到的 sentinel；失敗時設 `wakeLockFailed`，經 `wakeLockUnavailable` 交給 `RecordingPanel` 顯示 `recording.hints.wakeLockUnavailable`。測試為 `hooks/useRecordingSession.test.tsx` 的 it「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」（第 257 行起），主 spec `scoreboard-recording`「防止跳離與中斷處理」第 415 行與 Scenario 第 493 行 |
| 2 | 計分狀態 | `packages/pickball-core/src/scoreboard/types.ts:5` 的 `StatusSchema` 為 `setup`／`playing`／`finished` |
| 3 | `Scoreboard.tsx` 結構 | 所有 hook 呼叫在第 75～144 行；第 150 行 `bindingStatus === "missing"` 與第 162 行 `isContentBlocked(syncStatus)` 兩處早退，各以 `MatchBindingNotice`／`SyncStatusNotice` 取代計分畫面。新 effect 必須排在第 150 行之前 |
| 4 | hooks 歸屬清單守衛 | `nextjs-pickball/hooks/hooksInventory.test.ts` 讀的是**主 spec** `openspec/specs/pickleball-guide-page/spec.md`「互動行為由三支 hooks 提供且各有 smoke test」的清單段落，與 `hooks/use*.ts(x)` 檔名雙向比對。新增任何 hook 檔，該測試會從 apply 第一個 GREEN 起紅到封存為止。前例：B8（commit `f46b053`）與 `add-scoreboard-recording` 都在 apply 期間經授權直接改主 spec 那一句；`2026-12-09-align-scoreboard-slot-on-load` 則改用 `lib/` 模組避開。本批硬規則 8「不改主 spec」仍適用 |
| 5 | `lib/` 內訂閱頁面事件的前例 | `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的 `subscribePageRevisit` 在函式內訂閱 `visibilitychange`／`focus`／`storage` 並回傳取消函式，由 hook 的 effect 呼叫；以 happy-dom 的真 `document` 做 TDD |
| 6 | 測試環境 | happy-dom 20.10.2 沒有 `navigator.wakeLock`（`add-scoreboard-recording` design 已查證）；`useRecordingSession.test.tsx:124-140` 以 `vi.stubGlobal("navigator", …)` 換上假 `wakeLock`、以 `Object.defineProperty(document, "visibilityState", …)` 控制可見性，`afterEach` 還原 |
| 7 | 既有 `Scoreboard` 單元測試 | `Scoreboard.test.tsx`、`Scoreboard.en.test.tsx`、`Scoreboard.locale-switch.test.tsx` 都 mock `useScoreboardStore` 與 `useRecordingSession`；`Scoreboard.en.test.tsx` 有 `status: "playing"` 的渲染（第 55 行）。happy-dom 下 `navigator.wakeLock` 不存在，接線後只會走靜默降級，這三檔不需修改。propose 時實跑 `components/scoreboard/Scoreboard`、`hooks/useRecordingSession`、`hooks/hooksInventory` 共 8 檔 21 測試全綠 |
| 8 | E2E 基線 | `pnpm --filter ./nextjs-pickball exec playwright test --list`：**1144 tests in 53 files**（`main@3ce367f0`）。既有 `tests/e2e/specs/scoreboard.spec.ts` 以中文字面量定位（舊寫法）；新 spec 依規則一律從 `messages/zh-TW.json` 取文案，帶參數者以 `createTranslator` 渲染（前例 `tests/e2e/i18n/matchmaker-play.spec.ts`） |
| 9 | 真機驗證的既有原則 | 主 spec `dev-workflow`「錄影 E2E 以假攝影機 project 執行」第 537 行：iPhone Safari 的 Wake Lock 等行為 SHALL NOT 以 Playwright 的 `webkit`／`mobile-safari` 代替驗證，由使用者真機確認、不擋合併 |
| 10 | Strict Mode | `next.config.ts` 未設定 `reactStrictMode`，App Router 在 dev 預設開啟，E2E（dev server）下 effect 會「掛載→清除→再掛載」；E2E 斷言 MUST 以「持有中的 sentinel 數」而非「申請次數恰為 1」判定 |
| 11 | Windows 指令 | 在 repo 外的 cwd（例如 `C:/`）執行 `pnpm --dir <workspace> …` 會被 corepack 換成 pnpm 12.9.1 並以 `ERR_PNPM_BAD_PM_VERSION` 失敗（propose 實測）；cwd 在 repo 內時為 10.17.0。指令一律先 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball` 再於同一個 shell 呼叫內執行 |
| 12 | 封存模擬 | propose 時把 `openspec/` 複製到 scratchpad 實跑 `openspec archive scoreboard-wake-lock -y`：Totals `+ 4, ~ 0, - 0, → 0`；`scoreboard` Requirement 29 → 33、Scenario 171 → 186，python 計數法「無重複」；`validate --specs --strict` 封存前後皆為 **0 ERROR／150 WARNING**。複本已不再使用，主 repo 未受影響 |

### 使用者可見文案

不新增、不修改任何翻譯 key 或可見文字：計分板常亮失敗時靜默降級、不顯示提示（D3）；錄影的「無法保持螢幕常亮」提示不變。沒有「新增翻譯用語」，術語表不追加；`i18n/client-namespaces.ts`、寫死漢字允許清單不動。

## Goals

- 計分進行中（`"playing"`）且計分畫面顯示時，螢幕不會因閒置自動鎖定；離開進行中、卸載或改顯示提示畫面時釋放。
- 不支援或被拒時畫面零變化、無未處理的 rejection、計分照常。
- 與錄影的螢幕常亮互不干擾；`useRecordingSession.ts` 與其測試零修改。
- 不新增 hook 檔、不改主 spec、不新增相依與文案。

## Non-Goals

- 不支援 Wake Lock 的瀏覽器的替代方案（例如播放無聲影片的 NoSleep 手法）：會引入媒體播放副作用與相依，本批不做。
- 讓錄影改用新模組、統一兩處實作（見 D2）。
- 在 `setup`（賽前設定）或 `finished`（比賽結束）時保持常亮。
- 對戰頁（`/matchmaker`）或其他頁面的螢幕常亮。
- 以 Playwright 驗證螢幕真的不熄（D6）。

## Decisions

### Decision D1：以 `lib/` 模組＋`Scoreboard.tsx` 的 effect 實作，不新增 hook 檔

**Choice**：
- 新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`，匯出 `holdScreenWakeLock(): () => void`：呼叫即開始持有螢幕常亮（訂閱 `visibilitychange`、頁面可見時申請），回傳停止函式（釋放自己的 sentinel、取消訂閱）。行為細節見 delta「計分板螢幕常亮的申請與重新申請」「…靜默降級」。
- `nextjs-pickball/components/scoreboard/Scoreboard.tsx` 在 `useLeaveConfirm` 之後、所有早退之前加入：
  - 衍生布林 `keepScreenAwake = state.status === "playing" && bindingStatus !== "missing" && !isContentBlocked(syncStatus)`
  - `useEffect(() => { if (!keepScreenAwake) return; return holdScreenWakeLock(); }, [keepScreenAwake])`
- 不新增 `hooks/` 下的檔案，`pickleball-guide-page` 不需 delta。

**Rationale**：coordinator 的傾向是「新增獨立 hook（如 `useScreenWakeLock(active)`），不改 `useRecordingSession.ts`」。其核心目的（錄影實作與測試零修改）本設計完全保留；唯一不同是「不放在 `hooks/`」，原因是 Context 第 4 列：`hooksInventory.test.ts` 讀主 spec，新 hook 檔會讓它從第一個 GREEN 紅到封存，而唯一讓它轉綠的方法是 apply 期間改主 spec，違反本批硬規則 8。把邏輯放在 `lib/`、由元件 effect 呼叫，與 Context 第 5 列 `subscribePageRevisit` 的既有型態一致（`lib/` 提供「訂閱＋回傳取消函式」，React 端只負責何時呼叫），也與 `align-scoreboard-slot-on-load` 的同型取捨一致。effect 本身只有一行條件與一行呼叫，放在 `Scoreboard.tsx` 不會讓元件變複雜，且三個條件（`state`、`bindingStatus`、`syncStatus`）本來就只在這裡同時可得。

**Alternatives considered**：
- **新增 `hooks/useScreenWakeLock.ts`（coordinator 傾向的原樣）**：需要 MODIFIED `pickleball-guide-page`「互動行為由三支 hooks 提供且各有 smoke test」，且 apply 期間 `hooksInventory.test.ts` 持續紅燈（`pnpm test` 不能再當成 task 成功的訊號），或得在 apply 期間改主 spec（硬規則 8 禁止；前例 `f46b053` 是當時另行授權）。若 coordinator 願意授權只同步那一句清單，這個方案也可行，見 Open Questions 1。
- **把 hook 放在 `components/scoreboard/useScreenWakeLock.ts`**：可繞過守衛，但違反「`hooks/` 依 capability 分組、歸屬清單為單一來源」的慣例，等於刻意製造守衛看不到的 hook。不選。
- **把常亮塞進 `useScoreboardStore`**：它是本機／雲端兩套實作的選擇器，常亮與持久化無關，要在兩套實作各接一次，且拿不到「是否以提示取代畫面」以外的元件狀態。不選。

### Decision D2：不抽共用 hook／模組給錄影使用

**Choice**：錄影維持 `useRecordingSession.ts` 內的既有實作，`holdScreenWakeLock` 只給計分板使用。兩處約十幾行相似的申請流程刻意重複。

**Rationale**：
- 錄影的螢幕常亮在真機（iPhone Safari）上的行為無法用 Playwright 驗證（Context 第 9 列），改動它只能靠使用者重新真機驗收；重複十幾行程式的維護成本遠低於這個風險。
- 兩者語意不同：錄影失敗時要回報 `wakeLockUnavailable` 並顯示提示、相機關閉時清掉失敗旗標；計分板失敗時必須靜默。共用模組勢必要多一個「失敗回呼」參數，錄影端的 effect、狀態與測試都得改寫。
- 共用會讓 `useRecordingSession.test.tsx`（被主 spec 以 it 名稱引用）必須跟著改，違反「理想上既有測試一個都不改」。

**Alternatives considered**：
- **抽 `useWakeLock(active, { onUnavailable })` 給兩邊共用**：改到 `useRecordingSession.ts` 與其兩個測試檔、需要新 hook 檔（D1 的守衛問題）、需要錄影的真機重新驗收；收益只是少十幾行。不選。
- **錄影改呼叫 `holdScreenWakeLock` 並加失敗回呼**：同上，仍要改錄影與其測試。列為後續候選，等錄影本身有其他改動時再一併評估。

### Decision D3：不支援或被拒時完全靜默

**Choice**：`holdScreenWakeLock` 對 `navigator.wakeLock` 不存在、`request` 拒絕、`release()` 拒絕一律吞掉（`try/catch` 與 `.catch(() => {})`），不回報狀態；計分板不顯示提示。被拒後仍在持有期間時，下一次回到可見再試。

**Rationale**：coordinator 定案「靜默降級」；runbook 交付物要求「瀏覽器不支援時畫面無錯誤」。錄影需要提示是因為鎖屏會讓錄影中斷（資料損失），計分板鎖屏只是不便，不值得增加文案與畫面狀態。被拒後在下一次可見時再試，與錄影既有行為一致，且常見的拒絕原因（頁面不可見、省電模式）在使用者回到頁面時可能已解除。

**Alternatives considered**：
- **顯示與錄影相同的提示**：需要決定位置（計分畫面鎖高、沒有空間），也會在桌機瀏覽器（多數不需要常亮）常駐一條提示。不選。
- **被拒後不再重試**：與錄影行為不一致，且無法從暫時性拒絕恢復。不選。

### Decision D4：只在「計分畫面本體顯示中」持有

**Choice**：`keepScreenAwake` 除 `status === "playing"` 外，另要求 `bindingStatus !== "missing"` 且 `!isContentBlocked(syncStatus)`。

**Rationale**：這兩種情況下 `Scoreboard.tsx` 以提示取代整個計分畫面（Context 第 3 列），畫面上沒有可計分的內容；雲端模式載入中的 state 也不可信。條件與元件既有的兩處早退逐字對應，不引入新概念。此為對 coordinator 定案行為（「`status === "playing"` 且頁面可見時申請」）的補充，回報時明講。

**Alternatives considered**：
- **只看 `status === "playing"`**：場次在計分途中被刪除（`missing`）時，計分頁改顯示失效說明卻仍保持常亮，直到離開頁面。代價只是多耗電，但沒有理由保留。不選。

### Decision D5：`scoreboard-recording` 不加 MODIFIED

**Choice**：只在 `scoreboard` ADDED 四條 Requirement；「計分板螢幕常亮與錄影螢幕常亮各自持有」寫在 `scoreboard`，以名稱引用 `scoreboard-recording`「防止跳離與中斷處理」。

**Rationale**：錄影的螢幕常亮行為與敘述（申請、重新申請、釋放、失敗提示）完全不變，`scoreboard-recording` 第 415 行仍正確；MODIFIED 得整條複製一條超過 500 字的 Requirement 只為加一句「並存」，徒增封存差異。並存是計分板新增功能帶來的約束，歸 `scoreboard` 才對。

**Alternatives considered**：MODIFIED「防止跳離與中斷處理」加一句並存說明：該 Requirement 本文遠超 500 字，複製後仍超長，且錄影本身沒有行為改變。不選。

### Decision D6：E2E 只驗可觀察行為，真機改列手動驗收

**Choice**：
- 新增 `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`（五個瀏覽器 project 各跑一次，`--list` +15），3 個 test：
  1. 「計分進行中持有螢幕常亮，重置比賽後釋放」
  2. 「瀏覽器不支援螢幕常亮時計分照常且頁面無錯誤」
  3. 「螢幕常亮申請被拒時計分照常且頁面無錯誤」
- 每個 test 在 `page.goto("/scoreboard")` 之前以 `page.addInitScript` 安裝探針：`window.__wakeLockProbe = { requests: string[], active: number, rejections: string[] }`，監聽 `unhandledrejection` 把每筆原因記入 `rejections`（第一行為 `String(reason)`，即「名稱: 訊息」，其後接 `stack` 供診斷；Firefox 與 WebKit 的 `stack` 不含名稱與訊息，只記 `stack` 會濾不掉噪音；無法轉字串時記固定字串）；以 `Object.defineProperty(Navigator.prototype, "wakeLock", { configurable: true, get })` 換上假實作——
  - 模式 `record`：`request(type)` 記錄 `type`、`active += 1`，回傳一個 `EventTarget` 加上 `release()`（第一次呼叫時 `active -= 1`，回傳 resolved promise）
  - 模式 `unsupported`：getter 回傳 `undefined`
  - 模式 `reject`：`request(type)` 記錄 `type` 後回傳以 `DOMException("…", "NotAllowedError")` 拒絕的 promise
- 頁面錯誤以 `page.on("pageerror")` 收集，沿用 `tests/e2e/specs/match-stage.spec.ts` 的 `KNOWN_DEV_ONLY_NOISE` 過濾（在新檔內自行宣告同一個常數，不跨 spec 匯入）；`rejections` 在 Node 端以同一個常數過濾（regex 只定義一處，頁面內不另寫）。斷言 `pageerror` 過濾後為空、`rejections` 過濾後為空（`toEqual([])`，失敗時直接列出原因）；探針 `reject` 模式的原因 `NotAllowedError: denied by e2e probe` 不符合該 regex，產品碼若漏接仍會使 test 失敗。
- 文案：`import zh from "@/messages/zh-TW.json"`，贏球鈕名稱與比分標籤以 `createTranslator({ locale: "zh-TW", messages: zh, namespace: "scoreboard", onError: (e) => { throw e; } })` 渲染 `panel.winRallyLabel`、`panel.scoreLabel`；重置以 `zh.scoreboard.actions.resetLabel` 與 `zh.scoreboard.resetDialog.confirm` 定位。不寫死任何中文字面量。
- 等待一律以 `expect.poll` 讀探針或可見性斷言，不用 `waitForTimeout`。Strict Mode 下申請可能多於 1 次（Context 第 10 列），test 1 以 `active` 判定持有數，`requests` 只斷言「至少 1 次且每次參數皆為 `"screen"`」。
- 真機（iPhone Safari、Android Chrome）是否真的不鎖屏、與錄影並存時關閉相機後是否仍常亮，列為**使用者手動驗收**，結果記入 runbook「各棒紀錄」，不擋合併。

**Rationale**：Wake Lock 的實際效果（螢幕不熄）在 headless 瀏覽器不可觀察；可觀察的是「何時呼叫 API」與「失敗時頁面不壞」。Context 第 9 列已有同一原則。放在 `tests/e2e/specs/` 讓五個瀏覽器都驗一次「不拋錯」，比只在 Chromium 更貼近「各瀏覽器不支援程度不同」的風險。

**Alternatives considered**：
- **用真的 `navigator.wakeLock`**：各瀏覽器在 headless 下有的拒絕、有的不存在，test 結果依瀏覽器而變，斷不了「持有數為 1」。不選。
- **放到 `recording` project**：只有 Chromium，且與錄影無關。不選。
- **E2E 也模擬頁面隱藏與重新可見**：需要改寫 `document.visibilityState` 並手動 dispatch，等於在 E2E 重做單元測試；單元測試已涵蓋。不選。

### Decision D7：TDD 分層

| 組 | 項目 | 層級 | 紅燈內容（預期） |
|---|---|---|---|
| §2 | `lib/scoreboard/screen-wake-lock.test.ts` 7 個 it | **真紅燈** | 模組尚不存在：vitest 回報該檔 `Failed to resolve import "./screen-wake-lock"`（或同義的模組解析錯誤），0 個 it 執行、1 個 suite 失敗；tsc 有 TS2307（只在 RED 這一個 commit，RED 與 GREEN 須在同一次派工內連續完成，見 environment） |
| §2 | GREEN：新增 `screen-wake-lock.ts` | — | 7 個 it 全綠；tsc exit 0 |
| §3 | `components/scoreboard/Scoreboard.wake-lock.test.tsx` 4 個 it（`vi.mock("@/lib/scoreboard/screen-wake-lock")` 替身） | **真紅燈** | 模組已存在（§2），tsc exit 0；`Scoreboard.tsx` 尚未呼叫 `holdScreenWakeLock`，**預期 4 failed**：前三個 it 斷言「被呼叫」失敗；第四個 it「提示畫面取代計分板時不申請螢幕常亮，回到計分畫面才申請」的「不申請」部分會先通過，但同一個 it 最後「回到計分畫面才申請」斷言失敗 |
| §3 | GREEN：`Scoreboard.tsx` 加 import、`keepScreenAwake` 與 effect | — | 4 個 it 全綠；`components/scoreboard/` 整目錄全綠（既有三檔不改即綠） |
| §4 | `tests/e2e/specs/scoreboard-wake-lock.spec.ts` 3 個 test | E2E 驗收（合併前 gate） | 實作期間不執行；只以 `playwright test --list` 確認 1144 → 1159、53 → 54 files，並跑 tsc 與該檔 ESLint |
| — | `useRecordingSession.test.tsx`「開啟相機且頁面可見時申請螢幕常亮，關閉後釋放」 | regression guard | 檔案不改；§6 全套單元測試時照常綠，`git diff main -- nextjs-pickball/hooks/` 無輸出 |
| §5 | `nextjs-pickball/CLAUDE.md` 文件 | 不適用 TDD | 只改文件 |

**Rationale**：§2 的 RED 是「測試匯入尚不存在的模組」，root `CLAUDE.md`「Hooks」明載這是合法的 RED（型別錯誤會單獨 commit）。§3 刻意把「不申請」與「回到計分畫面才申請」放在同一個 it，避免一個只斷言「沒被呼叫」的 it 在接線前空洞通過；這樣 4 個 it 在接線前都會真的紅。

**Alternatives considered**：
- **§2 拆成多組 RED／GREEN（每個行為一組）**：第一個 GREEN 的「最小實作」很容易順手滿足後面幾組，後面的 RED 會直接綠，只能改標 regression guard，計畫與實際不符的風險高。單一模組、單一函式，一組 RED＋GREEN 最誠實。
- **§2 的 RED 先建一個空殼模組讓 tsc 通過**：空殼屬於實作，不該出現在 `test:` commit；也會讓 RED 變成「行為錯」而非「不存在」，兩者對本模組沒有實質差別。不選。
- **§3 不 mock、直接用真模組＋假 `navigator.wakeLock`**：會把 §2 已驗過的申請細節再驗一次，且 Scoreboard 測試會受可見性與微任務時序影響；接線測試只需確認「何時呼叫、何時停止」。不選。

## 既有測試檔變動清單

**無。** 本 change 不修改任何既有測試檔，包含 `hooks/useRecordingSession.test.tsx`、`hooks/useRecordingSession.en.test.tsx`、`hooks/hooksInventory.test.ts`、`components/scoreboard/Scoreboard.test.tsx`、`Scoreboard.en.test.tsx`、`Scoreboard.locale-switch.test.tsx`、`tests/e2e/specs/scoreboard.spec.ts`。

新增檔：`nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`、`nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`、`nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`、`nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`。修改：`nextjs-pickball/components/scoreboard/Scoreboard.tsx`、`nextjs-pickball/CLAUDE.md`。

若實作中發現既有測試必須修改（例如 `Scoreboard.en.test.tsx` 因接線而失敗），**停下回報 coordinator**，不得自行改測試遷就。

## Risks / Trade-offs

- [Risk] §2 的 RED commit 有 TS2307，主 repo 的 Stop hook 會擋 leader session 結束 → Mitigation：tasks 2.1、2.2 必須在同一次 Implementer 派工內連續完成；leader 在 2.2 commit 之後才可結束回合（environment「注意事項」）。
- [Risk] 既有 `Scoreboard.en.test.tsx` 以 `"playing"` 渲染，接線後會呼叫真的 `holdScreenWakeLock` → Mitigation：happy-dom 沒有 `navigator.wakeLock`，走靜默降級（這正是 D3 的行為）；§3 GREEN 驗收要求 `components/scoreboard/` 整目錄全綠。
- [Risk] 兩處 Wake Lock 實作日後可能分歧（例如一邊修了 iOS 的 bug、另一邊沒修）→ Mitigation：D2 記錄刻意重複的理由；`screen-wake-lock.ts` 檔頭註解指出錄影端有一份對應實作；列為後續候選。
- [Risk] E2E 在 dev server 下受 Strict Mode 影響申請次數 → Mitigation：D6 以 `active`（持有數）判定，不斷言申請次數恰為 1。
- [Risk] 某些瀏覽器的 `Navigator.prototype` 上沒有 `wakeLock`，或在實例上另有定義 → Mitigation：探針以 `configurable: true` 定義在 prototype；若 gate 中某瀏覽器的探針沒生效（test 1 的 `active` 一直為 0），先以 `page.evaluate(() => navigator.wakeLock)` 確認探針是否被蓋掉，屬測試基礎建設問題，不改產品程式碼。
- [Risk] 申請在途時頁面快速「隱藏→回到可見」，可能暫時沒有持有螢幕常亮（verify 第 1 輪 S1）→ 現象：`holdScreenWakeLock` 在 `request` 尚未完成（`requesting` 為真）時，回到可見的那次 `visibilitychange` 因防重入直接返回；原申請若因頁面曾隱藏而被拒，`finally` 只重設 `requesting`、不補申請，直到下一次 `visibilitychange` 才再申請。觸發條件：須在一次申請往返時間內完成「隱藏→可見」，且瀏覽器因隱藏而拒絕該次申請，機率很低。為何接受：`hooks/useRecordingSession.ts` 的錄影常亮是同一寫法，不是本 change 引入的退步；修正需新增「被拒後若仍可見即補申請」的行為與 Scenario，且會讓計分板與錄影兩處的重試語意分歧，應一併評估（D2）。恢復方式：使用者下一次切換頁面可見性（切到其他 App 再回來、鎖屏再解鎖）即重新申請；計分本身不受影響。列入 runbook 後續候選（見 Open Questions）
- [Risk] 真機上 iOS Safari 對 Wake Lock 的支援有版本差異（16.4 起支援；加到主畫面的模式在較舊版本曾失效）→ Mitigation：靜默降級保證不壞；手動驗收記錄機型與版本，若不生效列後續候選，不在本 change 加替代方案（Non-Goals）。

## Migration Plan

無資料或部署遷移。前端單獨部署即可，不影響部署順序（後端未改）。回滾即 revert 本分支的合併 commit。

## Open Questions

> **coordinator 裁定（2026-12-10）**：第 1 點採本 design（`lib/` 模組＋元件 effect，不新增 hook 檔）。第 2 點採本 design（提示畫面取代計分畫面時不持有常亮）。

1. **（coordinator 確認）不新增 hook 檔，改用 `lib/` 模組＋元件 effect（D1）**：與 coordinator「新增獨立 hook」的傾向不同，理由是 `hooksInventory.test.ts` 讀主 spec。若 coordinator 偏好 `hooks/useScreenWakeLock.ts`，需同時決定：(a) 授權 apply 期間把主 spec `pickleball-guide-page` 歸屬清單的 scoreboard 那一句加上 `useScreenWakeLock`（前例 `f46b053`），並在 delta 加 MODIFIED「互動行為由三支 hooks 提供且各有 smoke test」；或 (b) 接受 `hooksInventory.test.ts` 紅到封存。propose 建議維持 D1。
2. **（coordinator 確認）D4 的補充條件**：場次失效或資料等待／載入中以提示取代計分畫面時不持有常亮。若 coordinator 認為應嚴格只看 `status`，需刪 D4、改 delta「計分進行中保持螢幕常亮」本文與 Scenario「提示畫面取代計分畫面時不持有螢幕常亮」、test-plan 與 tasks 3.1 對應的 it。

### apply 1.2 查證結果（2026-12-10，分支起點 `main@b7be1356`）

- ① `git log --oneline 3ce367f0..main` 有 53 個 commit（本 change 的 propose `0ba72c75`、P3～P7 的 propose、P0 `windows-test-compat` 的實作與封存、runbook）。`git diff 3ce367f0 main --stat` 共 85 檔，限於 `.gitattributes`、三個 `CLAUDE.md`、兩個 `vitest.config.ts`、`components/guide/client-data-imports.test.ts`、`hono-pickball/scripts/seed-test-account.ts`、兩個 E2E helper、`openspec/`（其他 change 與 `dev-workflow` 主 spec）、runbook。以 `git diff 3ce367f0 main --stat -- nextjs-pickball/lib/scoreboard nextjs-pickball/components/scoreboard nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts nextjs-pickball/CLAUDE.md nextjs-pickball/hooks openspec/specs/scoreboard/spec.md` 檢查 proposal Impact、`hooks/useRecordingSession*`、`hooks/hooksInventory.test.ts` 與 `scoreboard` 主 spec：**無輸出**，符合
- ② Context 逐列核對，全部符合：`hooks/useRecordingSession.ts` 第 84 行 `wakeLockFailed` 起、第 85～134 行為螢幕常亮 effect（`cameraOn`、`requesting`、`cancelled`、`release` 事件、`visibilitychange`）；`Scoreboard.tsx` 的 hook 呼叫在第 75～144 行，早退在第 150 行（`bindingStatus === "missing"`）與第 162 行（`isContentBlocked(syncStatus)`）；`hooks/hooksInventory.test.ts` 以 `readFileSync` 讀 `openspec/specs/pickleball-guide-page/spec.md`；`Scoreboard.en.test.tsx` 第 55 行為 `status: "playing"`；`StatusSchema` 仍在 `packages/pickball-core/src/scoreboard/types.ts:5`
- ③ 四個新檔（`lib/scoreboard/screen-wake-lock.ts`、`screen-wake-lock.test.ts`、`components/scoreboard/Scoreboard.wake-lock.test.tsx`、`tests/e2e/specs/scoreboard-wake-lock.spec.ts`）皆不存在
- ④ `DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict`：`Change 'scoreboard-wake-lock' is valid`，無 WARNING
- 結論：與 design 假設一致，無需 coordinator 裁定

### apply 完成狀態（2026-12-11，leader）

- tasks §1～§6.5 全部完成並 commit；6.6～6.10 留給 coordinator 與使用者。三組 Stage 1／Stage 2 與 Final 皆 PASS／APPROVED，無 critical／important；所有 minor 皆記於 tasks 6.5，均未要求修改
- 供 coordinator 參考（不阻擋）：
  1. Final 的 minor：`nextjs-pickball/CLAUDE.md` 新增的「由 `Scoreboard.tsx` 依計分狀態呼叫」比 D4 實際條件（另排除場次失效與資料未就緒）粗略，不矛盾；是否在 verify 時收斂由 coordinator 決定
  2. B 組 Stage 2 的 minor：沒有單元測試直接覆蓋「已持有 → `syncStatus` 轉為 `loading`／`load-failed` 時呼叫停止函式」（delta 本文要求此行為，test-plan 未列；實作以同一個布林翻轉處理）
  3. C 組 Stage 2 的 minor：E2E 探針的 `unhandled` 計數未套用 `KNOWN_DEV_ONLY_NOISE` 過濾——**已處理**（verify 第 1 輪 S2，commit `250f35f3`）：探針改記錄原因字串 `rejections`，與 `pageerror` 套用同一個過濾，見 D6
  4. 環境：本機編輯時 root 的 PostToolUse 逐檔 ESLint hook 每次回報 `Can't spawn program: program not found`（corepack），三組 Implementer 皆改以 `pnpm --filter ./nextjs-pickball exec eslint <檔案>` 手動驗證 exit 0；hook 本身未改動（`hooks/**`、`.claude/**` 不在範圍）
  5. 封存模擬執行時已跨日，封存目錄名為 `2026-12-11-scoreboard-wake-lock`

### verify 第 1 輪的後續候選（2026-12-11）

- **申請在途時快速「隱藏→可見」可能暫時不持有**（verify 第 1 輪 S1，詳見 Risks）：不在本 change 修，**列入 runbook 後續候選**（runbook 由 coordinator 更新）。日後若修，應同時評估 `hooks/useRecordingSession.ts` 的同一寫法，讓兩處重試語意一致

## Verify 處置紀錄

### 第 1 輪（2026-12-11，對象 `9545ed31`）：CRITICAL 0／WARNING 0／SUGGESTION 3

- **S1**（`nextjs-pickball/lib/scoreboard/screen-wake-lock.ts:29、43-45`）：申請在途時頁面快速「隱藏→可見」，回到可見的那次申請因防重入直接返回；原申請若因頁面曾隱藏而被拒，`finally` 不補申請，要等下一次 `visibilitychange` 才恢復持有。
  - 處置：**不改程式碼**，記入 Risks，並在 Open Questions 註明列入 runbook 後續候選（runbook 由 coordinator 更新）。
  - 不在本 change 修的理由：與 `hooks/useRecordingSession.ts` 同一寫法，不是新退步；修正需新增行為與 Scenario，並會讓計分板與錄影的重試語意分歧。
  - commit：`045970b9`
- **S2**（`nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts:48、135、150、166`）：`pageerror` 有套用 `KNOWN_DEV_ONLY_NOISE`，但探針的 `unhandledrejection` 無條件計數，dev-only 的 `ChunkLoadError`（hmr-client）rejection 會讓斷言偶發失敗。
  - 處置：**修正**。探針改記錄原因字串 `rejections: string[]`：第一行 `String(reason)`，其後接 `stack`；無法轉字串時記 `"[unstringifiable rejection]"`。
  - 過濾：Node 端以 `unexpectedRejections()` 套用同一個 `KNOWN_DEV_ONLY_NOISE`（regex 仍只定義一處），三個 test 改斷言 `expect(unexpectedRejections(await readProbe(page))).toEqual([])`。
  - 斷言不變空洞：`reject` 模式的原因 `NotAllowedError: denied by e2e probe` 經 `node -e` 實測不符合該 regex。
  - test 名稱、數量不變。實跑驗收：tsc exit 0、該檔 ESLint 0 errors、`--list` 1159／54（新檔 15 行）。未執行 playwright。D6、test-plan 三列 E2E、「apply 完成狀態」第 3 項同步更新。
  - 審查：Implementer（sonnet）完成後，Stage 2（opus）**APPROVED**（無 critical／important）。三個重點的結論：過濾不空洞，regex 不跨行，噪音以外的項目不會被濾掉；被拒情境仍有效，時序與修正前相同；五個瀏覽器皆可行。
  - Stage 2 minor 一：`unexpectedRejections` 內 filter 參數名 `reason` 比實際內容（含 stack 的整段文字）窄，純命名，未改。
  - Stage 2 minor 二：與本修正無關的既有現象，未實測。Turbopack 是建好 `Error` 後才設定 `name = 'ChunkLoadError'`，`collectPageErrors` 只比對 `error.message`，`pageerror` 的噪音過濾是否真的有效取決於 Playwright 各引擎的轉換方式；`match-stage.spec.ts` 等既有 spec 同寫法，不在範圍，供 6.6 gate 判讀參考。
  - commit：`250f35f3`
- **S3**（`test-plan.md` 的「E2E 不含寫死中文」列、`execution-plan.md` 派工單必帶 g. 與 Group C 勾選項）：中文字面量規則只豁免 `test(...)` 名稱，未涵蓋 `test.describe(...)`。
  - 處置：三處一律改為「除 `test(...)`／`test.describe(...)` 名稱與註解外」。
  - commit：`045970b9`
- 本輪處置後 `DO_NOT_TRACK=1 openspec validate scoreboard-wake-lock --strict`：valid，0 WARNING
