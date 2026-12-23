# Design: add-glossary-page

## Context

- `/rulings` 是同型的頁面：錨點與順序在 `data/`，文字在翻譯檔，伺服器渲染。
- 首頁 `shotTerms` 有 10 個擊球術語，速查表也用同一份。
- 規則用語的定義取自 2027 年版規則書第 2 節；發球、死球與干擾、廚房、繞柱另對照第 7、9、11 節與 13.C。

## Goals

- 在球場邊用手機幾秒內查到一個詞。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：中文頁的英文名稱直接讀英文翻譯檔

中文頁以 `getTranslations({ locale: "en" })` 取同一個 key 的英文名稱，不另存一份，兩語系不會各自演化。

### D2：搜尋元件由伺服器傳入文字

`GlossaryBrowser` 是 client 元件，文字以 props 傳入，不必登記 client namespace，也不會把整份翻譯送到瀏覽器。初始畫面由伺服器輸出，沒有 JavaScript 也看得到全部。

### D3：只搜尋名稱，不搜尋解釋

很多解釋都提到「丁克」「廚房」，搜尋解釋會列出一大串不相干的詞。忽略大小寫、空白與連字號，`speedup`、`speed up`、`speed-up` 結果相同，全形字也視為半形。站上其他頁面的說法（雙彈跳、讓球、回合）寫進名稱的括號，不另做別名。

注音、拼音組字中不篩選，選好字才查，否則每打一個字清單就清空一次，讀屏也會先念「找不到」。

搜尋中若以上一頁或改網址切換錨點，不符合的詞不在畫面上，不會捲動；清空搜尋就恢復。情況少見，不另處理。

### D4：沒有通行中文的詞

Erne、Bert、Pickled、Nasty Nelson 沒有固定中文，中文名稱寫意思，英文並列在旁；頁首說明各球場說法可能不同。

### D5：計分制名稱用「發球得分制／落地得分制」

與速查表、計分板一致。指南的「邊際計分制／拉力計分法」是否統一，另由使用者決定。

## 文案

以下 key 都在 `glossary` 下。

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球術語表：中英對照與白話解釋 \| 匹克球指南 | Pickleball Glossary: Terms in Plain English \| Pickleball Guide |
| `metaDescription` | 丁克、第三拍放短、Erne、疊位、side out 是什麼？匹克球常用術語中英對照，每個詞一兩句話講完，可以直接搜尋。 | What do dink, Erne, stacking, side out, and pickled mean? Common pickleball terms explained in a sentence or two, with search. |
| `entryLink` | 查更多術語：匹克球術語表 | Look up more terms in the glossary |
| `heading` | 匹克球術語表 | Pickleball glossary |
| `intro` | 聽不懂球友在說什麼，就來這裡查。規則用語依 USA Pickleball 2027 年版規則書，俗語的中文說法各球場可能不同。 | Look up what other players are talking about. Rule definitions follow the 2027 USA Pickleball rulebook. Slang can vary from court to court. |
| `searchLabel` | 搜尋術語（中文或英文） | Search terms |
| `resultLabel` | 符合的詞： | Matching terms:  |
| `noResult` | 找不到這個詞，換個說法試試。 | No match. Try another word. |
| `jumpLabel` | 選擇分類 | Choose a category |
| `shotsTitle` | 擊球 | Shots |
| `servingTitle` | 發球與雙打配合 | Serving and doubles play |
| `courtTitle` | 場地與規則 | Court and rules |
| `scoringTitle` | 計分與球友用語 | Scoring and slang |
| `quizLink` | 懂了就來測驗 | Test yourself with the quiz |

### 術語（`<key>.name`、`<key>.text`）

| 錨點 | 中文 | English | 中文解釋 | English text |
|---|---|---|---|---|
| `dink` | 短吊球（丁克） | Dink | 在廚房線附近輕輕打過網、落進對方廚房的球，讓對方不容易進攻。 | A soft shot hit near the Kitchen (Non-Volley Zone) line that lands in the opponent's Kitchen and is hard to attack. |
| `drop-shot` | 放短球 | Drop shot | 從後場打出、落進對方廚房的軟球，用來爭取時間上網。 | A soft shot from deep in the court that lands in the opponent's Kitchen and buys you time to move up. |
| `third-shot-drop` | 第三拍放短 | Third shot drop | 發球方在第三拍打的放短球。前兩拍依序是發球和回發球。 | A drop shot hit by the serving side on the third shot, after the serve and the return. |
| `drive` | 平擊球 | Drive | 又快又平的進攻球，多半在球落地後從後場打出。 | A fast, flat, attacking shot, usually hit off the bounce from deep in the court. |
| `lob` | 高吊球 | Lob | 越過對方頭頂、落在後場的高球，逼對方往後跑。 | A high shot over the opponents that lands deep and sends them running back. |
| `smash` | 扣殺（殺球） | Smash (overhead) | 對方回球過高時，從頭頂上方往下重擊。 | A hard downward hit from above your head when the opponent's ball comes back high. |
| `volley` | 截擊 | Volley | 球還沒落地就打。站在廚房裡或踩到廚房線時不能截擊。 | Hitting the ball before it bounces. Not allowed while you are in the Kitchen or touching its line. |
| `half-volley` | 半截擊 | Half volley | 球剛彈起就馬上打。球已經落地，所以在廚房裡也可以打。 | Hitting the ball right after it bounces. Because it has bounced, you can do this in the Kitchen. |
| `groundstroke` | 地面擊球 | Groundstroke | 球落地後才打，正手、反手都算。 | Any shot hit after the bounce, forehand or backhand. |
| `block` | 擋球 | Block | 拍面擋在來球前面、幾乎不揮拍，把對方的重球卸掉力道擋回去。 | Holding the paddle in front of a hard shot with almost no swing, so the ball comes off it softly. |
| `reset` | 化解 | Reset | 被猛攻時，把球軟軟地打回對方廚房，讓這一球回到均勢。 | A soft shot into the opponent's Kitchen while under attack, to bring the rally back to neutral. |
| `speed-up` | 突然加速 | Speed-up | 丁克對打時突然打出快球，讓對方來不及反應。 | A sudden fast shot during a dinking exchange, meant to catch the opponent off guard. |
| `topspin` | 上旋 | Topspin | 球往前旋轉，下墜比較快，落地後往前衝。 | Forward spin that makes the ball dip faster and jump forward after the bounce. |
| `backspin` | 下旋（切球） | Backspin (slice) | 球往後旋轉，飛得比較飄，落地後彈得低。 | Backward spin that makes the ball float and stay low after the bounce. |
| `around-the-post` | 繞柱球 | Around the post (ATP) | 球從網柱外側繞過去、落在對方場內。不必高過球網，是合法的。 | A shot that travels outside the net post and lands in the opponent's court. It is legal, and it does not have to clear the height of the net. |
| `erne` | 場外截擊 | Erne | 跑到或跳到廚房旁邊的場外，在很靠近網的地方截擊。途中踩過廚房的話，雙腳要先踩到廚房外的地面才能打；打完也不能因為慣性踩進廚房。 | A volley hit close to the net from outside the sideline, next to the Kitchen. If you step in the Kitchen on the way, both feet must touch the ground outside it before you hit, and your momentum can't carry you in afterward. |
| `bert` | 跨區場外截擊 | Bert | 跑到隊友那一側打的場外截擊。 | An Erne hit on your partner's side of the court. |
| `volley-serve` | 凌空發球 | Volley serve | 放開球後，球還沒落地就打出去的發球。球拍要由下往上揮，擊球時球不能高於腰部，拍頭不能高於手腕。 | A serve hit out of the air after you release the ball. Swing upward, with the ball no higher than your waist and the paddle head no higher than your wrist. |
| `drop-serve` | 落地發球 | Drop serve | 讓球自然落下，彈起後才打的發球。不能把球往下丟或往上拋。 | A serve hit after you let the ball drop and bounce. You may not throw it down or toss it up. |
| `return` | 回發球 | Return of serve | 接發球員把發球打回去的那一拍。必須等球落地才能打。 | The shot that sends the serve back. The receiver must let the ball bounce first. |
| `two-bounce-rule` | 兩跳規則（雙彈跳規則） | Two-Bounce Rule | 發球和回發球都要先落地才能打，第四拍起才可以截擊。 | The serve and the return must each bounce before being hit. Volleys are allowed from then on. |
| `server-number` | 發球員編號 | Server number | 發球得分制雙打報分的第三個數字，表示現在是隊上第一位還是第二位發球員。落地得分制不報這個數字。 | The third number in a doubles score call with side-out scoring. It tells you whether the first or second server is serving. Rally scoring doesn't use it. |
| `zero-zero-two` | 零零二開局（0-0-2） | Zero-zero-two start (0-0-2) | 發球得分制的雙打，每局第一次報分是 0-0-2：先發球的隊伍只有一位能發球，輸球就換邊發球。 | With side-out scoring, each doubles game opens at 0-0-2. The team that serves first gets only one server before a side out. |
| `side-out` | 換邊發球 | Side out | 發球方失去發球權，換對方發球。雙打通常要兩位發球員都輸球才會換邊。 | The serve goes to the other side. In doubles, this usually takes both servers losing a rally. |
| `stacking` | 疊位 | Stacking | 雙打隊友先站在同一側，發球或回發球後再移到各自擅長的一邊。 | Partners line up on the same side, then move to the sides they prefer after the serve or return. |
| `poach` | 搶打 | Poach | 雙打時跨到隊友那一側，把原本該由隊友打的球搶下來打。接發球不能搶。 | Crossing to your partner's side to take a ball that was theirs to hit. You can't do this on the return of serve. |
| `switch` | 換位 | Switch | 雙打隊友喊聲後左右對調，常用在一人去救高吊球時。 | Partners trade sides on a call, often when one of them chases a lob. |
| `shake-and-bake` | 一抽一撲 | Shake and bake | 第三拍由一人打平擊球，隊友同時衝上網，把回得太高的球打死。 | One partner drives the third shot while the other rushes the net to put away a high reply. |
| `kitchen` | 廚房（非截擊區） | Kitchen (Non-Volley Zone, NVZ) | 球網兩側各 2.13 公尺深的區域，含邊界的線。可以進去，但不能在裡面截擊。 | The area extending 7 ft (2.13 m) from the net on each side, including its lines. You may step in, but you may not volley there. |
| `transition-zone` | 過渡區 | Transition zone | 底線和廚房線之間的區域。球容易落在腳邊，盡量不要停留。 | The area between the baseline and the Kitchen line. Balls land at your feet here, so try not to stay. |
| `service-court` | 發球區 | Service court | 廚房線後方，由中線分成左右兩塊的區域。發球要落在斜對角那一塊。 | One of the two boxes behind the Kitchen line, split by the centerline. A serve must land in the one diagonally across. |
| `fault` | 犯規 | Fault | 違反規則，這一球立刻結束並由對方贏得。 | A rule violation that ends the rally and gives it to the other side. |
| `foot-fault` | 腳步犯規 | Foot fault | 發球擊球時，腳踩到底線、場內，或邊線與中線延長線以外；或兩腳都沒踩在地上。 | While hitting a serve, touching the baseline, the court, or the ground outside the extended sideline or centerline, or having both feet off the ground. |
| `momentum` | 動量規則 | Momentum rule | 截擊後因為慣性踩進廚房，也算犯規，就算球已經結束也一樣。 | Being carried into the Kitchen after a volley is a fault, even if the rally is already over. |
| `let` | 擦網發球（讓球） | Let serve | 發球擦到球網後，仍落在正確的發球區。現在不用重發，繼續打。 | A serve that clips the net and still lands in the correct service court. It is no longer replayed; play on. |
| `dead-ball` | 死球 | Dead ball | 這一球已經結束，之後的動作通常不影響結果。截擊後踩進廚房是例外。 | A ball that is no longer in play. What happens next usually doesn't matter, except stepping into the Kitchen after a volley. |
| `hinder` | 干擾 | Hinder | 別場的球滾進來這類、不是球員造成又影響打球的事。球還在進行時喊停，就重打；打完才喊不算。球員故意讓對手分心是另一回事，那是犯規。 | Something not caused by a player that affects play, such as a ball from another court. Call it while the ball is live and the rally is replayed; once the rally is over, it's too late. Distracting an opponent is different: that's a fault. |
| `replay` | 重打 | Replay | 這一球不算，由同一人重新發球，比分不變。 | The rally doesn't count. The same player serves again and the score stays the same. |
| `rally` | 來回球（回合） | Rally | 從發球打出去到這一球結束，中間的連續對打。 | Continuous play from the serve until the ball is dead. |
| `side-out-scoring` | 發球得分制 | Side-out scoring | 只有發球方贏球才得分，也叫傳統計分。 | Only the serving side can score. Also called traditional scoring. |
| `rally-scoring` | 落地得分制 | Rally scoring | 每一球都有人得分，不管是誰發球。 | Every rally earns a point, no matter who served. |
| `pickled` | 被剃光頭 | Pickled | 整局一分都沒拿到，例如 0 比 11。 | Losing a game without scoring a point, such as 0-11. |
| `banger` | 重砲型球員 | Banger | 幾乎每球都用力打，很少打丁克的人。 | A player who hits almost everything hard and rarely dinks. |
| `nasty-nelson` | 故意發球打人 | Nasty Nelson | 故意把球發到接發球員的隊友身上。球落地前打到人，就算發球方贏得這一球，但很多人覺得不禮貌。 | Serving at the receiver's partner on purpose. If the ball hits them before it bounces, the serving side wins the rally, but many players find it rude. |
| `dupr` | DUPR 評分 | DUPR | 依實際比賽結果計算的球員評分，範圍是 2.000 到 8.000。 | A player rating from 2.000 to 8.000, calculated from actual match results. |
| `open-play` | 臨打 | Open play | 不用先找好隊友，到場就能加入，通常打完一局換人。 | Drop-in play with no fixed partner. Players usually rotate after each game. |
| `paddle-queue` | 排拍 | Paddle queue | 把球拍依到場順序排好，輪到自己的球拍就上場。 | Lining up paddles in order of arrival. You play when yours reaches the front. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 半截擊 | half volley |
| 擋球 | block |
| 化解 | reset |
| 突然加速 | speed-up |
| 繞柱球 | around the post (ATP) |
| 場外截擊 | Erne |
| 疊位 | stacking |
| 搶打 | poach |
| 換位 | switch |
| 過渡區 | transition zone |
| 腳步犯規 | foot fault |
| 死球 | dead ball |
| 干擾 | hinder |
| 重打 | replay |
| 被剃光頭 | pickled |
| 重砲型球員 | banger |
| 臨打 | open play |
| 排拍 | paddle queue |
| 跨區場外截擊 | Bert |
| 一抽一撲 | shake and bake |
| 故意發球打人 | Nasty Nelson |
| 零零二開局 | zero-zero-two start |
| 回發球 | return of serve |
| 術語表 | glossary |

`let serve` 既有條目為「讓球」、`rally` 既有為「回合」：本頁名稱寫成「擦網發球（讓球）」「來回球（回合）」，兩種說法並列，不改既有條目。

## 既有測試

- 首頁中文快照因入口更新，差異只限入口文字。
- `canonical`、`layout.metadata`、`sitemap` 的清單各加一筆。

### 審查處置（2026-12-24）

critical 0、warning 8、suggestion 9，除下列一項外全部處理：

- Erne、凌空發球、腳步犯規、干擾補齊規則條件；搶打註明不含接發球；0-0-2 與發球員編號註明只用於發球得分制。
- 搜尋支援注音組字與全形字，名稱並列站上其他說法；目標詞改用外框標示；中英名稱之間補空白。
- E2E 加上停用 JavaScript 與首頁入口高度；新術語補列。
- 不處理：搜尋中切換錨點（見 D3）。

## Risks

- [Risk] 台灣球友的實際說法不同 → Mitigation：英文並列，頁首說明；上線前請使用者過目。
- [Risk] 規則書改版 → Mitigation：頁面寫明版次，`CLAUDE.md` 的換版說明加上本頁。
