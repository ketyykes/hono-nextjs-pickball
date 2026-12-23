# Test Plan: add-doubles-rotation-tables

> 路徑皆在 `nextjs-pickball/` 下。11 個新 it 全部是真紅燈；E2E 1 個檔、2 個 test，加上 `no-cjk` 一條，由合併前 gate 驗收。

## doubles-rotation

### Requirement: 雙打輪轉表的品質

測試內自行統計，不使用 `summary.ts`，才不會用同一份程式驗證自己。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 收錄 5 至 16 人的表，每一輪人數正確且沒有人重複上場 | 收錄的人數與每輪的人 | 人數／場地／輪數的陣列寫死比對；每輪攤平後長度為場地數 × 4、不重複、介於 1 與人數 | 一輪排錯就沒辦法打 | unit |
| 不論打到第幾輪，上場數最多差 1，打完整張表則相同 | 隨時停止都公平 | 逐輪累計後 max − min ≤ 1，最後為 0 | 頁面的主要承諾 | unit |
| 搭檔不重複，同一對手最多三次 | 搭檔與對手 | 兩兩計數的最大值 | 頁面的主要承諾 | unit |
| 沒有人連續休息，8 人 1 面場地最多連續兩輪 | 連續休息 | 相鄰輪休息者交集 | 連坐兩輪最讓人不滿 | unit |

`lib/rotation/summary.test.ts`「由對戰資料算出上場數、對手次數、連續休息與休息者」：以手寫的 5 人 3 輪小表寫死比對（支援「人數與表的清單」「一張表的內容」）。

### Requirement: 雙打輪轉表頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依人數列出全部輪轉表並可由頁首前往 | 人數與表的清單 | 兩語系：`h2`、連結 `href` 陣列寫死；每個錨點都有元素；15 個 `details` 皆無 `open`；標題抽三筆寫死、其餘依資料；下一步 `href` | 找得到自己的人數 | component |
| 每一輪寫出各場地的對戰與休息者 | 一張表的內容 | 5 人表第 1、2 輪文字寫死；16 人 4 面沒有「休息」；「最多會連續休息 2 輪」全頁恰一次且在 8 人 1 面 | 主要內容 | component |
| 英文輪轉表不含中日韓字元 | 英文版 | `textContent` 與 `aria-label` | — | component |
| 輪轉表的標題、描述與主要網址依語系產生且開放索引 | 標題與主要網址 | 寫死比對；沒有 `robots`、`openGraph` | 能被搜尋到 | unit |
| 沒有可出場參賽者時提供輪轉表連結 | 對戰頁的入口 | 連結數 1／0 與名稱 | 唯一的站內入口 | component |

### Requirement: 雙打輪轉表的列印

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 輪轉表列印時只留下展開的表並顯示手寫格線 | 列印規則 | 讀 `app/globals.css`（先移除註解）：格線平時 `none`、列印 `grid`；三個隱藏選擇器同一規則；每輪 `break-inside: avoid` | 標記與樣式要一致 | unit |

## E2E（`tests/e2e/i18n/rotation.spec.ts`）

- 「只印出展開的輪轉表，13 人的表印成一頁」：點頁首「13 人」、展開表後以 print 媒體檢查可見的 `h2` 只有 13 人、格線可見；`page.pdf` 為 1 頁
- 「從對戰頁進入輪轉表，手機寬度展開後不溢出」：兩語系 × 320×640；展開全部 `details` 後 `scrollWidth` 不大於 `clientWidth`

## Coverage gaps

- 實體印表機：自動化測不到，請使用者確認
