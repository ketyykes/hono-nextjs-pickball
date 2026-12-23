# rules-cheatsheet Delta: adopt-2027-rulebook

## MODIFIED Requirements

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
