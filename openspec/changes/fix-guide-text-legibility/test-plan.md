# Test Plan: fix-guide-text-legibility

> 路徑皆在 `nextjs-pickball/` 下。單元 2 個與 E2E 2 個為真紅燈；廚房色帶那一個是 regression guard（紅燈只因常數尚未匯出，舊顏色也會通過）。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 圖中文字為白色且對各底色至少 4.5:1 | 圖中文字的顏色與大小 | 填色、字級、對比 | 現況 1.9～2.7:1 | unit |
| pickleball-guide-page | 手機寬度的首頁球場圖文字夠大且沒有被裁切 | 手機寬度的圖中文字 | 實際字級、外框、不重疊 | 現況 6px 且「球網」被裁掉 | e2e |
| pickleball-guide-page | 深色提示卡內的粗體與內文同色 | 計分段落提示卡的粗體 | 計算後顏色，含列印 | 樣式權重只有瀏覽器算得出來 | e2e |
| tour-experience | 白色文字的不透明度至少 50% | 白色文字的不透明度 | 原始碼掃描 | 防止新增太淡的字 | unit |
| tour-experience | 廚房色帶上的文字對警戒紅至少 4.5:1 | 廚房色帶上的文字 | 依動畫進度計算 | 現況最低 4.5:1，防止再變差 | unit |

## Coverage gaps

- 整體配色是否好看：目視
- 掃描測試看不到 `opacity-*`、`fillOpacity` 與其他顏色寫法：審查時確認
