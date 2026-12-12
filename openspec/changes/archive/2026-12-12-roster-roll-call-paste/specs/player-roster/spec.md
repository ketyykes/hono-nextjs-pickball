# Specification: player-roster

## ADDED Requirements

### Requirement: 接龍文字的解析

`nextjs-pickball/lib/matchmaker/roll-call.ts` 的 `parseRollCall(text)` SHALL 為純函式，回傳姓名（含行號與同行者數）、重複的名字、空號數與未採用的行；未採用的原因與失敗訊息 MUST 為 `players` namespace 的翻譯 key（`MessageDescriptor`）。

任一行帶編號時只取編號行，否則逐行取。編號格式、附註剝除、截斷與「不是名字」的判定 MUST 依 design D2 的規則表，且 MUST NOT 比對任何中文關鍵字。`+N` 只計入同行者數，SHALL NOT 產生姓名。去除重複後的姓名超過 `MAX_PLAYERS_PER_IMPORT`（500）個時 MUST 回傳失敗。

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

---

### Requirement: 接龍姓名與名單的比對

`previewRollCall(roster, parsed)` SHALL 為純函式，把姓名分為：到場（標記原為暫停者「恢復出場」）、未列在接龍上的出場中參賽者、名單上沒有的新名字、需要確認。

比對 MUST 與既有姓名規則一致：`trim` 後完全相同才算同一人，大小寫、全形半形與中間空白不同即為不同人。名單上同名多人時 SHALL NOT 自動判定；新名字與名單某人只差在 NFKC、大小寫或空白時，該新名字預設不勾選；名單上那位若未被任何姓名完全相符，列入需要確認（已完全相符者仍為到場，不列入需要確認）。列入需要確認者 MUST NOT 列為到場或未到。已暫停且未列在接龍上者不列入任何一類。

#### Scenario: 完全相符者列為到場

- **GIVEN** 名單 p1 `王小明`（出場中）、p2 `李大華`（暫停出場）、p3 `Amy`（出場中）等八位（design D4 的比對夾具）；接龍 `1. 王小明\n2. 李大華 +1\n3. 張三\n4. bob\n5. 新人甲\n6. Amy`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 到場依接龍順序為 p1（不恢復）、p2（恢復出場、同行者 1）、p3（不恢復）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「完全相符者列為到場，原為暫停者標記恢復出場」

#### Scenario: 未列在接龍上的出場中參賽者

- **GIVEN** 同上夾具：p4 `陳一`（出場中）、p5 `林二`（暫停出場）皆未列在接龍上
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 未到只有 p4；p5 不在任何一類
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「未列在接龍上的出場中參賽者列為未到，已暫停者不列入」

#### Scenario: 名單上沒有的名字列為新名字

- **GIVEN** 同上夾具
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 新名字依序為 `bob`（相近於 `Bob`、預設不勾選）、`新人甲`（無相近者、預設勾選）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單上沒有的名字列為新名字並預設勾選」

#### Scenario: 名單上同名多人時不自動判定

- **GIVEN** 同上夾具：p6 `張三`（出場中）、p7 `張三`（暫停出場），接龍有 `張三`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認含 `{ kind: "sameName", name: "張三", count: 2 }`；p6、p7 不在到場與未到
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單上同名多人時列入需要確認且不列為到場或未到」

#### Scenario: 寫法相近時不自動判定

- **GIVEN** 同上夾具：p8 `Bob`（出場中），接龍有 `bob`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認含 `{ kind: "similar", name: "Bob", pasted: "bob" }`；p8 不在未到；新名字 `bob` 預設不勾選
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「只是寫法相近時列入需要確認，新名字預設不勾選」

#### Scenario: 接龍同時有完全相符與寫法相近的名字時，相近的新名字不勾選

- **GIVEN** 名單有 `Amy`（出場中），接龍有 `1. Amy`、`2. amy`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** `Amy` 為到場、不在需要確認；新名字 `amy` 預設不勾選並帶 `similarTo`（`Amy`），不會新增重複的參賽者
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「接龍同時有完全相符與寫法相近的名字時，相近的新名字預設不勾選」

#### Scenario: 同名的多位成員遇到寫法相近的名字時只列一筆需要確認

- **GIVEN** 名單有兩位 `Bob`（出場中），接龍有 `1. bob`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認只含一筆 `{ kind: "similar", name: "Bob", pasted: "bob" }`，不出現內容相同的重複項
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「同名的多位成員遇到寫法相近的名字時，需要確認只列一筆」

#### Scenario: 預覽帶出同行者、空號、重複與未採用的行

- **GIVEN** 解析結果有同行者合計 3、空號 1、重複 1 筆、未採用 2 行
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 預覽的同行者合計、空號、重複與未採用的行與解析結果相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「預覽帶出同行者總數、空號、重複與未採用的行」

---

### Requirement: 點名寫入的變更與休息次數基準

`rollCallChanges(roster, preview, { pauseAbsent, addNames })` SHALL 回傳 `updates`（依名單順序）與 `additions`：到場且原為暫停者 `{ isActive: true, restCount }`；`pauseAbsent` 為真時未到者 `{ isActive: false }`（`restCount` 不變）；`addNames` 中的新名字為 `{ name, gender: "other", rating: 3 }`，不帶顏色。

一次點名視為同時發生：恢復出場的 `restCount` MUST 為 `restCountOnJoin(持續出場者, id, 本人值)`，持續出場者為點名前出場中、點名後仍出場者。新名字由呼叫端在套用 `updates` 之後經 `addPlayer` 依序新增。結果 MUST NOT 依接龍順序而不同。設為暫停者若正在本輪出賽，沿用既有暫停出場規則，SHALL NOT 另訂規則。

#### Scenario: 恢復出場以持續出場者的最小值為基準

- **GIVEN** A（出場中，`restCount` 4）、B（出場中，6）、C（出場中，2）、D（暫停，1）、E（暫停，9）；接龍 `1. A\n2. B\n3. D\n4. E\n5. N`
- **WHEN** 以 `pauseAbsent: true`、`addNames: ["N"]` 呼叫
- **THEN** `updates` 為 C `{ isActive: false }`、D `{ isActive: true, restCount: 4 }`、E `{ isActive: true, restCount: 9 }`；`additions` 為 N
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「恢復出場的休息次數以點名前後皆出場者的最小值為基準」

#### Scenario: 名字順序不影響結果

- **GIVEN** 同上名單，接龍改為 `1. N\n2. E\n3. D\n4. B\n5. A`
- **WHEN** 以相同選項呼叫
- **THEN** 回傳值與上一個 Scenario 完全相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名字順序不同時點名的變更完全相同」

#### Scenario: 沒有持續出場者時保留本人的休息次數

- **GIVEN** A（出場中，3）、D（暫停，1）、E（暫停，5）；接龍 `1. D\n2. E`
- **WHEN** 以 `pauseAbsent: true` 呼叫
- **THEN** A 設為暫停；D 的 `restCount` 為 1、E 為 5
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「沒有點名前後皆出場者時恢復出場保留本人的休息次數」

#### Scenario: 關閉未到者設為暫停

- **GIVEN** 第一個 Scenario 的名單與接龍
- **WHEN** 以 `pauseAbsent: false` 呼叫
- **THEN** 沒有 C 的變更；C 仍出場而計入持續出場者，D 的 `restCount` 為 2、E 為 9
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「關閉未到者設為暫停時不產生暫停的變更」

#### Scenario: 只新增勾選的新名字

- **GIVEN** 新名字 `新人甲`、`新人乙`
- **WHEN** 以 `addNames: ["新人乙"]` 呼叫
- **THEN** `additions` 恰為 `[{ name: "新人乙", gender: "other", rating: 3 }]`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「只新增勾選的新名字並帶預設性別與強度」

#### Scenario: 重貼同一段文字沒有任何變更

- **GIVEN** 第一個 Scenario 的變更已以 `updatePlayer`、`addPlayer` 套用到名單
- **WHEN** 以同一段接龍再次預覽並以新名字全選呼叫
- **THEN** `updates` 與 `additions` 皆為空
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「套用變更後以同一段文字再點名沒有任何變更」

#### Scenario: 名單已與接龍一致時沒有變更

- **GIVEN** 名單全員出場中且恰為接龍上的名字
- **WHEN** 呼叫 `rollCallChanges`
- **THEN** `updates` 與 `additions` 皆為空
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單與接龍一致時變更為空」

---

### Requirement: 參賽者頁的接龍點名入口與預覽

參賽者頁 SHALL 在「新增參賽者」與「重置名單」之間提供「貼上接龍點名」，空名單時亦同。對話框 `RollCallDialog` 先貼文字，按「預覽」後顯示：到場、未到（附「將他們設為暫停出場」開關，預設開啟）、新名字（逐一勾選，附預設值說明）、需要確認、同行者、重複、空號與未採用的行。

只有按「確認點名」才 MUST 以預覽當下的結果呼叫 `onApply(changes)`；頁面依序以 `updatePlayer`、`addPlayer` 套用。取消、關閉或返回修改 SHALL NOT 改變名單。沒有變更時確認鈕 MUST 停用並說明；找不到名字或超過上限時 MUST 以 `role="alert"` 顯示且不進入預覽。

#### Scenario: 預覽列出各區

- **GIVEN** 比對夾具與含空號、重複、未採用行的接龍
- **WHEN** 貼上並按「預覽」
- **THEN** 依序出現到場、未到、新名字、需要確認各區與其名字；同行者、空號、重複與未採用的行各有說明；新名字區顯示預設值說明
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「貼上接龍後預覽列出到場、未到、新名字、需要確認、同行者與未採用的行」

#### Scenario: 確認點名依勾選與開關套用

- **GIVEN** 已預覽，取消勾選一個新名字並關閉「將他們設為暫停出場」
- **WHEN** 按「確認點名」
- **THEN** `onApply` 被呼叫一次，參數等於以同樣選項呼叫 `rollCallChanges` 的結果；對話框關閉
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「確認點名依勾選與開關把變更交給 onApply」

#### Scenario: 取消不改變名單

- **WHEN** 預覽後分別按「取消」、關閉對話框、按「返回修改」
- **THEN** `onApply` 皆未被呼叫；返回修改後文字框保留原文字
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「取消、關閉或返回修改都不呼叫 onApply」

#### Scenario: 沒有變更時確認鈕停用

- **GIVEN** 名單已與接龍一致
- **WHEN** 預覽
- **THEN** 「確認點名」停用，並顯示 `rollCall.noChanges`
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「沒有任何變更時確認點名停用並顯示說明」

#### Scenario: 找不到名字或超過上限

- **WHEN** 分別貼上只有標題的文字與 501 個姓名後按「預覽」
- **THEN** 前者以 `role="alert"` 顯示 `rollCall.noNames`、後者顯示 `rollCall.tooManyNames`；皆停留在文字框
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「找不到名字或超過上限時顯示訊息且不進入預覽」

#### Scenario: 本機模式點名後名單與 LocalStorage 更新

- **GIVEN** 訪客；`matchmaker:roster:v1` 有 A（出場中，4）、B（出場中，6）、C（出場中，2）、D（暫停，1）
- **WHEN** 在參賽者頁以 `1. A\n2. B\n3. D\n4. 新人` 點名並確認
- **THEN** C 暫停出場、D 恢復出場且 `restCount` 4；`新人` 為出場中、性別 `other`、強度 3、`restCount` 4；LocalStorage 與畫面一致
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「本機模式點名後名單與 LocalStorage 依預覽更新，新參賽者的休息次數取點名後出場中者的最小值」

#### Scenario: 空名單時點名建立名單

- **GIVEN** 訪客、名單為空
- **WHEN** 以 `1. 甲\n2. 乙` 點名並確認
- **THEN** 名單為 `甲`、`乙`，`restCount` 皆為 0，兩人配色不同
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「名單為空時仍可點名並新增所有名字」

#### Scenario: E2E 預覽後確認才更新名單

- **GIVEN** 訪客，名單預置四位
- **WHEN** 貼上接龍、預覽後取消；再貼一次、取消勾選一個新名字後確認
- **THEN** 取消後 `matchmaker:roster:v1` 逐字不變；確認後卡片與儲存內容符合預覽，未勾選的名字未新增
- **驗收**：`nextjs-pickball/tests/e2e/specs/roll-call.spec.ts`，test 名稱「貼上接龍點名：預覽後確認才更新名單，取消則不變」

---

### Requirement: 雲端模式的接龍點名

雲端模式 SHALL NOT 新增端點：點名的每筆變更經名單 store 既有的 `updatePlayer`、`addPlayer`，以每筆一個佇列送出 `PUT /api/matchmaker/players/:id`（新名字為 `version: 0`），SHALL NOT 使用 `POST /api/matchmaker/players/import`。畫面 MUST 樂觀更新；失敗依「多筆使用者資料的逐筆版本化契約」呈現：失敗自動重試、409 時重新載入整份名單並回報 `conflict`、其餘拒絕回報 `rejected`。未生效的變更由使用者重貼同一段文字補上；已生效者不再產生變更，新名字不會重複新增。

#### Scenario: 雲端模式點名逐筆送出

- **GIVEN** 已登入，雲端名單 A（出場中，3，version 1）、B（暫停，1，version 2）、C（出場中，5，version 4）
- **WHEN** 以 `1. A\n2. B\n3. 新人` 點名並確認
- **THEN** 恰送出三個 PUT：B（`version` 2，`isActive` true，`restCount` 3）、C（`version` 4，`isActive` false）、新人（`version` 0，`restCount` 3）；沒有呼叫 `/players/import`；全部回應後 `syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「雲端模式點名以逐筆 PUT 送出狀態變更與新增」

#### Scenario: 雲端模式點名遇到衝突

- **GIVEN** 同上，C 的 PUT 回 409，之後的 GET 回雲端最新名單
- **WHEN** 點名並確認
- **THEN** 名單以 GET 結果取代，`data-sync-status` 為 `conflict`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突」

#### Scenario: E2E 登入時點名寫入雲端

- **GIVEN** 以測試帳號登入，雲端名單有三位
- **WHEN** 貼上接龍並確認，等待 `synced` 後重新整理
- **THEN** 名單與確認前的預覽一致；本機 `matchmaker:roster:v1` 未改變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roll-call-sync.spec.ts`，test 名稱「登入時貼上接龍點名後雲端名單依比對結果更新」

---

### Requirement: 接龍點名依語系呈現

「貼上接龍點名」入口、對話框、預覽各區、預設值說明與訊息 MUST 取自 `players.rollCall` 翻譯；英文語系下 SHALL NOT 出現中日韓字元（使用者貼上的名字除外）。解析與比對規則不依語系改變。

#### Scenario: 英文語系的點名對話框

- **GIVEN** `setTestLocale("en")`，名單與接龍皆為英文名字
- **WHEN** 開啟對話框、貼上並預覽
- **THEN** 標題、按鈕、各區標題、預設值說明與未採用原因皆為 `en.json` 的值
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.en.test.tsx`，it 名稱「英文語系下點名對話框與預覽為英文」

#### Scenario: E2E 英文語系點名

- **GIVEN** 訪客，名單預置英文名字
- **WHEN** 在 `/en/matchmaker/players` 點名並確認
- **THEN** 對話框文字取自 `en.json`、不含中日韓字元；確認後名單更新
- **驗收**：`nextjs-pickball/tests/e2e/i18n/roll-call.spec.ts`，test 名稱「英文語系的接龍點名對話框、預覽與結果為英文」
