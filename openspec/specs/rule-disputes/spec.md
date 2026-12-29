# rule-disputes Specification

## Purpose

常見爭議頁（`/rulings`）：列出球場上常見的判定爭議，每條附答案、理由與 USA Pickleball 規則書條號，可用固定錨點分享單條。規則說法與首頁指南、速查表一致。

## Requirements

### Requirement: 常見爭議頁的內容

`/rulings` 與 `/en/rulings` SHALL 分三組列出 13 條常見爭議，每條依序為問題、答案、理由與 USA Pickleball 2027 年版規則書條號，全部直接展開。頁面 SHALL 寫明規則書版次、適用沒有裁判的球局、正式比賽以裁判與主辦單位為準，並連到官方規則書。每條 SHALL 有固定的錨點。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。「沒有報分就發球」SHALL 與首頁指南、速查表的說法一致。

#### Scenario: 每條的答案與條號

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 三組的條目順序、錨點、中文答案與條號逐一為：「界內還是界外」`line-unclear`（8.D, 8.E, 8.F）、`who-calls`（8.A）、`partners-disagree`（8.I）、`ask-opponent`（8.J）、`out-in-air`（8.G.1, 8.G.3, 8.G.4）；「碰到球算不算」`paddle-hand`（7.E.4, 7.E.5, 10.C.3）、`double-hit`（10.D）、`around-post`（13.C, 13.D, 13.E）；「重打還是繼續打」`kitchen-dispute`（9.B.3）、`stray-ball`（9.C）、`cracked-ball`（10.G）、`no-score-call`（6.C.1, 6.G）、`let-serve`（7.E）；中文答案等於測試中逐條寫死的文字；每條的問題為標題，之後依序為答案、理由、條號；英文頁不含中日韓字元；規則書連結指向 2027 年版
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「依分類列出每條爭議的答案、理由與規則條號」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/rulings`
- **驗收**：`nextjs-pickball/app/[locale]/rulings/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 沒有報分的發球與其他頁一致

- **WHEN** 讀取兩語系的 `rulings.noScoreCall`
- **THEN** 答案為不算犯規、任何球員在對方回發球前都可以喊停重打；理由寫明沒有人喊停或發球已出界、沒過網則結果照算，回發球後才喊停是喊停的人犯規，報分到一半就發球是發球方犯規
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「爭議頁的沒有報分條目與指南一致」

### Requirement: 分享單條爭議

每條 SHALL 有分享按鈕，無障礙名稱包含該條的問題。分享內容 SHALL 為問題、答案、規則書版次與條號，以及帶有該條錨點的正式站網址。瀏覽器支援系統分享時 SHALL 在點擊當下開啟，否則 SHALL 複製並告知結果；使用者取消 SHALL NOT 顯示訊息；分享進行中再按 SHALL NOT 重複開啟。

#### Scenario: 分享與複製

- **WHEN** 分別在支援系統分享、使用者取消、只支援複製、兩者都不支援的瀏覽器按下分享
- **THEN** 前兩者以該條文字與網址開啟系統分享且沒有訊息；第三者剪貼簿為同樣的文字與網址並顯示已複製；第四者顯示無法分享的說明
- **驗收**：`nextjs-pickball/components/rulings/ShareRulingButton.test.tsx`，it 名稱「優先開啟系統分享，不支援時複製文字與網址並告知結果」

#### Scenario: 分享進行中

- **GIVEN** 系統分享尚未結束
- **WHEN** 再按一次
- **THEN** 不會再次開啟，按鈕以 `aria-disabled` 標示且保留焦點；結束後恢復
- **驗收**：`nextjs-pickball/components/rulings/ShareRulingButton.test.tsx`，it 名稱「分享進行中再按不會重複開啟，按鈕保留焦點」

#### Scenario: E2E 手機上的版面與錨點

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 320 與 1280 寬開啟兩個語系的 `/rulings#stray-ball`，再複製該條
- **THEN** 該條在視窗內且沒有被導覽列遮住，頁面沒有水平捲動，分享鈕至少 44px 高；剪貼簿恰為該條的問題、答案、版次與條號，以及該語系以 `#stray-ball` 結尾的正式站網址；結果訊息出現後按鈕位置不變
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rulings.spec.ts`，test 名稱「由錨點開啟單條爭議並複製」（E2E 驗收，合併前 gate）

### Requirement: 常見爭議頁的入口

首頁犯規段落與規則速查表的「常見犯規」SHALL 各提供一個前往 `/rulings` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 兩個入口

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次犯規段落與速查表
- **THEN** 各恰有一個 `href` 為 `/rulings` 的連結（單元測試替身不補語系前綴），名稱為該語系的 `rulings.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/rulings/entry-links.test.tsx`，it 名稱「首頁犯規段落與速查表各有一個前往爭議頁的連結，列印時不顯示」
