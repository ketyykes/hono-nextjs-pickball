# Test Plan: adopt-2027-rulebook

> 路徑皆在 `nextjs-pickball/` 下。6 個 it 皆為真紅燈（2 個為既有測試改斷言或加一列）。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 沒有報分就發球不算犯規，邊報分邊發球才是 | 沒有報分的發球 | 兩語系應含與不得出現的片段 | 舊說法與新規則相反 | unit |
| pickleball-guide-page | scoring.tip 拉力計分的決勝分不限發球方且屬選擇性規則（既有，改斷言） | 計分敘述正確 | 不得出現「暫行規則」 | 2027 年版已拿掉標記 | unit |
| pickleball-guide-page | 廚房上空可以截擊的條件包含身上與手上的東西，英文以 distracting 稱呼干擾對手 | 廚房上空與干擾對手 | 兩語系片段 | 舊說法漏了條件 | unit |
| rule-disputes | 爭議頁的沒有報分條目與指南一致 | 沒有報分的發球與其他頁一致 | 答案與理由的片段 | 理由寫反時其他測試不會發現 | unit |
| rules-cheatsheet | 速查表依 2027 年版規則書，沒有報分就發球不算犯規 | 規則書版次與沒有報分的發球 | 版次、兩種情況的片段 | 會被印出來帶到球場 | unit |
| rule-disputes | 依分類列出每條爭議的答案、理由與規則條號（既有，加一列） | 每條的答案與條號 | 12 條的順序、答案與條號 | 條號錯誤會傷害可信度 | unit |

## 既有測試涵蓋（regression guard）

- 首頁中文快照：更新後差異限於四處
- 速查表列印為一頁：既有 E2E

## Coverage gaps

- 規則書是否再更新無法以測試驗證
