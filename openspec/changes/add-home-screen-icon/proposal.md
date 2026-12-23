# Proposal: add-home-screen-icon

## Why

計分板與對戰分配是每次打球都會開的工具，適合放在手機主畫面。目前沒有主畫面專用的圖示，也沒有簡短名稱：iPhone 會改用網頁縮圖或字母，名稱則是整句頁面標題，例如「規則與球拍選購一次搞懂」被截斷，和其他圖示放在一起認不出來。

可安裝網站的案例（[Rakuten 24](https://web.dev/case-studies/rakuten-24)）回訪率較高，但資料是廠商自述、對象是電商，不能證明因果，因此不預估效果。

## What Changes

- 新增主畫面圖示與中英文短名稱。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：網頁 App manifest、離線使用、安裝提示。iPhone 由主畫面以網頁 App 開啟時，資料與 Safari 分開保存（[WebKit](https://webkit.org/tracking-prevention/)），主動推薦會讓訪客以為名單不見了。iOS 26 起，使用者照預設加到主畫面就是網頁 App，除非自己關掉「以網頁 App 開啟」；這是既有的情況，網站無法改變，名單為空時的說明另案處理。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-appearance`：ADDED「主畫面圖示與名稱」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`public/apple-touch-icon.png`、`scripts/build-home-screen-icon.mjs`
- **修改**：`app/[locale]/layout.tsx`、`messages/{zh-TW,en}.json`（`site.homeScreenName`）、`CLAUDE.md`
- **測試**：新增 `app/home-screen-icon.test.ts`、`tests/e2e/i18n/home-screen-icon.spec.ts`；更新 `app/[locale]/layout.metadata.test.ts`
- **不動**：後端、核心套件、`package.json`、`app/global-not-found.tsx`（404 頁不會被加到主畫面）
