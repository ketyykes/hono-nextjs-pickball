# Overview: scoreboard-wake-lock

## Scope

計分進行中讓手機螢幕保持常亮：計分板在 `"playing"` 且計分畫面顯示時申請 Screen Wake Lock，離開進行中、卸載或改顯示提示畫面時釋放；瀏覽器不支援或拒絕時靜默降級。錄影原有的螢幕常亮一行不改，兩者各自持有自己的 sentinel。

**Size**: medium — 只影響 `scoreboard` 一個 capability、tasks 20 項，但新增一個模組（`lib/scoreboard/screen-wake-lock.ts`）。
**Frontend involved**: yes — 計分頁的裝置行為改變（螢幕不自動鎖定）；畫面上沒有任何新元素或文案。
**DB schema touched**: no — 不碰後端。
**Data migration**: no — 沒有資料搬移。
**Cross-component flow**: yes — 頁面可見性事件、非同步的 `request` 與瀏覽器自行釋放 sentinel 之間有順序敏感的互動。

---

## What Changes

- 新增 `holdScreenWakeLock()`（`lib/scoreboard/screen-wake-lock.ts`），回傳停止函式
- `Scoreboard.tsx` 依「`playing` 且計分畫面顯示中」以一個 effect 持有／停止
- 不支援或被拒時不顯示任何東西、不留下未處理的 rejection
- 錄影的螢幕常亮與提示不變；不新增 hook 檔、文案、相依
- 新增兩個單元測試檔（11 個 it）與一個 E2E spec（3 個 test × 5 個瀏覽器）

下圖對照前後的螢幕常亮來源。

```
=== Before ===
scoreboard setup     : no wake lock
scoreboard playing   : no wake lock  -> phone auto-locks between rallies
scoreboard finished  : no wake lock
recording camera on  : wake lock (useRecordingSession), hint if unavailable

=== After ===
scoreboard setup     : no wake lock
scoreboard playing   : wake lock (Scoreboard + holdScreenWakeLock), silent
scoreboard finished  : released
notice screen shown  : released (match missing / data loading)
recording camera on  : unchanged, own sentinel; either side may release
                       without affecting the other
```

---

## UI Mockups

畫面本身沒有任何新元素；差別只在手機是否自動熄螢幕。下圖用狀態表達「何時持有」。

```
=== State 1: setup (before first rally) ===

┌──────────────────────────────────────────┐
│ [Doubles ▼] [Us serves ▼] (●)11 ( )15    │  <- settings enabled
│ ┌──────────────┐  ┌──────────────┐       │
│ │ Us     0     │  │ Them   0     │       │
│ │ [Win rally +]│  │ [Win rally +]│       │
│ └──────────────┘  └──────────────┘       │
└──────────────────────────────────────────┘
   wake lock: none
              │
              │ tap [Win rally +]
              ▼

=== State 2: playing ===

┌──────────────────────────────────────────┐
│ (disabled) settings ░░░░                 │
│ ┌──────────────┐  ┌──────────────┐       │
│ │ Us     1     │  │ Them   0     │       │
│ └──────────────┘  └──────────────┘       │
└──────────────────────────────────────────┘
   wake lock: held (screen stays on)
   unsupported / denied: same screen, no hint
              │
              │ game over, or [Reset] -> confirm
              ▼

=== State 3: finished or back to setup ===

┌──────────────────────────────────────────┐
│ ┌───────── Us win  11 - 7 ─────────┐     │
│ │ [Close]  [Play again]            │     │
│ └──────────────────────────────────┘     │
└──────────────────────────────────────────┘
   wake lock: released (phone may auto-lock)
```

---

## Architecture

計分板只決定「何時持有」，申請細節全在 `lib/` 模組；錄影維持自己的實作，兩者在瀏覽器層各自持有 sentinel。

```
nextjs-pickball
+-------------------------------------+
| components/scoreboard/Scoreboard.tsx|
|  keepScreenAwake =                  |
|    status === "playing"             |
|    && binding !== "missing"         |
|    && !isContentBlocked(sync)       |
|  useEffect -> holdScreenWakeLock()  |
+------------------+------------------+
                   | start / stop
                   v
+-------------------------------------+      +--------------------------+
| lib/scoreboard/screen-wake-lock.ts  |      | hooks/useRecordingSession|
|  visibilitychange listener          |      |  (unchanged)             |
|  request("screen") / release()      |      |  own sentinel + hint     |
+------------------+------------------+      +------------+-------------+
                   |                                      |
                   v                                      v
            +--------------------------------------------------+
            | navigator.wakeLock (browser)                     |
            |  lock held while ANY sentinel is unreleased      |
            +--------------------------------------------------+
```

---

## Sequence Diagram

從進入 `playing` 到頁面切到背景、再回到前景，最後比賽結束的關鍵路徑；虛線為瀏覽器事件。

```
Scoreboard        holdScreenWakeLock      navigator.wakeLock     Browser
    │                     │                       │                 │
    │ status->playing     │                       │                 │
    │ start()────────────►│                       │                 │
    │                     │ request("screen")     │                 │
    │                     │──────────────────────►│                 │
    │                     │ sentinel              │                 │
    │                     │◄──────────────────────│                 │
    │                     │                       │  page hidden    │
    │                     │ "release" event       │◄╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
    │                     │◄╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│ (auto release)  │
    │                     │ visibilitychange      │  page visible   │
    │                     │◄╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
    │                     │ request("screen")     │                 │
    │                     │──────────────────────►│                 │
    │                     │ sentinel / rejected   │                 │
    │                     │◄──────────────────────│                 │
    │                     │ (rejected: swallow,   │                 │
    │                     │  retry next visible)  │                 │
    │ status->finished    │                       │                 │
    │ stop()─────────────►│                       │                 │
    │                     │ sentinel.release()    │                 │
    │                     │──────────────────────►│                 │
```
