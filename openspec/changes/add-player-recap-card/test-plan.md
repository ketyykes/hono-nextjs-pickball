# Test Plan: add-player-recap-card

> 路徑皆在 `nextjs-pickball/` 下。單元測試皆為整檔載入失敗的真紅燈；E2E 在實作後執行。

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
| player-recap | 個人戰績圖可選擇球員並下載 | 實際繪製與手機版面 | PNG、文字、寬度、請求 | 只有瀏覽器能繪製 | e2e |

## 既有測試涵蓋（regression guard）

- 今日戰報：`session-recap`、`recap-scene`、`recap-text`、`SessionRecapDialog` 的單元測試與兩支 E2E，零修改

## Coverage gaps

- iPhone 實機的分享選單：須由人確認
