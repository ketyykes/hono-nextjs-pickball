## ADDED Requirements

### Requirement: 報分練習的同題挑戰

每一輪 SHALL 有一個種子，計分題只由種子與題號決定，與作答對錯、有沒有先做練習題無關。成績的分享連結 SHALL 以網址的 `#c=<種子>-<答對題數>`（種子為 36 進位）帶上這兩個值；開啟連結的人 SHALL 做同一組計分題，開始時看到對方的題數，結束時看到勝負與差距。格式不符的連結 SHALL 當作一般練習。題數寫在網址裡、可以被改，畫面 SHALL NOT 宣稱成績經過驗證。

再試一次 SHALL 換一組新題目、不再比較，並移除網址上的挑戰資料，保留查詢字串。第一次使用的人接受挑戰時 SHALL 仍先做練習題。停留在頁面時改開另一個挑戰連結 SHALL 立即換成該組題目，練習題還沒做完時 SHALL 從練習題重新開始；之後離開再按上一頁 SHALL 回到練習頁。提示在題目之外，SHALL 在一輪開頭由題目標題的說明帶出，讀屏才讀得到。

#### Scenario: 相同種子得到相同計分題

- **WHEN** 以相同種子開始兩輪，一輪先做練習題且全部答對，另一輪跳過練習題且前兩題答錯
- **THEN** 前三題計分題完全相同；不同種子的題目不同；沒有指定種子時由亂數產生
- **驗收**：`nextjs-pickball/lib/quiz/score-call/session.seed.test.ts`，it 名稱「計分題只由種子與題號決定」

#### Scenario: 讀寫挑戰連結

- **WHEN** 把種子（含 0 與 4294967295）與題數寫成網址片段再讀回；另外讀取空字串、缺題數、種子過大、題數為負或非數字的片段
- **THEN** 前者與原值相同；後者皆為 `null`
- **驗收**：`nextjs-pickball/lib/quiz/score-call/challenge.test.ts`，it 名稱「種子與題數寫成網址片段後可以讀回」與「格式不符時當作沒有挑戰」

#### Scenario: 接受挑戰並比較

- **GIVEN** 網址帶有對方答對 2 題的挑戰
- **WHEN** 分別以中文與英文答對 3 題、2 題、1 題後結束
- **THEN** 作答時顯示對方的題數；成績分別顯示贏、平手、落後與差距，說明連到成績標題；英文不含中日韓字元
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.challenge.test.tsx`，it 名稱「依挑戰的題數顯示贏、平手或落後」

#### Scenario: 分享自己的成績

- **WHEN** 接受挑戰後結束這一輪；另一次為一般練習
- **THEN** 前者的分享連結為同一個種子與自己的題數；後者的連結可讓別人做同一組題目
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.challenge.test.tsx`，it 名稱「分享連結帶上這一輪的種子與自己的題數」

#### Scenario: 再試一次與改開其他挑戰

- **WHEN** 挑戰結束後按「再試一次」；之後網址換成另一個挑戰，再換成格式不符的片段
- **THEN** 前者換成一般練習且網址不再帶挑戰資料；再換成該挑戰的題目；格式不符時維持目前這一輪；第一題的標題說明含挑戰提示，作答後不含
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.challenge.test.tsx`，it 名稱「再試一次離開挑戰，改開其他挑戰連結時換成新題目」

#### Scenario: 第一次使用就接受挑戰

- **GIVEN** 沒有最佳紀錄
- **WHEN** 由挑戰連結開啟並做完練習題；答對 0 題就結束，再按「再試一次」；另一次為練習題做到一半改開挑戰
- **THEN** 提示與練習題同時出現，之後第一題計分題與對方相同；再試一次不再出練習題；改開挑戰時從第一題練習題開始
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.challenge.test.tsx`，it 名稱「第一次使用的人先做練習題，再做與對方相同的計分題」

#### Scenario: 瀏覽器中的挑戰

- **WHEN** 開啟挑戰連結，結束後再試一次，再於同一頁開啟同一個連結，結束後點複習連結離開，按上一頁
- **THEN** 第一次與最後一次的第一題相同並顯示對方的題數；再試一次後網址不帶挑戰資料；按上一頁後看得到練習；沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/specs/score-call.spec.ts`，test 名稱「挑戰連結做同一組題目並比較題數」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 報分練習的成績分享

成績頁 SHALL 以 `nextjs-pickball/lib/share/share-text.ts` 分享題數與本頁在目前語系的同題挑戰連結，畫面上 SHALL 顯示與實際送出相同、可選取的內容。分享內容 SHALL NOT 含名次、百分位或實力級距。

#### Scenario: 系統分享

- **GIVEN** 這一輪的種子為 72、答對 4 題，瀏覽器支援系統分享
- **WHEN** 按「分享成績」
- **THEN** 送出文字「匹克球報分練習，我這一輪答對 4 題。同一組題目，換你報報看：」與網址 `<origin>/quiz/score-call#c=20-4`；剪貼簿未被寫入；畫面顯示相同內容
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallResult.test.tsx`，it 名稱「系統分享送出題數與練習頁網址」

#### Scenario: 複製與失敗

- **GIVEN** 瀏覽器不支援系統分享
- **WHEN** 按「分享成績」；另一次為剪貼簿寫入失敗
- **THEN** 前者複製文字換行加網址並提示已複製；後者提示手動複製
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallResult.test.tsx`，it 名稱「不支援時複製並提示，無法複製時提示手動複製」

#### Scenario: 英文語系的分享

- **GIVEN** 測試語系為 `en`，這一輪的種子為 72、答對 4 題
- **WHEN** 渲染成績並按分享
- **THEN** 文字為「Pickleball score-calling practice: I got 4 right this round. Same questions, your turn:」，網址以 `/en/quiz/score-call#c=20-4` 結尾；整個區塊不含中日韓字元
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallResult.test.tsx`，it 名稱「英文語系的分享內容為英文且網址帶語系前綴」

### Requirement: 報分練習的作答與回饋

題目 SHALL 顯示單打或雙打、目前的報分與發球方這一球的輸贏；發球側題另在題目標題內顯示這一球從哪一側發，練習題的欄位說明 SHALL 以 `aria-describedby` 連到題目標題，讓焦點移到題目時能一併讀出。「結束這一輪」SHALL 位於題目之前，不與「下一題」相鄰。作答後 SHALL 在既有的 `role="status"` 內顯示對錯與一句原因，並以圖示與可及名稱標出正解與所選答案，不只靠顏色。選項 SHALL 至少 44px 高。焦點在練習區內時，數字鍵 1～3 SHALL 等同按下對應選項；焦點在練習區外或帶有修飾鍵時 SHALL NOT 作用。作答後焦點 SHALL 移到「下一題」，換題後移到題目，並捲進畫面；首次載入 SHALL NOT 移動焦點。

#### Scenario: 第一題的內容

- **GIVEN** 沒有最佳紀錄，亂數種子為 2
- **WHEN** 載入練習
- **THEN** 顯示「練習題 1／3，不計分」、報分「2-1」、「發球方輸了這一球。」、單打的欄位說明，選項依序為「1-3」「1-2」「2-1」；焦點沒有移到練習區內
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「第一題顯示報分、這一球輸贏、欄位說明與三個選項」

#### Scenario: 對錯與原因

- **WHEN** 一題答錯、下一題答對
- **THEN** 答錯時狀態區含正確報分與原因，正解選項名稱含「正確答案」、所選選項含「你的答案」；答對時狀態區為「答對了」與原因；作答後選項為 `aria-disabled` 且沒有 `disabled`
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「答對與答錯都顯示結果與原因，答錯時標出正解」

#### Scenario: 鍵盤作答

- **GIVEN** 焦點在練習區內
- **WHEN** 按 Ctrl＋1、按 4、按住 1 不放的重複事件、再按 2，接著在「下一題」上按下
- **THEN** 前三者沒有作用；按 2 後選中第二個選項且焦點在「下一題」；換題後焦點在題目標題
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「數字鍵作答後焦點移到下一題，換題後移到題目」

#### Scenario: 發球側題

- **GIVEN** 已有最佳紀錄，亂數種子為 20，兩個語系各一次
- **WHEN** 答對前 10 題後看第 11 題，按 3 再按 2；接著答對第 12 題，第 13 題選「右側」
- **THEN** 第 11 題的標題依序為報分、「這一球是從左側發的」、輸贏與「下一球從哪一側發？」，焦點在標題；按 3 沒有作用，按 2 答對「右側」並顯示得分後換側的原因；第 13 題正解為「左側」，顯示換第二發球員的原因；英文不含中日韓字元
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「發球側題顯示這一球從哪一側發，選項與原因依語系顯示」

#### Scenario: 英文語系

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染練習並作答到看見成績
- **THEN** 題目、回饋與成績的文字都不含中日韓字元；答對 1 題時標題為「1 correct call this round」
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「英文語系的題目、回饋與成績為英文」

#### Scenario: 瀏覽器中的完整流程

- **GIVEN** 前後端 dev server 皆已啟動，沒有最佳紀錄，系統分享不可用
- **WHEN** 從 `/quiz` 點入，做完三題練習題、答對兩題計分題、再答錯三題後看成績並分享，然後再試一次與重新整理
- **THEN** 成績為答對 2 題；複製的內容含題數與 `/quiz/score-call` 的同題挑戰網址；再試一次與重新整理後都直接從計分題開始；console 沒有錯誤
- **驗收**：`nextjs-pickball/tests/e2e/specs/score-call.spec.ts`，test 名稱「從測驗頁進入報分練習，答錯三題後看成績、分享並再玩一輪」（E2E 驗收，合併前 gate）

### Requirement: 報分練習的成績與最佳紀錄

成績 SHALL 顯示這一輪答對的題數與這台裝置的最佳紀錄；刷新時改為顯示這是最佳紀錄；沒有紀錄又答對 0 題時不顯示紀錄。有錯題時 SHALL 顯示最常錯的類別（次數相同取最近錯的），並連到首頁對應段落：單打與發球方得分為 `/#scoring`，其餘為 `/#serve`。最佳紀錄 SHALL 只存在 `localStorage` 的 `quiz:score-call:best:v1`，在刷新當下寫入，SHALL NOT 以較低的題數覆寫。儲存不可用或內容損壞時 SHALL 視為沒有紀錄，仍可練習。

#### Scenario: 三次答錯後的成績

- **GIVEN** 亂數種子為 2、沒有最佳紀錄
- **WHEN** 做完練習題後，計分題答對 4 題、答錯 3 題（發球方得分、換第二發球員、換邊發球各錯一題）
- **THEN** 標題為「這一輪答對 4 題」並取得焦點；顯示「這是這台裝置的最佳紀錄」；最常錯的類別為「雙打換邊發球」
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「答錯三題後顯示答對題數、最佳紀錄與最常錯的類別」

#### Scenario: 刷新紀錄時立即寫入

- **WHEN** 答對第一題計分題，還沒結束這一輪；另一次為寫入 `localStorage` 時拋錯
- **THEN** 前者 `localStorage` 已為 1；後者沒有錯誤，仍可前往下一題，並以這次造訪的成績比較下一輪
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.test.tsx`，it 名稱「刷新紀錄時立即寫入，儲存不可用時仍可練習」

#### Scenario: 成績頁的紀錄文字

- **WHEN** 答對題數與先前紀錄依序為 5／4、4／4、0／4、0／0
- **THEN** 依序顯示刷新紀錄、紀錄 4 題、紀錄 4 題、不顯示
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallResult.test.tsx`，it 名稱「超過最佳紀錄才顯示刷新，沒有紀錄又答對 0 題時不顯示紀錄」

#### Scenario: 讀寫最佳紀錄

- **WHEN** 寫入 12 後讀回，再寫入 5
- **THEN** 兩次讀回都是 12
- **驗收**：`nextjs-pickball/lib/quiz/score-call/storage.test.ts`，it 名稱「寫入後讀回最佳紀錄」

#### Scenario: 紀錄不存在或損壞

- **WHEN** 沒有紀錄；內容依序為非 JSON、負數、小數、字串；讀取或寫入時拋錯
- **THEN** 讀取都得到 0，且都不拋錯
- **驗收**：`nextjs-pickball/lib/quiz/score-call/storage.test.ts`，it 名稱「沒有紀錄、內容損壞或儲存不可用時為 0 且不拋錯」

#### Scenario: 最常錯的類別

- **WHEN** 錯題依序為「單打、換邊發球、單打」「發球方得分、換第二發球員、換邊發球」與沒有錯題
- **THEN** 依序得到單打、換邊發球、沒有類別
- **驗收**：`nextjs-pickball/lib/quiz/score-call/session.test.ts`，it 名稱「最常錯的類別取次數最多者，次數相同取最近錯的」

#### Scenario: 複習連結

- **WHEN** 最常錯的類別依序為五種之一；另一次沒有錯題
- **THEN** 單打與發球方得分連到 `/#scoring`，換第二發球員、換邊發球與發球側連到 `/#serve`；沒有錯題時不顯示類別與連結
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallResult.test.tsx`，it 名稱「依最常錯的類別連到發球或計分段落，沒有錯題時不顯示」
