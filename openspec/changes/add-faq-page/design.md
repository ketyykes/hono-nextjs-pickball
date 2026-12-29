# Design: add-faq-page

## Context

- 靜態頁沿用第一次去臨打頁的寫法：分類與錨點放資料檔，文字放翻譯檔。

## Goals

- 沒打過的人一分鐘看完，知道下一步要去哪一頁。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：全部直接展開

不做成點開才看得到的收合清單：答案只有幾句話，展開比較快，搜尋引擎與列印也看得到。

### D2：答案的依據

| 題目 | 依據 |
|---|---|
| 為什麼叫匹克球 | [Wikipedia](https://en.wikipedia.org/wiki/Pickleball) 的命名一節：1965 年、班布里奇島、pickle boat 的說法，以及 USA Pickleball 查證狗在取名之後才出生。史書作者認為無法完全定論，所以兩種說法都寫 |
| 一局要打多久 | [Bounce](https://www.bounce.game/blog/how-long-is-a-pickleball-game)：打到 11 分約 15～25 分鐘；其他指南的數字相近 |
| 慢跑鞋、長輩 | [星島頭條訪問物理治療師](https://www.stheadline.com/exercise/3560612)：側向支撐的鞋、跌倒與踝膝扭傷是常見傷害；「先問醫師」「不要倒退跑」是一般的安全提醒 |
| 規則各題 | 2027 年版規則書 7.C、7.D（發球）、10.A（兩跳規則）、11.A（非截擊區與衝力）、8.A 與 8.E（界線判定）、6（報分）、3.A 與 3.B（場地與網高），說法與指南、常見爭議頁一致 |
| 球拍、裝備 | 本站指南的規格與入門套組段落、第一次去臨打頁 |

### D3：每題最多一個連結

連到最能接著看的那一頁；沒有適合的就不放。連結文字寫出會看到什麼，不用「了解更多」。

### D4：入口放在指南開頭的第一個

這一頁是給還沒開始看指南的人，所以排在規則速查表之前。

### 審查處置（2026-12-29）

critical 0、warning 4、suggestion 6，全部處理：

- warning：與其他球類的三個差異改寫（羽球也是下手發球）；「學得會嗎」不再說球不快，並列出三件要先懂的事；廚房補上順勢踩進去的犯規；兩跳規則並列指南用的「雙彈跳規則」。
- suggestion：報分改問三個數字的意思並補上單打；名稱由來寫明是其中一位發明人的太太；修正 `CLAUDE.md` 的題數位置；測試檢查每題最多一個連結與入口順序；補依據與用語。

## 文案

| key | zh-TW | en |
|---|---|---|
| `faq.metaTitle` | 匹克球常見問題：一局多久、要幾個人、怎麼開始 \| 匹克球指南 | Pickleball FAQ: Game Length, Players, and Getting Started \| Pickleball Guide |
| `faq.metaDescription` | 匹克球是什麼？為什麼叫這個名字？一局打多久？第一次要帶什麼？新手最常問的 14 個問題，每題幾句話講完。 | What is pickleball, and why the name? How long is a game? What should you bring? Short answers to 14 questions beginners ask most. |
| `faq.heading` | 新手常見問題 | Pickleball FAQ |
| `faq.intro` | 還沒打過，或剛開始打？先看這 14 題，每題幾句話講完。規則依 USA Pickleball 2027 年版規則書。 | New to pickleball, or thinking about it? Start with these 14 short answers. The rules follow the 2027 USA Pickleball rulebook. |
| `faq.jumpLabel` | 問題分類 | Question topics |
| `faq.entryLink` | 第一次接觸匹克球？先看 14 個常見問題 | New to pickleball? Start with 14 common questions |
| `faq.aboutTitle` | 認識匹克球 | The basics |
| `faq.startTitle` | 開始打 | Getting started |
| `faq.rulesTitle` | 規則 | Rules |
| `faq.what.question` | 匹克球是什麼？ | What is pickleball? |
| `faq.what.answer` | 拿硬拍打一顆有洞的塑膠球。場地和羽球雙打場一樣大，網子比網球網低一點，多半是兩人一隊打雙打。 | You hit a plastic ball with holes using a solid paddle. The court is the size of a badminton doubles court, the net is a little lower than in tennis, and most people play doubles. |
| `faq.what.more` | 看 5 分鐘互動介紹 | Take the 5-minute tour |
| `faq.name.question` | 為什麼叫匹克球？ | Why is it called pickleball? |
| `faq.name.answer` | 1965 年起源於美國華盛頓州的班布里奇島。其中一位發明人的太太說，把好幾種球混在一起，讓她想到划船比賽裡用剩下的選手湊成的「pickle boat」。也有人說是取自她家叫 Pickles 的狗，但美國匹克球協會查證，這隻狗是取名之後才出生的。 | It started in 1965 on Bainbridge Island, Washington. One of the inventors' wives said the mix of sports reminded her of a “pickle boat,” a rowing crew made up of leftover rowers. Others say it was named after the family dog, Pickles, but USA Pickleball's research found the dog was born after the game got its name. |
| `faq.players.question` | 要幾個人打？ | How many people do you need? |
| `faq.players.answer` | 最常見的是四個人打雙打，兩個人也能打單打，用同一塊場地。人多時就輪流上場。 | Four for doubles, which is the most common. Two can play singles on the same court. With more people, you rotate in. |
| `faq.players.more` | 5 到 16 人的雙打輪轉表 | Doubles tables for 5 to 16 players |
| `faq.length.question` | 一局要打多久？ | How long does a game take? |
| `faq.length.answer` | 大約 15 到 25 分鐘。一般打到 11 分，而且要贏 2 分才結束，比分接近時會更久。 | About 15 to 25 minutes. Most games go to 11, and you have to win by 2, so close games run longer. |
| `faq.difference.question` | 跟羽球、網球、桌球差在哪？ | How is it different from badminton, tennis, or table tennis? |
| `faq.difference.answer` | 最特別的是三件事：發球和回發球都要先落地才能打；網前有一塊「廚房」，站在裡面不能打還沒落地的球；傳統計分只有發球方能得分。 | Three things stand out: the serve and the return must both bounce; you can't hit the ball out of the air in the Kitchen, the area by the net; and in traditional scoring, only the serving side scores. |
| `faq.difference.more` | 從其他球類轉過來要改什麼 | What to change when you switch |
| `faq.hard.question` | 沒有運動底子，學得會嗎？ | Can I learn without a sports background? |
| `faq.hard.answer` | 可以。場地小，要跑的距離短，很多人第一次上場就能來回打幾球。先看懂發球報分、兩跳規則和廚房，其他的邊打邊學。 | Yes. The court is small, so there's less ground to cover, and many people can rally on their first day. Learn how to serve and call the score, the Two-Bounce Rule, and the Kitchen, and pick up the rest as you play. |
| `faq.hard.more` | 第一次去臨打要注意什麼 | What to expect at your first open play |
| `faq.gear.question` | 第一次要帶什麼？ | What should I bring the first time? |
| `faq.gear.answer` | 球拍、水、毛巾，還有一雙球場用的鞋。還沒有球拍，先問主揪能不能借，打過幾次再決定要不要買。 | A paddle, water, a towel, and court shoes. If you don't have a paddle, ask the organizer about borrowing one, and play a few times before you buy. |
| `faq.shoes.question` | 可以穿慢跑鞋嗎？ | Can I wear running shoes? |
| `faq.shoes.answer` | 不建議。慢跑鞋是設計來往前跑的，左右急停時支撐比較少，容易扭到腳。穿羽球鞋或網球鞋比較好。 | Better not. Running shoes are made for moving forward and give less support when you stop or cut sideways, so it's easier to roll an ankle. Badminton or tennis shoes work better. |
| `faq.paddle.question` | 第一支球拍怎麼挑？ | How do I pick my first paddle? |
| `faq.paddle.answer` | 選中等重量、拍面寬的，比較好控制。想省錢可以看入門套組，通常有兩支球拍和幾顆球。 | Go for a midweight paddle with a wide face. It's easier to control. To save money, look at starter sets, which usually come with two paddles and a few balls. |
| `faq.paddle.more` | 看入門套組怎麼選 | How to choose a starter set |
| `faq.age.question` | 小孩和長輩可以打嗎？ | Is it good for kids and older adults? |
| `faq.age.answer` | 可以，很多人是全家一起打。有舊傷或慢性病的人先問過醫師。打之前記得暖身，也不要倒退著跑去追高球，容易跌倒。 | Yes, and many families play together. Anyone with an old injury or a health condition should check with a doctor first. Warm up before you play, and don't run backward for a lob. That's an easy way to fall. |
| `faq.age.more` | 跟著做 5 分鐘暖身 | Follow the 5-minute warm-up |
| `faq.bounce.question` | 「兩跳規則」（雙彈跳規則）是什麼？ | What is the Two-Bounce Rule? |
| `faq.bounce.answer` | 發球要先落地，對方才能打；打回來的球也要先落地，發球方才能打。這兩次之後，就可以在空中直接打。 | The serve has to bounce before the other side hits it, and their return has to bounce before the serving side hits it. After those two bounces, you can hit the ball out of the air. |
| `faq.kitchen.question` | 「廚房」是什麼？ | What is the Kitchen? |
| `faq.kitchen.answer` | 球網兩側各 2.13 公尺的區域，正式名稱是非截擊區。隨時可以走進去，也可以在裡面打落地的球，但腳在裡面或踩到線時，不能打還沒落地的球；打完順勢踩進去也算犯規。 | It's the area within 2.13 m (7 feet) of the net on each side, officially the Non-Volley Zone. You can walk in any time and hit balls that have bounced. You just can't hit the ball out of the air while you're in it or touching its line, and stepping in on your follow-through is a fault, too. |
| `faq.kitchen.more` | 看規則速查表 | See the rules cheat sheet |
| `faq.score.question` | 報分的三個數字是什麼？ | What do the three numbers in the score mean? |
| `faq.score.answer` | 雙打依序報：發球隊的分數、接球隊的分數、第幾位發球員。例如「3-5-2」，是發球隊 3 分、對方 5 分、現在由第二位發球。單打只報兩個分數。 | In doubles you call the serving team's score, the receiving team's score, and the server number. “3-5-2” means the serving team has 3, the other team has 5, and the second server is serving. In singles you call just the two scores. |
| `faq.score.more` | 練習報分 | Practice calling the score |
| `faq.line.question` | 沒有裁判，誰決定出界？ | Who calls the lines without a referee? |
| `faq.line.answer` | 球落在哪一邊，就由那一邊的人判定。看不清楚就算界內。 | The side where the ball lands makes the call. If you can't tell, it's in. |
| `faq.line.more` | 看其他常見爭議 | See other common disputes |
| `tools.faq.name` | 新手常見問題 | Beginner FAQ |
| `tools.faq.text` | 一局多久、要幾個人、第一次要帶什麼，14 題短答。 | Game length, players, what to bring: 14 short answers. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 新手常見問題 | Pickleball FAQ（頁面標題）／Beginner FAQ（工具總覽） |

## Risks

- [Risk] 規則改版後答案過時 → Mitigation：`CLAUDE.md` 註明要與指南、常見爭議頁一致。
- [Risk] 與指南內容重複 → 只寫結論，細節一律連過去。
