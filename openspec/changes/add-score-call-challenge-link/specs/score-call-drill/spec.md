## ADDED Requirements

### Requirement: 報分練習的同題挑戰

每一輪 SHALL 有一個種子，計分題只由種子與題號決定，與作答對錯、有沒有先做練習題無關。成績的分享連結 SHALL 以網址的 `#c=<種子>-<答對題數>`（種子為 36 進位）帶上這兩個值；開啟連結的人 SHALL 做同一組計分題，開始時看到對方的題數，結束時看到勝負與差距。格式不符的連結 SHALL 當作一般練習。題數寫在網址裡、可以被改，畫面 SHALL NOT 宣稱成績經過驗證。

再試一次 SHALL 換一組新題目、不再比較，並移除網址上的挑戰資料。停留在頁面時改開另一個挑戰連結 SHALL 立即換成該組題目。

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
- **THEN** 前者換成一般練習且網址不再帶挑戰資料；再換成該挑戰的題目；格式不符時維持目前這一輪
- **驗收**：`nextjs-pickball/components/quiz/ScoreCallDrill.challenge.test.tsx`，it 名稱「再試一次離開挑戰，改開其他挑戰連結時換成新題目」

#### Scenario: 瀏覽器中的挑戰

- **WHEN** 開啟挑戰連結，結束後再試一次，再於同一頁開啟同一個連結
- **THEN** 第一次與最後一次的第一題相同並顯示對方的題數；再試一次後網址不帶挑戰資料；沒有水平捲動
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
