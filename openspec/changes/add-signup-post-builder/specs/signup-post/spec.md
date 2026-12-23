# Specification: signup-post

## Purpose

讓主揪填幾個欄位就得到可以貼進群組的接龍報名文字，收單後整則貼回就能點名。只產生文字，不處理線上報名；貼回後的解析與點名由 `player-roster` 規範。

## ADDED Requirements

### Requirement: 開團文的格式

系統 SHALL 依欄位產生純文字：第一行為以括號包住的標題，接著依序為日期、時間、地點、費用、程度、備註，每項一行並以欄位名稱開頭，再來是人數上限、可選的規則速查表網址、接龍方式說明，最後是 1 到人數上限的編號，第 1 號可帶入主揪名字並標示為主揪。沒有填或日期不存在的項目 SHALL NOT 輸出，標題沒填時 SHALL 使用預設標題。使用者輸入的換行與連續空白 SHALL 改為一個空白。產生的文字經群組接龍後，以既有的接龍解析 SHALL 只取出編號後填入的名字。

#### Scenario: 有填的項目依序輸出

- **GIVEN** 標題與地點以數字開頭、備註含換行、人數上限為 4、有主揪名字
- **WHEN** 產生開團文
- **THEN** 逐行與預期完全相同，名單在最後
- **驗收**：`nextjs-pickball/lib/signup-post/signup-post.test.ts`，it 名稱「依序輸出有填的項目，名單固定在最後」

#### Scenario: 沒填的項目

- **WHEN** 只有空白或沒有填任何項目
- **THEN** 只有預設標題、人數上限、接龍說明與空的編號；只填結束時間時仍輸出時間
- **驗收**：`nextjs-pickball/lib/signup-post/signup-post.test.ts`，it 名稱「沒填的項目不輸出，標題用預設值」

#### Scenario: 不存在的日期

- **WHEN** 日期為五位數年份、2 月 31 日或不是日期的文字
- **THEN** 不輸出日期，也不拋出錯誤
- **驗收**：`nextjs-pickball/lib/signup-post/signup-post.test.ts`，it 名稱「不存在的日期視為沒有填」

#### Scenario: 貼回點名

- **GIVEN** 標題、地點、備註都含數字開頭的內容
- **WHEN** 在空號填入名字後交給接龍解析
- **THEN** 只取出主揪與填入的名字，+1 計為同行者，其餘為空號
- **驗收**：`nextjs-pickball/lib/signup-post/signup-post.test.ts`，it 名稱「接龍後貼回點名只會取出名單上的人」

### Requirement: 開團內容的保存

填寫的內容 SHALL 只保存在這台裝置，再次開啟時還原；早於今天的日期 SHALL 清空。內容損壞或儲存不可用時 SHALL 使用預設值並可正常使用。

#### Scenario: 還原與過期的日期

- **WHEN** 保存後在同一天與隔天讀取
- **THEN** 同一天全部還原；隔天只有日期清空
- **驗收**：`nextjs-pickball/lib/signup-post/storage.test.ts`，it 名稱「還原上次的內容，過去的日期清空」

#### Scenario: 損壞或不可用

- **WHEN** 內容不是合法 JSON、欄位型別不符、日期不存在、時間格式不符、人數超出範圍，或讀寫拋出錯誤
- **THEN** 有問題的欄位使用預設值，不拋出錯誤
- **驗收**：`nextjs-pickball/lib/signup-post/storage.test.ts`，it 名稱「內容損壞或儲存不可用時使用預設值，不拋出錯誤」

### Requirement: 開團文產生器頁

`/signup-post` 與 `/en/signup-post` SHALL 提供標題、日期、開始與結束時間、地點、費用、人數上限（4 至 40）、程度、備註、主揪名字與「附上規則速查表連結」欄位（連結預設不加），並即時預覽產生的文字；預覽 SHALL 唯讀且可選取。頁面 SHALL 提供複製，瀏覽器支援系統分享時另 SHALL 提供分享；複製成功與失敗 SHALL 以狀態訊息告知，失敗時 SHALL 選取全部預覽文字；內容修改後 SHALL 清除該訊息。沒有日期時 SHALL 提示。頁面 SHALL 說明內容只存在這台裝置、同時接龍可能漏掉名字，以及收單後貼回點名的方式與名字的寫法限制。頁面 SHALL 可被搜尋引擎索引並列入網站地圖。

#### Scenario: 填寫與預覽

- **WHEN** 逐一填寫欄位、加上速查表連結後重新開啟
- **THEN** 預覽逐行與預期相同，日期依語系顯示星期；重新開啟後內容還在
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「填寫後即時更新預覽，重新開啟時還原」

#### Scenario: 複製

- **GIVEN** 瀏覽器沒有系統分享
- **WHEN** 複製成功、修改內容、再次複製但失敗
- **THEN** 不顯示分享鈕；依序顯示已複製、空白、請手動複製，最後選取全部預覽文字
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「複製預覽的文字並告知結果，修改內容後清除訊息」

#### Scenario: 複製途中修改

- **WHEN** 剪貼簿尚未寫入完成時修改內容
- **THEN** 完成後不顯示已複製
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「複製途中修改內容時不顯示已複製」

#### Scenario: 今天與沒有日期

- **GIVEN** 裝置時區為台灣、當地為上午 7 點，保存的日期是昨天
- **WHEN** 開啟頁面、選擇日期，再改用美國時區開啟
- **THEN** 昨天的日期已清空並提示；選擇後提示消失；星期不因時區改變
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「日期以這台裝置的今天為準，沒有日期時提醒」

#### Scenario: 實際文案貼回點名

- **WHEN** 以兩個語系的實際文案產生文字，補上一個帶括號備註的名字後交給接龍解析
- **THEN** 只取出主揪與補上的名字，其餘為空號
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「兩個語系產生的開團文都能貼回點名」

#### Scenario: 系統分享

- **GIVEN** 瀏覽器支援系統分享
- **WHEN** 連按兩次分享後在分享選單取消
- **THEN** 只送出一次預覽的文字，不寫入剪貼簿，也不顯示訊息；之後按複製仍寫入剪貼簿
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「支援系統分享時分享同一份文字，取消不改剪貼簿」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染表單並填寫
- **THEN** 產生的文字為英文，文字與輸入範例不含中日韓字元
- **驗收**：`nextjs-pickball/components/signup-post/SignupPostForm.test.tsx`，it 名稱「英文表單與產生的文字不含中日韓字元」

#### Scenario: 頁面結構

- **WHEN** 以兩個語系渲染頁面
- **THEN** 恰有一個 `main` 與一個 `h1`，有用法、保存方式與下一步說明，下一步指向 `/matchmaker/players`
- **驗收**：`nextjs-pickball/app/[locale]/signup-post/page.test.tsx`，it 名稱「以 main 包住標題、用法與保存方式，下一步前往參賽者頁」

#### Scenario: 標題與主要網址

- **WHEN** 產生兩個語系的 metadata
- **THEN** 標題與描述為該語系的文字，主要網址分別為正式站的 `/signup-post` 與 `/en/signup-post`，沒有 `robots` 限制
- **驗收**：`nextjs-pickball/app/[locale]/signup-post/page.test.tsx`，it 名稱「開團文產生器的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 從填寫到點名

- **GIVEN** 前後端 dev server 皆已啟動，語系為中文或英文
- **WHEN** 填寫並複製、前往參賽者頁、補上一個名字後貼進接龍點名並確認，再走一次下一步
- **THEN** 剪貼簿與預覽相同；預覽名單恰為主揪與補上的名字；已有名單時仍找得到點名按鈕
- **驗收**：`nextjs-pickball/tests/e2e/i18n/signup-post.spec.ts`，test 名稱「填好開團文並複製，貼回點名後只取出名單上的人」（E2E 驗收，合併前 gate）

#### Scenario: 手機寬度

- **GIVEN** 視窗為 320 × 640
- **WHEN** 在兩個語系的頁面填入沒有空白的長地點並重新整理，再輸入五位數年份
- **THEN** 頁面沒有水平捲動，內容還在；無效日期只出現提示，頁面照常運作
- **驗收**：`nextjs-pickball/tests/e2e/i18n/signup-post.spec.ts`，test 名稱「手機寬度可填寫且不溢出，重新整理後內容還在」（E2E 驗收，合併前 gate）
