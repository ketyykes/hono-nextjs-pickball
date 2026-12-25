## ADDED Requirements

### Requirement: 主畫面圖示與名稱

使用者把本站加到手機主畫面時，SHALL 有專用圖示與簡短名稱。圖示為 `nextjs-pickball/public/apple-touch-icon.png`，MUST 為 180×180 的 PNG 且沒有透明區域；名稱取自翻譯檔 `site.homeScreenName`，依語系而異。兩者 SHALL 由 `app/[locale]/layout.tsx` 統一宣告，並保留既有的 `/icon.svg`。

頁面 MUST NOT 宣告 `mobile-web-app-capable`、`apple-mobile-web-app-capable` 或網頁 App manifest：iPhone 由主畫面以網頁 App 開啟時，資料與 Safari 分開保存，訪客會看不到原本的名單。iOS 26 起使用者照預設加入仍是網頁 App，網站無法關閉，不在本 Requirement 的保證範圍。

#### Scenario: 宣告圖示與名稱

- **WHEN** 分別以 `zh-TW` 與 `en` 產生全站預設 metadata
- **THEN** 圖示含 `/icon.svg` 與 `/apple-touch-icon.png`，Android 與 iPhone 使用的主畫面名稱皆為該語系的 `site.homeScreenName`，且不要求以網頁 App 開啟
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 提供主畫面圖示與名稱」

#### Scenario: 圖示檔的尺寸與底色

- **WHEN** 讀取 `public/apple-touch-icon.png`
- **THEN** 為 180×180 的 PNG，且沒有透明度色版
- **驗收**：`nextjs-pickball/app/home-screen-icon.test.ts`，it 名稱「主畫面圖示為 180×180 且不透明」

#### Scenario: 頁面輸出的標籤

- **WHEN** 開啟 `/`、`/en` 與 `/en/scoreboard`
- **THEN** `apple-touch-icon` 指向可下載的 PNG，主畫面名稱為該語系的值，沒有要求以網頁 App 開啟的標籤與 manifest
- **驗收**：`nextjs-pickball/tests/e2e/i18n/home-screen-icon.spec.ts`，test 名稱「頁面提供主畫面圖示與名稱，不要求以網頁 App 開啟」（E2E 驗收，合併前 gate）
