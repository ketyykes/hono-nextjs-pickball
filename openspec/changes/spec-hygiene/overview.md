# Overview: spec-hygiene

## Scope

修四份主 spec 的措辭：`site-navbar` 一個括註改成能唯一指出帳號入口、`backend-database` 與 `player-roster` 各一個重複的 Scenario 標題改名、`i18n` 一個頁面列舉加上「例如」。不改任何程式碼、測試或翻譯檔。

**Size**: large — 影響 4 個 capability（依規則 ≥4 即 large），但 tasks 12 項（leader 8、coordinator 4）、全部是核對與驗收指令。
**Frontend involved**: no — 沒有介面、互動或版面變更。
**DB schema touched**: no — 沒有 schema 或 migration 變更。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: no — 沒有任何執行期流程變更。

---

## What Changes

- `site-navbar`：括註「`<nav>` 之後的元素」→「緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列」
- `backend-database`：Scenario「user_id 必須參照既有使用者」（參賽者表）→「matchmaker_players 的 user_id 必須參照既有使用者」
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
backend-db    : "user_id must reference user" x1 + "matchmaker_players ..." x1
                (players table requirement moved to end of file)
i18n          : "(e.g. login, scoreboard, ...)"
validate      : 0 ERROR / 164 WARNING  (change-level strict: 1 known WARNING)
```

---

## Architecture

openspec 1.17 不允許以 MODIFIED 改 Scenario 名稱，`player-roster` 與 `backend-database` 改用三步 delta（下圖以 `player-roster` 為例，`backend-database` 相同）；下圖是 archive 套用順序與結果。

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

---

## Task Tree

全部是核對與驗收指令，依序執行；§3 由 coordinator 執行。

```
1. align & verify (leader)
├── 1.1 branch / main diff / baseline validate & dup count
└── 1.2 re-grep references of renamed scenario titles
2. delta check (leader)                  depends on 1
├── 2.1 delta vs main spec: 1 line each (4 specs)
├── 2.2 validate --strict: 0 ERROR, 1 known WARNING
├── 2.3 body length via openspec show
├── 2.4 archive dry run in /tmp APFS copy
├── 2.5 diff scope + code tree == ed24983b
└── 2.6 Stage 1 (sonnet) + Final (opus) review
3. merge & archive (coordinator)          depends on 2
├── 3.1 code tree diff replaces E2E gate
├── 3.2 preview: skipped
├── 3.3 verify
└── 3.4 merge, archive, post-archive checks, runbook
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `openspec/specs/site-navbar/spec.md` | 1 scenario line (MODIFIED) | low |
| `openspec/specs/backend-database/spec.md` | 1 scenario title; requirement moves to end (3-step) | low |
| `openspec/specs/player-roster/spec.md` | 1 scenario title; requirement moves to end; 1 `---` dropped (3-step) | low |
| `openspec/specs/i18n/spec.md` | add "例如" in body (MODIFIED, 500 chars) | low |
| code / tests / messages | none | none |
