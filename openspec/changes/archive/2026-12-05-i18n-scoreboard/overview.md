# Overview: i18n-scoreboard

## Scope

把計分板與錄影功能整段雙語化：`/en/scoreboard` 的面板、設定列、對話框、錄影懸浮框與下載的 SRT 字幕都改為英文，中文網址逐字不變。
字幕語系在開始錄影時決定；被存進 LocalStorage／D1 的「已離開名單」維持原值，顯示時再翻譯。

**Size**: large — tasks 39 項（超過 20）；影響 3 個 capability（i18n、scoreboard、scoreboard-recording）。
**Frontend involved**: yes — 計分板與錄影介面的文字與版面。
**DB schema touched**: no — D1 與 LocalStorage 的形狀、值都不變。
**Data migration**: no — 佔位值維持原樣，顯示時翻譯（design D4）。
**Cross-component flow**: yes — 字幕的語系在 hook 的 `start()` 鎖定後，才由 session 逐則記錄，順序敏感。

---

## What Changes

- `scoreboard` namespace 擴充、新增 `recording` namespace；`CLIENT_NAMESPACES.scoreboard` 加入兩者
- 10 個元件改用 `useTranslations`
- `captions.ts`、`support.ts` 改回傳翻譯 key；新增 `i18n/message-descriptor.ts`
- `useRecordingSession` 在開始錄影時鎖定字幕的翻譯函式
- 新增 `lib/scoreboard/missing-player.ts` 定義並辨識儲存佔位值，`scoreboard-binding.ts` 改為匯入
- 允許清單：兩個目錄項目 → 3 個逐檔永久項目
- 新增 15 個單元測試檔、2 個 E2E spec，改 1 個既有 E2E 的選取器

變更前後 `/en/scoreboard` 的資料流：

```
=== Before ===
page.tsx  -> provider(messages: sync)
Scoreboard / TeamPanel / RecordingPanel -> hard-coded zh text
captions.ts describeScoreCaption(state) -> "zh line 1\nzh line 2"
support.ts RECORDING_SUPPORT_MESSAGES   -> zh text
slot.teamPlayers[i].name = "<zh missing-player sentinel>" -> shown as-is

=== After ===
page.tsx  -> provider(messages: sync, scoreboard, recording)
components -> t("scoreboard.*") / t("recording.*")
captions.ts describeScoreCaption(state)
    -> [ {key:"score", params}, {key:"servingDoubles", params} ]
useRecordingSession.start() -> lock t("recording.caption")
    -> "Us 3 : 2 Them\nOur serve · Left court"
support.ts RECORDING_SUPPORT_MESSAGE_KEYS -> "insecureContext" ...
TeamPanel: isMissingPlayerName(name) ? t("missingPlayer") : name
```

---

## UI Mockups

以手機直向 390x844 為例，示意英文介面與關鍵互動狀態。版面結構不變，只換文字。

```
=== State 1: before, /en/scoreboard (text still zh) ===

┌──────────────────────────────────────┐
│ <zh orientation hint>            [x] │
│ [<zh doubles> v] [<zh serve> v] [11v]│
├──────────────────────────────────────┤
│ <ZH US> · 11 <zh>                    │
│                 0                    │
│        Server #1 · <zh right>        │
│          [<zh won rally +>]          │
├──────────────────────────────────────┤
│ <ZH THEM> · 11 <zh>                  │
│                 0                    │
│          [<zh won rally +>]          │
├──────────────────────────────────────┤
│ [Undo] [<zh reset>] [<zh record>]    │
└──────────────────────────────────────┘


=== State 2: after, /en/scoreboard standalone ===

┌──────────────────────────────────────┐
│ Turn your device sideways for... [x] │
│ [Doubles v] [Serve: Us v] [11 v] [F] │  <- F = Enter focus mode
├──────────────────────────────────────┤
│ US · Play to 11                      │
│                 0                    │
│        Server #1 · Right court       │
│            [Won rally +]             │  <- name "Rally to Us, 0 points"
├──────────────────────────────────────┤
│ THEM · Play to 11                    │
│                 0                    │
│            [Won rally +]             │
├──────────────────────────────────────┤
│ [Undo] [Reset] [Record]              │
└──────────────────────────────────────┘
              │
              │ press Reset
              ▼

=== State 3: reset confirmation ===

┌──────────────────────────────────────┐
│ Reset the match?                     │
│ The current score and serve history  │
│ will be cleared, and the match will  │
│ restart from 0-0.                    │
│                    [Cancel] [Reset]  │
└──────────────────────────────────────┘


=== State 4: bound doubles match, one player off roster ===

┌──────────────────────────────────────┐
│ Court 2 · Round: play to 15  [Back..]│
├──────────────────────────────────────┤
│ US (A)(Left the roster) · Play to 15 │  <- sentinel shown translated
│                 3                    │
│          [Won rally +]               │
└──────────────────────────────────────┘


=== State 5: recording panel, portrait compact layout ===

┌──────────────────────────────────────┐
│ Recording 00:12 / 20:00   [^] [Stop] │
│ ┌────────┐  [720p v]                 │
│ │ video  │  [Stop recording]         │
│ └────────┘                           │
│ Don't switch apps or lock the screen │  <- 11px hint, must not overflow
│ while recording, or it will stop     │
└──────────────────────────────────────┘
              │
              │ tap navbar link while recording
              ▼

=== State 6: leave confirmation ===

┌──────────────────────────────────────┐
│ Recording not saved                  │
│ Leaving stops the recording. The     │
│ video is kept for now, so you can    │
│ save it when you return to the       │
│ scoreboard; refreshing or closing    │
│ the tab will lose it.                │
│        [Stay on this page] [Leave anyway]
└──────────────────────────────────────┘
```

---

## Architecture

翻譯從哪裡來、誰負責把 key 變成文字。

```
messages/{zh-TW,en}.json
   │  scoreboard.*  recording.*
   ▼
app/[locale]/scoreboard/page.tsx
   │  pickMessages(CLIENT_NAMESPACES.scoreboard)
   ▼
NextIntlClientProvider (nested, replaces parent)
   │
   ├──► components/scoreboard/*.tsx ── useTranslations("scoreboard")
   │        │
   │        └── lib/scoreboard/missing-player.ts (sentinel check)
   │
   ├──► components/scoreboard/recording/*.tsx ── useTranslations("recording")
   │        │
   │        └── lib/scoreboard/recording/support.ts (key map)
   │
   └──► hooks/useRecordingSession.ts ── useTranslations("recording.caption")
            │
            ├── lib/scoreboard/recording/captions.ts
            │      describeScoreCaption -> MessageDescriptor[2]
            │      (type-only import of zh-TW.json, no next-intl)
            └── lib/scoreboard/recording/session-store.ts (unchanged,
                   receives plain caption strings, builds SRT on stop)
```

---

## Sequence Diagram

字幕語系從開始錄影到下載 SRT 的流程；重點是翻譯函式只在 `start()` 取一次。

```
User        Scoreboard   useRecordingSession   captions.ts   session-store
 │              │                │                  │              │
 │ Start rec.   │                │                  │              │
 │─────────────►│ start()        │                  │              │
 │              │───────────────►│ lock t (locale A)│              │
 │              │                │ describe(state) ►│              │
 │              │                │◄─ [desc, desc] ──│              │
 │              │                │ t(desc) join "\n"│              │
 │              │                │ start(caption) ──────────────►  │
 │ Rally won    │                │                  │              │
 │─────────────►│ state changes  │                  │              │
 │              │───────────────►│ describe(state) ►│              │
 │              │                │ locked t (A) ───────────────►   │
 │              │                │       recordCaption(caption)    │
 │ (locale B)   │ rerender       │ locked t stays A │              │
 │ Stop         │                │                  │              │
 │─────────────►│ stop()  ──────────────────────────────────────►  │
 │◄──────────────────────────────────── SRT (all lines locale A) ──│
```

---

## Task Tree

依賴結構；A～E 依序在同一個分支上進行。

```
1. Align and verify (leader)
├── 1.1 baseline
├── 1.2 align main, rewrite MODIFIED from main spec
└── 1.3 Context7 checks
2. Namespaces + messages + allowlist narrowing (A)      depends 1
├── 2.1 RED client-namespaces
├── 2.2 GREEN register + zh/en keys
└── 2.3 narrow 2 dir entries -> 14 per-file entries
3. Non-React keys (B)                                    depends 2
├── 3.1/3.2 captions descriptors + hook locale lock
├── 3.3/3.4 support key map
└── 3.5/3.6 missing-player sentinel
4. Scoreboard components (C)                             depends 2,3
├── 4.1/4.2 TeamPanel, ServeIndicator
├── 4.3/4.4 ScoreboardSetup
├── 4.5/4.6 ActionBar, GameOverDialog
├── 4.7/4.8 MatchBindingNotice, OrientationHint
└── 4.9/4.10 Scoreboard (toast, labels)
5. Recording components (D)                              depends 2,3
├── 5.1/5.2 RecordingPanel
└── 5.3/5.4 LeaveConfirmDialog
6. Guard pin + E2E write-only (E)                        depends 4,5
├── 6.1 allowlist pin (regression guard)
└── 6.2-6.4 E2E specs (--list only)
7. Docs (leader)                                         depends 2-6
8. Command checks (leader) + preview matrix, gate (coordinator)
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `nextjs-pickball/messages/{zh-TW,en}.json` | modify（約 90 個 key） | medium：與 L5～L8 同檔，合併順序 |
| `nextjs-pickball/i18n/client-namespaces.ts` | modify | medium：與他棒同檔；漏登記只有 E2E 抓得到 |
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | modify | low |
| `nextjs-pickball/i18n/message-descriptor.ts` | new | low：本棒建立，L6 沿用（design D2） |
| `nextjs-pickball/lib/scoreboard/recording/captions.ts` | modify（回傳型別改變） | medium：所有呼叫端需一起改 |
| `nextjs-pickball/lib/scoreboard/recording/support.ts` | modify | low |
| `nextjs-pickball/lib/scoreboard/missing-player.ts` | new | low |
| `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` | modify（佔位常數改為匯入） | low：只改佔位常數來源；該檔其餘由 L5 處理（design D6） |
| `nextjs-pickball/hooks/useRecordingSession.ts` | modify | medium：字幕時序 |
| `nextjs-pickball/components/scoreboard/**`（10 檔） | modify | medium：英文溢出 |
| `nextjs-pickball/tests/zh-text/{captions,recording-support}.ts` | new | low |
| `nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts` | new | low |
| `nextjs-pickball/tests/e2e/recording/i18n-scoreboard-recording.spec.ts` | new | low |
| `nextjs-pickball/tests/e2e/recording/i18n-leave.spec.ts` | modify（選取器） | low |
| 3 個既有單元測試檔 | modify（只改 import） | low |
| `nextjs-pickball/CLAUDE.md` | modify | low：與他棒同段 |
