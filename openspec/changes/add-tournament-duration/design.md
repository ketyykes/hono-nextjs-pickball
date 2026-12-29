# Design: add-tournament-duration

## Context

- 賽程表頁寫明「同一輪的比賽可以同時開打，場地不夠就依序打完再換下一輪」。
- 常見問題頁寫一局大約 15 到 25 分鐘。

## Goals

- 主辦不用自己算，就知道要租多久。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：一輪一輪算，不是總場數除以場地數

每一輪的批數為「該輪場數 ÷ 場地數」無條件進位，加總後乘上每場時間。這與頁面教的打法相同。直接用總場數相除會低估：6 隊循環賽、2 面場，相除是 8 批，實際照表打要 10 批。

### D2：每場時間由使用者選

各家的說法差很多（Bounce 預設 10 分鐘，其他來源 15 到 25 分鐘），也和打幾分有關。預設 20 分鐘，並寫明 11 分制大約 15 到 25 分鐘，與常見問題頁一致。

### D3：不用標題，用 `fieldset`

放在頁首的操作區，與列印按鈕一起在列印時隱藏；頁面原本的兩個 `h2` 是兩種賽制，不混入第三個。

### D4：翻譯獨立成 `tournamentDuration`

client namespace 只能登記頂層的 namespace；獨立一份才不會把整個 `tournament` 送進瀏覽器。

## 文案

| key | zh-TW | en |
|---|---|---|
| `tournamentDuration.title` | 要打多久？ | How long will it take? |
| `tournamentDuration.format` | 賽制 | Format |
| `tournamentDuration.roundRobin` | 循環賽 | Round Robin |
| `tournamentDuration.knockout` | 單淘汰 | Single Elimination |
| `tournamentDuration.teams` | 隊數 | Teams |
| `tournamentDuration.courts` | 場地數 | Courts |
| `tournamentDuration.minutes` | 每場幾分鐘 | Minutes per match |
| `tournamentDuration.result` | 共 {matches} 場，大約要{hours, plural, =0 {} other { # 小時}}{minutes, plural, =0 {} other { # 分鐘}}。 | {matches} matches, about{hours, plural, =0 {} one { # hour} other { # hours}}{minutes, plural, =0 {} other { # minutes}}. |
| `tournamentDuration.note` | 打到 11 分，一場大約 15 到 25 分鐘，換場的時間也要算進去。這裡以同一輪全部打完才換下一輪計算，不含暖身和頒獎。 | A game to 11 takes about 15 to 25 minutes, plus time to change over. This assumes every match in a round finishes before the next round starts. Warm-up and awards aren't included. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無）

## Risks

- [Risk] 實際時間受程度與換場影響 → 寫「大約」，並說明沒有算進去的部分。
