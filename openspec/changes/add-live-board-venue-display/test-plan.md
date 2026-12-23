# Test Plan: add-live-board-venue-display

> 路徑皆在 `nextjs-pickball/` 下。9 個新 it：8 個真紅燈，「公開範圍說明寫明大螢幕模式會顯示 QR code」為 regression guard（文案已先加入）；2 個新 E2E test 由合併前 gate 驗收。

## live-board

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依場地數決定大螢幕的欄數與字級 | 依場地數決定版面 | 0～8 的欄數寫死、字級不遞增 | 純函式 | unit |
| 大螢幕模式列出各場地、休息與優先上場的人，並附目前網址的 QR code | 大螢幕模式的內容 | 各場地逐字、QR 矩陣與 `qrMatrix(網址)` 相同 | 主要內容 | component |
| 進入時切換全螢幕並保持常亮，任一方式離開都一併結束，不支援時只換版面 | 全螢幕與常亮 | 以替身計算呼叫與釋放次數 | 留在全螢幕出不來最糟 | component |
| 讀取失敗時保留內容並提示，連結失效時離開大螢幕模式 | 讀取失敗與連結失效 | 重繪後的畫面 | 失效後不可繼續顯示姓名 | component |
| 全螢幕還沒完成就離開或看板失效，完成後立即離開全螢幕 | 全螢幕尚未完成就離開 | 以可延後完成的替身驗證 | 會卡在全螢幕 | component |
| 上一次離開全螢幕的通知晚到時，不會關掉重新開啟的大螢幕模式 | 離開後立刻重新開啟 | 同上 | 一開就關 | component |
| 沒有整層都排得進的人時，改列可能上場的人 | 沒有優先上場的人 | 標題與名單逐字 | 人多時常見 | component |
| 尚未產生本輪時仍有 QR code，英文版不含中日韓字元 | 尚未產生本輪與英文 | `CJK_PATTERN` | 漏翻 | component |
| 大螢幕模式在電視與平板不必捲動就看得完 | E2E 電視與平板的版面 | 捲動高度、邊界、字級、QR 邊長 | happy-dom 不排版 | E2E |
| 大螢幕模式可用 Esc 離開，看板失效時自動結束 | E2E 進入與離開 | `document.fullscreenElement` | 真的全螢幕 | E2E |

## match-stage

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 公開範圍說明寫明大螢幕模式會顯示 QR code | 公開範圍說明寫明大螢幕模式 | 兩語系的說明都含模式名稱與 QR code | 隱私說明不可被刪掉 | component |

## Coverage gaps

- 電視內建瀏覽器、投放畫面、實際掃描距離：請使用者以實機確認
- 進入按鈕的寬度門檻以 CSS 控制，只有 E2E 驗得到
