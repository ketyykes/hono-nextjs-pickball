# Overview: add-rules-cheatsheet

## Scope

新增一頁規則速查表 `/cheatsheet`，手機上快速複習，也能印成一張紙貼在球場。

**Size**: medium — 3 個 capability（1 個全新），3 個新產品檔；沒有狀態與資料
**Frontend involved**: yes — 新頁面、首頁入口、列印版面
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 靜態頁，只有列印按鈕是 client 元件

---

## What Changes

- 新公開頁，中英各一；網站地圖 36 變 38 個網址
- 七個區塊，每塊連回指南對應段落
- 列印為一張 A4 或 Letter，標題旁有 QR code
- 首頁指南第一段之前多一個連結

```
=== Before ===
/            : 13-section guide only

=== After ===
/            : guide + link to the cheat sheet
/cheatsheet  : 7 short blocks, prints on one sheet
```

---

## UI Mockups

```
=== Phone ===                 === Desktop / printed sheet ===
┌───────────────────────┐     ┌─────────────────────────────────────┐
│ Rules Cheat Sheet     │     │ Rules Cheat Sheet  (paper only) [QR]│
│ A quick review ...    │     │ A quick review ...                  │
│ [ Print ]             │     │ [ Print ]        (screen only)      │
│ Court                 │     │ Court            │ Kitchen          │
│  - 44 ft x 20 ft      │     │  - ...           │  - OK ...        │
│  Full guide: Court    │     │ Serving          │  - Fault ...     │
│ Serving               │     │  - ...           │ Common Faults    │
│  - ...                │     │ Scoring          │ Shot Terms       │
│ ...                   │     │                  │                  │
└───────────────────────┘     └─────────────────────────────────────┘
```

---

## Architecture

```
messages/*.json (cheatsheet) ──┐
data/guide shotTerms ──────────┼──► app/[locale]/cheatsheet/page.tsx (server)
i18n/seo absoluteUrlFor ───────┘        ├─► PageQrCode   (server, uqr)
                                        └─► PrintButton  (client)
app/globals.css  @media print  [data-print="cheatsheet*"]
```
