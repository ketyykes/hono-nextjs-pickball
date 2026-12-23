# Test Plan: add-live-board-my-status

> 路徑皆在 `nextjs-pickball/` 下。11 個新 it 全部是真紅燈；E2E 1 個 test，由合併前 gate 驗收。

## live-board

### Requirement: 看板頁的個人狀態

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 場上的人得到場地、搭檔與對手，並標示是否已完成 | 在場上的人 | 三個場地各查一人，整個回傳物件比對 | 指錯場地最糟 | unit |
| 休息與尚未排入本輪的人得到對應狀況與下一輪預估 | 不在場上的人 | 整個回傳物件比對；不在任何一層時 `outlook` 為 `null` | 休息的人最常查看 | unit |
| 同名時不判定是哪一位，不在看板上時回報找不到 | 名字無法對應到一個人 | `{ kind: "duplicate", count: 2 }`、`{ kind: "missing" }` | 不能猜 | unit |
| 可選的名字依看板順序，同名只列一次且不含已離開名單者 | 選單的選項 | 陣列比對 | 選項重複會讓 React key 衝突 | unit |
| 名字存在這台裝置，取消即移除，儲存不可用時當作沒有選 | 名字的儲存 | key 寫死；`getItem`、`setItem`、`removeItem` 皆拋例外時不拋出 | App 內建瀏覽器可能停用儲存 | unit |
| 選出自己後顯示場地、搭檔與對手，並在各區塊標出自己 | 選出自己 | 選擇前 `status` 為空、畫面沒有「（你）」；選擇後句子寫死比對；「李大雄（你）」恰 2 處，分別在場地 2 與預估區塊；其他人的文字不變 | 主要流程 | component |
| 看板更新後結論跟著更新，結論相同時狀態區不變動 | 看板更新 | 以 `MutationObserver` 觀察狀態區：相同內容（新物件）0 筆紀錄；下一輪後文字為新回合 | 每 10 秒播報一次會讓讀屏無法使用 | component |
| 再次開啟看板時沿用上次的名字，取消選擇後移除 | 再次開啟看板 | 預先寫入 localStorage 後渲染；取消後 `getItem` 為 `null`、狀態為空 | 重選很煩 | component |
| 找不到名字或同名時說明原因，不標出任何人 | 找不到名字或同名的畫面 | 選單值為空字串；兩句文案寫死比對；沒有「（你）」 | 猜錯比不說更糟 | component |
| 產生本輪後才顯示選單，位於本輪內容之前 | 尚未產生本輪 | `rerender` 前後的 `combobox` 數量與文件順序 | 沒有本輪就沒有結論可給 | component |
| 英文看板依狀況顯示英文結論 | 英文語系的個人狀態 | 四句英文寫死比對；`textContent` 不含中日韓字元 | 四種狀況的句子都要走過 | component |

## E2E（`tests/e2e/user-data/live-board.spec.ts`）

- 「在看板選出自己後顯示本輪狀況，重新整理仍保留且不送出名字」：未登入的裝置、320×640；狀態以「第 1 輪：」開頭且重新整理後相同；`scrollWidth` 不大於 `clientWidth`；所有看板請求的 `postData()` 不含該名字

## Coverage gaps

- 手機系統選取器的操作與 VoiceOver 播報：自動化測不到，請使用者確認
