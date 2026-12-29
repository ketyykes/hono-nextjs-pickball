# tournament-schedules Specification

## Purpose

讓搭檔固定、想分出名次的小型比賽有現成的循環賽與單淘汰賽程表，以號碼代表隊伍，不必登入或輸入隊名，也能印出來填寫。換搭檔的輪轉表屬於 `doubles-rotation`。

## Requirements

### Requirement: 循環賽賽程的正確性

系統 SHALL 提供 3 至 8 隊的循環賽賽程。任兩隊 SHALL 恰好交手一次；同一輪內 SHALL NOT 有隊伍出現兩次。隊數為偶數時每一輪 SHALL 每隊都上場；為奇數時每一輪 SHALL 恰有一隊輪空，且每隊恰好輪空一次。

#### Scenario: 每兩隊交手一次

- **WHEN** 產生 3 至 8 隊的循環賽
- **THEN** 輪數在偶數隊時為隊數減 1、奇數隊時等於隊數；所有對戰恰為任兩隊的全部組合、沒有重複；同一輪沒有重複的隊伍；奇數隊時各輪缺席的隊伍恰為全部隊伍各一次
- **驗收**：`nextjs-pickball/lib/tournament/schedule.test.ts`，it 名稱「循環賽每兩隊恰好交手一次，奇數隊時每隊輪空一次」

### Requirement: 單淘汰賽程的正確性

系統 SHALL 提供 4 至 16 隊的單淘汰賽程，總場數 SHALL 為隊數減 1。每隊 SHALL 恰有一個起點；除決賽外，每一場的勝者 SHALL 恰好進入後面的一場。場次 SHALL 連續編號，且每一場的對手都由編號較小的場次產生。隊數不是 4、8、16 時，SHALL 由號碼最小的隊伍在第一輪輪空。1 號與 2 號 SHALL 只可能在決賽相遇。

#### Scenario: 每隊一個起點、勝者都有去處

- **WHEN** 產生 4 至 16 隊的單淘汰
- **THEN** 場次編號依序為 1 到隊數減 1；各隊號碼恰出現一次；除最後一場外每一場的勝者恰被引用一次，且引用它的場次編號較大；最後一輪只有一場
- **驗收**：`nextjs-pickball/lib/tournament/schedule.test.ts`，it 名稱「單淘汰每隊一個起點，每場勝者恰好進入後面的一場」

#### Scenario: 種子與輪空

- **WHEN** 產生 4 至 16 隊的單淘汰
- **THEN** 不在第一輪出場的隊伍恰為號碼最小的幾隊；第一輪每一場兩隊號碼的和為完整表格大小加 1；1 號與 2 號分屬決賽的兩側；5 隊與 8 隊的完整賽程與寫死的預期相同
- **驗收**：`nextjs-pickball/lib/tournament/schedule.test.ts`，it 名稱「單淘汰由號碼小的隊伍輪空，1 號與 2 號決賽才會相遇」

### Requirement: 比賽賽程表頁

`/tournament` 與 `/en/tournament` SHALL 列出全部循環賽與單淘汰賽程，兩種賽制各有標題與錨點，頁首 SHALL 有前往兩者的連結。每張表預設收合，標題 SHALL 寫出隊數與總場數；循環賽另寫每隊場數，單淘汰另寫輪數。單淘汰有隊伍第一輪輪空時 SHALL 列出號碼。頁面 SHALL 說明號碼代表隊伍、各賽制的適用情形、單淘汰號碼的給法與開打順序，並請使用者先講好同分時的比法。頁尾 SHALL 有前往 `/rotation` 的連結。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。

#### Scenario: 賽制與表的清單

- **GIVEN** 語系為 `zh-TW` 或 `en`
- **WHEN** 渲染賽程表頁
- **THEN** 恰有一個 `main` 與一個 `h1`；兩個 `h2` 依序為循環賽與單淘汰，頁首連結依序指向 `#round-robin` 與 `#knockout` 且都有對應的段落；循環賽 6 張、單淘汰 13 張，全部收合，第一張與最後一張的標題與寫死的預期相同；用法與兩種賽制的說明都有顯示；有列印按鈕；下一步指向 `/rotation`
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「依賽制列出全部賽程表並可由頁首前往」

#### Scenario: 一張表的內容

- **WHEN** 查看 5 隊的循環賽與單淘汰
- **THEN** 循環賽五輪各列出兩場對戰與輪空的隊伍；單淘汰依序為八強賽、四強賽、決賽，各場的編號與兩方文字與寫死的預期相同；16 隊的第一輪標題為十六強賽；5、12、15 隊的單淘汰列出首輪輪空的號碼，4、8、16 隊沒有；單淘汰各輪的清單以輪次為名稱；手寫欄位的數量與隊數、場數相符
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「寫出每一輪的對戰、輪空與晉級來源」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染賽程表頁
- **THEN** 文字與無障礙名稱不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「英文賽程表不含中日韓字元」

#### Scenario: 標題與主要網址

- **WHEN** 產生兩個語系的 metadata
- **THEN** 標題與描述為該語系的文字，主要網址分別為正式站的 `/tournament` 與 `/en/tournament`，沒有 `robots` 限制
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「賽程表的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 寬螢幕與手機的版面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 在 1280 與 320 寬開啟兩語系的賽程表並展開全部的表
- **THEN** 1280 寬時 16 隊單淘汰的四輪由左至右並排，第二輪起每一場的垂直中心介於它兩個來源場次的中心之間；320 寬時各輪由上往下排；兩種寬度都沒有水平捲動，手寫欄位不可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament.spec.ts`，test 名稱「單淘汰在寬螢幕各輪並排、手機由上往下排且不溢出」（E2E 驗收，合併前 gate）

### Requirement: 比賽賽程表的列印

頁面 SHALL 提供列印按鈕，行為與雙打輪轉表相同：只印出已展開的表與其賽制標題，隱藏全站導覽列、頁首連結、按鈕與頁尾；展開多張表時各自從新的一頁開始；沒有展開任何表時印出提示。循環賽 SHALL 附比分空格與名次表，單淘汰 SHALL 附隊名格線與每一方的比分空格；這些手寫欄位 SHALL NOT 出現在螢幕上，也 SHALL NOT 被讀屏讀出。

#### Scenario: 列印規則

- **WHEN** 讀取 `app/globals.css`
- **THEN** 名次表與比分空格平時不顯示、列印時顯示；單淘汰的各輪列印時為並排的 grid，每一場不跨頁切斷
- **驗收**：`nextjs-pickball/app/globals.tournament-print.test.ts`，it 名稱「賽程表列印時顯示手寫欄位並讓各輪並排」

#### Scenario: 展開一張表後列印

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器為 Chromium
- **WHEN** 在兩個語系分別展開 8 隊循環賽與 16 隊單淘汰，以 A4 與 Letter、邊界 1cm 輸出成 PDF
- **THEN** 只看得到該賽制的標題與展開的表，手寫欄位可見，導覽列、頁首連結、提示、按鈕與頁尾都不印出，每份 PDF 都是 1 頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament.spec.ts`，test 名稱「8 隊循環賽與 16 隊單淘汰各印成一頁」（E2E 驗收，合併前 gate）

#### Scenario: 兩種賽制各展開一張後列印

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器為 Chromium
- **WHEN** 在兩個語系同時展開 8 隊循環賽與 16 隊單淘汰，以 A4 與 Letter、邊界 1cm 輸出成 PDF
- **THEN** 每份 PDF 都是 2 頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament.spec.ts`，test 名稱「兩種賽制各展開一張時分成兩頁」（E2E 驗收，合併前 gate）

### Requirement: 比賽時間估算

比賽賽程表頁 SHALL 在賽程表之前提供時間估算：選擇賽制、隊數（該賽制有賽程表的隊數）、場地數（1 到 6）與每場分鐘數後，立即顯示總場數與大約時間。時間 MUST 以同一輪全部打完才換下一輪計算：每一輪依場地數分批，無條件進位，加總後乘上每場時間。頁面 SHALL 寫明這個算法與沒有計入的部分。結果 SHALL 以 `role="status"` 告知，列印時 SHALL NOT 出現。

#### Scenario: 循環賽

- **WHEN** 估算 6 隊用 2 面與 3 面場、每場 20 分鐘，以及 5 隊用 1 面場、每場 15 分鐘
- **THEN** 依序為 15 場 200 分鐘、100 分鐘，以及 10 場 150 分鐘
- **驗收**：`nextjs-pickball/lib/tournament/duration.test.ts`，it 名稱「同一輪分批用完場地才換下一輪，加總後乘上每場時間」

#### Scenario: 單淘汰

- **WHEN** 估算 8 隊用 2 面與 6 面場、每場 20 分鐘，以及 5 隊用 1 面場、每場 30 分鐘
- **THEN** 依序為 7 場 80 分鐘、60 分鐘，以及 4 場 120 分鐘
- **驗收**：`nextjs-pickball/lib/tournament/duration.test.ts`，it 名稱「單淘汰依實際開打的場次計算，場地多於場次時不會更快」

#### Scenario: 畫面上的結果

- **WHEN** 開啟後（每場預設 25 分鐘）改變場地數、每場時間與隊數，每場時間最長選到 75 分鐘
- **THEN** 結果依序更新，以小時與分鐘表示，剛好整點時不顯示 0 分鐘
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「選賽制、隊數、場地與每場時間，算出總時數」

#### Scenario: 換賽制

- **WHEN** 單淘汰選 16 隊後換成循環賽，再選 3 隊後換回單淘汰
- **THEN** 隊數依序變為 8 與 4，結果少於一小時時只顯示分鐘
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「換賽制時隊數留在該賽制的範圍內」

#### Scenario: 英文版的估算

- **WHEN** 以 `en` 渲染並改變隊數
- **THEN** 結果為英文，單位的單複數正確，不含中日韓字元
- **驗收**：`nextjs-pickball/components/tournament/DurationEstimator.test.tsx`，it 名稱「英文語系沒有中文」

#### Scenario: 在頁面上的位置

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染賽程表頁
- **THEN** 估算區有四個選單，排在賽程表之前，位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/tournament/page.test.tsx`，it 名稱「頁首可以估算要打多久，列印時不顯示」

#### Scenario: 在手機與電腦上使用

- **WHEN** 以 320 與 1280 寬開啟兩語系的賽程表頁，選單淘汰與 8 隊
- **THEN** 顯示 7 場、1 小時 40 分鐘，選單文字沒有被截斷，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tournament.spec.ts`，test 名稱「估算要打多久，兩種寬度都不溢出」（E2E 驗收，合併前 gate）
