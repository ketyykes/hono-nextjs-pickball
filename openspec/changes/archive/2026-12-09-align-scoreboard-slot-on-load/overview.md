# Overview: align-scoreboard-slot-on-load

## Scope

計分板頁在綁定場次且還沒開打時，自己在載入、切回頁面、取得焦點時重讀本輪設定；本機模式另在同一瀏覽器其他分頁改了回合時即時更新。目標分數或計分方式不同時對齊分槽（本機寫回 localStorage、雲端以版本 PUT）。已開打的場次一律不動，不做輪詢與推播。

**Size**: large — tasks 約 25 項（含 9 項驗收與 coordinator 工作）即命中 >20；實際只影響 2 個 capability（新增 4 條、修改 3 條），只動前端 4 個產品檔（1 個新檔）。
**Frontend involved**: yes — 沒有新畫面或新文案；已開著或重新開啟的計分板設定列與名稱行會改顯示本輪設定。
**DB schema touched**: no — 分槽與回合的資料形狀不變，後端不改。
**Data migration**: no — 既有不一致的 `setup` 分槽在下次載入或切回頁面時才對齊。
**Cross-component flow**: yes — 瀏覽器事件 → 讀回合（雲端為非同步 GET）→ reducer 判定 → 最新優先儲存 PUT，與使用者計分有順序敏感的競態。

---

## What Changes

- 新增純函式 `alignSlotWithRound`（以回合的兩項設定呼叫 C3 的 `alignSetupSlot`）與計分板對齊動作 `ALIGN_WITH_ROUND`（`applySlotAction`，在 reducer 內判定）。
- 新檔 `slot-round-recheck.ts`：`subscribePageRevisit` 訂閱 `visibilitychange`／`focus`／（本機）`storage`；`createRemoteRoundReader` 單一在途讀雲端回合。
- `useScoreboardStore` 在綁定且 `setup` 時接線；本機 store 與雲端分槽 store 接受對齊動作。
- 雲端讀取失敗不提示、不阻擋；登入時不碰本機回合與分槽。

Before / after 對照：

```
情境: 計分板頁開著第一場(未打球, 本輪 11 分) -> 主持人改為 15 分/落地得分

=== Before ===
重新整理 / 直接輸入網址:   本輪 11 分制          <- 不經入口, 不對齊
切回這個分頁:               本輪 11 分制          <- 不更新
另一分頁改了本機回合:       本輪 11 分制          <- 不更新

=== After ===
重新整理 / 直接輸入網址:   本輪落地 15 分制      <- 載入時重讀
切回這個分頁 / 取得焦點:   本輪落地 15 分制      <- 重新可見時重讀
另一分頁改了本機回合:       本輪落地 15 分制      <- storage 事件, 只限本機
一直亮著且沒切換的裝置:     本輪 11 分制          <- 已知限制, 請場邊重新整理

已開打的場次 (打過至少一球): Before / After 都原樣保留
```

---

## UI Mockups

計分板頁沒有新元件，只有設定列的唯讀文字與名稱行隨對齊改變。

```
=== State 1: 載入當下, 分槽仍是舊設定 (本機一幀 / 雲端到回合 GET 完成前) ===
┌──────────────────────────────────────────────┐
│ [返回對戰]  場地 1   本輪 11 分制    [專注]  │
├──────────────────────┬───────────────────────┤
│ 我方 · 11 分制       │ 對方 · 11 分制        │
│        0             │        0              │
│   [我方贏這一球+]    │   [對方贏這一球+]     │
└──────────────────────┴───────────────────────┘
                         │ 讀到本輪 15 分 / 落地得分
                         ▼
=== State 2: 對齊後 (先發球方維持先前選的那一方) ===
┌──────────────────────────────────────────────┐
│ [返回對戰]  場地 1   本輪落地 15 分制 [專注] │
├──────────────────────┬───────────────────────┤
│ 我方 · 落地 15 分制  │ 對方 · 落地 15 分制   │
│        0             │        0              │
└──────────────────────┴───────────────────────┘

=== State 3: 雲端對齊寫入遇到另一裝置已開打 (409) ===
┌──────────────────────────────────────────────┐
│ 資料已在其他裝置更新, 已重新載入最新資料     │ <- 既有 conflict 提示
│ [返回對戰]  場地 1   本輪 11 分制    [專注]  │ <- 已開打的分槽
│ 我方 · 11 分制  3    │ 對方 · 11 分制  1     │
└──────────────────────────────────────────────┘

=== State 4: 雲端回合讀取失敗 ===
畫面與 State 1 相同, 不顯示任何新提示, 可照常計分
```

---

## Architecture

回合相依只出現在 `lib/matchmaker/` 兩個檔與選擇器；`components/scoreboard/`、`lib/scoreboard/` 不碰回合。

```
 app/[locale]/scoreboard/page.tsx
            │ matchId
            ▼
 components/scoreboard/Scoreboard.tsx      (不改)
            │ useScoreboardStore(matchId)
            ▼
 hooks/useScoreboardStore.ts  ── 選擇器 ───────────────────────┐
   │ local store: useReducer(applySlotAction)                   │
   │ remote slot: hooks/useRemoteMatchSlotStore.ts              │
   │              trackedReducer(applySlotAction)               │
   │                                                            │
   │ 內部接線: 綁定 + setup 時                                  │
   │   ├─ local : readRound() ─────────► dispatch ALIGN         │
   │   └─ remote: createRemoteRoundReader ─► dispatch ALIGN     │
   │   subscribePageRevisit(check, { watchLocalRound })         │
   ▼                                                            │
 lib/matchmaker/scoreboard-binding.ts                           │
   alignSetupSlot (C3)  <── alignSlotWithRound <── applySlotAction
 lib/matchmaker/slot-round-recheck.ts  <────────────────────────┘
   subscribePageRevisit / createRemoteRoundReader
            │                          │
            ▼                          ▼
 lib/matchmaker/round-storage.ts   lib/sync/round-api.ts
   readRound (matchmaker:round:v1)   fetchRemoteRound (GET round)
```

---

## Sequence Diagram

雲端模式的關鍵路徑與兩個失敗分支（本機路徑相同，只是讀回合為同步、寫入為 localStorage）。

```
 Browser     Selector      Reader      round API   SlotStore    slots API
   │            │             │             │           │            │
   │ load ─────►│ bound+setup │             │           │            │
   │            │── read() ──►│── GET ─────►│           │            │
   │ focus ╌╌╌╌►│── read() ──►│ 在途,忽略   │           │            │
   │            │             │◄── round ───│           │            │
   │            │◄─ onRound ──│             │           │            │
   │            │── dispatch ALIGN ────────────────────►│            │
   │            │             │             │  reducer: setup?       │
   │            │             │             │  是 -> 對齊, dirty     │
   │            │             │             │           │── PUT v ──►│
   │            │             │             │           │◄── ok v+1 ─│
   │            │             │             │           │            │
 失敗分支 A: 讀取期間使用者先按了贏球                                 │
   │ click ╌╌╌╌►│── RALLY_WON ─────────────────────────►│ playing    │
   │            │◄─ onRound ──│             │           │            │
   │            │── dispatch ALIGN ────────────────────►│ 原參考,不寫│
 失敗分支 B: 另一裝置已先寫入                                         │
   │            │             │             │           │── PUT v ──►│
   │            │             │             │           │◄── 409 ────│
   │            │             │             │           │── GET ────►│
   │            │             │             │           │◄ playing ──│
   │            │             │             │  HYDRATE + conflict 提示│
 回合 GET 失敗 / 離線: Reader 不呼叫 onRound, 畫面與狀態不變            
```

---

## Task Tree

各組依序派工（A 純函式 → B 事件與讀取器 → C hooks 接線 → D E2E）。

```
1. 對齊與查證 (leader)
2. A: alignSlotWithRound / applySlotAction
├── 2.1 RED  3 it (import * as 轉型)
├── 2.2 GREEN
└── 2.3 REFACTOR
3. B: slot-round-recheck                      depends on 2
├── 3.1 RED  骨架 + 5 it
├── 3.2 GREEN
└── 3.3 REFACTOR
4. C: 雲端分槽 store 接受對齊動作              depends on 2
├── 4.1 RED  1 it (as unknown as Action)
├── 4.2 GREEN
└── 4.3 REFACTOR
5. C: 選擇器接線                               depends on 3, 4
├── 5.1 RED  5 真紅燈 + 1 regression guard
├── 5.2 GREEN
└── 5.3 REFACTOR
6. D: E2E 撰寫 (不執行)                        depends on 5
7. 驗收 (7.1-7.5 leader, 7.6-7.9 coordinator)  depends on 6
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | modify（新增 `alignSlotWithRound`、`SlotAction`、`applySlotAction`） | low |
| `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` | add | medium |
| `nextjs-pickball/hooks/useRemoteMatchSlotStore.ts` | modify（reducer 接受對齊動作） | medium |
| `nextjs-pickball/hooks/useScoreboardStore.ts` | modify（本機 reducer、選擇器接線） | high |
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`、`hooks/useRemoteMatchSlotStore.test.tsx`、`hooks/useScoreboardStore.test.tsx` | modify（新增 it） | low |
| `nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts` | add | low |
| `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts` | modify（新增 4＋2 個 test） | low |
| `components/scoreboard/**`、`lib/scoreboard/**`、`hono-pickball/**`、`packages/pickball-core/**`、`messages/*.json` | 不改 | — |
