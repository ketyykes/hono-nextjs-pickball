# Design: add-king-of-the-court

## Context

- 各來源的共同點：贏的往上、輸的往下，至少 2 面場。不同點：搭檔拆開或固定。沒有官方規則。

## Goals

- 主揪看完就能帶大家打，不必另外查。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：以搭檔拆開為主，固定搭檔列在常見狀況

拆開才會越打越接近各自的程度，也和本站「贏的留場」的說法一致（留下的兩個人拆開）。

### D2：換場地用一張表

每面場都有兩個人進、兩個人出：最高的場留下 2 位贏的，從下面上來 2 位贏的；中間的場由上面下來 2 位輸的、下面上來 2 位贏的；最低的場留下 2 位輸的，從上面下來 2 位輸的。所以換完仍是 4 個人。

### D3：以時間結束每一輪

各場同時結束才能一起換。10 到 12 分鐘是建議值，寫明開打前先講好。

### D4：中文名稱

沒有找到固定的中文說法，用「升降場」並附英文原名。

### 審查處置（2026-12-29）

critical 0、warning 3、suggestion 4，全部處理：

- warning：「一起來的兩個人」會被當成結伴來的 → 改為上一輪的搭檔；發球得分制再打一球可能仍同分 → 贏這球的算贏；人數的條件不是 4 的倍數，而是超過場地能容納的 → 改寫。
- suggestion：總覽與預覽圖補上英文原名；標題改為「怎麼進行」「常見問題」；英文入口改寫；固定搭檔也要兩人一起排隊。

## 文案

| key | zh-TW | en |
|---|---|---|
| `kingCourt.metaTitle` | 升降場怎麼打？King of the Court 玩法 \| 匹克球指南 | King of the Court: How to Run It for Pickleball \| Pickleball Guide |
| `kingCourt.metaDescription` | 贏的往上一面場，輸的往下一面場，打幾輪就會遇到程度差不多的人。怎麼進行、怎麼換場地、人太多怎麼辦，一頁看完。 | Winners move up a court, losers move down. How to run it, who goes where after each round, and what to do with extra players. |
| `kingCourt.heading` | 升降場（King of the Court） | King of the Court |
| `kingCourt.intro` | 每一輪打完，贏的往上一面場，輸的往下一面場。打幾輪之後，程度差不多的人會自然湊在一起。至少要 2 面場。這種打法沒有官方規則，下面是常見的做法，開打前先跟大家講好。 | After each round, winners move up a court and losers move down. A few rounds in, people end up playing others at their level. You need at least two courts. There are no official rules for this format, so agree on the details before you start. |
| `kingCourt.entryPrompt` | 想照輸贏換場地？ | Want to move up or down a court as you win or lose? |
| `kingCourt.entryLink` | 看升降場怎麼打 | How King of the Court works |
| `kingCourt.stepsTitle` | 怎麼進行 | How to run it |
| `kingCourt.stepOrder` | 替場地排順序，選一面當最高的場，其他依序往下。 | Put your courts in order. Pick one as the top court and rank the rest below it. |
| `kingCourt.stepStart` | 第一輪每面場 4 個人。知道程度就照程度排，不知道就抽籤，打幾輪會自己排開。 | Start with four players on each court. Seed them by level if you know it. If not, draw at random and it will sort itself out. |
| `kingCourt.stepTime` | 所有場地一起開始、一起結束。一輪打 10 到 12 分鐘，時間到就停，分數高的贏；同分就再打一球，贏這球的算贏。 | Start and stop every court together. Play for 10 to 12 minutes, then stop. The higher score wins. If it's tied, play one more rally. Whoever wins it wins the round. |
| `kingCourt.stepMove` | 照下面的表換場地。 | Move courts using the table below. |
| `kingCourt.stepSplit` | 每面場重新分邊：上一輪的搭檔拆開，各跟另外一個人搭檔。 | On every court, last round's partners split up and each team up with someone else. |
| `kingCourt.stepEnd` | 重複到時間結束。最後一輪在最高的場贏球的兩個人，就是今天的贏家。 | Repeat until time runs out. The pair that wins the last round on the top court wins the day. |
| `kingCourt.moveTitle` | 打完往哪裡走 | Who goes where |
| `kingCourt.courtHeader` | 場地 | Court |
| `kingCourt.winnersHeader` | 贏的 | Winners |
| `kingCourt.losersHeader` | 輸的 | Losers |
| `kingCourt.top` | 最高的場 | Top |
| `kingCourt.middle` | 中間的場 | Middle |
| `kingCourt.bottom` | 最低的場 | Bottom |
| `kingCourt.stay` | 留在原場 | Stay |
| `kingCourt.up` | 往上一面場 | Move up one |
| `kingCourt.down` | 往下一面場 | Move down one |
| `kingCourt.moveNote` | 只有 2 面場時，沒有中間的場。 | With two courts, there's no middle court. |
| `kingCourt.casesTitle` | 常見問題 | Common questions |
| `kingCourt.extraName` | 人數超過場地能容納的 | More players than spots |
| `kingCourt.extraText` | 一面場 4 個人，多的人在場邊排隊。每輪結束，最低的場輸的兩個人下場排到最後面，換排在最前面的兩個人上場。只有 1 個人在等時，輸的兩個人猜拳決定誰下場。 | Each court holds four players. Everyone else waits in line. After each round, the losing pair on the bottom court goes to the back of the line and the next two come on. If only one person is waiting, the losing pair plays rock-paper-scissors to see who sits out. |
| `kingCourt.fixedName` | 想跟固定的搭檔打 | You want to keep the same partner |
| `kingCourt.fixedText` | 可以。兩個人一起往上或往下，不拆開。先講好全場都固定搭檔，或全場都拆開；固定搭檔時，排隊也是兩個人一起排。 | That works too. Move up or down as a pair and don't split. Just decide whether everyone keeps partners or everyone splits. If you keep partners, wait in line as a pair, too. |
| `kingCourt.stayName` | 跟「贏的留場」有什麼不同 | How is this different from winners stay? |
| `kingCourt.stayText` | 贏的留場只在同一面場換人。升降場是大家在場地之間移動，人數剛好時每一輪都上場。 | With winners stay, players change on a single court. Here, everyone moves between courts, and with the right numbers nobody sits out. |
| `kingCourt.rotationPrompt` | 不想分高下，只想輪流換搭檔？ | Just want to rotate partners, with no winners? |
| `kingCourt.rotationLink` | 看雙打輪轉表 | See the round-robin tables |
| `kingCourt.tournamentPrompt` | 想正式比出名次？ | Want final standings? |
| `tools.kingCourt.name` | 升降場玩法 | King of the Court |
| `tools.kingCourt.text` | King of the Court：贏的往上、輸的往下，打幾輪就遇到程度差不多的人。 | Winners move up, losers move down, and everyone finds their level. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 升降場 | King of the Court |

## Risks

- [Risk] 台灣球友可能習慣別的叫法 → 附英文原名，並請使用者確認。
