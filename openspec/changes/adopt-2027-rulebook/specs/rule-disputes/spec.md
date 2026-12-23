# rule-disputes Delta: adopt-2027-rulebook

## MODIFIED Requirements

### Requirement: 常見爭議頁的內容

`/rulings` 與 `/en/rulings` SHALL 分三組列出 12 條常見爭議，每條依序為問題、答案、理由與 USA Pickleball 2027 年版規則書條號，全部直接展開。頁面 SHALL 寫明規則書版次、適用沒有裁判的球局、正式比賽以裁判與主辦單位為準，並連到官方規則書。每條 SHALL 有固定的錨點。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。「沒有報分就發球」SHALL 與首頁指南、速查表的說法一致。

#### Scenario: 每條的答案與條號

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 三組的條目順序、錨點、中文答案與條號逐一為：「界內還是界外」`line-unclear`（8.D, 8.E, 8.F）、`who-calls`（8.A）、`partners-disagree`（8.I）、`ask-opponent`（8.J）、`out-in-air`（8.G.1, 8.G.3, 8.G.4）；「碰到球算不算」`paddle-hand`（7.E.4, 7.E.5, 10.C.3）、`double-hit`（10.D）、`around-post`（13.C, 13.D, 13.E）；「重打還是繼續打」`kitchen-dispute`（9.B.3）、`stray-ball`（9.C）、`no-score-call`（6.C.1, 6.G）、`let-serve`（7.E）；中文答案等於測試中逐條寫死的文字；每條的問題為標題，之後依序為答案、理由、條號；英文頁不含中日韓字元；規則書連結指向 2027 年版
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「依分類列出每條爭議的答案、理由與規則條號」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/rulings`
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 沒有報分的發球與其他頁一致

- **WHEN** 讀取兩語系的 `rulings.noScoreCall`
- **THEN** 答案為不算犯規、任何球員在對方回發球前都可以喊停重打；理由寫明沒有人喊停或發球已出界、沒過網則結果照算，回發球後才喊停是喊停的人犯規，報分到一半就發球是發球方犯規
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「爭議頁的沒有報分條目與指南一致」
