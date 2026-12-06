# Overview: spec-hygiene

## Scope

修三份主 spec 的措辭：`site-navbar` 一個括註改成能唯一指出帳號入口、`player-roster` 一個重複的 Scenario 標題改名、`i18n` 一個頁面列舉加上「例如」。不改任何程式碼、測試或翻譯檔。`backend-database` 的重複標題因 openspec 限制與 strict 規則衝突，留給 coordinator 決定（design D4）。

**Size**: medium — 影響 3 個 capability，但 tasks 約 10 項、全部是核對與驗收指令。
**Frontend involved**: no — 沒有介面、互動或版面變更。
**DB schema touched**: no — 沒有 schema 或 migration 變更。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: no — 沒有任何執行期流程變更。

---

## What Changes

- `site-navbar`：括註「`<nav>` 之後的元素」→「緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列」
- `player-roster`：Scenario「刪除參賽者」（純函式版）→「刪除參賽者後其餘參賽者順序不變」
- `i18n`：「有自有 metadata 的頁面（`login`、…）」→「（例如 `login`、…）」

下圖對照封存前後的主 spec 狀態（只列有改變的部分）。

```
=== Before ===
site-navbar   : "(element after <nav>)"  -> account entry OR switcher?
player-roster : Scenario "delete player" x2 (pure fn / cloud)
backend-db    : Scenario "user_id must reference user" x2
i18n          : page list (login, scoreboard, tour, quiz, health)
                reads as complete, but F2 added 5 matchmaker pages
validate      : 0 ERROR / 164 WARNING

=== After archive ===
site-navbar   : "(element right after <nav>, the account entry)"
player-roster : "delete player" x1 + "delete keeps order" x1
                (CRUD requirement moved to end of file)
backend-db    : unchanged (x2) -- pending coordinator, design D4
i18n          : "(e.g. login, scoreboard, ...)"
validate      : 0 ERROR / 164 WARNING
```

---

## Architecture

openspec 1.17 不允許以 MODIFIED 改 Scenario 名稱，`player-roster` 改用三步 delta；下圖是 archive 套用順序與結果。

```
delta: specs/player-roster/spec.md
+--------------------------------------------------+
| RENAMED  "CRUD"        -> "CRUD (tmp name)"      |  step 1
| REMOVED  "CRUD (tmp name)"                       |  step 2
| ADDED    "CRUD"  (same body, 1 scenario renamed) |  step 3
+--------------------------------------------------+
                      |
                      v  openspec archive
main spec: player-roster/spec.md
+--------------------------------------------------+
| 1 data model                                     |
| 2 active toggle      <- CRUD no longer here      |
| ...                                              |
| N CRUD               <- appended at end          |
+--------------------------------------------------+

site-navbar, i18n: plain MODIFIED (whole block copied, 1 line changed)
```
