# Specification: live-board

## ADDED Requirements

### Requirement: 看板頁有自己的描述且不宣告主要網址

看板連結是傳給球友的網址，貼到聊天群組時的說明 SHALL 是看板自己的用途，不是全站預設的規則與球拍介紹：`liveBoard.metaDescription` MUST 有中英兩個語系的值，並經 `pageMetadata` 輸出。描述與預覽圖 SHALL NOT 含任何參賽者資料、回合內容或分享碼；分享碼在網址 fragment，伺服器讀不到，因此所有看板連結的預覽都相同。

看板頁不被索引，SHALL NOT 宣告主要網址，也 SHALL NOT 列入網站地圖。

#### Scenario: 看板頁的描述依語系

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 呼叫看板頁的 `generateMetadata`
- **THEN** `description` 分別為「用手機查看球聚本輪的場地、對戰與比分，每 10 秒自動更新，不需登入。」與 `messages/en.json` 的 `liveBoard.metaDescription`，後者不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/live/metadata.test.ts`，it 名稱「看板頁依語系輸出自己的描述」

#### Scenario: 看板頁不宣告主要網址

- **WHEN** 以兩個語系呼叫看板頁的 `generateMetadata`
- **THEN** 回傳值不含 `alternates` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不公開的頁面、找不到頁面與 layout 不宣告主要網址」（regression guard）

#### Scenario: 看板連結的分享預覽

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以社群爬蟲的 User-Agent 且關閉 JavaScript 開啟 `/en/live`
- **THEN** `head` 內的 `og:title`、`og:description` 為英文 `liveBoard.metaTitle`、`liveBoard.metaDescription`，`og:image` 為英文版預覽圖
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」（E2E 驗收，合併前 gate）
