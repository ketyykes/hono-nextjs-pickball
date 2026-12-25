# Proposal: warn-guests-about-idle-data-loss

## Why

依 [WebKit 官方文件](https://webkit.org/tracking-prevention/)，使用者 7 天沒有點擊、輕觸或輸入，該網站的 localStorage 就會被刪除；天數以有使用 Safari 的日子計算（[說明](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)）。訪客的名單、歷史賽果與強度分數都存在 localStorage，而每週打一次球的主揪如果每天都用 Safari，正好落在這個期限上：一週沒開，或開了只捲動沒點，名單就可能不見。站上目前完全沒有說明，使用者只會覺得網站把資料弄丟。

登入存雲端與匯出 JSON 備份都已經有了，缺的是告訴訪客。

## What Changes

- 訪客在 iPhone、iPad 或 macOS Safari 上有名單時，參賽者頁顯示一則提示，並連到登入與匯出備份。

沒有 **BREAKING** 變更，不新增相依，不改後端與儲存格式。

不做：自動下載備份；要求瀏覽器保留資料（`navigator.storage.persist()`，官方文件沒有說能避免這項刪除）；建議加到主畫面（資料與 Safari 分開保存，名單會看起來不見）；計分板、測驗紀錄等影響較小的本機資料。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `player-roster`：ADDED「訪客名單可能被瀏覽器清掉的提示」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/idle-storage-deletion.ts`、`components/matchmaker/IdleStorageNotice.tsx`
- **修改**：`app/[locale]/matchmaker/players/page.tsx`、`messages/{zh-TW,en}.json`（`players.idleStorage`）、`CLAUDE.md`
- **測試**：新增 `lib/idle-storage-deletion.test.ts`、`app/[locale]/matchmaker/players/page.idle-notice.test.tsx`、`tests/e2e/i18n/idle-storage-notice.spec.ts`
- **不動**：後端、核心套件、`package.json`
