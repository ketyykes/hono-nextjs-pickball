# Overview: fix-rotation-footer-link-crash

## Scope

換掉會偶發讓整頁出錯的按鈕寫法，並防止再犯。

**Size**: small — 1 個小元件
**Frontend involved**: yes — 外觀不變
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 輪轉表頁尾按鈕改由 client 元件渲染
- 守門測試要求使用 `asChild` 的檔案都宣告為 client 元件

---

## UI Mockups

畫面不變。

---

## Architecture

```
=== Before ===
rotation/page.tsx (server) -> Button asChild -> Link (server, may suspend) -> Slot throws

=== After ===
rotation/page.tsx (server) -> NextStepButton (client) -> Button asChild -> Link (client)
```
