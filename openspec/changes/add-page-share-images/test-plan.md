# Test Plan: add-page-share-images

> 路徑皆在 `nextjs-pickball/` 下。`share-images.test.ts` 為整檔載入失敗的真紅燈，另兩個為斷言失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| i18n | 工具總覽列出的每一頁與每一種球友類型都有 | 清單完整 | 清單 | 新增頁面時不漏 | unit |
| i18n | 圖上有網站名稱，六種球友類型的底色各不相同 | 站名與底色 | 文字、底色 | 看得出是哪一型 | unit |
| i18n | 每一張都是 1200×630 的 JPEG，沒有多餘或缺少的檔案 | 檔案的格式與數量 | 檔案 | 產出正確 | unit |
| i18n | 圖上的文字與目前的翻譯檔相同 | 圖文相符 | 文字 | 防止過時 | unit |
| i18n | 讀不到的翻譯 key 會丟出錯誤 | 翻譯 key 不存在 | 錯誤 | 邊界 | unit |
| i18n | 有自己預覽圖的頁面回傳完整的 openGraph，替代文字為圖上的文字 | 頁面的 openGraph | metadata | 主要行為 | unit |
| i18n | 各頁的 openGraph 只有預覽圖與 layout 不同 | 各頁不覆蓋 Open Graph | metadata | 不漏欄位 | unit |
| i18n | 對戰分配五頁的 generateMetadata 依語系回傳頁面標題 | 五頁 generateMetadata 依語系回傳標題 | metadata 的 key | 子頁沿用 | unit |
| i18n | 社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載 | 社群爬蟲取得完整的分享標籤 | 標籤、回應 | 真實輸出 | e2e |

## Coverage gaps

- LINE、Facebook 實際顯示的樣子：須上線後以真機確認
