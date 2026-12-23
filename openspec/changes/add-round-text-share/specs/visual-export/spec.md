## ADDED Requirements

### Requirement: 本輪對戰的分享文字內容

`nextjs-pickball/lib/matchmaker/round-text.ts` 的 `buildRoundText(round, players, url, labels)` SHALL 以純函式由目前回合與名單組成純文字，介面文字由呼叫端依語系注入。內容依序為標題（與匯出圖標題相同）、每個場次一行（場地編號與兩隊姓名，已完成者附比分）、有人休息時的一行休息名單、空行，以及以傳入網址結尾的末行。SHALL NOT 以空格對齊，SHALL NOT 含強度分數、性別或休息次數，SHALL NOT 修改輸入。

場上球員已不在名單時 MUST 以替代文字呈現；休息名單 SHALL 略過已不在名單的人，與對戰頁相同。姓名內的換行與連續空白 MUST 合併為一個空白。

#### Scenario: 雙打的完整內容

- **GIVEN** 第 3 輪雙打有 2 個未完成的場次，2 人休息
- **WHEN** 組成分享文字
- **THEN** 依序為標題、2 行場次、1 行休息名單、空行、以網址結尾的末行；每行場次含場地編號與兩隊各 2 人的姓名
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「雙打逐場一行列出場地與兩隊姓名，其後為休息名單與網址」

#### Scenario: 單打且無人休息

- **WHEN** 以單打、沒有休息名單的回合組成分享文字
- **THEN** 每隊只有一個姓名，沒有休息名單那一行
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「單打每隊只列一人，沒有人休息時不輸出休息行」

#### Scenario: 已完成場次附比分

- **WHEN** 回合含一場 11 比 7 的已完成場次、一場計分中與一場未開打的場次
- **THEN** 只有已完成那一行含比分，順序與隊伍順序相同
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「已完成場次附比分，計分中與未開打的場次不附」

#### Scenario: 球員已離開名單

- **WHEN** 一位場上球員與一位休息球員都不在傳入的名單
- **THEN** 場次那一行以替代文字呈現，該隊仍有 2 個姓名；休息名單不含該員，也沒有替代文字
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「場上球員已離開名單時以替代文字呈現，休息名單則略過」

#### Scenario: 姓名含換行

- **WHEN** 場上與休息球員的姓名含換行或連續空白
- **THEN** 輸出的姓名以單一空白取代，總行數不變
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「姓名內的換行與連續空白合併為一個空白」

#### Scenario: 八個場地的雙打

- **WHEN** 以 8 個場地、32 位場上球員的雙打回合組成分享文字
- **THEN** 場次恰為 8 行，32 個姓名各出現一次，全文沒有連續兩個半形空白
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「八個場地的雙打仍為一場一行，不以空格對齊」

#### Scenario: 不外洩其他欄位也不修改輸入

- **WHEN** 名單的強度分數與休息次數為容易辨識的數值，組成分享文字
- **THEN** 文字不含這些數值；呼叫前後的回合與名單深層比對相同
- **驗收**：`nextjs-pickball/lib/matchmaker/round-text.test.ts`，it 名稱「文字不含強度與休息次數，也不修改輸入」

#### Scenario: 中文與英文的實際文字

- **WHEN** 分別以 `zh-TW` 與 `en` 的 `matchmakerExport` 翻譯組成含已完成與未完成場次、休息名單的分享文字
- **THEN** 全文分別等於寫定的中文與英文內容；英文版不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/round-text-labels.test.ts`，it 名稱「中文分享文字的完整內容」與「英文分享文字的完整內容不含中日韓字元」

### Requirement: 本輪對戰文字的分享與結果

按下「分享對戰文字」時 SHALL 以 `shareText` 把分享文字交給系統分享，MUST 在點擊當下呼叫；不支援或失敗時 SHALL 改為複製。分享進行中 MUST NOT 重複呼叫，按鈕 MUST 以 `aria-disabled` 標示並保留焦點。

結果 SHALL 以 `role="status"` 告知：複製成功時說明可貼到群組，分享與複製皆失敗時建議改用匯出 JPG；分享成功或使用者取消時 SHALL NOT 顯示訊息。目前的本輪文字與送出的文字不同時，MUST NOT 顯示該次結果。沒有回合時 SHALL NOT 渲染該狀態區。

文字末行的網址 MUST 為 `SITE_ORIGIN` 下目前語系的對戰分配頁。SHALL NOT 自動附上即時看板連結。

#### Scenario: 開啟系統分享與取消

- **GIVEN** 瀏覽器支援系統分享
- **WHEN** 按下「分享對戰文字」，使用者之後取消
- **THEN** 點擊當下系統分享即以 `{ text: <本輪文字> }` 被呼叫 1 次；結束前按鈕為 `aria-disabled`，再按一次不會重複呼叫，結束後恢復；狀態區為空，剪貼簿沒有被寫入
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「點擊當下以本輪文字開啟系統分享，進行中停用，取消後不顯示結果」

#### Scenario: 不支援系統分享時複製

- **WHEN** 瀏覽器沒有系統分享，按下「分享對戰文字」
- **THEN** 剪貼簿被寫入本輪文字，狀態區顯示已複製的說明
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「不支援系統分享時複製本輪文字並告知已複製」

#### Scenario: 分享與複製皆失敗

- **WHEN** 系統分享以 `NotAllowedError` 拒絕，寫入剪貼簿也被拒絕
- **THEN** 狀態區顯示改用匯出 JPG 的說明，按鈕恢復可用
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「分享與複製皆失敗時建議改用匯出 JPG」

#### Scenario: 回合內容改變後不顯示先前結果

- **GIVEN** 狀態區顯示已複製
- **WHEN** 傳入的本輪文字改為與送出時不同
- **THEN** 狀態區為空
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「本輪文字改變後不再顯示先前的複製結果」

#### Scenario: 英文語系的按鈕與結果

- **GIVEN** 測試語系為 `en`
- **WHEN** 複製成功，之後再按一次而複製失敗
- **THEN** 按鈕與兩則訊息等於 `en.json` 的 `matchmakerExport` 對應值，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「英文語系的分享按鈕與結果訊息為英文」

#### Scenario: 對戰頁送出目前回合與該語系網址

- **GIVEN** 對戰頁有一輪回合，語系分別為 `zh-TW` 與 `en`
- **WHEN** 按下分享對戰文字的按鈕
- **THEN** 系統分享收到的文字含目前回合的場次與休息名單，末行分別以 `<SITE_ORIGIN>/matchmaker` 與 `<SITE_ORIGIN>/en/matchmaker` 結尾
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.round-text.test.tsx`，it 名稱「對戰頁把目前回合與對戰分配網址交給系統分享」與「英文對戰頁分享的文字附英文頁網址」

#### Scenario: 瀏覽器中分享且不修改資料

- **GIVEN** 訪客有 3 位參賽者，已產生一輪單打，系統分享以記錄參數的替身取代
- **WHEN** 按下「分享對戰文字」
- **THEN** 替身收到的文字與畫面上的回合一致，末行為中文對戰分配網址；LocalStorage 全部內容不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「分享對戰文字把目前回合交給系統分享且不修改本機資料」（E2E 驗收，合併前 gate）

#### Scenario: 瀏覽器中改為複製

- **GIVEN** 已產生一輪，瀏覽器沒有系統分享，剪貼簿以記錄內容的替身取代
- **WHEN** 按下「分享對戰文字」
- **THEN** 替身收到本輪文字，頁面顯示已複製的說明
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「沒有系統分享時複製對戰文字並顯示已複製」（E2E 驗收，合併前 gate）

#### Scenario: 英文語系在瀏覽器中的分享文字

- **GIVEN** 訪客的名單為英文姓名，在 `/en/matchmaker` 已產生一輪
- **WHEN** 按下「Share as text」
- **THEN** 系統分享收到的文字不含中日韓字元，末行以 `<SITE_ORIGIN>/en/matchmaker` 結尾
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系分享的對戰文字為英文且附英文頁網址」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 對戰頁的匯出入口與可用狀態

對戰頁（`/matchmaker`）SHALL 依序提供「匯出 JPG」「列印 PDF」「分享對戰文字」三個匯出入口，實作為
`nextjs-pickball/components/matchmaker/ExportActions.tsx`，掛載於
`nextjs-pickball/app/[locale]/matchmaker/page.tsx`（`prd.md` 9.4、9.5、第 2 節「資料可攜」）。

目前回合不存在時，三個入口 MUST 帶 `disabled` 屬性，並 MUST 依語系顯示說明，指出目前為何
無法匯出與下一步該做什麼（`prd.md` 12.3）。SHALL NOT 隱藏入口——隱藏會讓使用者以為本產品
沒有匯出功能。

目前回合存在時，三個入口 MUST 可被點擊，且 SHALL NOT 要求任何前置設定。

#### Scenario: 尚無目前回合時入口停用並說明原因

- **WHEN** 目前回合為 `null` 時渲染匯出入口
- **THEN** 「匯出 JPG」「列印 PDF」「分享對戰文字」三顆按鈕皆帶 `disabled` 屬性
- **AND** 畫面出現繁體中文說明，指出需先產生本輪對戰才能匯出
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.test.tsx`，it 名稱「尚無目前回合時匯出 JPG 與列印 PDF 皆為 disabled 並顯示繁體中文說明」
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「沒有回合時分享對戰文字停用並沿用既有說明，有回合時可點擊」

#### Scenario: 目前回合存在時入口可用

- **WHEN** 傳入一個含至少一場對戰的匯出內容與本輪文字時渲染匯出入口
- **THEN** 三顆按鈕皆未帶 `disabled` 屬性
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.test.tsx`，it 名稱「目前回合存在時匯出 JPG 與列印 PDF 皆可點擊」
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`，it 名稱「沒有回合時分享對戰文字停用並沿用既有說明，有回合時可點擊」

#### Scenario: 匯出入口可於對戰頁找到

- **GIVEN** 已產生一輪對戰
- **WHEN** 開啟 `/matchmaker`
- **THEN** 頁面上同時存在「匯出 JPG」「列印 PDF」「分享對戰文字」三個入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「對戰頁提供匯出 JPG 與列印 PDF 兩個入口」與「分享對戰文字把目前回合交給系統分享且不修改本機資料」

### Requirement: 匯出為純前端唯讀操作

匯出 SHALL 為唯讀操作：MUST NOT 修改參賽者名單、目前回合、歷史紀錄或任何 LocalStorage
資料，也 MUST NOT 觸發評分更新（`prd.md` 6.4 的更新時機只有「送出比分」）。

匯出 MUST 完全在瀏覽器本機完成，本站 SHALL NOT 將任何參賽者資料送往後端或第三方服務——
`prd.md` 12.4 明訂本版不傳送參賽者資料至後端，而匯出的內容正是含全部姓名與比分的資料。
文字分享只把內容交給瀏覽器的系統分享或剪貼簿，送往何處由使用者在系統介面自行選擇。

匯出內容的組裝函式 MUST 將輸入的回合與名單視為唯讀，SHALL NOT 就地修改。

#### Scenario: 組裝匯出內容不修改輸入

- **WHEN** 以某回合與名單呼叫 `buildExportScene`
- **THEN** 呼叫前後的回合與名單以深層比對完全相同
- **驗收**：`nextjs-pickball/lib/matchmaker/export-scene.test.ts`，it 名稱「組裝匯出內容不修改輸入的回合與名單」

#### Scenario: 匯出後回合與本機資料不變

- **GIVEN** 已產生一輪對戰
- **WHEN** 完成一次 JPG 匯出後重新整理頁面
- **THEN** 目前回合的場地數、場次狀態與比分與匯出前完全相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「匯出 JPG 後目前回合與本機資料保持不變」

#### Scenario: 匯出不發出網路請求

- **GIVEN** 已產生一輪對戰且頁面載入完成
- **WHEN** 完成一次 JPG 匯出、一次列印觸發與一次文字分享
- **THEN** 期間未發出任何 `fetch` 或 `XHR` 請求
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「匯出過程不發出任何網路請求」

### Requirement: 匯出入口的可用性與無障礙

三個匯出入口 MUST 具備可辨識的文字或 `aria-label`，且 MUST 可由鍵盤操作，SHALL NOT 只能
以滑鼠觸發（`prd.md` 12.3、12.5）。停用狀態 MUST 以 `disabled` 屬性表達，SHALL NOT 只把
視覺變淡而仍可被點擊或被 Tab 聚焦。

JPG 匯出進行中時，該入口 MUST 暫時停用，避免重複點擊產生多份下載——繪製與編碼是非同步
操作，連點兩次會下載兩個同名檔案而使用者無從得知哪一份是完整的。

#### Scenario: 匯出入口具備可存取名稱且可由鍵盤操作

- **GIVEN** 已產生一輪對戰的對戰頁
- **WHEN** 以 Tab 依序走到三個匯出入口
- **THEN** 三者皆能取得 focus 並具備非空的可存取名稱
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「匯出入口具備可存取名稱且可由鍵盤操作」

#### Scenario: 匯出進行中時入口暫時停用

- **WHEN** JPG 匯出尚在進行中
- **THEN** 「匯出 JPG」入口帶 `disabled` 屬性
- **AND** 匯出結束後恢復可用
- **驗收**：`nextjs-pickball/components/matchmaker/ExportActions.test.tsx`，it 名稱「匯出進行中時匯出 JPG 入口暫時停用避免重複觸發」
