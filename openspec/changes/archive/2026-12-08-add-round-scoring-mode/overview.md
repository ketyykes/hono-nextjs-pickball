# Overview: add-round-scoring-mode

## Scope

對戰頁的本輪設定多一個「計分方式」，這一輪所有場地的計分板都照它計分（發球得分或落地得分）。開始計分後鎖定。依賴 `add-rally-scoring-mode`，須在它合併封存後才開始。

**Size**: large — 5 個 capability（`round-lifecycle`、`match-stage`、`scoreboard`；`pickball-core` 只改錯誤碼例外句、`user-data-sync` 只改等待中操作計數），橫跨核心、前端、後端測試，tasks 約 30 項，且有 19 個既有測試檔要補一行。
**Frontend involved**: yes — 對戰頁新增選擇器、綁定計分板的唯讀文字改變。
**DB schema touched**: no — 回合整份存成 JSON，新欄位帶預設值。
**Data migration**: no — 舊的本機回合、雲端回合與備份讀回時補為發球得分制。
**Cross-component flow**: no — 仍是同步的「對戰頁 → 回合 → 計分板槽 → 回填」。

---

## What Changes

- 回合新增 `scoringMode`（預設 `sideOut`），產生本輪時決定，開始計分前可改。
- 對戰頁在目標分數下方新增「計分方式」選擇器；鎖定判定與目標分數共用。
- 進入計分板時，該場的初始狀態帶入該輪的計分方式。
- 綁定計分板的唯讀文字在落地得分制時顯示「本輪落地 15 分制」。

Before / after 對照：

```
=== Before ===
本輪設定: 對戰方式 / 場地數 / 目標分數 / 計時
進入計分板 -> 一律發球得分制

=== After ===
本輪設定: 對戰方式 / 場地數 / 目標分數 / 計分方式 / 計時
進入計分板 -> 依本輪的計分方式 (發球得分 或 落地得分)
開始計分後: 目標分數、計分方式、計時 一起鎖定
舊回合 / 舊備份 (沒有這個欄位) -> 視為發球得分
```

---

## UI Mockups

對戰頁的本輪設定與綁定計分板的設定列。

```
=== State 1: 對戰頁本輪設定（before）===

┌──────────────────────────────┐
│ 對戰方式                      │
│ (●) 單打  ( ) 雙打            │
│ 場地數  [-]  2  [+]           │
│ 目標分數                      │
│ (●) 11  ( ) 15  ( ) 21        │
│ 計時                          │
│ (●) 不計時 ( ) 10 ( ) 15 ...  │
│ [產生本輪對戰]                │
└──────────────────────────────┘


=== State 2: 加入計分方式（after，尚無回合）===

┌──────────────────────────────┐
│ 對戰方式                      │
│ (●) 單打  ( ) 雙打            │
│ 場地數  [-]  2  [+]           │
│ 目標分數                      │
│ (●) 11  ( ) 15  ( ) 21        │
│ 計分方式                      │ ← 新增
│ (●) 發球得分  ( ) 落地得分    │
│ 計時                          │
│ (●) 不計時 ( ) 10 ( ) 15 ...  │
│ [產生本輪對戰]                │
└──────────────────────────────┘
              │
              │ 選「落地得分」後產生本輪；某場打了一球
              ▼

=== State 3: 本輪已開始計分（鎖定）===

┌──────────────────────────────┐
│ 目標分數                      │
│ (●) 11  ( ) 15  ( ) 21  ░░░░  │
│ 本輪已開始計分，目標分數不可  │
│ 更改。                        │
│ 計分方式                      │
│ ( ) 發球得分  (●) 落地得分 ░░ │ ← disabled
│ 本輪已開始計分，計分方式不可  │ ← 說明原因
│ 更改。                        │
└──────────────────────────────┘


=== State 4: 綁定計分板設定列（落地得分制的回合）===

┌──────────────────────────────────────────┐
│ 場地 3  [先發：我方 ▼]  本輪落地 15 分制 │ ← 原為「本輪 15 分制」
│ [返回對戰]                          [⛶]  │
├──────────────────────────────────────────┤
│ 小明 小華 · 落地 15 分制                  │
│              0                            │
│ ● 右場                                    │ ← 沒有發球員編號
│           [贏這球 +]                      │
└──────────────────────────────────────────┘


=== State 5: 綁定計分板設定列（發球得分制的回合，不變）===

┌──────────────────────────────────────────┐
│ 場地 3  [先發：我方 ▼]  本輪 15 分制     │
│ [返回對戰]                          [⛶]  │
└──────────────────────────────────────────┘
```

---

## Architecture

計分方式從本輪設定到計分板槽的資料流。

```
RoundControls ──(無回合) onSettingsChange──► RoundSettings.scoringMode
     │                                            │ 產生本輪
     │                                            ▼
     │                                   createRound({ scoringMode })
     │                                            │
     └──(有回合, 未鎖定) setScoringMode──► Round.scoringMode
                                                  │
              isTargetScoreLocked ◄───────────────┤ (鎖定判定共用)
                                                  │
                                                  ├──► matchmaker:round:v1
                                                  ├──► PUT /api/matchmaker/round
                                                  └──► 備份 JSON
                                                  │ 進入計分板
                                                  ▼
                                   buildMatchSlotSeed(round, match, players)
                                                  │
                                                  ▼
                              計分板槽 ScoreboardState.scoringMode
                              (規則與畫面由 add-rally-scoring-mode 提供)
```

---

## Task Tree

各組的依賴關係（A 核心 → B 對戰頁 → C 計分板綁定 → D E2E）。

```
1. 對齊與查證 (leader)
2. 核心: 回合欄位與相容 (A)
├── 2.1 RED  schema / createRound / 舊備份
├── 2.2 GREEN 欄位、常數、createRound、既有 fixture 補一行
└── 2.3 RED(guard) 值域一致、重排與換人保留
3. 核心: setScoringMode (A)            depends on 2
7. 後端: 雲端保存測試 (A)               depends on 2
4. 前端: 本輪設定與 store (B)           depends on 3
├── 4.1-4.2 RoundSettings
└── 4.3-4.4 useRoundStore / useRemoteRoundStore
5. 前端: 對戰頁選擇器 (B)               depends on 4
6. 前端: seed 與綁定計分板 (C)          depends on 5
8. E2E 撰寫 (D)                         depends on 6
9. 驗收                                 depends on 7, 8
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `packages/pickball-core/src/matchmaker/round-types.ts` | modify（新欄位、常數） | medium |
| `packages/pickball-core/src/matchmaker/round.ts` | modify（`createRound`、`setScoringMode`） | medium |
| `nextjs-pickball/lib/matchmaker/round-settings.ts` | modify | low |
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | modify（seed） | low |
| `nextjs-pickball/lib/matchmaker/round-store-failure.ts` | modify（型別） | low |
| `nextjs-pickball/hooks/useRoundStore.ts`、`useRemoteRoundStore.ts` | modify（新入口） | medium |
| `nextjs-pickball/components/matchmaker/RoundControls.tsx` | modify（選擇器） | medium |
| `nextjs-pickball/app/[locale]/matchmaker/page.tsx` | modify（接線） | low |
| `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` | modify（唯讀文字） | low |
| `nextjs-pickball/messages/{zh-TW,en}.json` | modify（5 個 key） | low |
| 19 個既有測試／fixture 檔 | modify（各補一行） | low |
| `hono-pickball/src/**` | 不改 | — |
