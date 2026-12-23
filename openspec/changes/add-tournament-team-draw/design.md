# Design: add-tournament-team-draw

## Context

- `lib/tournament/schedule.ts` 已能產生號碼版的循環賽（3～8 隊）與單淘汰（4～16 隊）。
- 賽程表頁沒有互動，列印版面以展開的表為單位；抽籤另開一頁，兩者都不受影響。
- `lib/quiz/shuffle.ts` 的 `shuffleArray` 可以換亂數來源。

## Goals

- 站在球場邊用手機就能抽，結果能直接貼進群組。
- 重抽看得出來。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：隊名整理

一行一隊，去掉前後空白與空行；行首的編號去掉，從群組複製的名單可以直接貼；支援的寫法與接龍點名相同，另外支援冒號。標點後緊接數字時不去除，「3.5 俱樂部」保持原樣。「1 小明」與「7 號隊」寫法相同，所以整份從 1 連續編號、去掉後也不會同名時才去除。

標題或說明行無法可靠分辨，因此在文字框下方即時顯示讀到幾隊，抽之前就能發現多了一行；不像接龍點名只取有編號的行，沒寫編號的隊伍才不會被漏掉。隊名重複（含只差全半形、大小寫或空白）時不抽，因為對戰會分不出是哪一隊。

### D2：亂數

用 `crypto.getRandomValues` 作為 `shuffleArray` 的亂數來源。文案不宣稱防作弊。

### D3：第幾次抽籤

隊名（不論順序）與賽制都與上一次相同時次數加 1，否則從 1 開始。次數與結果一起存在裝置上，重新整理不會歸零或遺失結果。清除瀏覽器資料仍會歸零，這是不登入的限制。

抽完後修改隊名，畫面上的結果不變，直到再抽一次；打字不會讓已公布的結果消失。0.5 秒內連點只算一次。其他分頁抽籤後同步結果，避免互相覆蓋。

修正錯字或換賽制各抽一次之後，次數會從 1 重新開始，這是以「同樣的隊伍」計次的代價；分享文字附隊名，兩份不同的結果仍看得出隊伍不同。

### D4：對戰列出全部輪次

單淘汰後面的輪次以「第 N 場勝者」表示，與賽程表頁相同。16 隊共 15 場，分享文字約 40 行，8 隊循環賽約 50 行；只列第一輪的話，隊員看不出之後對誰。

### D5：抽完把焦點移到結果標題

手機上結果在文字框下方；移動焦點會捲到結果，讀屏也會讀出第幾次抽籤與隊數。分享鈕緊接在標題下方，不必捲過全部對戰。

## 文案

`tournamentDraw` namespace（賽制、輪次名稱、對戰、輪空與晉級來源沿用 `tournament`）：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球隊伍抽籤：抽號碼、排對戰 \| 匹克球指南 | Pickleball Team Draw and Matchups \| Pickleball Guide |
| `metaDescription` | 貼上隊名就能隨機抽出號碼，並排好循環賽或單淘汰的對戰，結果可以直接貼到群組。不用登入。 | Paste your team names to draw random numbers and get round-robin or single-elimination matchups to share with your group. No sign-in needed. |
| `heading` | 隊伍抽籤 | Team Draw |
| `intro` | 隨機給每隊一個號碼，並排好對戰。等大家都到了再抽，結果比較沒有爭議。 | Gives each team a random number and sets the matchups. Draw once everyone's there, so nobody questions the result. |
| `privacy` | 隊名和結果只存在這台裝置。 | Team names and results stay on this device. |
| `teams` | 隊名（一行一隊） | Teams (one per line) |
| `teamsExample` | 小明／小華\n阿福／阿德 | Amy & Bob\nCara & Dan |
| `teamCount` | 讀到 {count} 隊 | {count, plural, one {# team} other {# teams}} found |
| `format` | 賽制 | Format |
| `draw` | 抽籤 | Draw |
| `redraw` | 重新抽籤 | Draw again |
| `outOfRange` | {format}可以排 {min} 到 {max} 隊，現在有 {count} 隊。 | {format} works for {min} to {max} teams. You have {count}. |
| `duplicate` | 有兩隊都叫「{name}」，請改成不同的名字。 | Two teams are named “{name}”. Give them different names. |
| `resultTitle` | 抽籤結果（第 {count} 次，共 {teams} 隊） | Draw Results (draw {count}, {teams} teams) |
| `numbered` | {number} 號：{name} | {number}. {name} |
| `round` | 第 {round} 輪 | Round {round} |
| `match` | 第 {match} 場：{a} 對 {b} | Match {match}: {a} vs. {b} |
| `share` | 分享結果 | Share results |
| `shareTitle` | 匹克球抽籤：{format}（第 {count} 次，共 {teams} 隊） | Pickleball draw: {format} (draw {count}, {teams} teams) |
| `shareSchedule` | 可列印的賽程表：{url} | Printable schedule: {url} |
| `copied` | 已複製，可以貼到群組了。 | Copied. Paste it into your group chat. |
| `failed` | 無法分享或複製，請改為手動選取文字。 | Couldn't share or copy. Select the text and copy it instead. |
| `scheduleLink` | 印出賽程表，手寫比分 | Print a schedule to write scores on |
| `entryLink` | 不想排實力？用隊伍抽籤決定號碼 | Not seeding teams? Draw random numbers |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 隊伍抽籤 | team draw | 功能名稱（標題用 Team Draw） |
| 對（賽程表與抽籤） | vs. | 有句點；對戰文字的 `vs` 不變 |

## 既有測試

清單型測試各加本頁。不修改其他斷言。

## Risks

- [Risk] 有人重抽到滿意為止 → Mitigation：次數寫在結果與分享文字裡；不宣稱防作弊。
- [Risk] 隊名很長時版面溢出 → Mitigation：文字可在任意處換行；E2E 以 320 寬量測。

### 審查處置

獨立審查（opus）0 critical、5 warning、6 suggestion，全部處理：

- 編號補上全形、括號、圈號、keycap、「。」與「數字加空白」；文字框下方即時顯示讀到幾隊。
- 監聽 `storage` 與 `pageshow` 同步其他分頁的結果；分享完成前重抽時不顯示舊結果的訊息。
- 連點改以時間判斷；同樣的錯誤再出現時讀屏會重新讀出；重複隊名忽略全半形、大小寫與空白。
- 分享鈕移到結果標題下方，網址前加說明。
- E2E 停用系統分享並以替身接收剪貼簿內容。
- 次數會因改隊名而重新計算，屬已知限制，記在 D3。
