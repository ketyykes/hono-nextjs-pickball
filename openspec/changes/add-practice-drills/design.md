# Design: add-practice-drills

## Context

- 指南的術語（丁克、第三拍放短、截擊）與好習慣（發球要深、上網、用丁克控制）已經定案，練習沿用同一套詞與方向。
- 球網中心高 86 公分（34 英吋）、廚房深 2.13 公尺（7 英尺）為指南的數字，對牆練習照用。

## Goals

- 不用讀完全頁，選人數就能開始。
- 做法不違反規則：截擊站在廚房線後，丁克讓球先落地。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：依人數分組，不做篩選器

9 個練習只需要一個條件：今天有幾個人。頁首三個連結直接跳到該組，不需要 JavaScript。

### D2：順序與分鐘數在 `data/drills.ts`，文字在 `drills` namespace

每組合計由分鐘數相加，不另外寫死：

| 組 | 練習與分鐘 | 合計 |
|---|---|---|
| `solo` | `wall-rally` 10、`deep-serve` 10、`solo-drop` 10 | 30 |
| `pair` | `straight-dink` 5、`soft-volley` 5、`third-drop` 10、`half-court` 10 | 30 |
| `group` | `dink-game` 10、`first-three` 20 | 30 |

### D3：過關標準是建議值

參考頁面只有少數寫了次數（The Dink 的底線吊球一輪 20 球、對牆先能連續 50 下再練截擊），大多沒有標準。本頁的數字是為新手訂的較低門檻，頁首寫明是建議、太難可以減半，不宣稱出自教練或協會。

### D4：入口在「好習慣」段落

該段列出該做的事，接著給練習最順。連結在清單之後、提示框之前，`data-print="hide"`。

## 參考

練習方法讀過 [Pickleheads](https://www.pickleheads.com/guides/pickleball-drills)、[The Dink 對牆練習](https://thedinkpickleball.com/14-pickleball-wall-drills-that-build-real-game-skills)、[The Dink 新手練習](https://www.thedinkpickleball.com/the-best-drills-for-beginners-pickleball-training-routine/)、[PPA](https://ppatour.com/practicing-pickleball-on-your-own/)、[Pickleball Union](https://pickleballunion.com/pickleball-drills-for-beginners/)，文字全部自行撰寫。半場單打與兩個四人練習在這五頁沒有找到，是依規則與站上的好習慣設計的。

## 文案

`drills` namespace；各練習為 `<id 的 camelCase>.<欄位>`：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球練習菜單：一個人、兩個人、四個人都能練 \| 匹克球指南 | Pickleball Practice Plans for One, Two, or Four Players \| Pickleball Guide |
| `metaDescription` | 九個匹克球練習，依人數分成三份 30 分鐘菜單，每個都寫好站位、做法和過關標準，新手照著做就能開始。 | Nine pickleball drills in three 30-minute plans, sorted by how many players you have. Each one covers the setup, what to do, and a goal to hit. |
| `heading` | 練習菜單 | Practice Plans |
| `intro` | 依今天有幾個人選一份菜單，照順序做完大約 30 分鐘。過關標準是給新手的建議數字，太難就先減半。 | Pick a plan by how many players you have today. Doing it in order takes about 30 minutes. The goals are suggestions for newer players, so cut them in half if they feel too hard. |
| `jumpLabel` | 依人數選菜單 | Plans by number of players |
| `soloTitle` | 一個人練 | One Player |
| `pairTitle` | 兩個人練 | Two Players |
| `groupTitle` | 四個人練 | Four Players |
| `total` | 共 {count} 分鐘 | {count} minutes total |
| `minutes` | {count} 分鐘 | {count} min |
| `setupLabel` | 站位 | Setup |
| `howLabel` | 做法 | What to do |
| `targetLabel` | 過關 | Goal |
| `harderLabel` | 太簡單的話 | Too easy? |
| `matchmakerLink` | 練完了，安排球聚對戰 | Set up games for your group |
| `entryLink` | 照菜單練：一個人、兩個人、四個人都有 | Practice plans for one, two, or four players |

| id | 欄位 | zh-TW | en |
|---|---|---|---|
| `wall-rally` | name | 對牆連打 | Wall Rally |
| `wall-rally` | focus | 練力道和拍面的控制 | Touch and paddle control |
| `wall-rally` | setup | 離牆約 2 公尺，在牆上 86 公分高的地方貼膠帶當球網。 | Stand about 7 feet from a wall. Put tape on the wall 34 inches up to mark the net. |
| `wall-rally` | how | 把球輕輕打到膠帶上方，等球落地彈一下，再打下一球。 | Hit the ball softly above the tape, let it bounce once, and hit it again. |
| `wall-rally` | target | 連續 20 下。 | 20 hits in a row. |
| `wall-rally` | harder | 不等球落地，直接截擊。 | Volley it instead of letting it bounce. |
| `deep-serve` | name | 發球打深 | Deep Serves |
| `deep-serve` | focus | 練發球的穩定度和深度 | Serve consistency and depth |
| `deep-serve` | setup | 站在底線後，在斜對角發球區的後半放一條毛巾當目標。 | Stand behind the baseline. Lay a towel in the back half of the diagonal service court as a target. |
| `deep-serve` | how | 往斜對角發 10 球，再換另一邊發 10 球。 | Hit 10 serves to the diagonal service court, then 10 from the other side. |
| `deep-serve` | target | 每 10 球有 7 球落在發球區後半。 | 7 out of 10 land in the back half of the service court. |
| `deep-serve` | harder | 把毛巾移到後面的角落，瞄準毛巾發。 | Move the towel to a back corner and aim for it. |
| `solo-drop` | name | 自己拋球放短 | Self-Fed Drops |
| `solo-drop` | focus | 練從後場把球放進廚房 | Dropping the ball into the Kitchen from deep |
| `solo-drop` | setup | 站在底線附近，準備幾顆球。 | Stand near the baseline with a few balls. |
| `solo-drop` | how | 讓球從手上落下，彈起來後輕輕打過網，落在對面的廚房。 | Drop a ball from your hand, let it bounce, and hit it softly over the net into the far Kitchen. |
| `solo-drop` | target | 10 球有 5 球落在廚房。 | 5 out of 10 land in the Kitchen. |
| `solo-drop` | harder | 把球往旁邊拋一點，先移動再打。 | Toss the ball a little to the side so you have to move first. |
| `straight-dink` | name | 直線丁克 | Straight-Ahead Dinks |
| `straight-dink` | focus | 練網前的手感 | Soft touch at the net |
| `straight-dink` | setup | 兩個人面對面，各站在自己的廚房線後。 | Face each other, each just behind your own Kitchen line. |
| `straight-dink` | how | 輕輕把球打進對面的廚房，等球彈一下再打回去。 | Dink the ball into the other Kitchen. Let it bounce once before you hit it back. |
| `straight-dink` | target | 來回連續 20 球。 | 20 dinks in a row between you. |
| `straight-dink` | harder | 改打斜對角。 | Switch to crosscourt. |
| `soft-volley` | name | 輕截擊來回 | Soft Volleys |
| `soft-volley` | focus | 練網前的反應 | Reactions at the net |
| `soft-volley` | setup | 兩個人面對面，各站在廚房線後一步。 | Face each other, each one step behind the Kitchen line. |
| `soft-volley` | how | 不讓球落地，輕輕互打截擊。截擊時不要踩到廚房線，打完也不要往前踏進廚房。 | Volley softly back and forth without letting the ball bounce. Don't touch the Kitchen line as you volley, and don't step into the Kitchen afterward. |
| `soft-volley` | target | 連續 20 下。 | 20 volleys in a row. |
| `soft-volley` | harder | 輪流打對方的正手和反手，再慢慢加快。 | Alternate between your partner's forehand and backhand, then speed up little by little. |
| `third-drop` | name | 第三拍放短 | Third Shot Drops |
| `third-drop` | focus | 練從底線走到網前 | Getting from the baseline to the net |
| `third-drop` | setup | 一個人站在廚房線後餵球，另一個人站在底線。 | One player feeds from behind the Kitchen line. The other stands at the baseline. |
| `third-drop` | how | 餵球的人把球打深，底線的人把球放進對面的廚房。打 10 球後交換。 | The feeder hits deep, and the baseline player drops the ball into the far Kitchen. Switch after 10 balls. |
| `third-drop` | target | 10 球有 6 球落在廚房。 | 6 out of 10 land in the Kitchen. |
| `third-drop` | harder | 放短之後往前走，到廚房線後把這一球打完。 | Move forward after the drop and play out the rally from the Kitchen line. |
| `half-court` | name | 半場單打 | Half-Court Singles |
| `half-court` | focus | 把前面練的用在比賽裡 | Using it all in a game |
| `half-court` | setup | 兩個人站在正對面，只用中線到同一條邊線的半邊場地。 | Stand straight across from each other. Use only the half of the court between the centerline and one sideline. |
| `half-court` | how | 發球打正對面，不打斜對角，其他照單打規則。雙彈跳和廚房規則一樣適用。 | Serve straight ahead instead of crosscourt. Otherwise, play by singles rules, including the two-bounce and Kitchen rules. |
| `half-court` | target | 先得 7 分的人贏，再換另外半邊打一局。 | First to 7 wins. Then play a game on the other half. |
| `half-court` | harder | 規定發球的人第三拍要放短，沒落在對面的廚房就輸這一球。 | The server's third shot must be a drop. If it doesn't land in the far Kitchen, the server loses the rally. |
| `dink-game` | name | 丁克對抗 | Dink Game |
| `dink-game` | focus | 練耐心和落點 | Patience and placement |
| `dink-game` | setup | 四個人都站在自己的廚房線後，兩人一隊。 | Two teams of two, all four players just behind their Kitchen lines. |
| `dink-game` | how | 從丁克開始，只能把球打進對面的廚房。掛網或落在廚房外，就是對方得分。 | Start with a dink. Every shot has to land in the other Kitchen. Hit the net or land outside the Kitchen, and the other team gets the point. |
| `dink-game` | target | 先得 7 分的隊伍贏，打完換搭檔再來一局。 | First team to 7 wins. Then switch partners and play again. |
| `dink-game` | harder | 來回五球之後，可以攻擊打太高的球。 | After five shots, you can attack any ball that pops up. |
| `first-three` | name | 前三拍 | First Three Shots |
| `first-three` | focus | 練發球、接發球和一起上網 | Serving, returning, and moving up together |
| `first-three` | setup | 照雙打的站位站好。 | Line up as you would for doubles. |
| `first-three` | how | 發球打深，接發球也打深，第三拍放短，發球方兩個人一起往前，再把這一球打完。每人發 5 球就換人。 | Serve deep, return deep, and hit a third shot drop. The serving team moves up together and plays out the rally. Change servers after 5 serves. |
| `first-three` | target | 5 球裡有 3 球，發球方兩個人都走到廚房線。 | In 3 out of 5 rallies, both players on the serving team reach the Kitchen line. |
| `first-three` | harder | 開始計分，第三拍沒有放短就輸這一球。 | Keep score. If the third shot isn't a drop, the serving team loses the rally. |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 練習菜單 | practice plan | 功能名稱（標題用 Practice Plans） |
| 半場單打 | half-court singles | 也叫 skinny singles |
| 餵球 | feed | 練習時把球打給對方 |

## 既有測試

清單型測試各加本頁；首頁中文快照只加入口文字。不修改其他斷言。

## Risks

- [Risk] 過關標準不適合每個人 → Mitigation：寫明是建議值，並附加難方式。
- [Risk] 頁面偏長 → Mitigation：頁首依人數跳轉，每組最多四個練習。
