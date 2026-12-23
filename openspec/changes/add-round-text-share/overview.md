# Overview: add-round-text-share

## Scope

對戰頁多一顆「分享對戰文字」：把本輪場次與休息名單組成純文字，用系統分享送出，不支援時改為複製。末行帶對戰分配網址。

**Size**: medium — 只影響一個 capability、沒有新依賴，但任務超過 8 個。
**Frontend involved**: yes — 多一顆按鈕與一則結果訊息。
**DB schema touched**: no — 不寫入任何儲存。
**Data migration**: no — 只讀取目前回合與名單。
**Cross-component flow**: no — 一次點擊、一次系統分享，沒有多方協作。

---

## What Changes

- 第三個匯出入口，訪客與登入者相同
- 一場一行的純文字，含休息名單與已完成的比分
- 系統分享優先，失敗時複製並告知結果

下圖對照目前與變更後可以送出的東西。

```
=== Before ===
guest host      : JPG, print
signed-in host  : JPG, print, live board link

=== After ===
guest host      : JPG, print, text with site link
signed-in host  : JPG, print, text with site link, live board link
```

---

## UI Mockups

按鈕列的四種狀態，以及群組收到的文字。

```
=== State 1: no round (before: two buttons, after: three) ===

┌──────────────────────────────────────────────────┐
│ [Export JPG]░░ [Print PDF]░░ [Share as text]░░   │ ← all disabled
│ Generate the round before exporting.             │
└──────────────────────────────────────────────────┘
              │ generate round
              ▼
=== State 2: round ready ===

┌──────────────────────────────────────────────────┐
│ [Export JPG] [Print PDF] [Share as text]         │
└──────────────────────────────────────────────────┘
              │ click                │ share not supported
              ▼                      ▼
=== State 3: share sheet ===   === State 4: copied ===

┌────────────────────────┐    ┌────────────────────────┐
│ [Share as text]░░      │    │ [Share as text] Copied.│
│ system share sheet     │    │ Paste it into your ... │
└────────────────────────┘    └────────────────────────┘
  shared or cancelled:          hidden while the round
  back to State 2, no message   text differs from sent

=== Message in the group chat ===

┌──────────────────────────────────────────────────┐
│ Pickleball Matchmaker · Round 3 · Doubles        │
│ Court 1: Amy / Ben vs Cara / Dan                 │
│ Court 2: Eve / Finn vs Gus / Hana (11 : 7)       │
│ Resting: Ian, Jo                                 │
│                                                  │
│ Set up matches, no sign-in needed: https://...   │
└──────────────────────────────────────────────────┘
```

---

## Architecture

文字在頁面 render 時組好，按鈕只負責送出。

```
 round + players            messages (matchmakerExport)
        │                             │
        │                  round-text-labels.ts
        │                             │
        └────────► round-text.ts ◄────┘
                        │       ▲
                        │       └── i18n/seo.ts absoluteUrlFor
                        ▼
              matchmaker/page.tsx
                        │ roundText
                        ▼
                ExportActions.tsx ──► lib/share/share-text.ts
                                          │           │
                                          ▼           ▼
                                    system share   clipboard
```
