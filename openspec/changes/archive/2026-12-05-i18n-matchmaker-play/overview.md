# Overview: i18n-matchmaker-play

## Scope

本 change 把對戰頁（`/matchmaker`）與參賽者頁（`/matchmaker/players`）的介面翻成英文，包含以下四項：

- 回合 store 自組的四則失敗訊息改成翻譯 key。
- 區段導覽的分頁名稱改成翻譯 key。
- 建立實力分級的英文資料模組，讓英文「快速帶入」與它同名。
- 允許清單收窄。

中文頁逐字不變。

**Size**: large。delta 涵蓋 4 個 capability（i18n、round-lifecycle、match-stage、player-roster），tasks 超過 20 項。

**Frontend involved**: yes。兩個頁面、15 個元件與區段導覽都會改變英文呈現。

**DB schema touched**: no。D1、LocalStorage key 與格式都不變。

**Data migration**: no。存檔只有列舉值與數字，沒有存下任何介面文字。

**Cross-component flow**: no。hook 回傳 key、頁面翻譯，屬同步的單向呼叫，沒有非同步協作。

---

## What Changes

- 五個新 namespace：`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`。全部登記進 `CLIENT_NAMESPACES.matchmaker`，保留 `sync`、`errors`。
- 15 個元件與 2 個頁面改用 `useTranslations`。`CourtCard`、`RoundControls`、`RoundTimerBanner` 不再匯入 `labels.ts` 的中文標籤。
- `useRoundStore`、`useRemoteRoundStore` 的失敗改帶 `messageKey`，由對戰頁翻譯。
- `section-nav.ts` 回傳 `labelKey`，不再回傳中文 `label`。
- 新增 `skillLevels.en.ts`（`skillLevelsEn`），L7 沿用。
- 允許清單刪 4 項，兩個 matchmaker 目錄項目收窄為逐檔項目。
- 新增英文 E2E 一支，修正 `routing.spec.ts` 一條以中文查元素的 test；`visual-export.spec.ts` 的列印隱藏改以 `data-section-nav` 定位。

Before / after 對照（純文字）：

```
=== Before ===
/en/matchmaker          -> 介面為中文（導覽、設定、場地卡、休息名單）
/en/matchmaker/players  -> 介面為中文（標題、表單、卡片、對話框）
hooks 失敗              -> { ok:false, code, message:"雲端資料尚未載入..." }
section-nav             -> { label:"對戰", href, active }
CLIENT_NAMESPACES       -> matchmaker: [sync, errors]

=== After ===
/en/matchmaker          -> 英文（匯出／列印區塊仍中文，屬 L6）
/en/matchmaker/players  -> 英文
hooks 失敗              -> { ok:false, code, messageKey:"cloudNotReady" }
section-nav             -> { labelKey:"play", href, active }
CLIENT_NAMESPACES       -> matchmaker: [sync, errors, matchmakerNav,
                           matchmakerLabels, matchStage, roundStore,
                           players]
```

---

## UI Mockups

英文對戰頁與參賽者頁在手機寬度（375px）下的主要區塊。版面結構不變；英文窄螢幕下計時選項、區段導覽與比分列會換行。State 3 與 State 5 是互動觸發的狀態。

```
=== State 1: /en/matchmaker, before (Chinese UI) ===

+----------------------------------------+
| 對戰 | 參賽者 | 歷史 | 資料 | 統計        |
| 對戰分配                                |
| 對戰方式 (●) 單打 ( ) 雙打               |
| 場地數 [-] 2 [+]                        |
| [產生本輪對戰] [重設／再排]               |
+----------------------------------------+


=== State 2: /en/matchmaker, after ===

+----------------------------------------+
| Matches | Players | History | Data |...|
| Matchmaker                             |
| Format (●) Singles ( ) Doubles         |
| Courts [-] 2 [+]                       |
| Target score (●) 11 ( ) 15 ( ) 21      |
| Timer (●) No timer ( ) 10 minutes      |
| [Generate round] [Reset and reshuffle] |
| +-- Court 1 ------- Mixed doubles ---+ |
| | Team 1          | Team 2           | |
| | [Open scoreboard]                  | |
| | [Swap ▼]  ...                      | |
| | Team 1 score [__] Team 2 score [__]| |
| | [Submit score]                     | |
| +------------------------------------+ |
| Resting players                        |
|   Alex  Rested 1 time                  |
+----------------------------------------+
              │
              │ scoring started on court 1
              ▼

=== State 3: settings locked (after) ===

+----------------------------------------+
| Target score (disabled) ░░░░           |
|  Scoring has started in this round,    |
|  so the target score can't be changed. |
| Timer (disabled) ░░░░                  |
+----------------------------------------+


=== State 4: /en/matchmaker/players, after ===

+----------------------------------------+
| Player Roster                          |
| 1 player                               |
| [Add player] [Reset roster]            |
| +--------------------------------+     |
| | Alex                           |     |
| | Female · Rating 3.25           |     |
| | [Sit out] [Edit] [Delete]      |     |
| +--------------------------------+     |
+----------------------------------------+
              │
              │ click [Add player]
              ▼

=== State 5: Add player dialog (after) ===

+----------------------------------------+
| Add player                             |
| Enter a name, gender, colors, and      |
| rating, then submit.                   |
| Name   [Enter player name______]       |
| Gender [Male ▼]                        |
| Rating [3.00]                          |
| [Beginner 1.00] [Lower Intermediate    |
|  3.00] [Semi-Pro 5.00]                 |
| Not sure what to enter? Use the        |
| skill level chart to pick a starting   |
| point. ...                             |
| [Cancel]               [Add player]    |
+----------------------------------------+
```

---

## Architecture

翻譯文字的資料流。server layout 依範圍挑出 namespace 交給 client provider；元件以 `useTranslations` 取字；非 React 模組只回傳 key。

```
messages/{zh-TW,en}.json
        │ getMessages()
        ▼
app/[locale]/matchmaker/layout.tsx (server)
  pickMessages(CLIENT_NAMESPACES.matchmaker)
        │  sync, errors, matchmakerNav, matchmakerLabels,
        │  matchStage, roundStore, players
        ▼
NextIntlClientProvider ──► MatchmakerTabs ◄── section-nav.ts (labelKey)
        │
        ├─► matchmaker/page.tsx (client)
        │     ├ useRoundStore ──► { messageKey } ─┐
        │     │                                   ├► describeRoundFailure
        │     ├ core result   ──► { errorCode } ──┘   (roundStore / errors)
        │     └ RoundControls, MatchStage > CourtCard > PlayerTile, ScoreEntry
        │                                 > RestingPanel, EmptyStage ...
        └─► matchmaker/players/page.tsx (client)
              └ PlayerList > PlayerCard, PlayerForm, ResetRosterDialog,
                EmptyRoster
                  PlayerForm presets <== test ==> data/guide/skillLevels.en.ts
```

---

## Task Tree

tasks.md 的依賴樹。所有組在同一個工作樹上依序執行。

```
§1 對齊與查證 (leader)：baseline、對齊 main、Context7 查證
 └─ §2 A 組 key 範式：round-store-failure、兩支 hook、page 的
     │  describeRoundFailure、section-nav labelKey、MatchmakerTabs
     ├─ §3 B 組對戰頁元件：RoundControls、CourtCard、ScoreEntry、
     │    PlayerTile、MatchStage、RestingPanel、RoundTimerBanner
     └─ §4 C 組參賽者：skillLevelsEn、PlayerForm、PlayerCard、PlayerList
          （§3、§4 互不依賴，但共用工作樹，依序執行）
 §5 D 組收尾（依賴 §3、§4）：CLIENT_NAMESPACES、允許清單收窄、
     page 標題、players/page、Empty*、ResetRosterDialog、
     E2E spec 與 routing.spec 修正（只寫不跑）
  └─ §6 文件 → §7 指令驗收 → 7.6 coordinator：preview 矩陣＋全瀏覽器 gate
```

---

## Cross-Cutting Impact

受影響的檔案與模組，以及各自對應的 spec 與其他棒。

| 模組 | 檔案 | spec | 跨棒 |
|---|---|---|---|
| i18n 基礎 | `i18n/client-namespaces.ts`、`hardcoded-han-allowlist.ts`、`messages/*.json` | i18n | L6、L8、全部 |
| 回合 store | `hooks/useRoundStore.ts`、`useRemoteRoundStore.ts`、`lib/matchmaker/round-store-failure.ts` | round-lifecycle | L6（型別放寬） |
| 區段導覽 | `lib/matchmaker/section-nav.ts`、`MatchmakerTabs.tsx` | match-stage、i18n | L6（同一導覽） |
| 對戰頁 | `page.tsx`、10 個元件 | match-stage | L4（鎖定原因） |
| 參賽者頁 | `players/page.tsx`、6 個元件 | player-roster | — |
| 資料 | `data/guide/skillLevels.en.ts` | i18n、player-roster | L7 |
| E2E | `tests/e2e/i18n/matchmaker-play.spec.ts`、`routing.spec.ts` | 多個 | — |
