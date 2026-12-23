# Overview: fix-tour-short-landscape-clipping

## Scope

很矮的橫放手機上，互動體驗的標題不再被導覽列切掉。

**Size**: small — 3 個元件各加幾個 class
**Frontend involved**: yes — 只影響橫放
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 內容放不下時從上方開始排
- 右側的圖靠上

---

## UI Mockups

```
=== Before (640x290, en) ===
| navbar                               |
|  [title line 1 cut]   +-----------+  |
|  title line 2         |  drawing  |  |
|  text                 +-----------+  |
|                             [ Skip ] |

=== After ===
| navbar                               |
|  title line 1         +-----------+  |
|  title line 2         |  drawing  |  |
|  text                 +-----------+  |
|  text                       [ Skip ] |
```

---

## Architecture

不變。
