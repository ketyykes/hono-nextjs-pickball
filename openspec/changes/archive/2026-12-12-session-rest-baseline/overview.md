# Overview: session-rest-baseline

## Scope

讓每一次球聚都能從公平的起點開始。對戰頁新增「開新球聚」，二次確認後清掉目前回合與計分進度，並把所有人的休息次數歸零。另外，恢復出場或新加入的人，休息次數改從「其他出場中參賽者的最小值」起算，只升不降。候選排序本身完全不改。

**Size**: large — 橫跨核心套件、後端、前端三個 workspace，共 4 個 capability、10 條 delta Requirement，新增 1 個後端端點。
**Frontend involved**: yes — 對戰頁新增按鈕、停用說明與確認框；名單的恢復出場與新增改變休息次數。
**DB schema touched**: no — 沿用既有四張表，只新增一條 batch 寫入；無 migration。
**Data migration**: no — 既有 `restCount` 原樣保留，之後的操作才套用新規則。
**Cross-component flow**: yes — 雲端開新球聚經回合命令佇列送到新端點，回應再更新名單 store。

---

## What Changes

- 核心新增 `matchmaker/rest-baseline`，提供四個純函式：`restBaseline`、`restCountOnJoin`、`newSessionRestResets`、`canStartNewSession`。
- `addPlayer`（含 CSV 匯入）與恢復出場套用基準；JSON 還原與匯入 API 保留原值。
- 回合 store 新增 `startNewSession()`：本機直接清除；雲端排入佇列，呼叫 `POST /api/matchmaker/new-session`。
- 後端新端點以單一 batch 完成四件事：提高版本下限、刪除分槽、刪除回合、所有參賽者 `restCount` 歸零且 `version + 1`。
- 對戰頁新增 `NewSessionDialog`，翻譯 key 在 `matchStage.newSession`。

```
=== Before ===
new player            : restCount = 0          -> waits until others drop to 0
bring back (paused)   : restCount unchanged    -> may sit many rounds
next week's session   : restCount carried over -> no way to reset
reset roster          : deletes players + history (too destructive)

=== After ===
new player            : restCount = min(restCount of active players), or 0
bring back (paused)   : restCount = max(own, min of other active players)
Start new session     : every restCount -> 0 (incl. sitting out),
                        current round + timer + match slots cleared,
                        rating / gamesPlayed / history / settings kept
candidate ordering    : unchanged (restCount desc, rating desc, roster order)
```

---

## UI Mockups

```
=== State 1: match page, round in progress ===

┌──────────────────────────────────────────────────────────┐
│ Matchmaker                                               │
│ (●)Singles ( )Doubles   Courts [-] 2 [+]   Target 11     │
│ [Generate this round]  [Reset / reshuffle]               │  <- RoundControls
│ [Start new session]                                      │  <- NEW, enabled
│ ┌──────────── Court 1 ───────────┐ ┌──── Court 2 ────┐   │
│ │ A + B  vs  C + D               │ │ E + F vs G + H  │   │
│ └────────────────────────────────┘ └─────────────────┘   │
│ Resting: I (Rested 3 times), J (Rested 2 times)          │
└──────────────────────────────────────────────────────────┘
              │
              │ tap [Start new session]
              ▼

=== State 2: confirmation dialog ===

┌──────────────────────────────────────────────────────────┐
│ Start a new session                                      │
│ Every player's rest count, including players sitting     │
│ out, resets to 0, and the current round, timer, and any  │
│ unsubmitted scoring progress are cleared. Ratings, games │
│ played, and match history are kept. This can't be undone.│
│                          [Cancel]  [Start new session]   │  <- destructive
└──────────────────────────────────────────────────────────┘
              │
              │ tap [Start new session]
              ▼

=== State 3: after new session ===

┌──────────────────────────────────────────────────────────┐
│ ( )Singles (●)Doubles   Courts [-] 2 [+]   Target 11     │  <- settings kept
│ [Generate this round]                                    │
│ (disabled) [Start new session] ░░░░                      │
│ There's no round in progress and every player's rest     │
│ count is already 0, so there's nothing to reset.         │  <- disabledHint
│ ┌──────────────────────────────────────────────────────┐ │
│ │ Empty stage: generate the first round                │ │
│ └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

```
=== Players page: bring back ===

Before tap                       After tap
┌──────────────────────────┐     ┌──────────────────────────┐
│ A  active   rest 3       │     │ A  active   rest 3       │
│ B  active   rest 5       │     │ B  active   rest 5       │
│ C  sitting out rest 0    │ ──▶ │ C  active   rest 3       │ <- max(0, min(3,5,4))
│    [Bring back]          │     │    [Sit out]             │
│ D  active   rest 4       │     │ D  active   rest 4       │
└──────────────────────────┘     └──────────────────────────┘
(rest counts are not shown on the players page; shown here for clarity)
```

---

## API

```
POST /api/matchmaker/new-session            (no body)
  guards : localAuth -> requireSession -> requireExpectedUser
  batch  : 1. raise version floor (round + slot versions)
           2. DELETE matchmaker_match_slots  WHERE user_id = ?
           3. DELETE matchmaker_round        WHERE user_id = ?
           4. UPDATE matchmaker_players
                SET data = json_set(data,'$.restCount',0),
                    version = version + 1
              WHERE user_id = ?  RETURNING *
  200    : { players: [ { data: Player, version: n }, ... ] }
  401    : UNAUTHORIZED / ACCOUNT_MISMATCH      404 : auth disabled
```

---

## Sequence Diagram

```
User      Page           RemoteRoundStore    CommandQueue       Hono API         D1
 │ confirm │                    │                  │                 │             │
 │────────▶│ setDraft(settings) │                  │                 │             │
 │         │ startNewSession()─▶│ enqueue newSession                 │             │
 │         │                    │─────────────────▶│ (waits for       │             │
 │         │◀── round = null ───│ recompute()      │  in-flight PUT)  │             │
 │         │                    │                  │ POST new-session│             │
 │         │                    │                  │────────────────▶│ batch(4) ──▶│
 │         │                    │                  │◀── 200 players ─│◀────────────│
 │         │                    │◀─ onCommitted ───│ confirmed =     │             │
 │         │                    │  setSlots([])    │ {null, v0}      │             │
 │         │                    │  applyRemotePlayers(players)        │             │
 │         │◀── synced ─────────│                  │                 │             │
 │         │                    │                  │                 │             │
 │   (late per-player PUT from previous round's rest settlement)     │             │
 │         │                    │                  │   PUT players/x v_old ───────▶│
 │         │                    │                  │   409 (version bumped) ◀──────│
 │         │       roster store reloads -> restCount stays 0          │             │
```

---

## Deploy order

```
1. hono-pickball   (new endpoint, unused by old frontend)   -> safe
2. nextjs-pickball (button + baseline rule)                  -> safe
reversed order: cloud "Start new session" gets 404 -> "rejected" notice,
                no data change; local mode and baseline rule unaffected
```
