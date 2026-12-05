# Overview: core-error-codes

## Scope

核心套件會顯示給使用者的 28 則錯誤，各配一個語言中立的錯誤碼（必要時帶參數），既有中文 `message` 一字不改。
前端新增 `errors` 翻譯與單一入口 `describeError`，對戰頁四種操作的失敗訊息在 `/en` 改顯示英文；
後端送出比分的錯誤回應附帶錯誤碼。匯入匯出錯誤只備妥錯誤碼與翻譯，前端接線留給 L6。

**Size**: large — 影響 4 個 capability（pickball-core、user-data-sync、round-lifecycle、i18n），跨核心、後端、前端三個 workspace，tasks 超過 20 項。
**Frontend involved**: yes — 對戰頁的錯誤訊息依語系顯示。
**DB schema touched**: no — 只改回應 body 與記憶體內的失敗結果，D1 不動。
**Data migration**: no — 無資料格式變更。
**Cross-component flow**: no — 錯誤碼在呼叫端同步產生並顯示；後端只在既有的一來一回回應多帶一個欄位。

---

## What Changes

- 核心 `api/errors.ts` 新增 `CORE_ERROR_CODES`（28 個 `<領域>.<原因>`）、`CoreErrorCode`、`CoreErrorParams`，`ApiErrorBody` 加可選 `code`
- `round.ts` 八個失敗結果加 `errorCode`／`errorParams`；`transfer-types.ts` 加 `TRANSFER_ERROR_CODE` 與參數函式
- 後端送出比分：核心失敗時回應帶 `code`
- 前端：`messages` 加 `errors` namespace、`i18n/describe-error.ts`、`CLIENT_NAMESPACES.matchmaker` 追加 `errors`（沿用 L2 建立的對戰區段巢狀 provider）、對戰頁四個處理函式改用 `describeError`
- 執行順序：L2 先合併，本棒以 L2 合併後的 `main` 為底
- 允許清單：2 個核心目錄項目 → 9 個逐檔永久項目
- 三份 `CLAUDE.md` 補錯誤碼慣例

錯誤從產生到顯示的對照：

```
=== Before ===
core createRound()  -> { ok:false, code:"empty-roster", message:"<zh>" }
page.tsx            -> setRoundError(result.message)       /en shows <zh>
POST .../score      -> 400 { error:"INVALID_BODY" }        reason lost

=== After ===
core createRound()  -> { ok:false, code:"empty-roster",
                         errorCode:"round.emptyRoster", message:"<zh>" }
page.tsx            -> setRoundError(describeError(tErrors, result))
                         /    -> errors.round.emptyRoster (zh, == message)
                         /en  -> errors.round.emptyRoster (en)
                         no errorCode or key missing -> message
POST .../score      -> 400 { error:"INVALID_BODY", code:"score.emptyField" }
```

---

## UI Mockups

對戰頁錯誤區塊在三種情境下的顯示（版面與位置不變，只換文字）。

```
=== State 1: before, /en/matchmaker, empty roster, press generate ===

┌──────────────────────────────────────────────────────────┐
│ [Generate round]                                         │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ! 目前名單尚無任何參賽者，請先新增參賽者後再產生本輪 │ │ <- zh on /en
│ └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
              │
              │ this change
              ▼

=== State 2: after, /en/matchmaker, same action ===

┌──────────────────────────────────────────────────────────┐
│ [Generate round]                                         │ <- label is L5
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ! The roster has no players yet. Add players before  │ │ role="alert"
│ │   generating the round.                              │ │
│ └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘


=== State 3: after, /en/matchmaker, submit empty score on a court ===

┌─ Court 1 ────────────────────────────────────────────────┐
│  Team 1 [____]   Team 2 [____]   [Submit]                │
│  ! Enter scores for both teams, then try again.          │ role="alert"
└──────────────────────────────────────────────────────────┘


=== State 4: after, /en, failure built by a hook (no errorCode) ===

┌──────────────────────────────────────────────────────────┐
│ ! 雲端資料尚未載入完成，請稍後再試。                     │ <- falls back
└──────────────────────────────────────────────────────────┘    (L5 scope)
```

`/`（中文）在四個 state 下的文字與本 change 前逐字相同。

---

## Architecture

錯誤碼由核心產生，前端與後端各自消費；翻譯只在前端。

```
 packages/pickball-core
 ┌───────────────────────────────────────────────┐
 │ api/errors.ts                                 │
 │   CORE_ERROR_CODES / CoreErrorCode / Params   │
 │   ApiErrorBody { error, code? }               │
 │        ▲                    ▲                 │
 │ matchmaker/round.ts   matchmaker/transfer-    │
 │   failures +errorCode   types.ts +CODE table  │
 └──────┬──────────────────────────┬─────────────┘
        │                          │ (wired in L6)
        ▼                          │
 hono-pickball                     │
 ┌──────────────────────────┐      │
 │ score-repository.ts      │      │
 │   outcome { kind, code } │      │
 │ routes/matchmaker.ts     │      │
 │   { error, code? }       │      │
 └──────────────────────────┘      │
                                   │
 nextjs-pickball                   ▼
 ┌───────────────────────────────────────────────┐
 │ messages/{zh-TW,en}.json  errors.<area>.<x>   │
 │ i18n/client-namespaces.ts matchmaker=[sync,   │
 │                     errors]  (+errors by L3)  │
 │ app/[locale]/matchmaker/layout.tsx  (by L2)   │
 │   <NextIntlClientProvider pick(matchmaker)>   │
 │        │                                      │
 │        ▼                                      │
 │ app/[locale]/matchmaker/page.tsx              │
 │   useTranslations("errors")                   │
 │   describeError(t, result) ──► i18n/describe- │
 │                                 error.ts      │
 └───────────────────────────────────────────────┘
```

---

## Task Tree

tasks.md 的分組與依賴。

```
§1 對齊與查證 (leader)
├── §2 核心錯誤碼 (pickball-core)
│   ├── §3 後端回應帶 code            Depends on §2
│   └── §4 errors 翻譯與 describeError Depends on §2
│       └── §5 對戰頁接線與 client namespace  Depends on §4
├── §6 允許清單收窄                    Depends on §2
├── §7 文件                            Depends on §2-§6
└── §8 指令驗收 (leader / coordinator) Depends on §2-§7
```

---

## Cross-Cutting Impact

| 檔案／模組 | 核心 | 後端 | 前端 | 備註 |
|---|:-:|:-:|:-:|---|
| `packages/pickball-core/src/api/errors.ts` | 改 | 用 | 用 | 錯誤碼目錄與 `ApiErrorBody` |
| `packages/pickball-core/src/matchmaker/round.ts` | 改 | 用 | 用 | 附加欄位，`code`／`message` 不變 |
| `packages/pickball-core/src/matchmaker/transfer-types.ts` | 改 | — | L6 用 | `TRANSFER_MESSAGES` 不變 |
| `hono-pickball/src/matchmaker/score-repository.ts` | — | 改 | — | outcome 帶 `code` |
| `hono-pickball/src/routes/matchmaker.ts` | — | 改 | — | 回應帶 `code` |
| `hono-pickball/test/matchmaker-score.test.ts` | — | 改 1 處 | — | 既有測試變動清單第 1 項 |
| `nextjs-pickball/lib/matchmaker/round.test.ts` | 改 1 處（:1791 鍵集合比對） | — | — | 既有測試變動清單第 2 項（coordinator 核可，apply 期追加） |
| `nextjs-pickball/messages/{zh-TW,en}.json` | — | — | 改 | 與 L2 同檔不同 namespace |
| `nextjs-pickball/i18n/{describe-error,client-namespaces}.ts` | — | — | 新／改 | `client-namespaces.ts` 只追加 `errors`（L2 已建 `matchmaker`） |
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | — | — | 改 | 與 L2 同檔 |
| `nextjs-pickball/app/[locale]/matchmaker/page.tsx` | — | — | 改 | `layout.tsx` 不改（provider 由 L2 建立） |
| 三份 `CLAUDE.md` | 改 | 改 | 改 | |
