# Overview: add-signup-post-builder

## Scope

新增一頁開團文產生器 `/signup-post`：填幾個欄位，得到可貼進群組的接龍文字；收單後整則貼回就能點名。

**Size**: medium — 1 個新 capability，5 個新產品檔
**Frontend involved**: yes — 新頁面、接龍點名對話框的一個連結
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no — 只在瀏覽器內產生文字

---

## What Changes

- 新公開頁，中英各一；網站地圖 40 變 42 個網址
- 內容只存在這台裝置，下次只要改日期
- 產生的文字與既有接龍點名相容，由測試固定

```
=== Before ===
type the post by hand -> group replies -> paste into roll call -> fix stray lines

=== After ===
/signup-post -> copy -> group replies -> paste into roll call
```

---

## UI Mockups

```
=== Phone ===
┌────────────────────────────┐
│ Sign-up post maker         │
│ Title   [Pickleball sess.] │
│ Date    [2026-12-26      ] │
│ Start [19:00] End [22:00]  │
│ Place   [Court 3         ] │
│ Fee   [$5   ] Spots [8 v]  │
│ [ ] Add the cheat sheet    │
│ ┌ Preview ───────────────┐ │
│ │ [Pickleball session]   │ │
│ │ Date: Sat, 12/26       │ │
│ │ Spots: 8               │ │
│ │ 1. Amy (organizer)     │ │
│ │ 2.                     │ │
│ └────────────────────────┘ │
│ [ Copy text ] [ Share ]    │
└────────────────────────────┘
```

---

## Architecture

```
app/[locale]/signup-post/page.tsx (server)
   +--> SignupPostClient (ssr: false) --> SignupPostForm
                                            |--> lib/signup-post/signup-post.ts (text)
                                            |--> lib/signup-post/storage.ts (this device)
                                            +--> lib/share/share-text.ts (copy / share)
RollCallDialog --link--> /signup-post --link--> /matchmaker/players
```
