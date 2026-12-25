# Proposal: explain-separate-home-screen-data

## Why

iOS 26 起，把網站加到 iPhone 主畫面預設就是網頁 App（[WebKit](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)），而它的資料與 Safari 分開保存（[說明](https://webkit.org/tracking-prevention/)）。訪客在 Safari 建好名單、把網站加到主畫面，下次從主畫面打開卻是空的，會以為名單不見了。網站無法改變這個行為，只能說明。

沒有本站的使用數字，不預估有多少人遇到。

## What Changes

- 由主畫面開啟且名單為空時，參賽者頁說明原名單在瀏覽器裡，並連到匯入備份與登入。

沒有 **BREAKING** 變更，不新增相依，不改後端與儲存格式。

不做：
- 自動搬移資料：網頁 App 讀不到瀏覽器的資料。
- 對戰、歷史、統計等頁的說明：先放在最需要的一頁。直接在對戰頁貼上接龍的人不會看到。
- macOS 加入 Dock 的網頁 App：資料同樣分開，但「主畫面」的說法不適用，而且無法驗證判定是否成立。
- 記住「不再顯示」：有參賽者時就不顯示，清空名單後會再出現。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `player-roster`：ADDED「由主畫面開啟而名單為空時的說明」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`components/matchmaker/HomeScreenRosterNotice.tsx`
- **修改**：`lib/idle-storage-deletion.ts`、`components/matchmaker/IdleStorageNotice.tsx`（改用共用的讀取函式）、`app/[locale]/matchmaker/players/page.tsx`、`messages/{zh-TW,en}.json`（`players.homeScreen`）、`CLAUDE.md`
- **測試**：新增 `app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx`、`tests/e2e/i18n/home-screen-roster-notice.spec.ts`；更新 `lib/idle-storage-deletion.test.ts`、`app/[locale]/matchmaker/players/page.idle-notice.test.tsx`
- **不動**：後端、核心套件、`package.json`
