# Design: add-open-play-guide

## Context

- 靜態頁沿用練習菜單頁的寫法：順序與錨點放資料檔，文字放翻譯檔。

## Goals

- 看完就敢一個人去打球。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：寫成習慣，不寫成規定

各場地做法不同，來源之間的細節也不一致（例如贏家最多留幾局）。頁首寫明以現場為準，並給三句可以直接問的話。

### D2：三種輪替方式

排拍、四上四下、贏的留場在多個來源都有，做法大致一致：[The Dink 的整理](https://www.thedinkpickleball.com/the-best-paddle-queuing-and-rotation-methods-for-open-play-pickleball/)、[Sandy Springs 市府的臨打規則](https://www.sandyspringsga.gov/pickleball-open-play-rules/)。其他變化（贏輸分兩排、兩進兩留）不寫，第一次去的人用不到。

### D3：不寫「要避開對方弱點」

來源互相矛盾：有的當成戰術，有的說失禮。只寫多數來源一致的「不要一直打給比較弱的那個人」。

### D4：頁尾用文字連結

三個都是上場前可以先看的內容，沿用各頁既有的入口文字，不另寫。

## 文案

| key | zh-TW | en |
|---|---|---|
| `openPlay.metaTitle` | 第一次去匹克球臨打：排隊、輪替與球場禮儀 | 匹克球指南 | Your First Pickleball Open Play: Lines, Rotation, and Etiquette | Pickleball Guide |
| `openPlay.metaDescription` | 一個人去打匹克球要怎麼加入？出發前準備、排拍和輪替怎麼運作、上場後的禮儀，一次看懂。 | Going to pickleball open play on your own? What to bring, how paddle queues and rotation work, and what to do on the court. |
| `openPlay.heading` | 第一次去臨打 | Your First Open Play |
| `openPlay.intro` | 臨打就是不用先找好隊友，到場就能加入。這裡寫的是常見的習慣，不是比賽規則，各球場做法不同，以現場為準。 | At open play, you can show up without a partner and join in. These are common customs, not official rules, and every court does it a little differently, so follow the local way. |
| `openPlay.jumpLabel` | 臨打流程 | Open play steps |
| `openPlay.queueIntro` | 每個球場的排法不一樣，常見的有這幾種。 | Each court has its own system. These are the most common. |
| `openPlay.entryLink` | 第一次去臨打？看怎麼排隊和輪替 | First open play? See how lines and rotation work |
| `openPlay.beforeTitle` | 出發前 | Before you go |
| `openPlay.askLevel.name` | 先問程度 | Check the level |
| `openPlay.askLevel.text` | 看開團文或問主揪適合什麼程度。有新手場的話，先去新手場。 | Read the post or ask the host what level the group plays. If there is a beginner session, start there. |
| `openPlay.bring.name` | 帶球拍、水和毛巾 | Bring a paddle, water, and a towel |
| `openPlay.bring.text` | 穿適合球場的鞋子。沒有球拍，先問能不能借；也問一下要不要自己帶球。 | Wear court shoes. If you don't have a paddle, ask about borrowing one, and ask whether you need to bring balls. |
| `openPlay.markPaddle.name` | 在握把做記號 | Mark your grip |
| `openPlay.markPaddle.text` | 排隊時球拍會放在一起，同款的很容易拿錯。 | Paddles get lined up together, and it's easy to grab the wrong one. |
| `openPlay.knowBasics.name` | 先看懂三件事 | Learn three things first |
| `openPlay.knowBasics.text` | 怎麼發球、怎麼報分、廚房裡什麼時候不能打。其他的邊打邊學。 | How to serve, how to call the score, and when you can't hit from the Kitchen. You can pick up the rest as you play. |
| `openPlay.queueTitle` | 到場後怎麼排隊 | Getting in line |
| `openPlay.paddleQueue.name` | 排拍 | Paddle queue |
| `openPlay.paddleQueue.text` | 把球拍放進球拍架，或照順序排在場邊。輪到最前面的四支，就是下一場。 | Put your paddle in the rack or line it up courtside. The first four paddles play next. |
| `openPlay.fourOff.name` | 四上四下 | Four on, four off |
| `openPlay.fourOff.text` | 一局打完，四個人都下場，換下四個人。等的人多時常用這種。 | After each game, all four players come off and the next four go on. Common when a lot of people are waiting. |
| `openPlay.winnersStay.name` | 贏的留場 | Winners stay |
| `openPlay.winnersStay.text` | 輸的兩個人下場，換兩個人上來。留下的兩個人通常要拆開，各跟一個新上場的人搭檔；很多球場也會限制最多連打幾局。 | The losing pair comes off and two new players go on. The winners usually split up and each partner with one of them. Many courts also limit how many games in a row you can stay. |
| `openPlay.ask.name` | 不確定就問這三句 | Not sure? Ask these three questions |
| `openPlay.ask.text` | 「現在怎麼排？」「一局打到幾分？」「贏的要留下來嗎？」 | “How does the line work?” “What do you play to?” “Do winners stay on?” |
| `openPlay.playTitle` | 上場後 | On the court |
| `openPlay.sayHi.name` | 先跟隊友說一聲 | Talk to your partner |
| `openPlay.sayHi.text` | 說自己剛開始打，順便講好中間的球誰來接。 | Say you're new, and agree on who takes balls down the middle. |
| `openPlay.callScore.name` | 發球前先報分 | Call the score before you serve |
| `openPlay.callScore.text` | 大聲報完再發球。忘記分數就先問，不要猜。 | Say the whole score out loud, then serve. If you forget it, ask instead of guessing. |
| `openPlay.lineCalls.name` | 自己這邊自己判 | Call your own lines |
| `openPlay.lineCalls.text` | 球落在自己這一邊，由你和隊友判定。看不清楚就算界內。 | You and your partner call balls that land on your side. If you can't tell, it's in. |
| `openPlay.strayBall.name` | 球滾進別人的場地 | If your ball rolls onto another court |
| `openPlay.strayBall.text` | 喊「有球」提醒他們，等他們停下來再撿，不要直接跑進去。別人的球滾進來，就撿起來輕輕滾回去。 | Call “Ball!” to warn them and wait until they stop before you get it. If their ball rolls onto yours, pick it up and roll it back gently. |
| `openPlay.walkPast.name` | 要經過別人的場地 | Walking past another court |
| `openPlay.walkPast.text` | 等他們打完那一球，再從後面走過去。 | Wait for the rally to end, then walk behind the players. |
| `openPlay.mixedLevels.name` | 程度不一樣時 | When levels are mixed |
| `openPlay.mixedLevels.text` | 不要一直打給比較弱的那個人，也不要沒人問就教球。 | Don't aim every ball at the weaker player, and don't coach unless someone asks. |
| `openPlay.afterTitle` | 打完之後 | After the game |
| `openPlay.paddleTap.name` | 到網前碰拍 | Tap paddles at the net |
| `openPlay.paddleTap.text` | 四個人輕碰球拍，說聲謝謝。 | All four players tap paddles and say thanks. |
| `openPlay.clearCourt.name` | 有人等就先離場 | Clear the court if people are waiting |
| `openPlay.clearCourt.text` | 要聊天、要檢討，到場邊再說。 | Save the chat for the sidelines. |
| `openPlay.requeue.name` | 還想打就重新排 | Get back in line |
| `openPlay.requeue.text` | 把球拍放到隊伍最後面。要休息或回家，記得把球拍拿走。 | Put your paddle at the back of the line. If you're taking a break or leaving, take it out. |
| `tools.openPlay.name` | 第一次去臨打 | Your first open play |
| `tools.openPlay.text` | 怎麼排隊、怎麼輪替，還有上場後要注意的事。 | How lines and rotation work, and what to do on the court. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 四上四下 | four on, four off |
| 贏的留場 | winners stay |
| 碰拍 | tap paddles |

## Risks

- [Risk] 台灣球場的習慣與國外來源不同 → Mitigation：頁首寫明以現場為準；請使用者確認是否符合台灣的情況。
