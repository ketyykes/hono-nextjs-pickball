# Overview: fix-tour-caption-edge-and-print-court

## Scope

修正互動體驗一段文字貼齊螢幕邊緣，以及首頁列印時球場圖獨佔一頁。

**Size**: small — 2 個產品檔、約 10 行
**Frontend involved**: yes — 樣式
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 手機直向時，廚房段落的說明文字左右各留 40px
- 列印首頁時，球場圖最高 150mm，能接在前文之後（英文 Letter 例外，見 design D2）

```
=== Print, before ===            === Print, after ===
p.2 [text        ]               p.2 [text        ]
    [            ]                   [court figure]
    [   blank    ]                   [table       ]
p.3 [court figure]               p.3 [next section]
```

---

## UI Mockups

```
=== Phone 375px, before ===      === Phone 375px, after ===
|You can enter the Kitchen (Non|  |     You can enter the Kitchen     |
|while standing in it (line inc|  |  (Non-Volley Zone) any time, but  |
```

---

## Architecture

沒有資料流變動。
