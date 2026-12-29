# Design: add-rule-changes-page

## Context

兩版規則書的原文（官方 PDF，2026-12-29 取得）逐條對照：

| 條目 | 2026 年版 | 2027 年版 |
|---|---|---|
| 發球超過 10 秒 | 6.D.1：it is a fault against the server | 6.D 仍要求 10 秒內發球，罰則移到 22.B.10（裁判先口頭警告，之後技術警告） |
| 沒報分就發球 | 6.C：發球前要報完分；9.A.1 列出可以喊停的理由，沒有這一項 | 新增 6.G：回發球前可喊停重打，之後喊停犯規 |
| 發球、接球的人或站位錯了 | 5.C.1：Any player may stop a rally | 5.C.1 加上 before the return of serve is hit；5.C.1.d 之後喊停犯規；5.C.1.c 由不該接的人回發球仍是犯規，期限改為 before the score call starts |
| 喊犯規的期限 | 9.B.3.a：before the serve is hit；8.I：until the next serve is hit；9.B.2 自己的犯規沒有期限 | 9.B.2、9.B.3.a、8.J：before the score call starts |
| 自己或搭檔犯規 | 9.B.2：expected to call | 9.B.2：required to call |
| 搭檔的球拍 | 12.A：must not use or carry more than one paddle | 12.A：may retrieve and return a partner's dropped paddle |
| 對球吹氣、揮東西 | 沒有提到 | 10.C.6：while the player is within the non-volley zone or its imaginary extension |
| 看不到放球 | 7.B.3.a：cannot see the release | 7.B.3.a：the server or the server's partner obscures the view；自己的搭檔擋住不算 |
| 別場的球 | 9.C：沒有寫期限 | 9.C：must be called before the ball becomes dead |
| 更換先發球的人 | 21.F.3、24.A：should notify | 21.F.3、24.A：must notify before the score call，否則不能換；喊停重打，打完照算（兩條都屬只適用比賽的部分） |
| 場外指導 | 20.G：Except during time-outs and between games | 20.G：每一球結束到下一次報分之前也可以 |
| 喊對手犯規 | 17.D.8、19.A.1 只寫由裁判負責喊，沒有禁止球員 | 17.D.8：In an officiated match, players must not call faults on their opponent |

## Goals

- 習慣舊規則的球友，幾分鐘內知道哪些已經改了。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：以原文為準，不照抄別站的整理

對照時發現，吹氣與揮東西的犯規只限於人在廚房或其兩側延伸範圍內，別站的摘要沒有提到。所有條目因此都以兩版原文核對。

### D2：網址不含年份

`/rule-changes` 每年改寫內容，舊連結仍指向最新的變更。

### D3：i18n 規格不再逐頁列名

「英文版各路由不含中日韓字元」每加一頁就要改一次，已超過 500 字。改為涵蓋 `PUBLIC_PATHS` 的每一頁；2026-12-29 以腳本比對，E2E 的路由清單沒有遺漏。

### D4：去年的規定用較淡的文字

兩年並列時，讀者要一眼看出哪一個是現在的。以年份標示，不只靠顏色。

### 審查處置（2026-12-29）

critical 1、warning 4、suggestion 4，另列出 3 個可能遺漏的變更：

- critical：i18n 的路由清單有重複 → 已改為 D3 的寫法。
- warning：站位錯誤漏掉「由不該接的人回發球」的例外、更換先發漏掉已經換了的處理、沒報分在去年的說法不準確 → 補上；更換先發與場外指導只適用比賽 → 改分組。
- suggestion：自己犯規在去年沒有期限、任何球員都可以喊停、條號為 2027 年版 → 補上；喊對手犯規的說法確認無誤。
- 第二輪（critical 0、warning 1、suggestion 3，全部處理）：喊對手犯規在去年已由裁判負責 → 改寫；補上及時喊停就重打；總覽的說明與預覽圖改為涵蓋比賽。
- 沒有列入：落地得分制的「暫行」標示（規則書前言仍稱暫行核准，說法不一致）、觀眾不得參與判定的條文移除（沒有找到取代的條文）、合法越網時的阻擋（少見）。

## 文案

| key | zh-TW | en |
|---|---|---|
| `ruleChanges.metaTitle` | 2027 匹克球規則改了什麼？和 2026 年逐條對照 \| 匹克球指南 | 2027 Pickleball Rule Changes, Side by Side with 2026 \| Pickleball Guide |
| `ruleChanges.metaDescription` | 2027 年 1 月 1 日起的新規則：發球超過 10 秒、沒報分就發球、搭檔的球拍掉了怎麼算。每條附去年的規定和條號。 | What changed on January 1, 2027: slow serves, missing score calls, dropped paddles, and more. Each change sits next to the 2026 rule, with rule numbers. |
| `ruleChanges.heading` | 2027 規則改了什麼 | What Changed in the 2027 Rules |
| `ruleChanges.intro` | 比對 USA Pickleball 2026 和 2027 年版規則書，只列平常打球和一般比賽會遇到的，條號以 2027 年版為準。新規則從 2027 年 1 月 1 日開始；比賽用哪一版，以主辦單位公告為準。 | We compared the 2026 and 2027 USA Pickleball rulebooks and picked the changes you'll run into. Rule numbers are from the 2027 edition. The new rules start January 1, 2027. For tournaments, check which version the organizer uses. |
| `ruleChanges.entryLink` | 2027 規則改了什麼 | What changed in the 2027 rules |
| `ruleChanges.playTitle` | 平常打球就會遇到 | In everyday games |
| `ruleChanges.tournamentTitle` | 比賽才有的規定 | In tournaments |
| `ruleChanges.before` | 2026 年 | 2026 |
| `ruleChanges.after` | 2027 年 | 2027 |
| `ruleChanges.slowServe.name` | 發球超過 10 秒 | Taking more than 10 seconds to serve |
| `ruleChanges.slowServe.before` | 算犯規，輸掉這一球。 | A fault. You lose the rally. |
| `ruleChanges.slowServe.after` | 不再算犯規，但報完分仍要在 10 秒內發球。有裁判時，第一次口頭警告，之後是技術警告。 | No longer a fault, but you still have to serve within 10 seconds of the score call. With a referee, the first time is a verbal warning, then technical warnings. |
| `ruleChanges.noScore.name` | 沒報分就發球 | Serving without calling the score |
| `ruleChanges.noScore.before` | 規定要先報完分，但沒有寫沒報時可以喊停重打。 | You had to call the score first, but no rule let you stop and replay if it wasn't called. |
| `ruleChanges.noScore.after` | 對方回發球前，任何球員都可以喊停，報分後重打。回發球之後才喊停，是喊停的人犯規。 | Any player can stop play before the return is hit; call the score and replay. Stopping after the return is a fault on the player who stopped. |
| `ruleChanges.wrongPosition.name` | 發球、接球的人或站位錯了 | Wrong server, receiver, or position |
| `ruleChanges.wrongPosition.before` | 這一球打到一半，隨時可以喊停。 | You could stop the rally at any point. |
| `ruleChanges.wrongPosition.after` | 對方回發球前喊停，說對了就重打；之後才喊停，是喊停的人犯規。例外：大家都站對，卻由不該接的人回發球，是他犯規，打完後、下一球開始報分前都能提出。 | Stop it before the return is hit and, if you're right, replay the rally. Stopping later is a fault on the player who stopped. One exception: if everyone was in position but the wrong player returned the serve, that's their fault. You can raise it after the rally, until the next score call starts. |
| `ruleChanges.deadline.name` | 最晚什麼時候可以喊犯規 | The deadline for calling a fault |
| `ruleChanges.deadline.before` | 喊對手犯規，要在下一球發出去之前。自己犯規沒有寫期限。 | For an opponent's fault, before the next serve is hit. Your own faults had no stated deadline. |
| `ruleChanges.deadline.after` | 不論是誰犯規，都要在下一球開始報分之前喊。請對手幫忙看界內還是界外，也是這個期限。 | Before the next score call starts, whoever committed it. The same goes for asking your opponents about a line call. |
| `ruleChanges.ownFault.name` | 自己或搭檔犯規 | Faults by you or your partner |
| `ruleChanges.ownFault.before` | 應該主動喊。 | You were expected to call them. |
| `ruleChanges.ownFault.after` | 一定要主動喊。 | You're required to call them. |
| `ruleChanges.partnerPaddle.name` | 搭檔的球拍掉了 | Your partner drops their paddle |
| `ruleChanges.partnerPaddle.before` | 幫忙撿就會拿著兩支球拍，算犯規。 | Picking it up meant carrying two paddles, which was a fault. |
| `ruleChanges.partnerPaddle.after` | 可以撿起來還給搭檔，但不能拿著兩支球拍打球，也不能中途換拍。 | You can pick it up and hand it back. You still can't hit the ball while holding two paddles, or switch paddles mid-rally. |
| `ruleChanges.blowBall.name` | 在網前對球吹氣或揮東西 | Blowing or waving at the ball at the net |
| `ruleChanges.blowBall.before` | 規則書沒有寫到。 | The rulebook didn't mention it. |
| `ruleChanges.blowBall.after` | 人在廚房或廚房兩側的延伸範圍時，想靠吹氣或揮動球拍、帽子改變球的方向，就是犯規，沒成功也算。 | If you're in the Kitchen or the area that extends from its sides, trying to change the ball's path by blowing or by waving a paddle or hat is a fault, even if it doesn't work. |
| `ruleChanges.hiddenRelease.name` | 看不到對方放球 | You can't see the server release the ball |
| `ruleChanges.hiddenRelease.before` | 只要沒看到，回發球前就能要求重發。 | If you didn't see it, you could ask for a replay before the return. |
| `ruleChanges.hiddenRelease.after` | 被發球的人或其搭檔擋住才行；被自己的搭檔擋住不算。一樣要在回發球前提出。 | Only if the server or their partner blocked your view; your own partner doesn't count. You still have to ask before the return. |
| `ruleChanges.hinder.name` | 別場的球滾進來 | A ball rolls in from another court |
| `ruleChanges.hinder.before` | 可以喊停重打，沒有寫明期限。 | You could call it and replay, with no stated deadline. |
| `ruleChanges.hinder.after` | 這一球還在進行時就要喊，打完才喊不算。 | You have to call it while the ball is still live. After the rally is too late. |
| `ruleChanges.startingServer.name` | 局間更換先發球的人 | Changing your starting server between games |
| `ruleChanges.startingServer.before` | 應該先告訴對手。 | You were expected to tell your opponents. |
| `ruleChanges.startingServer.after` | 下一局開始報分前沒有告訴對手，就不能換。沒說就換了，打到一半喊停要重打，打完則照算。有裁判時是告訴裁判。 | If you don't tell your opponents before the next game's score call, you can't change. If you change anyway, a rally stopped for it is replayed, and a finished one stands. With a referee, tell the referee. |
| `ruleChanges.coaching.name` | 場外指導 | Coaching |
| `ruleChanges.coaching.before` | 只有暫停時和局間可以。 | Only during time-outs and between games. |
| `ruleChanges.coaching.after` | 每一球結束到下一次報分之前也可以，但不能拖延比賽，教練也不能進場。 | Also allowed after each rally until the next score call, as long as it doesn't delay play and the coach stays off the court. |
| `ruleChanges.opponentFault.name` | 喊對手犯規 | Calling faults on your opponents |
| `ruleChanges.opponentFault.before` | 有裁判時由裁判負責喊，但沒有寫球員不能喊。 | With a referee, calling them was the referee's job, but no rule said players couldn't. |
| `ruleChanges.opponentFault.after` | 有裁判時，球員不能喊對手犯規。沒有裁判時照舊，仍可喊對手的廚房犯規和發球腳步犯規。 | With a referee, players can't call faults on their opponents. Without one, you can still call Kitchen faults and service foot faults on them. |
| `ruleChanges.rulingsLink` | 打球時有爭議？看這球怎麼判 | Can't agree on a call? See how to call it |
| `tools.ruleChanges.name` | 2027 規則改了什麼 | 2027 rule changes |
| `tools.ruleChanges.text` | 和 2026 年逐條對照，平常打球和比賽都有。 | Side by side with 2026, for everyday games and tournaments. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 口頭警告／技術警告 | verbal warning／technical warning |

## Risks

- [Risk] 台灣的比賽可能仍用 2026 年版 → 說明寫明以主辦單位公告為準。
- [Risk] 明年底內容過時 → `CLAUDE.md` 寫明改版時整頁重寫。
