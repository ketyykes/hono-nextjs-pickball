# Specification: tour-experience

## ADDED Requirements

### Requirement: `/tour` 的標題、描述與搜尋收錄

系統 SHALL 為 `nextjs-pickball/app/[locale]/tour/page.tsx` 提供獨立 metadata：title 為「匹克球新手完全入門 · 互動體驗 | 匹克球指南」、description 為「用捲動的方式快速看完匹克球規則與器材重點，6 個互動場景帶你 5 分鐘上手」。`/tour` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false`（兩個語系皆同，layout 亦不設定 robots，見 `i18n`；本頁 SHALL NOT 自行設定 robots）。

`/tour` 與 `/en/tour` SHALL 列入網站地圖，SHALL NOT 標示 priority；主要網址見 `i18n`「公開頁宣告自己語系的主要網址」。

#### Scenario: `/tour` head 中 title 與 description 設定正確

- **GIVEN** 完成實作
- **WHEN** 訪問 `/tour` 並檢查 document head
- **THEN** title 含「匹克球新手完全入門 · 互動體驗」、meta description 為上述定義之文字
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」

#### Scenario: `/tour` 列入網站地圖且不標示優先度

- **WHEN** 呼叫 `nextjs-pickball/app/sitemap.ts` 的預設匯出
- **THEN** 結果含 `/tour` 與 `/en/tour` 的正式站絕對網址，且兩個項目都只有 `url` 欄位
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

## REMOVED Requirements

### Requirement: `/tour` 之 metadata

**Reason**：其中「本站目前不提供 `sitemap.xml`」與 Scenario「目前不提供 sitemap」在本 change 後不再成立。MODIFIED 不能刪除既有 Scenario（archive 會拒絕），因此移除後以新名稱重新加入。

**Migration**：標題、描述、開放索引的規定與「`/tour` head 中 title 與 description 設定正確」原樣移到本檔 ADDED「`/tour` 的標題、描述與搜尋收錄」；網站地圖由 `i18n`「提供網站地圖與 robots」規範。頁面本身的標題與描述不變。
