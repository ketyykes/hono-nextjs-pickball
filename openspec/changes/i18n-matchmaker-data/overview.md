# Overview: i18n-matchmaker-data

## Scope

把對戰分配的歷史、統計、資料三頁，以及對戰頁的匯出按鈕、匯出圖與列印版翻成雙語。
CSV 依 D4：英文介面匯出英文標題，匯入在任何介面都接受中英兩套標題；匯入匯出錯誤改依錯誤碼顯示。
完成後寫死漢字允許清單不再有待本棒移除的項目；對戰分配區段只剩有理由的逐檔永久項目（本棒新增中文 CSV 詞彙一檔）。

**Size**: large — 影響 5 個 capability（data-transfer、match-history、player-stats、visual-export、i18n），tasks 超過 20 項。
**Frontend involved**: yes — 三頁與匯出入口的介面文字依語系呈現。
**DB schema touched**: no — 不動 D1，也不動 API。
**Data migration**: no — JSON 備份與中文 CSV 格式不變。
**Cross-component flow**: no — 全部是同步的元件渲染與純函式；雲端匯出沿用既有的一來一回請求。

---

## What Changes

- 新 namespace：`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`，追加進 `CLIENT_NAMESPACES.matchmaker`；L5 的 `matchmakerLabels` 追加 `notOnRoster`、`court`
- 元件改用 `useTranslations`／`getTranslations`；`labels.ts` 的五個前端消費者改向翻譯檔取標籤
- `lib` 改回傳 `MessageDescriptor`；`tests/zh-text/` 提供中文比對值
- CSV 詞彙資料模組（兩語系）；歷史 CSV 必帶語系（英文比分用 en dash `11–7`，中文維持 `11：7`）；名單 CSV 匯入接受兩套標題
- 歷史卡日期以帶語系的 `Intl.DateTimeFormat` 格式化，只在 client hydration 後執行（不設 next-intl `timeZone`）
- 備份還原與名單寫入的失敗帶 `errorCode`，資料頁經 `describeError` 顯示
- 匯出圖文字由對戰頁注入，畫布畫 `court.label`
- 允許清單：移除全部待本棒移除的項目、新增 1 個逐檔永久項目

同一個操作在本棒前後的差異：

```
=== Before ===
/en/matchmaker/history  -> h1 "對戰歷史", cards "第 1 場地", "單打"
/en export CSV          -> 日期,時間,對戰方式,... (Chinese header)
/en import roster CSV   -> only Chinese headers accepted
/en restore bad JSON    -> core zh message shown as-is
/en export JPG          -> "匹克球對戰分配機　第 3 輪　雙打"

=== After ===
/en/matchmaker/history  -> h1 "Match history", "Court 1", "Singles"
/en export CSV          -> Date,Time,Format,... (English header, score 11–7)
any UI import roster    -> Chinese, English or mixed headers
/en restore bad JSON    -> errors.transfer.invalidJson (en)
/en export JPG          -> "Pickleball Matchmaker · Round 3 · Doubles"
/ (zh-TW) everything    -> byte-for-byte unchanged
```

---

## UI Mockups

資料頁的名單 CSV 匯入在英文介面選了中文標題檔之後的預覽（版面不變，只換文字）。

```
=== State 1: /matchmaker/data (zh-TW, before and after) ===

┌──────────────────────────────────────────────────────┐
│ 參賽者名單 CSV 匯入                                  │
│ 欄位：名稱／性別／強度分數／顏色起點／顏色終點。...  │
│ [選擇 CSV 檔…]                                       │
└──────────────────────────────────────────────────────┘

=== State 2: /en/matchmaker/data, no file chosen ===

┌──────────────────────────────────────────────────────┐
│ Player roster CSV import                             │
│ Columns: Name / Gender / Rating / Color start /      │
│ Color end. Chinese column names are also accepted.   │
│ [Choose a CSV file…]                                 │
└──────────────────────────────────────────────────────┘
              │
              │ choose a file with Chinese headers,
              │ 2 valid rows and 1 bad gender
              ▼

=== State 3: preview ===

┌──────────────────────────────────────────────────────┐
│ Player roster CSV import                             │
│ 2 players can be added                               │
│ Row 4 · <header as written>: <English reason>        │  <- column is user data
│ [Confirm import] (disabled)  [Cancel]                │
└──────────────────────────────────────────────────────┘
              │
              │ choose a file missing the rating column
              ▼

=== State 4: structural error (role=alert) ===

┌──────────────────────────────────────────────────────┐
│ The CSV header row is missing required columns:      │
│ Rating. ...                                          │  <- headers in UI locale
└──────────────────────────────────────────────────────┘
```

歷史紀錄卡在英文介面的樣子。

```
=== State 5: /en/matchmaker/history card ===

┌──────────────────────────────────────────────────────┐
│ Court 2  [Doubles] [Mixed doubles]   12/05/2026, 14:05│
│ Team 1 [Win]               Team 2                     │
│ Amy   3.50 -> 3.62         Cara  3.40 -> 3.31         │
│ Bob   3.10 -> 3.22         Dan   3.30 -> 3.21         │
│ ---------------------------------------------------- │
│ 11 : 7                                Match ID: m-1  │
└──────────────────────────────────────────────────────┘
```

---

## Architecture

文字從翻譯檔流到畫面的路徑：React 元件直接取字；非 React 模組只回傳 key 與參數；CSV 詞彙是唯一留在 lib 的資料。

```
messages/{zh-TW,en}.json
  matchmakerLabels / History / Stats / Data / Export / errors
        │
        │ useTranslations / getTranslations
        ▼
┌────────────────────┐   MessageDescriptor   ┌──────────────────────┐
│ components/        │ ◄──────────────────── │ lib/matchmaker/      │
│  *Section, cards,  │   { key, params }     │  remote-transfer     │
│  PrintSheet, ...   │                       │  roster-csv reasons  │
│                    │ ── describeError ───► │  backup/storage      │
│                    │   (errorCode)         │   + errorCode        │
│ export-scene-text  │ ── ExportSceneText ─► │  export-scene        │
│                    │                       │   -> scene-canvas    │
│ useLocale()        │ ── locale ──────────► │  history-csv         │
└────────────────────┘                       └──────────┬───────────┘
                                                        │ reads
                                             ┌──────────▼───────────┐
                                             │ csv-vocabulary       │
                                             │  .zh-TW (allowlisted)│
                                             │  .en                 │
                                             └──────────────────────┘
```

---

## Task Tree

依賴關係：§1 對齊後依序 A～G 七組（共用工作樹，序列執行），最後文件與驗收。

```
1. Align with main (L4/L5 merged) + Context7 (leader)
└── 2. [A] messages: 4 namespaces + notOnRoster, CLIENT_NAMESPACES
    ├── 3. [B] CSV vocabulary, history CSV locale, CSV section
    │   └── 4. [C] roster CSV both headers, transfer errorCode,
    │       │      core refactor
    │       └── 5. [D] data page: descriptors, sections, page title
    ├── 6. [E] history + stats pages (labels, dates, plural)
    └── 7. [F] export scene text, canvas label, print, buttons
8. [G] allowlist: drop all L6 items, +1 permanent; E2E (write only)
9. Docs (leader)
10. Command checks + preview curl matrix (leader)
    10.6 full-browser gate (coordinator)
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `messages/{zh-TW,en}.json` | 4 new namespaces + 2 keys in `matchmakerLabels` | medium（zh 值須逐字） |
| `i18n/client-namespaces.ts` + test | append 4 | medium（與 L5 重疊） |
| `i18n/hardcoded-han-allowlist.ts` | drop L6 items / +1 | medium（需 L4／L5 已清乾淨；L5 的三個永久項目仍含漢字屬預期） |
| `i18n/message-descriptor.ts` | reuse（L4 建立，不改） | low |
| `lib/matchmaker/csv-vocabulary*.ts` | new | low |
| `lib/matchmaker/{history,roster}-csv.ts` | modify | medium（CSV 格式契約） |
| `lib/matchmaker/{backup,transfer-storage}.ts` | add errorCode | low |
| `lib/matchmaker/{remote-transfer,print-guard}.ts` | descriptor | low |
| `lib/matchmaker/{export-scene,scene-canvas}.ts` | text injection | medium（canvas 無單元測試） |
| `components/matchmaker/*`（約 20 檔） | translate | medium |
| `app/[locale]/matchmaker/{history,data}/page.tsx` | translate | low |
| `app/[locale]/matchmaker/page.tsx`（L5） | ~3 lines | low |
| `packages/pickball-core/src/matchmaker/transfer-types.ts` | refactor | low |
| `tests/zh-text/*.ts` | 7 new | medium（包裝須呼叫正式實作） |
| 既有測試 16 檔 | import / 少數期望值 | medium（斷言變動已核可） |
| `tests/e2e/i18n/matchmaker-data.spec.ts` | new（只寫不跑） | low |
