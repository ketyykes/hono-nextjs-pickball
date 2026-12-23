# Overview: add-serve-rotation-demo

## Scope

首頁指南的雙打輪轉說明後面，多一個可以按的小球場：選這一球誰贏，立刻看到下一球誰站哪裡、誰發、怎麼報分與原因。

**Size**: small — 1 個 capability，2 個新產品檔，既有元件只加一行
**Frontend involved**: yes — 首頁發球段落
**DB schema touched**: no
**Data migration**: no — 不保存任何狀態
**Cross-component flow**: no — 同一個元件內的同步更新

---

## What Changes

- 四個按鈕：A 隊贏、B 隊贏、上一步、重來
- 開頭先說明三個數字的意思與左右以面向球網為準
- 規則用計分板的核心程式，不另寫
- 沒有 JavaScript 時仍是正確的 0-0-2 開局圖
- 列印時不出現；減少動態時直接到位

```
=== Before ===                    === After ===
#serve                            #serve
  p3  doubles rotation (text)       p3  doubles rotation (text)
  p4  singles (text)                [ interactive court ]   <- new
                                    p4  singles (text)
```

---

## UI Mockups

三個連續局面。`*` 為發球員，`o` 為接發球員，`#` 為發球要落入的發球區。

```
=== State 1: start ===            === State 2: Team A wins ===
┌─────────────────────────┐       ┌─────────────────────────┐
│          0-0-2          │       │          1-0-2          │
│  A1 serves first ...    │       │  A1 and A2 swap ...     │
│ ┌─────────┬──────────┐  │       │ ┌─────────┬──────────┐  │
│ │## o B1 #│    B2    │  │       │ │   B1    │## o B2 ##│  │
│ ├─────────┴──────────┤  │       │ ├─────────┴──────────┤  │
│ ├ ─ ─ ─ ─ net ─ ─ ─ ─┤  │       │ ├ ─ ─ ─ ─ net ─ ─ ─ ─┤  │
│ ├─────────┬──────────┤  │       │ ├─────────┬──────────┤  │
│ │   A2    │   * A1   │  │       │ │  * A1   │    A2    │  │
│ └─────────┴──────────┘  │       │ └─────────┴──────────┘  │
│ [A wins]    [B wins]    │       │ [A wins]    [B wins]    │
│ (Undo)      (Reset)     │       │ [Undo]      [Reset]     │
└─────────────────────────┘       └─────────────────────────┘
                                               │ Team B wins
                                               ▼
=== State 3: side out, nobody moves ===
┌─────────────────────────┐
│          0-1-1          │
│  B1, on the right, ...  │
│ ┌─────────┬──────────┐  │
│ │  * B1   │    B2    │  │
│ ├─────────┴──────────┤  │
│ ├ ─ ─ ─ ─ net ─ ─ ─ ─┤  │
│ ├─────────┬──────────┤  │
│ │   A1    │## o A2 ##│  │
│ └─────────┴──────────┘  │
│ [A wins]    [B wins]    │
│ [Undo]      [Reset]     │
└─────────────────────────┘
```

(Undo)、(Reset) 以圓括號表示暫時不能用。
