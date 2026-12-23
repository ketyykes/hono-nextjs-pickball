# Test Plan: accept-roll-call-names-ending-in-digits

> 路徑皆在 `nextjs-pickball/` 下。2 個新 it 皆為真紅燈。

## player-roster

### Requirement: 接龍姓名最後的數字

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 名字最後緊接的一或兩位數字視為姓名，其他含數字的行仍略過 | 名字最後的一或兩位數字視為姓名 | 姓名、同行者與未採用的行逐一寫死 | 規則本身 | unit |
| 名字最後帶數字的參賽者列為到場，不與沒有數字的同名者混淆 | 名字帶數字的參賽者不再誤列為未到 | 到場、未到、新名字 | 誤設為暫停是實際傷害 | unit |

## Coverage gaps

- 文案的實際效果無法以測試驗證；既有測試以翻譯檔取文字，不受影響
