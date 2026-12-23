## ADDED Requirements

### Requirement: 接龍姓名最後的數字

`parseRollCall` 取出的名字最後若有一或兩位數字（半形或全形），且緊接在字母或漢字之後，SHALL 視為姓名的一部分並原樣保留。判定 MUST 以剝除附註並依空白截斷後的文字進行；此時數字在其他位置、超過兩位或前面有空白者，SHALL 維持不像姓名的判定。編號與逐行兩種模式 MUST 使用同一條規則。

#### Scenario: 名字最後的一或兩位數字視為姓名

- **GIVEN** 編號接龍依序為 `Amy2`、`小明02`、`小華２`、`Bob3 +1`、`Amy Chen2`、`7號`、`小明2號`、`費用200`、`時間7-9`、`Amy 3.5`、`0912345678`、`Amy 2`、`小強2（晚到）`、`小美3 晚到`、`@Bob2`，以及沒有編號的 `Amy2` 與 `費用200` 兩行
- **WHEN** 分別呼叫 `parseRollCall`
- **THEN** 編號接龍的姓名為前五個（`Bob3` 的同行者 1）與 `小強2`、`小美3`、`Bob2`，其餘七行未採用，原因為 `rollCall.reasonNotName`；沒有編號時姓名只有 `Amy2`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「名字最後緊接的一或兩位數字視為姓名，其他含數字的行仍略過」

#### Scenario: 名字帶數字的參賽者不再誤列為未到

- **GIVEN** 名單有出場中的 `Amy` 與 `Amy2`，接龍為 `1. Amy2` 與 `2. 小明2`
- **WHEN** 解析後呼叫 `previewRollCall`
- **THEN** 到場為 `Amy2`，未到為 `Amy`，新名字為 `小明2` 且預設勾選，沒有需要確認的項目
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名字最後帶數字的參賽者列為到場，不與沒有數字的同名者混淆」

## MODIFIED Requirements

### Requirement: 接龍文字的解析

`nextjs-pickball/lib/matchmaker/roll-call.ts` 的 `parseRollCall(text)` SHALL 為純函式，回傳姓名（含行號與同行者數）、重複的名字、空號數與未採用的行；未採用的原因與失敗訊息 MUST 為 `players` namespace 的翻譯 key（`MessageDescriptor`）。

任一行帶編號時只取編號行，否則逐行取。編號格式、附註剝除、截斷與「不是名字」的判定 MUST 依 design D2 的規則表（名字最後的數字例外，依「接龍姓名最後的數字」），且 MUST NOT 比對任何中文關鍵字。`+N` 只計入同行者數，SHALL NOT 產生姓名。去除重複後的姓名超過 `MAX_PLAYERS_PER_IMPORT`（500）個時 MUST 回傳失敗。

#### Scenario: 編號接龍取出姓名並略過標題、說明與空號

- **GIVEN** 文字（`\n` 為換行）`#接龍 週六匹克球\n12/14（六）19:00-21:00\n地點：大安運動中心\n例：王小明\n\n1. 王小明\n2. 李大華\n3. Amy\n4.\n5. `
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `王小明`（第 6 行）、`李大華`、`Amy`；空號 2；第 1～4 行為未採用，原因皆為 `rollCall.reasonUnnumbered`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S1：LINE 接龍取出編號姓名，略過標題、說明、例句與空號」

#### Scenario: 各種編號格式皆可辨識

- **GIVEN** 十一行，編號依序為 `1、`、`2)`、`(3) `、`（４）`、`５．`、`6 `、`7️⃣`、`⑧ `、`9.`、`🔟 `、`11。`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 十一行皆取出姓名，沒有未採用的行
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S2：辨識半形全形數字、頓號、括號、數字後空白、圈號與 keycap 編號」

#### Scenario: 附註剝除且 +N 記為未具名的同行者

- **GIVEN** `1. 王小明+1\n2. 李大華 ＋2\n3. Amy(晚到)\n4. 陳一（19:30到）\n5. 林二 @小林\n6. 張三🎾🔥\n7. @Bob\n8. 黃四 晚到\n9. +1`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `王小明`（同行者 1）、`李大華`（2）、`Amy`、`陳一`、`林二`、`張三`、`Bob`、`黃四`；第 9 行為空號；同行者合計 4；沒有任何姓名含 `+`、括號、`@` 或表情符號
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S3：剝除括號附註、@ 提及與表情符號，+N 記為未具名的同行者」

#### Scenario: 姓名內的空白依是否含漢字處理

- **GIVEN** `1. Amy Chen\n2. bob\n3. Carol Lee (late)\n4. 王 小明\n5. 歐陽 娜娜`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `Amy Chen`、`bob`、`Carol Lee`、`王 小明`、`歐陽`（第一個空白前的片段含漢字且至少兩個字才截斷）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S4：英文姓名保留空白，含漢字的姓名依第一個空白截斷規則處理」

#### Scenario: 沒有編號時逐行解析

- **GIVEN** `週六打球名單\n王小明\n李大華\n\n- Amy\n費用：150\n@Bob`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `週六打球名單`、`王小明`、`李大華`、`Amy`、`Bob`；第 6 行為未採用，原因為 `rollCall.reasonNotName`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S5：沒有編號行時逐行解析並略過不像姓名的行」

#### Scenario: 重複的名字只計一次

- **GIVEN** `1. 王小明\n2. 李大華\n3. 王小明\n4. 王小明 +1`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `王小明`（第 1 行，同行者 1）、`李大華`；重複為第 3、4 行的 `王小明`；同行者合計 1
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S6：重複的名字只保留第一次，重複行的同行者仍計入」

#### Scenario: 不像姓名的編號行列為未採用

- **GIVEN** `1. 王小明\n2. 19:00 前到場\n3. 請準時！\n4. 🎾🎾\n5. 這是一段很長很長很長很長很長很長的說明文字\n6. #補位\n7. ~~~`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名只有 `王小明`；第 2、3、5、6、7 行為未採用，原因為 `rollCall.reasonNotName`（參數 `max` 為 20）；第 4 行為空號
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S7：不像姓名的編號行列為未採用，只有表情符號的編號行為空號」

#### Scenario: 全形空白與換行符號不影響解析

- **GIVEN** 以 `\r\n` 分行的 `1.　王小明　`（含全形空白）與 `2. 李大華  `，結尾另有一個空行
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `王小明`（第 1 行）、`李大華`（第 2 行），沒有未採用的行
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S8：全形空白、行尾空白與 CRLF 不影響解析」

#### Scenario: 英文接龍以同一套規則解析

- **GIVEN** `Saturday pickleball sign-up\nTime: 7-9 pm\n1. Amy\n2. Bob +1\n3.`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `Amy`、`Bob`（同行者 1）；空號 1；第 1、2 行為未採用（`rollCall.reasonUnnumbered`）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S9：英文接龍以同一套規則解析」

#### Scenario: 姓名超過上限時拒絕

- **GIVEN** 以程式產生 500 個與 501 個互不相同、不含數字的姓名，各自組成編號接龍
- **WHEN** 分別呼叫 `parseRollCall`
- **THEN** 500 個時成功且有 500 個姓名；501 個時失敗，原因為 `{ key: "rollCall.tooManyNames", params: { max: 500 } }`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S10：姓名恰為 500 個時照常解析，501 個時回傳超過上限」

#### Scenario: 空白或只有標題的文字沒有任何姓名

- **WHEN** 分別以 `""`、`"   \n\n"`、`#接龍\n地點：大安` 呼叫 `parseRollCall`
- **THEN** 三者皆成功且沒有任何姓名；第三則的兩行為未採用（`rollCall.reasonNotName`）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S11：空白或只有標題的文字沒有任何姓名」

#### Scenario: 解析結果的翻譯 key 在兩個翻譯檔皆存在

- **WHEN** 收集 S1、S7、S10 結果中的所有翻譯 key
- **THEN** 每個 key 都存在於 `messages/zh-TW.json` 與 `messages/en.json` 的 `players` namespace
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「解析結果的翻譯 key 在兩個翻譯檔的 players namespace 皆存在」
