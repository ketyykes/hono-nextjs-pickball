# Test Plan: add-player-recap-card

> 路徑皆在 `nextjs-pickball/` 下。前 9 個單元測試為整檔載入失敗的真紅燈；審查後補的測試也先看到失敗，只有統計頁接線 2 個加入即綠（regression guard）；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| player-recap | 只統計該球員上場的紀錄，結果與傳入順序無關 | 統計一位球員 | 各項數值 | 核心規則 | unit |
| player-recap | 沒有獲勝、只有一場或連勝中斷時，對應的項目為空 | 沒有結果的項目 | 三個項目 | 邊界 | unit |
| player-recap | 最常搭檔並列時全部列出，結果不含強度分數 | 搭檔並列 | 名單、欄位 | 不外洩強度 | unit |
| player-recap | 依序排出姓名、日期、總計與有結果的項目 | 完整內容 | 文字順序、尺寸 | 圖片內容 | unit |
| player-recap | 隱藏姓名時標題不寫姓名，圖上不含任何原姓名 | 隱藏姓名 | 全部文字 | 隱私 | unit |
| player-recap | 過長的姓名截斷，文字不超出畫布 | 過長姓名 | 左右緣 | 版面 | unit |
| player-recap | 只列出上過場的球員，選擇後才產生該球員的圖片 | 選擇球員後產圖 | 選項、產圖參數 | 主要流程 | unit |
| player-recap | 區間內沒有人上場時不顯示按鈕 | 沒有人上場 | 按鈕 | 避免空視窗 | unit |
| player-recap | 隱藏姓名後重新產圖並可下載 | 隱藏姓名的說明與檔案 | 參數、檔名 | 隱私 | unit |
| player-recap | 其他人採區間內最後一場的姓名，即使那一場所選球員沒有上場 | 搭檔改名 | 姓名 | 與統計表一致 | unit |
| player-recap | 同一天只寫一個日期，跨日寫第一場與最後一場 | 日期與標題文字 | 四種日期 | 格式化沒有其他測試 | unit |
| player-recap | 標題與總計為個人戰績的文字，英文不含中日韓字元 | 日期與標題文字 | 文字 | 標籤接線 | unit |
| player-recap | 已不在名單的球員在選單中加上標示 | 已不在名單的球員 | 選項 | 分辨同名 | unit |
| player-recap | 更換球員後維持隱藏姓名 | 更換球員時的隱藏姓名與分享 | 勾選、產圖參數 | 隱私 | unit |
| player-recap | 分享進行中更換球員，結束前不能再次分享 | 更換球員時的隱藏姓名與分享 | 呼叫次數 | 避免重複分享 | unit |
| player-recap | %s統計頁以目前區間的紀錄製作個人戰績圖，區間內沒有紀錄時不提供 | 沒有人上場 | 按鈕、參數 | 兩種模式的接線 | unit |
| player-recap | 個人戰績圖可選擇球員並下載 | 實際繪製與手機版面 | PNG、文字、寬度、請求 | 只有瀏覽器能繪製 | e2e |

## 既有測試涵蓋（regression guard）

- 今日戰報：`session-recap`、`recap-scene`、`recap-text`、`SessionRecapDialog` 的單元測試與兩支 E2E，零修改

## Coverage gaps

- iPhone 實機的分享選單：須由人確認
