# Design: add-ball-questions

## Context

- 規則書 2027 年版 10.G：球裂開、變軟或變舊時，要打到這一球結束；所有球員同意才換球。10.G.1：所有球員都同意裂開影響了結果才重打，否則結果照算。10.G.2：變軟或變舊不重打。
- 室內外球的差別沿用指南的說法（室內球孔較大、較輕軟；室外球孔較小且較多、較硬、抗風）。

## Goals

- 兩個常見的問題各有一個短答案。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：不寫孔數

常見的說法是室外 40 孔、室內 26 孔，但各廠牌不完全相同；讀者要做的決定是「買球場用的那一種」，所以只說大小與多寡。

### D2：文案不寫題數

題數寫在四個 key 與兩張圖上，加一題就要全部改。題數不是讀者需要的資訊，拿掉。

### 審查處置（2026-12-29）

critical 0、warning 2、suggestion 2，全部處理：

- warning：分享只帶問題與答案，群組看不到何時重打 → 寫進答案；`faq-page` 要先有主規格 → 依序封存。
- suggestion：重複的術語拿掉；英文問句改寫。

## 文案

| key | zh-TW | en |
|---|---|---|
| `faq.metaDescription` | 匹克球是什麼？為什麼叫這個名字？一局打多久？第一次要帶什麼？新手最常問的問題，每題幾句話講完。 | What is pickleball, and why the name? How long is a game? What should you bring? Short answers to the questions beginners ask most. |
| `faq.intro` | 還沒打過，或剛開始打？先看這些問題，每題幾句話講完。規則依 USA Pickleball 2027 年版規則書。 | New to pickleball, or thinking about it? Start with these short answers. The rules follow the 2027 USA Pickleball rulebook. |
| `faq.entryLink` | 第一次接觸匹克球？先看新手常見問題 | New to pickleball? Start with the common questions |
| `tools.faq.text` | 一局多久、要幾個人、第一次要帶什麼，每題幾句話講完。 | Game length, players, and what to bring, in short answers. |
| `faq.balls.question` | 室內球和室外球差在哪？ | What's the difference between indoor and outdoor balls? |
| `faq.balls.answer` | 室外球的孔比較小、比較多，球身較硬，比較不怕風。室內球的孔比較大、比較少，球身較軟。先問你要去的球場用哪一種，買一樣的就好。 | Outdoor balls have more, smaller holes and are harder, so wind affects them less. Indoor balls have fewer, larger holes and are softer. Ask which kind your court uses and buy the same. |
| `rulings.crackedBall.question` | 打到一半發現球裂了？ | Notice mid-rally that the ball is cracked? |
| `rulings.crackedBall.answer` | 先打完。大家都同意裂開影響了這一球，才重打。 | Finish the rally. Replay it only if everyone agrees the crack affected it. |
| `rulings.crackedBall.reason` | 有人不同意，結果就照算。球只是變軟或變舊，不能重打。要換球，也要大家都同意。 | If anyone disagrees, the result stands. A ball that's just soft or worn doesn't get a replay. You can swap the ball if everyone agrees. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|

（無，室內球／室外球已在術語表）

## Risks

- 無
