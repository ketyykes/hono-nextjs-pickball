# Design: add-open-play-guide

## Context

- 靜態頁沿用練習菜單頁的寫法：順序與錨點放資料檔，文字放翻譯檔。

## Goals

- 看完就敢一個人去打球。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：寫成習慣，不寫成規定

各場地做法不同，來源之間的細節也不一致（例如贏家最多留幾局）。頁首寫明排隊、輪替與禮儀以現場為準，報分與界線判定照比賽規則，並給三句可以直接問的話。

### D2：排拍加兩種換人方式

排拍決定誰先上場，四上四下與贏的留場決定打完換幾個人，兩者搭配使用。[The Dink 的整理](https://www.thedinkpickleball.com/the-best-paddle-queuing-and-rotation-methods-for-open-play-pickleball/)三種都有；[Sandy Springs 市府的臨打規則](https://www.sandyspringsga.gov/pickleball-open-play-rules/)只支持排拍與全部下場。其他變化（贏輸分兩排、兩進兩留）不寫，第一次去的人用不到。

### D3：不寫「要避開對方弱點」

來源互相矛盾：有的當成戰術，有的說失禮。只寫多數來源一致的「不要一直打給比較弱的那個人」。

### D4：頁尾用文字連結

三個都是上場前可以先看的內容，沿用各頁既有的入口文字，不另寫。

### 審查處置（2026-12-24）

critical 0、warning 5、suggestion 7：

- warning 全部修正：頁首分清習慣與規則；排拍與換人方式改寫為搭配使用；三件事補上雙彈跳；別場的球滾進來先喊停；英文「主揪」改用術語表的 organizer。
- suggestion 修正六項：英文不用容易誤解成界線的 lines、雙重否定、不自然的句子、廚房的解釋、鞋子的說明、來源的支持範圍。
- 不處理：逐頁檢查的 E2E 逾時上限。最近一次完整執行分別約 12 秒與 5 秒，上限為 240 與 120 秒，餘裕足夠。

## 文案

| key | zh-TW | en |
|---|---|---|
| `openPlay.metaTitle` | 第一次去匹克球臨打：排隊、輪替與球場禮儀 | 匹克球指南 | Your First Pickleball Open Play: Paddle Queues, Rotation, and Etiquette | Pickleball Guide |
| `openPlay.metaDescription` | 一個人去打匹克球要怎麼加入？出發前準備、排拍和輪替怎麼運作、上場後的禮儀，一次看懂。 | Going to pickleball open play on your own? What to bring, how paddle queues and rotation work, and what to do on the court. |
| `openPlay.heading` | 第一次去臨打 | Your First Open Play |
| `openPlay.intro` | 臨打就是不用先找好隊友，到場就能加入。排隊、輪替和禮儀是常見的習慣，各球場做法不同，以現場為準；報分和界線判定則照比賽規則。 | At open play, you can show up without a partner and join in. Lining up, rotation, and etiquette vary from court to court, so go with what the locals do. Calling the score and calling lines follow the official rules. |
| `openPlay.jumpLabel` | 臨打流程 | Open play steps |
| `openPlay.queueIntro` | 多半用球拍排順序，打完一局再換人。換人的方式各球場不同，常見的有兩種：四上四下，或贏的留場。 | Paddles usually hold your place in line, and players change after each game. How many change depends on the court. The two common ways are four on, four off and winners stay. |
| `openPlay.entryLink` | 第一次去臨打？看怎麼排隊和輪替 | First open play? See how waiting and rotation work |
| `openPlay.beforeTitle` | 出發前 | Before you go |
| `openPlay.askLevel.name` | 先問程度 | Check the level |
| `openPlay.askLevel.text` | 看開團文或問主揪適合什麼程度。有新手場的話，先去新手場。 | Check the sign-up post or ask the organizer what level the group plays. If there is a beginner session, start there. |
| `openPlay.bring.name` | 帶球拍、水和毛巾 | Bring a paddle, water, and a towel |
| `openPlay.bring.text` | 穿羽球鞋、網球鞋這類球場用的鞋，不要穿慢跑鞋。沒有球拍，先問能不能借；也問一下要不要自己帶球。 | Wear court shoes, such as tennis or badminton shoes, not running shoes. If you don't have a paddle, ask about borrowing one, and ask whether you need to bring balls. |
| `openPlay.markPaddle.name` | 在握把做記號 | Mark your grip |
| `openPlay.markPaddle.text` | 排隊時球拍會放在一起，同款的很容易拿錯。 | Paddles get lined up together, and it's easy to grab the wrong one. |
| `openPlay.knowBasics.name` | 先看懂三件事 | Learn three things first |
| `openPlay.knowBasics.text` | 一、怎麼發球和報分。二、發球和接發球打回去的球，都要等落地才能打。三、站在廚房（網前的非截擊區）裡，不能打還沒落地的球。其他的邊打邊學。 | 1. How to serve and call the score. 2. The serve and the return must each bounce before they're hit. 3. You can't volley (hit the ball before it bounces) while standing in the Kitchen, the area next to the net. You can pick up the rest as you play. |
| `openPlay.queueTitle` | 到場後怎麼排隊 | Getting in line |
| `openPlay.paddleQueue.name` | 排拍 | Paddle queue |
| `openPlay.paddleQueue.text` | 把球拍放進球拍架，或照到場順序排在場邊。你的球拍排到最前面，就換你上場。 | Put your paddle in the rack or line it up courtside in order of arrival. When yours reaches the front, you play. |
| `openPlay.fourOff.name` | 四上四下 | Four on, four off |
| `openPlay.fourOff.text` | 一局打完，四個人都下場，換排在最前面的四個人上來。等的人多時常用這種。 | After each game, all four players come off and the next four in line go on. Common when a lot of people are waiting. |
| `openPlay.winnersStay.name` | 贏的留場 | Winners stay |
| `openPlay.winnersStay.text` | 輸的兩個人下場，換排在最前面的兩個人上來。留下的兩個人通常要拆開，各跟一個新上場的人搭檔；很多球場也會限制最多連打幾局。 | The losing pair comes off and the next two in line go on. The winners usually split up and each partner with one of them. Many courts also limit how many games in a row you can stay. |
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
| `openPlay.strayBall.text` | 喊「有球」提醒他們，等他們停下來再撿，不要直接跑進去。別人的球滾進來，馬上喊停，這一球重打，再把球輕輕滾回去。 | Call “Ball!” to warn them and wait until they stop before you get it. If a ball rolls onto your court, stop play right away and replay the rally, then roll it back gently. |
| `openPlay.walkPast.name` | 要經過別人的場地 | Walking past another court |
| `openPlay.walkPast.text` | 等他們打完那一球，再從後面走過去。 | Wait for the rally to end, then walk behind the players. |
| `openPlay.mixedLevels.name` | 程度不一樣時 | When levels are mixed |
| `openPlay.mixedLevels.text` | 不要一直打給比較弱的那個人。對方沒問，就不要主動教球。 | Don't aim every ball at the weaker player, and don't coach unless someone asks. |
| `openPlay.afterTitle` | 打完之後 | After the game |
| `openPlay.paddleTap.name` | 到網前碰拍 | Tap paddles at the net |
| `openPlay.paddleTap.text` | 四個人輕碰球拍，說聲謝謝。 | All four players tap paddles and say thanks. |
| `openPlay.clearCourt.name` | 有人等就先離場 | Clear the court if people are waiting |
| `openPlay.clearCourt.text` | 要聊天、要檢討，到場邊再說。 | Save the chat for the sidelines. |
| `openPlay.requeue.name` | 還想打就重新排 | Get back in line |
| `openPlay.requeue.text` | 把球拍放到隊伍最後面。要休息或回家，記得把球拍拿走。 | Put your paddle at the back of the line. If you're taking a break or leaving, take it out. |
| `tools.openPlay.name` | 第一次去臨打 | Your first open play |
| `tools.openPlay.text` | 怎麼排隊、怎麼輪替，還有上場後要注意的事。 | How waiting and rotation work, and what to do on the court. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 四上四下 | four on, four off |
| 贏的留場 | winners stay |
| 碰拍 | tap paddles |

## Risks

- [Risk] 台灣球場的習慣與國外來源不同 → Mitigation：頁首寫明以現場為準；請使用者確認是否符合台灣的情況。
