# Test Plan: improve-tour-two-bounce-and-landscape

> 路徑皆在 `nextjs-pickball/` 下。共 14 個新 it，全部是真紅燈。
> E2E 新增 2 個 test：`specs/tour.spec.ts` 1 個（五個瀏覽器 project 各跑一次）、`i18n/tour.spec.ts` 1 個，列表共 ＋6。E2E 不走紅燈流程，合併前 gate 才執行。
> 中英文期望值一律讀自 `messages/*.json` 的 `tour`；spec 已列出字面值的中文說明另以字面值斷言一次。

## tour-experience

### Requirement: 兩跳規則 stage 的內容

檔案：`components/tour/stages/twoBounceScene.test.ts`（新，前 6 列）、`components/tour/stages/TwoBounceStage.test.tsx`（新，第 7～9 列）、第 10、11 列見欄內。

場景測試以 `Array.from({ length: 1001 }, (_, i) => i / 1000)` 取樣；觸地定義為球心 y 與 `GROUND_Y - BALL_RADIUS` 相差小於 1e-6。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 發球與回發球都先落地，才被下一拍擊出 | 發球與回發球都先落地才被擊出 | 取樣中觸地恰 2 次，進度依序等於 `BOUNCE_MARKS` 的 `appearAt`，且 `SHOT_MARKS[0] < BOUNCE[0] < SHOT_MARKS[1] < BOUNCE[1] < SHOT_MARKS[2]` | 規則本身 | unit |
| 第四拍在廚房外凌空截擊，之前沒有第三次落地 | 第四拍是凌空截擊 | 進度 ≥ `SHOT_MARKS[2].appearAt` 的球心 y 都小於觸地高度；`ballPosition(1)` 的 x > `NET_X + 200 * 7 / 22`（半場 200 單位為 22 呎，廚房 7 呎） | 不可示範另一個犯規 | unit |
| 三次過網都高於網頂 | 每次過網都高於網頂 | 相鄰取樣跨越 `NET_X` 恰 3 次，每次兩點的 y ＋ `BALL_RADIUS` 都小於 `NET_TOP_Y` | 路線合理 | unit |
| 球的移動連續且不會穿過地面 | 球不會瞬間跳動 | 相鄰兩點距離 < `BALL_RADIUS`；y 都 ≤ 觸地高度 | 分段銜接錯誤時會跳動 | unit |
| 軌跡點都在球實際經過的位置上 | 軌跡與球的路線相同 | 每個 `TRAIL_DOTS` 的 `[x, y]` `toEqual` `ballPosition(appearAt)`；至少 40 點 | 修正現行不重合 | unit |
| 終點畫面看得到四拍編號、兩次落地與完整軌跡 | 終點畫面的標記完整 | `SHOT_MARKS`（4）、`BOUNCE_MARKS`（2）、`TRAIL_DOTS` 的 `markOpacity(1, appearAt)` 都為 1 | 減少動態的內容 | unit |
| 圖外依序列出四拍並顯示一行說明 | 不必操作就看得到規則 | `ol > li` 的文字為四項；正常說明沒有 `invisible`、犯規說明有；畫面沒有「犯規」 | golden path | unit |
| 減少動態時直接顯示四拍編號與兩次落地 | 減少動態 | `vi.mock("@/hooks/useReducedMotion", …)` 回 `true`；`[data-mark="shot"]` 4 個、`[data-mark="bounce"]` 2 個，`opacity` 屬性都為 `"1"`（motion 對 SVG 元素輸出屬性，不是 style） | 現行終點畫面沒有資訊 | unit |
| 英文語系的兩跳規則與犯規對照為英文 | 英文語系 | `li` 文字等於 `en` 的四個值；切換前後的 `textContent` 都不符合 `CJK_PATTERN`；切換後含 `en.fault` | 雙語 | unit |
| stage 可自訂進場動畫的秒數與速度（`components/tour/shared/ScrollTimelineProvider.test.tsx`） | 演出時間 | `useStageProgress(ref, { duration: 4.8, ease: "linear" })` → `useEnterAnimationProgress` 的第二個參數 `toEqual` `{ duration: 4.8, ease: "linear", root: undefined }` | 接線 | unit |
| 以自訂的秒數與速度啟動動畫（`hooks/useEnterAnimationProgress.test.ts`） | 演出時間 | 傳入同樣設定並進入視窗 → `animate` 的第三個參數 `toEqual` `{ duration: 4.8, ease: "linear" }`；不傳設定 → `{ duration: 1.5, ease: "easeOut" }` | 預設值不可改變 | unit |

`TwoBounceStage.test.tsx` 每個 it 之後還原語系與 mock；「減少動態」以外的 it 讓 mock 回 `false`。說明文字以 `screen.getByText` 取得後檢查 `classList`，因為 happy-dom 不計算 Tailwind 樣式。

### Requirement: 直接截擊回發球的犯規對照

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 犯規對照停在回發球落地之前，擊球點在廚房外（`twoBounceScene.test.ts`） | 停在回發球落地之前 | 在 `EARLY_VOLLEY_AT`：`markOpacity` 對第一次落地為 1、第二次落地與第 3 拍為 0；球 y ＜ 觸地高度、x < `NET_X - 200 * 7 / 22`；`EARLY_VOLLEY_SERVER_X` 與球的水平距離等於 `ballPosition(0)` 與 `serverX(0)` 的水平距離（`toBeCloseTo`） | 規則 10.A.2，且不可混入廚房犯規 | unit |
| 按下後顯示犯規與原因，再按一次恢復（`TwoBounceStage.test.tsx`） | 切換與恢復 | 點擊後出現「犯規」，兩種說明的 `invisible` 對調，按鈕為「回到正確打法」；再點一次全部恢復 | golden path | unit |

### Requirement: 互動體驗在手機橫放時不裁切

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點（`app/globals.short-viewport.test.ts`，新） | 矮視窗樣式的生效範圍 | `compileGlobals(["max-md:h-[200px]", "short:h-[170px]"])`：`.short\:h-\[170px\]` 的 `cssBlock` 含 `@media (min-width: 480px) and (max-height: 480px)`；它在全文的位置大於 `.max-md\:h-\[200px\]` | 變體不存在時 class 會無聲失效 | unit |
| 手機橫放時互動體驗不裁切且不與跳過按鈕重疊（`tests/e2e/specs/tour.spec.ts`） | 中文互動體驗橫放 | 對 `LANDSCAPE_VIEWPORTS` 逐一呼叫 `expectTourFitsNarrowViewport` | 真實版面 | e2e |
| 手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊（`tests/e2e/i18n/tour.spec.ts`） | 英文互動體驗橫放 | 同上，按鈕名稱取自 `en.json` | 英文較長 | e2e |

### Requirement: 標題不與左側進度條重疊

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍（`tests/e2e/i18n/tour.spec.ts`，既有，末尾加檢查） | 英文標題在常見手機寬度避開進度條 | 見 design D6：五種寬度、六個 stage，`h2` 與 `ol` 的文字外框都不與 `[role="progressbar"]` 相交 | 元素外框是整欄寬，要量實際文字 | e2e |

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 320px 寬時互動體驗不裁切且不與跳過按鈕重疊（既有，不改） | 320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊 | 新的兩跳規則段落也要通過 | regression guard | e2e |
| 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊（既有，不改） | 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊 | 同上 | regression guard | e2e |
| 375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍（既有，既有斷言不改） | 375px 以上的版面不變 | 同上；另以 tasks 6.2 的 token 比對驗收 | regression guard | e2e |

### Requirement: 互動體驗的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文互動體驗頁的文字與無障礙名稱與變更前逐字相同（既有，只更新快照） | 中文互動體驗逐字不變 | 差異只在兩跳規則段落標題之後；`emphasis`、`ariaLabels` 不變 | regression guard：GREEN 後轉紅屬預期，核對後以 `-u` 更新 | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本 repo 慣例以繁體中文描述行為）

## 審查後補上

| Test name | Scenario | Assertion | Tier |
|-----------|----------|-----------|------|
| 小螢幕樣式在窄螢幕與較矮的直放手機生效，並蓋過寬度斷點（`app/globals.short-viewport.test.ts`） | 小螢幕樣式的生效範圍 | 編譯後的媒體條件與順序（真紅燈） | unit |
| 演出等速且在 5 秒內結束（`TwoBounceStage.test.tsx`） | 演出時間 | `useEnterAnimationProgress` 收到的 `duration` 大於 1.5、不超過 5，`ease` 為 `linear`（regression guard） | unit |
| 犯規對照停在回發球落地之前，發球員移到球旁（同檔） | 犯規對照的畫面 | 四拍 1、1、0、0，落地 1、0，球與發球員的 `transform`（regression guard） | unit |
| 直放高度較矮時（英文）互動體驗不裁切且不與跳過按鈕重疊（兩個 `tour.spec.ts`） | 較矮的直放手機 | `SHORT_PORTRAIT_VIEWPORTS` 三種尺寸 | e2e |
