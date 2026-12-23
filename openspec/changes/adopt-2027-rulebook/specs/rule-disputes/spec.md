# rule-disputes Delta: adopt-2027-rulebook

## MODIFIED Requirements

### Requirement: 常見爭議頁的內容

`/rulings` 與 `/en/rulings` SHALL 分三組列出 12 條常見爭議，每條依序為問題、答案、理由與 USA Pickleball 2027 年版規則書條號，全部直接展開。頁面 SHALL 寫明規則書版次、適用沒有裁判的球局、正式比賽以裁判與主辦單位為準，並連到官方規則書。每條 SHALL 有固定的錨點。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。「沒有報分就發球」SHALL 與首頁指南、速查表的說法一致。

#### Scenario: 每條的答案與條號

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 三組的條目順序、錨點、中文答案與條號逐一等於 `add-rule-disputes-page` design 的表，並在「隔壁場的球滾進來」之後加上 `no-score-call`（答案「不算。對方回發球前喊停，就報分重打。」，條號 6.C.1, 6.G）；每條的問題為標題，之後依序為答案、理由、條號；英文頁不含中日韓字元；規則書連結指向 2027 年版
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「依分類列出每條爭議的答案、理由與規則條號」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/rulings`
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」
