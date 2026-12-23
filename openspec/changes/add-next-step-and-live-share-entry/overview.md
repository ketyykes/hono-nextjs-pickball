# Overview: add-next-step-and-live-share-entry

## Scope

讀完指南、看完互動體驗、做完測驗或看完即時看板的人，頁面最後會多一個前往工具頁的連結。主揪在支援系統分享的裝置上，可以直接把看板連結送到聊天軟體。

**Size**: large — 影響 5 個 capability（各處改動都小，屬數量上的 large）
**Frontend involved**: yes — 五個畫面多出連結或按鈕
**DB schema touched**: no — 只改前端
**Data migration**: no — 沒有資料變更
**Cross-component flow**: yes — 系統分享是非同步流程，有取消、退回複製與晚到結果三種分支

---

## What Changes

- 首頁結語、測驗結果、互動體驗結尾、即時看板各加下一步連結
- 分享對話框多一顆「分享」按鈕與公開範圍提醒，內容過高時可在框內捲動，標題與關閉鈕固定
- 新增共用的 `shareText` helper
- 新增 8 個翻譯 key、6 個單元測試檔、2 個 E2E 檔

下圖對照各頁內容終點能前往的地方（不含頁首的全站導覽列）。

```
=== Before ===
guide conclusion : (no link)
quiz result      : /
tour closing     : /
live board       : (no link)
share dialog     : copy, QR code

=== After ===
guide conclusion : /quiz  /scoreboard  /matchmaker
quiz result      : /scoreboard  /
tour closing     : /  /quiz
live board       : /matchmaker
share dialog     : copy, share (if supported), QR code
```

---

## UI Mockups

首頁結語在三張卡之後多一列連結。

```
=== State 1: guide conclusion (before) ===
┌────────────────────────────────────────────────┐
│ Conclusion: key decisions ...                  │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐   │
│ │ Serve ...  │ │ Bounce ... │ │ Kitchen .. │   │
│ └────────────┘ └────────────┘ └────────────┘   │
└────────────────────────────────────────────────┘

=== State 2: guide conclusion (after) ===
┌────────────────────────────────────────────────┐
│ Conclusion: key decisions ...                  │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐   │
│ │ Serve ...  │ │ Bounce ... │ │ Kitchen .. │   │
│ └────────────┘ └────────────┘ └────────────┘   │
│ [Take the rules quiz] [Open scoreboard]        │  ← new
│              [Arrange matches]                 │  ← new, wraps
└────────────────────────────────────────────────┘
```

測驗結果、互動體驗結尾與看板各多一個連結；看板載入中不顯示。

```
=== State 3: quiz result ===
┌──────────────────────────────┐
│ 8 / 10                       │
│ [ Try again                ] │
│ [ Retry missed questions   ] │
│ [ Open scoreboard          ] │  ← new
│ [ Back to the guide        ] │
└──────────────────────────────┘

=== State 4: tour closing ===
┌──────────────────────────────────────────────┐
│             Ready to get started?            │
│  [Back to the full guide]  [Quiz yourself]   │  ← right one is new
└──────────────────────────────────────────────┘

=== State 5: live board, with content ===
┌──────────────────────────────────┐
│ Round 3                          │
│ Court 1 ...                      │
│ Next-round estimate ...          │
│ [Arrange matches for my session] │  ← new
└──────────────────────────────────┘

=== State 6: live board, link not available ===
┌──────────────────────────────────┐
│ This board link isn't available  │
│ Ask the host for a new link.     │
│ [Arrange matches for my session] │  ← new
└──────────────────────────────────┘
```

分享對話框按下分享後的狀態變化。

```
=== State 7: share dialog, supported browser ===
┌────────────────────────────────────┐
│ Share live board               [x] │
│ [https://.../live#...] [Copy link] │
│ (status line, empty)               │
│ [Share]                            │  ← new
│ Anyone with the link can view ...  │  ← new
│ (QR code)                          │
│ [Generate new link] [Stop sharing] │
└────────────────────────────────────┘
                 │
                 │ press [Share]
                 ▼
=== State 8: system share sheet open ===
  [Share] ░░░░  (disabled)
                 │
     ┌───────────┼────────────────┐
     ▼           ▼                ▼
   done        cancel           error
   (empty)     (empty)          "Copied" or "Couldn't copy ..."
```

---

## Architecture

四個入口只用既有的 `Link`；分享對話框經新的 helper 存取瀏覽器功能。

```
 Conclusion (server)  ResultScreen  ClosingStage  LiveBoardView
        │                  │             │             │
        └──────────────────┴──────┬──────┴─────────────┘
                                  ▼
                   @/i18n/navigation Link (nav-forward)

 LiveShareSection ──► browserShareDeps() ──► navigator.share
        │                                    navigator.clipboard
        └──────────► shareText(payload, deps)
                          │
                          ▼
              shared | copied | cancelled | failed

 (later) add-daily-quiz-challenge ──► shareText
```

---

## Sequence Diagram

主揪按下分享後的主要路徑與失敗分支。

```
User          LiveShareSection        shareText          Browser
 │ click Share      │                     │                 │
 │─────────────────►│ {url}, deps         │                 │
 │                  │────────────────────►│ share() (sync)  │
 │                  │ button disabled     │────────────────►│
 │ picks an app     │                     │                 │
 │─────────────────────────────────────────────────────────►│
 │                  │                     │◄────────────────│ ok
 │                  │◄────────────────────│ shared          │
 │                  │                     │                 │
 │                  │                     │◄────────────────│ AbortError
 │                  │◄────────────────────│ cancelled       │
 │                  │                     │                 │
 │                  │                     │◄────────────────│ other error
 │                  │                     │ writeText(url)  │
 │                  │                     │────────────────►│
 │ "Copied"         │◄────────────────────│ copied          │
 │◄─────────────────│                     │                 │
 │                  │ view changed meanwhile: result ignored│
```

---

## Task Tree

各組依序執行；§3 需要 §2 的 helper，其餘順序只是避免同時改翻譯檔。

```
§1 baseline
└── §2 share helper
    └── §3 share button in dialog
        └── §4 guide conclusion
            └── §5 quiz result
                └── §6 tour closing
                    └── §7 live board
                        └── §8 E2E specs and docs
                            └── §9 acceptance
```

---

## Cross-Cutting Impact

| 檔案 | match-stage | guide | quiz | tour | live-board |
|---|:-:|:-:|:-:|:-:|:-:|
| `lib/share/share-text.ts`（新增） | v | | | | |
| `components/matchmaker/LiveShareSection.tsx` | v | | | | |
| `components/guide/Conclusion.tsx` | | v | | | |
| `components/quiz/ResultScreen.tsx` | | | v | | |
| `components/tour/stages/ClosingStage.tsx` | | | | v | |
| `components/live-board/LiveBoardView.tsx` | | | | | v |
| `messages/zh-TW.json`、`messages/en.json` | v | v | v | v | v |
| 中文文字快照 | | v | | v | |
| `tests/e2e/specs/scoreboard.spec.ts`、`quiz.spec.ts` | | v | | | |
