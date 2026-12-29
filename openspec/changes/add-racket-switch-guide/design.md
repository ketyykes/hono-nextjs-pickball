# Design: add-racket-switch-guide

## Context

- 靜態頁沿用第一次去臨打頁的寫法：順序與錨點放資料檔，文字放翻譯檔。

## Goals

- 打過其他球的人，看自己那一段就知道要注意什麼。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：依球類分段，不做一張大表

一張四欄以上的表在手機要橫向捲動，讀者也只需要自己那一欄。每段各有一張三欄表（規則、原本的球、匹克球），只列有差異的規則。

### D2：規則以規則書為準

- 羽球：[BWF 羽球規則](https://extranet.bwf.sport/docs/document-system/81/1466/1470/Section%204.1%20-%20Laws%20of%20Badminton.pdf)。網高中央 1.524 公尺；贏一球得一分（7.3）。
- 桌球：[ITTF 規則](https://cdn.megaspin.net/rules/pdf/2025/ittf-rules-2.pdf)。網高 15.25 公分；發球先觸自己的檯面（2.6.3）；球未落檯就碰球為阻擋（2.5.8）；雙打輪流擊球（2.8.2）。
- 網球：[ITF 網球規則](https://www.itftennis.com/media/7221/2026-rules-of-tennis-english.pdf)。2026 年版的檔案無法讀出文字，改以 [2007 年版全文](https://thetennisclub.github.io/gtc/tennis_rules_ITF_2007.pdf)核對網高（規則 1）、第二發球（規則 20）與接發球不得截擊（規則 24(e)）；這幾條是長年不變的基本規則。
- 匹克球：[2027 年版規則書](https://usapickleball.org/wp-content/uploads/usa-pickleball-official-rulebook-2027.pdf)。凌空發球與落地發球（7.C、7.D）、兩跳規則（10.A）、非截擊區（11.A）。

### D3：打法建議只寫有來源的

| 內容 | 來源 |
|---|---|
| 網球：揮拍縮小、不靠力量、截擊不要往前踩 | [The Dink 1](https://www.thedinkpickleball.com/7-tennis-habits-hurting-your-pickleball-game/) |
| 網球：下手發球、接發球後往前、發球後留在後面 | [The Dink 2](https://www.thedinkpickleball.com/common-mistakes-tennis-players-make-when-transitioning-to-pickleball/)、[Pickleball.com](https://pickleball.com/docs/en/article/can-tennis-players-learn-pickleball-easily) |
| 網球：判斷來球與腳步用得上、多半第一次就能來回打 | [Pickleball.com](https://pickleball.com/docs/en/article/can-tennis-players-learn-pickleball-easily) |
| 羽球：甩腕、高吊球、從底線發球；腳步與反應用得上；短吊球是重點 | [ControlTheT](https://blog.controlthet.com/pickleball/from-badmintonist-to-pickleballer)、[Pickleball Union](https://pickleballunion.com/pickleball-vs-badminton/) |
| 轉項通用：發球打深 | [PB5star](https://www.pb5star.com/a/blog/how-to-transition-from-other-racket-sports-to-pickleball) |
| 桌球：會出界的球放掉、過頭球較弱、左右移動較大；反應、旋轉與小動作用得上 | [The Kitchen](https://thekitchenpickle.com/blogs/news/what-pickleball-players-learn-table-tennis)、[The Dink 3](https://www.thedinkpickleball.com/table-tennis-shot-master-3-techniques-for-pickleball/) |

羽球與桌球各項多半只有一個來源，頁首寫明是整理來的建議。「前兩拍先讓球落地」「可以截擊但要離開廚房」由規則直接推得；「請球友丟高吊球」與「先講好中間的球誰接」是本站補上的做法。

### D4：頁尾用文字連結

依序是第一次去臨打、規則速查表、練習菜單，沿用各頁既有的入口文字。

### 審查處置（2026-12-29）

critical 0、warning 5、suggestion 10，全部處理：

- warning：桌球「會出界的球放掉」改寫原因，不再與規則表矛盾；網球用得上的底子改成來源有寫的；其他建議補來源或註明是本站補的；網球規則補上 ITF 條號；匹克球規則改依 2027 年版核對，並在 `CLAUDE.md` 註明換版時一併核對。
- suggestion：統一用「回發球」「高吊球」；補上羽球的發球位置與踩線；刪掉只有中文有的一句；其餘用語照建議修改。術語表由 `land.sh` 後的 `terms.py` 追加，見 tasks 4.6。

## 文案

| key | zh-TW | en |
|---|---|---|
| `racketSwitch.metaTitle` | 羽球、網球、桌球轉打匹克球：規則差異與要改的習慣 \| 匹克球指南 | From Badminton, Tennis, or Table Tennis to Pickleball \| Pickleball Guide |
| `racketSwitch.metaDescription` | 打過羽球、網球或桌球，第一次打匹克球該注意什麼？規則差在哪裡、哪些底子用得上、哪些習慣要改，一次看懂。 | Coming to pickleball from badminton, tennis, or table tennis? See which rules differ, which skills carry over, and which habits to change. |
| `racketSwitch.heading` | 從其他球類轉過來 | Coming from Another Racket Sport |
| `racketSwitch.intro` | 選你打過的球，看規則差在哪裡、哪些底子用得上、哪些習慣要改。規則依各項目的規則書；打法整理自國外教練與球友的文章，當作參考就好。 | Pick your sport to see which rules differ, which skills carry over, and which habits to change. The rules come from each sport's rulebook. The playing tips are collected from coaches and players, so treat them as suggestions. |
| `racketSwitch.jumpLabel` | 選你打過的球 | Pick your sport |
| `racketSwitch.entryLink` | 打過羽球、網球或桌球？看要改哪些習慣 | Played badminton, tennis, or table tennis? See what to change |
| `racketSwitch.rulesCaption` | {sport}和匹克球的規則差異 | How the rules differ: {sport} and pickleball |
| `racketSwitch.ruleHeader` | 規則 | Rule |
| `racketSwitch.pickleball` | 匹克球 | Pickleball |
| `racketSwitch.keepTitle` | 用得上的底子 | What carries over |
| `racketSwitch.changeTitle` | 要改的習慣 | What to change |
| `racketSwitch.rules.serve` | 發球 | Serve |
| `racketSwitch.rules.bounce` | 落地 | Bounce |
| `racketSwitch.rules.kitchen` | 網前 | At the net |
| `racketSwitch.rules.net` | 網子中央高度 | Net height at the center |
| `racketSwitch.rules.scoring` | 得分 | Scoring |
| `racketSwitch.rules.doubles` | 雙打擊球 | Hitting in doubles |
| `racketSwitch.ours.serve` | 站在底線後面下手發，或讓球落地再打；只有一次機會 | Underhand from behind the baseline, or drop the ball and hit it after it bounces. One attempt. |
| `racketSwitch.ours.bounce` | 發球和回發球都要先落地，之後才能截擊 | The serve and the return must each bounce. After that, you can volley. |
| `racketSwitch.ours.kitchen` | 腳在廚房（網前的非截擊區）裡或踩到線，不能截擊 | No volleys while in the Kitchen (Non-Volley Zone) or touching its line |
| `racketSwitch.ours.net` | 86 公分 | 86 cm |
| `racketSwitch.ours.scoring` | 傳統計分只有發球方能得分 | In traditional scoring, only the serving side can score |
| `racketSwitch.ours.doubles` | 回發球之後，兩個人誰打都可以 | After the return, either partner can hit the ball |
| `racketSwitch.badminton.name` | 羽球 | Badminton |
| `racketSwitch.badminton.ruleServe` | 站在發球區裡下手發，只有一次機會 | Underhand from inside the service court. One attempt. |
| `racketSwitch.badminton.ruleBounce` | 球不能落地 | The shuttle can't touch the floor |
| `racketSwitch.badminton.ruleKitchen` | 沒有禁止截擊的區域 | No area where volleys are banned |
| `racketSwitch.badminton.ruleNet` | 152 公分 | 152 cm |
| `racketSwitch.badminton.ruleScoring` | 每一球都有一方得分 | Someone scores on every rally |
| `racketSwitch.badminton.keep` | 場地和羽球雙打場一樣大，距離感和腳步都能直接用。網前的快速反應也很吃香。 | The court is the same size as a badminton doubles court, so your feel for distance and your footwork carry over. Fast hands at the net help, too. |
| `racketSwitch.badminton.bounceName` | 前兩拍先讓球落地 | Let the first two shots bounce |
| `racketSwitch.badminton.bounceText` | 羽球習慣在空中攔球，但發球和回發球都要等落地才能打。自己這邊發球時，先留在底線附近，等第三拍打完再往前。 | In badminton you take everything in the air. Here, the serve and the return must each bounce first. When your side serves, stay near the baseline until the third shot has been hit. |
| `racketSwitch.badminton.wristName` | 少用手腕甩拍 | Flick less with your wrist |
| `racketSwitch.badminton.wristText` | 甩腕在匹克球不太管用，遇到有旋轉的球更容易吃虧。動作小一點，把球往前推過網。 | The wrist flick doesn't work as well here, especially against spin. Keep the motion short and push the ball over the net. |
| `racketSwitch.badminton.lobName` | 高吊球不要常打 | Lob less often |
| `racketSwitch.badminton.lobText` | 打不夠深的高吊球，會讓對手直接扣殺。先練落在廚房裡的短吊球。 | A lob that lands short gives your opponent an easy smash. Practice dinks that land in the Kitchen first. |
| `racketSwitch.badminton.serveName` | 站到底線後面發球 | Serve from behind the baseline |
| `racketSwitch.badminton.serveText` | 不是站在前面發短球。從底線後面發到斜對面的發球區，越過廚房線，盡量打深。 | Don't stand up front and serve short. Serve crosscourt from behind the baseline, past the Kitchen line, and keep it deep. |
| `racketSwitch.tennis.name` | 網球 | Tennis |
| `racketSwitch.tennis.ruleServe` | 可以上手發，有兩次機會 | Overhand is allowed, with two attempts |
| `racketSwitch.tennis.ruleBounce` | 接發球要等球落地，之後就能截擊 | The serve must bounce. After that, you can volley. |
| `racketSwitch.tennis.ruleKitchen` | 沒有禁止截擊的區域 | No area where volleys are banned |
| `racketSwitch.tennis.ruleNet` | 91 公分 | 91 cm |
| `racketSwitch.tennis.ruleScoring` | 每一球都有一方得分 | Someone scores on every rally |
| `racketSwitch.tennis.keep` | 判斷來球和腳步的底子都用得上，多半第一次上場就能來回打。 | Your ball tracking and footwork carry over. Most tennis players can rally in their first session. |
| `racketSwitch.tennis.serveName` | 發球改成下手 | Switch to an underhand serve |
| `racketSwitch.tennis.serveText` | 沒有第二發，失誤就換人發。先求發進、發深，不用追求球速。 | There's no second serve, so a miss ends your turn. Aim for in and deep, not fast. |
| `racketSwitch.tennis.swingName` | 揮拍縮小 | Shorten your swing |
| `racketSwitch.tennis.swingText` | 拉拍和收拍都縮短。場地小、球來得快，大動作會來不及準備下一拍。 | Take a shorter backswing and a shorter finish. The court is small and the ball comes back fast, so a big swing leaves you late for the next shot. |
| `racketSwitch.tennis.positionName` | 發球後別急著衝網 | Don't rush the net after serving |
| `racketSwitch.tennis.positionText` | 對手的回發球要先落地，衝太快會來不及打。輪到你接發球時相反：打回去就往前走到廚房線後面。 | The return has to bounce before you can hit it, so running in leaves you stuck. When you're returning, do the opposite: hit the return and move up to just behind the Kitchen line. |
| `racketSwitch.tennis.kitchenName` | 截擊時不要往前踩 | Don't step in on your volley |
| `racketSwitch.tennis.kitchenText` | 腳碰到廚房或廚房線就截擊，算犯規；截擊完順勢踩進去也算。站穩，用手去搆球。 | Volleying with a foot in the Kitchen or on its line is a fault, and so is stepping in on your follow-through. Stay balanced and reach with your arm. |
| `racketSwitch.tennis.powerName` | 不用每球都打重 | Don't hit everything hard |
| `racketSwitch.tennis.powerText` | 硬打很容易被擋回來。學會放短球和短吊球，等對手打高了再進攻。 | Hard shots often come right back. Learn drops and dinks, then attack when your opponent leaves one high. |
| `racketSwitch.tableTennis.name` | 桌球 | Table tennis |
| `racketSwitch.tableTennis.ruleServe` | 先彈自己的桌面，再彈到對面 | Bounces on your side of the table, then on the other |
| `racketSwitch.tableTennis.ruleBounce` | 一定要等球落在自己的桌面才能打 | The ball must always bounce on your side before you hit it |
| `racketSwitch.tableTennis.ruleNet` | 15 公分，從桌面量 | 15 cm above the table |
| `racketSwitch.tableTennis.ruleScoring` | 每一球都有一方得分 | Someone scores on every rally |
| `racketSwitch.tableTennis.ruleDoubles` | 兩個人輪流打 | Partners take turns |
| `racketSwitch.tableTennis.keep` | 反應快、動作小，在網前很有優勢。會打旋轉球的話，也能用在短吊球上。 | Quick reactions and compact strokes are a big help at the net. Your spin works on dinks, too. |
| `racketSwitch.tableTennis.volleyName` | 可以在空中打，但要離開廚房 | You can volley, but not in the Kitchen |
| `racketSwitch.tableTennis.volleyText` | 前兩拍落地後，就不用再等球彈起來。截擊時，腳不能碰到廚房或廚房線。 | Once the first two shots have bounced, you don't have to wait for the bounce. When you volley, keep your feet out of the Kitchen and off its line. |
| `racketSwitch.tableTennis.outBallName` | 會出界的球放掉 | Let out balls go |
| `racketSwitch.tableTennis.outBallText` | 桌球要等球落在檯面才打，不用判斷空中的球會不會出界。匹克球可以截擊，很容易救到對手快要出界的球。飛得又高又快的先判斷一下，會出界就放掉。 | In table tennis you wait for the bounce, so you never judge a ball in the air. In pickleball you can volley, and it's easy to save a ball that was going out. If it's high and fast, let it go if you think it's going out. |
| `racketSwitch.tableTennis.overheadName` | 多練過頭的球 | Practice overheads |
| `racketSwitch.tableTennis.overheadText` | 桌球很少打過頭的扣殺。請球友丟幾顆高吊球給你，練習轉身退後，把球往下打。 | Table tennis players rarely hit overheads. Ask a friend to feed you lobs, and practice turning, moving back, and hitting down. |
| `racketSwitch.tableTennis.moveName` | 移動範圍變大 | Cover more ground |
| `racketSwitch.tableTennis.moveText` | 左右要跑的距離大很多。雙打也不用輪流打，先跟隊友講好中間的球誰接。 | You have much more court to cover from side to side. Partners don't take turns either, so agree on who takes balls down the middle. |
| `tools.racketSwitch.name` | 從其他球類轉過來 | Coming from another sport |
| `tools.racketSwitch.text` | 打過羽球、網球或桌球？看哪些底子用得上、哪些習慣要改。 | Played badminton, tennis, or table tennis? See what carries over and what to change. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 羽球 | badminton |
| 桌球 | table tennis |
| 甩腕 | wrist flick |

## Risks

- [Risk] 打法建議因人而異 → Mitigation：頁首寫明當作參考；不寫成規定。
- [Risk] 窄螢幕的三欄表文字太長 → Mitigation：欄寬固定並自動換行，E2E 於 320 寬檢查。
