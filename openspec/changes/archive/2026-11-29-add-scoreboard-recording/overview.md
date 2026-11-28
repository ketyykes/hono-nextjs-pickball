# Overview: add-scoreboard-recording

## Scope

計分板頁面可以直接錄影：按 ActionBar 的「錄影」開啟可拖曳的相機預覽懸浮框，邊錄邊照常計分。停止後可把影片存到手機，並下載與影片同名的 SRT 比分字幕檔。錄影中不小心離開會被提醒；攔不住的情況（返回手勢、切到背景）也會保留已錄的部分。

**Size**: large — 影響 4 個 capability（新增 `scoreboard-recording`，修改 `scoreboard`、`pickleball-guide-page`、`dev-workflow`），tasks 超過 20 項，新增一個錄影模組群。
**Frontend involved**: yes — 新增懸浮框、ActionBar 按鈕、離開確認框與比賽結束對話框的錄影提示。
**DB schema touched**: no — 影片與字幕只存在使用者裝置；只新增一個 localStorage 偏好 key，後端與 D1 不變。
**Data migration**: no — 沒有既有資料需要轉換。
**Cross-component flow**: yes — 相機、MediaRecorder、模組層級 store、計分板狀態與路由導航之間有非同步、順序敏感的互動。

---

## What Changes

- ActionBar 新增「錄影」，一般與專注模式都可用；懸浮框可拖曳、收合，預設後鏡頭並錄聲音
- 畫質 720p／1080p（記住上次選擇），上限 20／15 分鐘，上限前 2 分鐘提示
- 錄影中記錄比分時間軸，停止後輸出 SRT；影片優先分享到「照片」，否則下載
- 離開保護：站內連結確認、`beforeunload`、離開計分板自動停止並保留、切到背景停止並保留
- 比賽結束對話框在錄影中提供「停止錄影並存檔」；比賽結束不自動停止
- Playwright 新增 `recording` project（Chromium 假攝影機）

Before / after 對照：

```
=== Before ===
/scoreboard   [setup bar]
              [ TeamPanel us ] [ TeamPanel them ]
              [Undo] [Reset]

=== After ===
/scoreboard   [setup bar]
              [ TeamPanel us ] [ TeamPanel them ]
              [Undo] [Reset] [Record]
                    |
                    v
              floating panel (drag / collapse)
              camera preview -> MediaRecorder -> video file
              score changes  -> caption timeline -> .srt file
```

---

## UI Mockups

懸浮框從開啟、錄影、收合、停止到存檔的主要狀態，以及離開確認與比賽結束對話框。

```
=== State 1: before - ActionBar only ===

┌──────────────────────────────────────────────┐
│ navbar                                       │
│ [setup bar ...]                [focus mode]  │
├──────────────────────┬───────────────────────┤
│   us · 11            │   them · 11           │
│        3             │         2             │
│   [win rally +]      │   [win rally +]       │
├──────────────────────┴───────────────────────┤
│          [Undo]  [Reset]                     │
└──────────────────────────────────────────────┘
                 │
                 │ tap [Record] (new)
                 ▼

=== State 2: preview - camera open, not recording ===

┌──────────────────────────────────────────────┐
│ navbar             ┌──────────────────────┐  │
│ [setup bar ...]    │ ▓▓ camera preview ▓▓ │  │ <- drag anywhere
├──────────────────  │ quality (●)720p      │ ─┤    except controls
│   us · 11          │         ( )1080p     │  │
│        3           │ actual 1280x720      │  │
│   [win rally +]    │ hint: do not switch  │  │ <- before-record
│                    │   app / lock screen  │  │    reminder
│                    │ [Start] [_] [Close]  │  │
├──────────────────  └──────────────────────┘ ─┤
│      [Undo]  [Reset]  [Record]               │ <- aria-expanded
└──────────────────────────────────────────────┘
                 │
                 │ tap [Start]
                 ▼

=== State 3: recording - expanded / collapsed ===

  expanded                         collapsed (capsule)
┌──────────────────────┐        ┌───────────────────────────┐
│ ▓▓ camera preview ▓▓ │        │ (o) REC 18:05/20:00 [Stop]│
│ quality ░░░ disabled │        │ stops in 2 min            │
│ (o) REC 18:05/20:00  │        └───────────────────────────┘
│ stops in 2 min       │ <- shown from limit - 2 min
│ [Stop]  [_]          │ <- no [Close] while recording
└──────────────────────┘
                 │
                 │ tap [Stop] / limit reached / interrupted
                 ▼

=== State 4: result - save screen (auto-expanded) ===

┌──────────────────────────────┐
│ length 12:34 · about 190 MB  │
│ actual 1280x720              │
│ (reason note if not manual)  │
│ [Save video]                 │ <- share -> Photos, else download
│ [Download captions (SRT)]    │ <- always download
│ [Discard]                    │ <- confirm dialog first
│ save or discard before next  │
│ [Start] (disabled) ░░░░      │
└──────────────────────────────┘
                 │
                 │ video saved
                 ▼

=== State 5: saved ===

┌──────────────────────────────┐
│ video saved                  │
│ [Download captions (SRT)]    │
│ [Done]                       │
└──────────────────────────────┘

=== State 6: leave confirm (recording or unsaved) ===

  tap any in-app link (navbar, back to matchmaker, ...)
┌──────────────────────────────────────────┐
│ Recording not saved                      │
│ Leaving stops recording. Video is kept   │
│ until you return; reload/close loses it. │
│               [Stay]  [Leave anyway]     │
└──────────────────────────────────────────┘

=== State 7: game over while recording ===

┌──────────────────────────────────────────┐
│ us wins                                  │
│ 11 - 9                                   │
│ recording still in progress              │
│ [Close] [Play again] [Stop rec and save] │ <- bound: [Back to match]
└──────────────────────────────────────────┘
```

---

## Architecture

計分板只負責把計分狀態交給錄影層；錄影狀態放在模組層級的 store，不隨元件卸載而遺失。瀏覽器 API 經 `browser-deps` 注入，其餘都是可單元測試的純函式。

```
components/scoreboard/Scoreboard.tsx
  │ state (ScoreboardState)            │ active (recording or unsaved)
  ▼                                    ▼
hooks/useRecordingSession ──┐     hooks/useLeaveConfirm ──► LeaveConfirmDialog
  │ caption on state change  │       (document capture click)
  │ visibility / wake lock   │
  │ unmount -> leavePage()   │
  ▼                          │
lib/scoreboard/recording/session-store (module singleton)
  │  camera stream, MediaRecorder, chunks, timers, result,
  │  beforeunload registration, collapsed flag
  │ uses
  ├─► quality / mime-type / captions / file-name   (pure)
  ├─► quality-storage ──► localStorage (preference only)
  └─► browser-deps (exception layer: real navigator, window, timers)

components/scoreboard/recording/RecordingPanel  (props = snapshot + actions)
  ├─► hooks/useDraggablePosition ──► drag-bounds (pure)
  └─► save-video (pure, injected share/download) ──► downloadBlob

ActionBar [Record] ──► session.openPanel()
GameOverDialog [Stop rec and save] ──► session.stop("manual")
```

---

## Sequence Diagram

錄影從開始到存檔，以及兩條中斷分支（站內離開、切到背景）。

```
User      Scoreboard     useRecording   Store         Recorder/Camera
 │            │             Session        │               │
 │ [Record]   │                │           │ getUserMedia  │
 │───────────►│ openPanel ────────────────►│──────────────►│
 │            │                │           │◄── stream ────│
 │ [Start]    │                │           │               │
 │───────────►│ start(caption@0) ─────────►│ new Recorder  │
 │            │                │           │ start(1000)──►│
 │ win rally  │                │           │               │
 │───────────►│ state changes ►│ record ──►│ timeline +1   │
 │            │                │ Caption   │◄╌ dataavailable
 │ [Stop]     │                │           │ stop() ──────►│
 │───────────►│────────────────────────────►│◄╌ stop event ─│
 │            │                │           │ build result  │
 │            │◄╌╌╌╌╌╌╌╌╌ snapshot (result) │ (blob + srt)  │
 │ [Save]     │ saveVideo: share or download                │
 │                                                          │
 │ -- branch A: in-app nav / back gesture --                │
 │ leave      │ unmount ──────►│ leavePage ►│ stop(left-page)│
 │            │                │           │ keep result,  │
 │            │                │           │ release camera│
 │ return     │ mount ────────►│ subscribe ►│ panel shows   │
 │            │                │           │ save screen   │
 │                                                          │
 │ -- branch B: app switch / screen lock --                 │
 │            │                │visibility ►│ stop(         │
 │            │                │ hidden    │  interrupted) │
```

---

## Task Tree

依賴：純函式與 store 先行，hooks 依賴 store，元件依賴 hooks，E2E 在接線完成後轉綠。

```
1. 對齊與基線
2. 純函式模組 (A)
├── support / quality / quality-storage / mime-type
└── captions / file-name / save-video / navigation-guard / drag-bounds
3. 錄影工作階段 store (B)           depends on 2
├── session-store (fake deps)
└── browser-deps (exception layer)
4. hooks (C)                        depends on 3
├── useRecordingSession
├── useLeaveConfirm
├── useDraggablePosition
└── hooksInventory red -> authorized main-spec sync -> green
5. 元件與接線 (D)                    depends on 4
├── RecordingPanel (+ tests) / LeaveConfirmDialog / downloadBlob
├── ActionBar [Record] / GameOverDialog (+ tests)
└── Scoreboard wiring
6. E2E (E)                          RED early, GREEN after 5
├── playwright.config recording project
└── tests/e2e/recording/scoreboard-recording.spec.ts (8)
7. 文件 / network-free guard / 指令驗收 / 合併前流程
8. iPhone 真機檢查清單 (user, non-blocking)
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `nextjs-pickball/lib/scoreboard/recording/**` | new | medium（store 的非同步狀態轉換） |
| `nextjs-pickball/hooks/use{RecordingSession,LeaveConfirm,DraggablePosition}.ts` | new | medium |
| `nextjs-pickball/components/scoreboard/recording/**` | new | medium（預設位置不可遮按鈕） |
| `nextjs-pickball/components/scoreboard/Scoreboard.tsx` | modify | medium（hook 順序、早退） |
| `nextjs-pickball/components/scoreboard/ActionBar.tsx` | modify | low（窄螢幕版面） |
| `nextjs-pickball/components/scoreboard/GameOverDialog.tsx` | modify | low |
| `nextjs-pickball/lib/scoreboard/storage-keys.ts` | modify | low |
| `nextjs-pickball/playwright.config.ts` | modify | low（只新增 project） |
| `openspec/specs/pickleball-guide-page/spec.md` | 授權同步一句 | low |
| `nextjs-pickball/CLAUDE.md` | modify | low |
