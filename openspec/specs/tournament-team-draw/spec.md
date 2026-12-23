# tournament-team-draw Specification

## Purpose

比賽抽籤頁（`/tournament/draw`）：輸入隊名後隨機抽出籤號，並依循環賽或單淘汰排出帶隊名的賽程。規範輸入、抽籤、結果與列印；賽程演算法由賽程表的 capability 規範。

## Requirements

### Requirement: 隊名整理與抽籤

系統 SHALL 以一行一隊讀取隊名，去除前後空白、空行與行首的編號，並 SHALL 即時顯示讀到幾隊。抽籤 SHALL 以瀏覽器的密碼學亂數為每隊指定一個不重複的號碼。循環賽 SHALL 接受 3 至 8 隊，單淘汰 SHALL 接受 4 至 16 隊；隊數不符或隊名重複（只差全半形、大小寫或空白也算）時 SHALL NOT 抽籤，並 SHALL 說明原因。

#### Scenario: 整理貼上的名單

- **WHEN** 讀取含空行、前後空白與各種編號（`1.`、`2、`、`3)`、`4：`、全形數字、括號、圈號、keycap、`9。`、`10 .`）的多行文字、`3.5 俱樂部`，以及只以數字加空白編號的名單
- **THEN** 只留下隊名，依原順序排列；`3.5 俱樂部` 保持原樣；只有編號的行略過；`1 小明`、`2 小華` 這類連續編號去掉數字，`1 號隊`、`2 號隊` 保持原樣
- **驗收**：`nextjs-pickball/lib/tournament/draw.test.ts`，it 名稱「一行一隊，去掉空行與行首編號」

#### Scenario: 每種順序都可能出現

- **WHEN** 以 3 隊抽籤 300 次
- **THEN** 每次都恰為全部隊伍各一次，6 種順序都出現過，且不改動傳入的名單
- **驗收**：`nextjs-pickball/lib/tournament/draw.test.ts`，it 名稱「抽籤結果為全部隊伍各一次，每種順序都可能出現」

#### Scenario: 不能抽籤的情形

- **WHEN** 循環賽有 2 或 9 隊、單淘汰有 3 或 17 隊，或有兩隊同名時按抽籤
- **THEN** 顯示該賽制的隊數範圍與目前隊數，或重複的隊名，沒有結果；修改隊名後訊息消失
- **驗收**：`nextjs-pickball/components/tournament/TeamDraw.test.tsx`，it 名稱「隊數不符或隊名重複時說明原因，不抽籤」

### Requirement: 抽籤結果與分享

抽籤後 SHALL 列出各號碼的隊名，並以隊名列出全部輪次的對戰與輪空；單淘汰後面輪次的對手 SHALL 以來源場次的勝者表示。畫面與分享文字 SHALL 寫出第幾次抽籤與隊數；隊名與賽制都沒變時再抽 SHALL 累加，否則從 1 開始。分享 SHALL 優先開啟系統分享，不支援時複製並告知結果，內容 SHALL 與畫面一致並附該賽制賽程表的網址；分享完成前已重抽時 SHALL NOT 顯示舊結果的訊息。

#### Scenario: 號碼換成隊名的對戰

- **WHEN** 以 5 隊的名單產生循環賽與單淘汰
- **THEN** 各輪的對戰、場次編號、輪空與晉級來源等於寫死的預期
- **驗收**：`nextjs-pickball/lib/tournament/draw.test.ts`，it 名稱「把賽程的號碼換成隊名，保留輪空與晉級來源」

#### Scenario: 抽籤並分享

- **GIVEN** 亂數固定
- **WHEN** 分別以 `zh-TW` 與 `en` 填入 4 隊並抽籤，再按分享
- **THEN** 文字框下方顯示讀到 4 隊；焦點在結果標題；畫面列出號碼與各輪對戰；複製的文字與寫死的預期逐行相同，最後一行為說明與該語系賽程表的網址（含賽制錨點），並顯示已複製
- **驗收**：`nextjs-pickball/components/tournament/TeamDraw.test.tsx`，it 名稱「抽籤後列出號碼與對戰，分享同樣的內容」

#### Scenario: 重抽的次數

- **WHEN** 同樣的隊名再抽一次、連點兩下、改變隊名順序後再抽、換賽制後再抽、改隊名後再抽
- **THEN** 次數依序為 2、3、4、1、1；修改隊名而尚未重抽時結果不變
- **驗收**：`nextjs-pickball/components/tournament/TeamDraw.test.tsx`，it 名稱「同樣的隊伍重抽會累加次數，換隊伍或賽制重新計算」

#### Scenario: 分享完成前重抽

- **GIVEN** 複製尚未完成
- **WHEN** 重新抽籤後複製才完成
- **THEN** 不顯示已複製；再按一次分享後才顯示
- **驗收**：`nextjs-pickball/components/tournament/TeamDraw.test.tsx`，it 名稱「分享完成前重抽時，不把舊結果的訊息顯示在新結果下」

### Requirement: 抽籤內容保存在裝置上

系統 SHALL 把隊名、賽制與最近一次結果存在瀏覽器，重新開啟頁面時還原；其他分頁有新結果時 SHALL 同步，SHALL NOT 以舊結果覆蓋；內容損壞或無法存取時 SHALL 以空白開始且不出錯。

#### Scenario: 保存與還原

- **WHEN** 存入後讀出，再分別讀取損壞的 JSON、型別不符、隊數超出範圍的結果，以及儲存空間被禁用的情形
- **THEN** 第一種完全還原；其餘不符的部分以預設值取代，且不拋出錯誤
- **驗收**：`nextjs-pickball/lib/tournament/draw-storage.test.ts`，it 名稱「還原上次的隊名與結果，內容損壞時以空白開始」

#### Scenario: 其他分頁的新結果

- **WHEN** 另一個分頁存入第 2 次的結果後在本頁修改隊名，之後另一個分頁存入第 5 次的結果，再由上一頁回到本頁並重新抽籤
- **THEN** 本頁先顯示第 2 次且儲存的結果沒有被蓋掉、輸入中的隊名不變；最後顯示第 6 次
- **驗收**：`nextjs-pickball/components/tournament/TeamDraw.test.tsx`，it 名稱「另一個分頁抽籤後同步結果，不會被這個分頁蓋掉」

### Requirement: 隊伍抽籤頁與入口

`/tournament/draw` 與 `/en/tournament/draw` SHALL 提供抽籤表單，說明內容只存在這台裝置，並有前往賽程表頁的連結；頁面 SHALL 可被搜尋引擎索引並列入網站地圖。比賽賽程表頁 SHALL 有前往本頁的連結，列印時 SHALL NOT 出現。

#### Scenario: 頁面、標題與入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染抽籤頁與賽程表頁，並產生抽籤頁的 metadata
- **THEN** 抽籤頁的標題、說明與下一步為該語系的文字，英文頁不含中日韓字元；標題與主要網址為該語系的值；賽程表頁恰有一個前往 `/tournament/draw` 的連結，位於 `data-print="hide"` 內
- **驗收**：`nextjs-pickball/app/[locale]/tournament/draw/page.test.tsx`，it 名稱「抽籤頁依語系呈現，賽程表頁有入口且列印時不顯示」

#### Scenario: E2E 手機上抽籤與還原

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 320 寬的兩個語系填入 16 隊（含 60 字的長隊名）抽單淘汰，複製後重新整理
- **THEN** 結果標題在視窗內且沒有被導覽列遮住，頁面沒有水平捲動；剪貼簿含 15 場對戰；重新整理後結果與次數相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament-draw.spec.ts`，test 名稱「手機上抽十六隊單淘汰，複製並在重新整理後還原」（E2E 驗收，合併前 gate）
