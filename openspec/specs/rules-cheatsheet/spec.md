# rules-cheatsheet Specification

## Purpose

讓球友上場前一頁複習完匹克球主要規則，並能印成一張紙貼在球場。內容濃縮自首頁指南，完整說明與規則來源由 `pickleball-guide-page` 規範。

## Requirements

### Requirement: 規則速查表的內容

`/cheatsheet` 與 `/en/cheatsheet` SHALL 依序呈現球場、發球、計分與報分、雙彈跳規則、廚房、常見犯規、擊球術語七個區塊，每個區塊 SHALL 有標題、條列內容與回到首頁指南對應段落的連結。擊球術語 SHALL 取自首頁指南的同一份資料。內容 SHALL NOT 與首頁指南矛盾，也 SHALL NOT 提供首頁指南沒有的規則說法。頁首 SHALL 寫明依據 USA Pickleball 2027 年版規則書。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。

#### Scenario: 七個區塊與連結

- **GIVEN** 語系為 `zh-TW` 或 `en`
- **WHEN** 渲染速查表頁
- **THEN** 恰有一個 `main` 與一個 `h1`；七個 `h2` 依序為該語系的球場、發球、計分與報分、雙彈跳規則、廚房、常見犯規、擊球術語；完整說明的連結依序指向 `/#court`、`/#serve`、`/#scoring`、`/#fouls`、`/#kitchen`、`/#fouls`、`/#shots`，名稱各含該區塊標題，列印時隱藏；前六個區塊依序列出該語系的全部條列，擊球術語的名稱與說明等於指南的 10 個術語；七個區塊都在列印時排成兩欄的容器內
- **驗收**：`nextjs-pickball/app/[locale]/cheatsheet/page.test.tsx`，it 名稱「速查表依序列出七個區塊，並各連回指南的對應段落」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染速查表頁
- **THEN** 文字與無障礙名稱不含中日韓字元，且沒有中文術語名稱
- **驗收**：`nextjs-pickball/app/[locale]/cheatsheet/page.test.tsx`，it 名稱「英文速查表不含中日韓字元」

#### Scenario: 標題與主要網址

- **WHEN** 產生兩個語系的 metadata
- **THEN** 標題與描述為該語系的文字，主要網址分別為正式站的 `/cheatsheet` 與 `/en/cheatsheet`，沒有 `robots` 限制
- **驗收**：`nextjs-pickball/app/[locale]/cheatsheet/page.test.tsx`，it 名稱「速查表的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 關鍵規則敘述

- **WHEN** 讀取兩語系的 `cheatsheet` 文案
- **THEN** 揮拍的三項限制只寫在不落地發球，落地發球寫明只免除這三項、站位與落點規定相同；只有發球方能得分、打到 11 分領先 2 分；雙打每局從 0-0-2 開始，並說明先發球的隊伍只有一人發球；從第四拍起可以截擊；截擊後的衝力踏進廚房，即使該球已結束仍為犯規；落地得分制標明為選用
- **驗收**：`nextjs-pickball/messages/cheatsheet-rules.test.ts`，it 名稱「速查表的關鍵規則敘述正確」

#### Scenario: 規則書版次與沒有報分的發球

- **WHEN** 讀取兩語系的 `cheatsheet.intro` 與 `cheatsheet.faultsCall`
- **THEN** `intro` 含 2027、不含 2026；`faultsCall` 寫明犯規的是邊報分邊發球，完全沒有報分不算犯規、對方回發球前任何球員都可喊停重打
- **驗收**：`nextjs-pickball/messages/cheatsheet-rules.test.ts`，it 名稱「速查表依 2027 年版規則書，沒有報分就發球不算犯規」

### Requirement: 規則速查表的列印

頁面 SHALL 提供列印按鈕；瀏覽器無法開啟列印時 SHALL 提示改用瀏覽器選單。列印時 SHALL 隱藏全站導覽列、列印按鈕與連結，內容排成兩欄，並在標題處顯示正式站的本頁網址與 QR code；網址與 QR code SHALL NOT 出現在螢幕上。以 A4 或 Letter、邊界 1cm、預設縮放列印時 SHALL 為一頁。

#### Scenario: 按下列印

- **WHEN** 按「列印」
- **THEN** 列印函式恰被呼叫一次，沒有提示
- **驗收**：`nextjs-pickball/components/cheatsheet/PrintButton.test.tsx`，it 名稱「按下後呼叫列印，成功時沒有提示」

#### Scenario: 使用瀏覽器的列印

- **GIVEN** 沒有另外指定列印函式
- **WHEN** 按「列印」
- **THEN** `window.print` 恰被呼叫一次，沒有提示
- **驗收**：`nextjs-pickball/components/cheatsheet/PrintButton.test.tsx`，it 名稱「沒有指定列印函式時使用瀏覽器的列印」

#### Scenario: 無法列印

- **WHEN** 列印函式不存在或拋出例外時按「列印」
- **THEN** 以狀態訊息顯示改用瀏覽器選單的提示；之後列印成功時提示消失
- **驗收**：`nextjs-pickball/components/cheatsheet/PrintButton.test.tsx`，it 名稱「無法列印時提示改用瀏覽器選單，之後成功則清除」

#### Scenario: 紙本的網址與 QR code

- **WHEN** 以兩個語系渲染速查表頁
- **THEN** 標題處有該語系的正式站網址文字與 QR code 圖，QR code 的內容即該網址
- **驗收**：`nextjs-pickball/app/[locale]/cheatsheet/page.test.tsx`，it 名稱「紙本頁首有本頁的正式站網址與 QR code」

#### Scenario: 列印規則

- **WHEN** 讀取 `app/globals.css`
- **THEN** 網址與 QR code 平時不顯示、列印時顯示；列印時隱藏導覽列的規則以速查表標記限定；內容固定兩欄
- **驗收**：`nextjs-pickball/app/globals.cheatsheet-print.test.ts`，it 名稱「速查表列印時固定兩欄、顯示網址與 QR code 並隱藏導覽列」

#### Scenario: 實際印成一頁

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器為 Chromium
- **WHEN** 把中英文速查表各以 A4 與 Letter、邊界 1cm 輸出成 PDF
- **THEN** 四份都恰為 1 頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/cheatsheet.spec.ts`，test 名稱「中英文速查表以 A4 與 Letter 都印成一頁」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度

- **GIVEN** 視窗為 320 × 640 與 375 × 667
- **WHEN** 從首頁的入口進入兩語系的速查表
- **THEN** 到達速查表頁，頁面沒有水平捲動，網址與 QR code 不可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/cheatsheet.spec.ts`，test 名稱「從首頁進入速查表，手機寬度不溢出」（E2E 驗收，合併前 gate）
