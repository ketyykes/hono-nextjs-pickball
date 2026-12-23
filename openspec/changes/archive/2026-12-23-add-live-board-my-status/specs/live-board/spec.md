## ADDED Requirements

### Requirement: 看板頁的個人狀態

看板頁有本輪內容時，SHALL 在本輪內容之前提供「你是哪一位？」選單，選項為看板上有姓名的參賽者，依看板順序、同名只列一次；尚未產生本輪時 SHALL NOT 顯示。選定後 SHALL 顯示回合序號與本輪狀況：進行中的場地、搭檔與對手，已完成的場地，休息，或尚未排入本輪；下一輪預估不為 `unknown` 時 SHALL 一併顯示，用語與預估區塊相同。場地、休息名單與下一輪預估中的本人 SHALL 以外框與文字標示，不只靠顏色。

選單只影響本機顯示，不改變看板資料。結論 SHALL 位於持續存在的 `role="status"` 內（尚未產生本輪時即存在且為空），看板更新而結論相同時 SHALL NOT 更動其文字。文案 SHALL NOT 提及強度分數或休息次數。

#### Scenario: 在場上的人

- **GIVEN** 雙打場地 1 已完成、場地 2 進行中，單打場地 3 進行中
- **WHEN** 以各場地其中一人的名字查詢
- **THEN** 得到場地編號、是否已完成、搭檔與對手的看板內序號；單打沒有搭檔
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「場上的人得到場地、搭檔與對手，並標示是否已完成」

#### Scenario: 不在場上的人

- **WHEN** 以休息名單中的人、出場中但不在本輪的人，以及不在下一輪預估的人查詢
- **THEN** 前兩者的本輪狀況為休息與尚未排入，並各得到所屬層的預估；最後一位的預估為 `null`
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「休息與尚未排入本輪的人得到對應狀況與下一輪預估」

#### Scenario: 選單的選項

- **GIVEN** 看板含兩位同名與一位已離開名單者
- **WHEN** 取得可選的名字
- **THEN** 依看板順序，同名只有一項，不含已離開名單者
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「可選的名字依看板順序，同名只列一次且不含已離開名單者」

#### Scenario: 選出自己

- **GIVEN** 看板有本輪內容，尚未選名字
- **WHEN** 在選單選「李大雄」
- **THEN** 狀態顯示「第 3 輪：你在第 2 場地，搭檔是黃靜香，對手是吳胖虎和一位已離開的球友。」與下一輪預估；該場地與預估區塊的本人顯示「李大雄（你）」，其他人不變；選擇前狀態為空、沒有任何人被標示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「選出自己後顯示場地、搭檔與對手，並在各區塊標出自己」

#### Scenario: 看板更新

- **GIVEN** 已選出自己
- **WHEN** 看板以相同內容更新、讀取失敗又恢復，再以下一輪的內容更新
- **THEN** 相同內容時狀態區沒有任何 DOM 變動；下一輪時狀態改為新的回合序號與狀況
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「看板更新後結論跟著更新，結論相同時狀態區不變動」

#### Scenario: 無法預估與資料對不上

- **WHEN** 有本輪但預估為 `unknown`，且對手的序號不在參賽者陣列內
- **THEN** 只顯示本輪狀況，對手以 `liveBoard.my.leftPlayer` 表示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「下一輪無法預估時只顯示本輪狀況，對手資料對不上時不中斷」

#### Scenario: 尚未產生本輪

- **GIVEN** 上次選過名字
- **WHEN** 看板由沒有本輪更新為有本輪
- **THEN** 前者沒有選單、狀態區為空；後者有選單且位於回合標題之前，結論出現在同一個狀態區
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「產生本輪後才顯示選單，位於本輪內容之前」

#### Scenario: 英文語系的個人狀態

- **WHEN** 以 `en` 語系依序選出單打場上、已完成、休息與尚未排入本輪的人
- **THEN** 狀態為對應的英文句子，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「英文看板依狀況顯示英文結論」

#### Scenario: E2E 選出自己並重新整理

- **GIVEN** 主持人已產生本輪並分享，未登入的裝置以 320px 寬開啟看板
- **WHEN** 在選單選自己的名字，再重新整理
- **THEN** 結論與自己被標示的位置（場地或休息名單）一致，重新整理後相同；頁面沒有水平溢出；所有請求的網址與內容都不含該名字
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「在看板選出自己後顯示本輪狀況，重新整理仍保留且不送出名字」（E2E 驗收，合併前 gate）

### Requirement: 看板頁以名字對應本人

看板不含可識別參賽者的 id，姓名是唯一依據。同名超過一位時 SHALL 說明無法判斷，SHALL NOT 標示任何人，SHALL NOT 保存該名字；同名者減為一位時 SHALL 清除選擇，由使用者重選。所選名字不在看板上時 SHALL 說明原因，選單 SHALL 仍可改選或取消。

所選名字 SHALL 只存在該裝置的 localStorage（key `live-board:my-name:v1`），SHALL NOT 送往伺服器；儲存不可用時功能 SHALL 照常運作，只是不保留。

#### Scenario: 名字無法對應到一個人

- **WHEN** 以看板上有兩位同名的名字、以及看板上沒有的名字查詢
- **THEN** 前者回報同名與人數，後者回報找不到，皆不含序號
- **驗收**：`nextjs-pickball/lib/live-board/my-status.test.ts`，it 名稱「同名時不判定是哪一位，不在看板上時回報找不到」

#### Scenario: 名字的儲存

- **WHEN** 存入名字後讀取，存入空字串後讀取，並在 localStorage 不可用時讀寫
- **THEN** 依序為該名字、空字串、空字串；key 為 `live-board:my-name:v1`，取消後移除；不拋出例外
- **驗收**：`nextjs-pickball/lib/live-board/my-name-storage.test.ts`，it 名稱「名字存在這台裝置，取消即移除，儲存不可用時當作沒有選」

#### Scenario: 再次開啟看板

- **GIVEN** 上次選過名字
- **WHEN** 重新開啟看板，再改選「選擇你的名字」
- **THEN** 一開始就是上次的名字與結論；改選後狀態為空、儲存的名字移除
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「再次開啟看板時沿用上次的名字，取消選擇後移除」

#### Scenario: 找不到名字或同名的畫面

- **WHEN** 記住的名字不在看板上；再選一個有兩位同名的名字
- **THEN** 前者選單顯示 `liveBoard.my.missingOption` 並說明 `liveBoard.my.missing`，可取消並移除儲存的名字；後者顯示 `liveBoard.my.duplicate`；兩者都沒有任何人被標示
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「找不到名字或同名時說明原因，不標出任何人」

#### Scenario: 同名者離開

- **GIVEN** 看板有兩位「王小明」且已選該名字
- **WHEN** 其中一位離開名單；使用者再選一次「王小明」
- **THEN** 離開後選單回到「選擇你的名字」、狀態為空、沒有人被標示，名字沒有存下來；重選後顯示該位的結論
- **驗收**：`nextjs-pickball/components/live-board/LiveBoardView.my-status.test.tsx`，it 名稱「同名者離開後不把剩下的人當成自己，要重新選擇」
