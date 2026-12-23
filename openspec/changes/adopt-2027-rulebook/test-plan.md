# Test Plan: adopt-2027-rulebook

> 路徑皆在 `nextjs-pickball/` 下。3 個 it 皆為真紅燈（1 個為既有測試加一列）。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 沒有報分就發球不算犯規，邊報分邊發球才是 | 沒有報分的發球 | 兩語系應含與不得出現的片段 | 舊說法與新規則相反 | unit |
| rules-cheatsheet | 速查表依 2027 年版規則書，沒有報分就發球不算犯規 | 規則書版次與沒有報分的發球 | 版次、兩種情況的片段 | 會被印出來帶到球場 | unit |
| rule-disputes | 依分類列出每條爭議的答案、理由與規則條號（既有，加一列） | 每條的答案與條號 | 12 條的順序、答案與條號 | 條號錯誤會傷害可信度 | unit |

## 既有測試涵蓋（regression guard）

- 首頁中文快照：更新後差異限於兩句
- 速查表列印為一頁：既有 E2E

## Coverage gaps

- 規則書是否再更新無法以測試驗證
