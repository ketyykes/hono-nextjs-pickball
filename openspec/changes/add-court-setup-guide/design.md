# Design: add-court-setup-guide

## Context

- 匹克球尺寸取自 2027 年版規則書：場地 20 × 44 英尺（3.A.1）、量到底線、邊線與廚房線的外緣（3.A.2）、廚房線離網 7 英尺（3.A.4.c）、線寬 2 英寸且顏色對比明顯（3.A.4.e）、最小空間 30 × 60 英尺與比賽建議 34 × 64 英尺（3.A.3）、網高 36 與 34 英寸（3.B.6、3.B.7）。
- 羽球尺寸：雙打場 13.40 × 6.10 公尺、前發球線離網 1.98 公尺、雙打後發球線離底線 0.76 公尺、單打寬 5.18 公尺、網柱處網高 1.55 公尺。已讀過 BWF Laws of Badminton（Statutes 4.1，V2.0，2023-05-29）Law 1.1、1.4、1.5、1.10 與 Diagram A：半場 40＋720＋40＋3880＋40＋1980＝6700 mm，1.98 公尺量到前發球線靠網的一緣。沒有核對更新的版本。
- 羽球場長度與匹克球場差約 1 公分，由四捨五入造成，不影響打球。
- 首頁已有球場俯視圖與尺寸；`/drills` 是同型的靜態內容頁。

## Goals

- 在球館用手機照著做就能貼好。
- 尺寸正確，而且改版時容易核對。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：先寫羽球場，再寫空地

台灣室內多在羽球場打，兩條膠帶就能完成，所以放第一段。

### D2：廚房線的膠帶貼在記號靠網的一側

規則書量到廚房線的外緣，外緣是離網較遠的那一邊。膠帶往網的方向貼，廚房含線共 2.13 公尺。羽球場也從底線量 4.57 公尺，因為收掉羽球網之後地上沒有網的位置可以量。

### D3：直角用對角線確認

長 13.41、寬 6.10 公尺的長方形，對角線為 14.73 公尺。兩條捲尺交會可以直接找到角，不需要直角工具。

### D4：示意圖只畫半場，依公尺數換算座標

半場比例接近正方形；距離標籤放在場內，不佔左右空間，320 寬時字約 13px。線條位置由 `data/court-setup.ts` 的公尺數算出。要貼的線加粗，沿用的線為實線，不算的線為虛線，圖例用同樣的線條，不靠顏色分辨。

### D5：文案直接寫數字，以測試核對換算

數字寫在翻譯檔，讀起來自然；測試由英尺與羽球尺寸重新計算，依出現順序比對公制與英制。

### D6：不推薦膠帶品牌

膠帶會不會留殘膠與地板材質有關，頁面只提醒先問場館、先試貼，而且放在第一步。

## 文案

以下 key 都在 `courtSetup` 下。

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 羽球場改匹克球場：貼線步驟與尺寸 | 匹克球指南 | Badminton to Pickleball Court: Lines and Measurements | Pickleball Guide |
| `metaDescription` | 羽球場多貼兩條線、換上匹克球網就能打。附步驟、示意圖、膠帶長度與球網高度，也教你在空地從頭貼一個標準場地 | Add two lines and a pickleball net to a badminton court and you can play. Steps, a diagram, tape lengths, and net heights, plus how to lay out a full court from scratch |
| `entryLink` | 用羽球場貼出匹克球場：步驟與尺寸 | Set up a pickleball court on a badminton court: steps and measurements |
| `heading` | 怎麼貼出一個匹克球場 | How to set up a pickleball court |
| `intro` | 羽球雙打場和匹克球場一樣大，多貼兩條廚房線、換上匹克球網就能打。空地也可以從頭貼。 | A doubles badminton court is the same size as a pickleball court. Add two Kitchen lines and a pickleball net, and you can play. You can also lay out a court from scratch. |
| `source` | 匹克球尺寸依 USA Pickleball 2027 年版規則書，由英尺換算成公尺；羽球尺寸依 BWF 羽球規則。 | Pickleball measurements follow the 2027 USA Pickleball rulebook, converted from feet. Badminton measurements follow the BWF Laws of Badminton. |
| `jumpLabel` | 選擇場地 | Choose your surface |
| `badmintonTitle` | 用羽球場改 | On a badminton court |
| `badmintonTape` | 膠帶約 12.2 公尺 | About 40 ft (12.2 m) of tape |
| `blankTitle` | 在空地從頭貼 | From scratch |
| `blankTape` | 膠帶約 60.4 公尺 | About 198 ft (60.4 m) of tape |
| `finishTitle` | 球網、空間與收拾 | Net, space, and cleanup |
| `ask.name` | 先問場館 | Ask the venue first |
| `ask.text` | 確認可以貼膠帶，也可以移開羽球網和網柱。先在角落貼一小段試撕，看會不會留下殘膠。帶捲尺、膠帶和匹克球網。 | Check that you may put down tape and move the badminton net and posts. Test a small piece of tape in a corner to see if it leaves residue. Bring a tape measure, tape, and a pickleball net. |
| `outline.name` | 沿用最外圈的線 | Use the outermost lines |
| `outline.text` | 羽球場最外圈的長方形，就是匹克球的底線和邊線，不用另外貼。 | The outer rectangle of the badminton court is your baselines and sidelines. No tape needed. |
| `kitchenLines.name` | 貼兩條廚房線 | Tape two Kitchen lines |
| `kitchenLines.text` | 沿左右兩條邊線，從底線外緣往球網量 4.57 公尺做記號。把膠帶拉直，貼在記號靠球網的一側，另一邊半場也一樣。這條線離網 2.13 公尺。羽球的前發球線離網只有 1.98 公尺，不能當廚房線。 | Along both sidelines, measure 15 ft (4.57 m) from the outside edge of the baseline toward the net and make a mark. Tape straight across on the net side of the marks, then do the same on the other half. This line is 7 ft (2.13 m) from the net. The badminton short service line is only 6 ft 6 in (1.98 m) from the net, so it can't be your Kitchen line. |
| `centerLine.name` | 沿用中線 | Use the centerline |
| `centerLine.text` | 羽球場的中線可以直接用，從廚房線算到底線。伸進廚房的那一小段不算。 | The badminton centerline works as is, from the Kitchen line to the baseline. Ignore the short piece inside the Kitchen. |
| `ignoreLines.name` | 說好哪些線不算 | Agree on which lines to ignore |
| `ignoreLines.text` | 羽球的前發球線、單打邊線和雙打後發球線都不算。開打前先跟大家說清楚。 | Ignore the short service lines, the singles sidelines, and the doubles long service lines. Tell everyone before you start. |
| `baseline.name` | 量出第一條底線 | Measure the first baseline |
| `baseline.text` | 先確認空地至少有 9.14 × 18.29 公尺，並準備兩條 15 公尺以上的捲尺。拉一條 6.10 公尺的直線當底線，兩端做記號，稱為 A 和 B。 | Make sure you have at least 30 × 60 ft (9.14 × 18.29 m) of open space and two tape measures that reach 50 ft (15 m) or more. Stretch a straight line 20 ft (6.10 m) long for the baseline. Mark the ends A and B. |
| `corners.name` | 找出另外兩個角 | Find the other two corners |
| `corners.text` | 一條捲尺從 A 拉 13.41 公尺，另一條從 B 拉 14.73 公尺，兩條交會的點就是 A 正對面的角。兩邊對調再做一次，找出 B 正對面的角。 | Pull one tape measure 44 ft (13.41 m) from A and another 48 ft 4 in (14.73 m) from B. Where they meet is the corner straight across from A. Swap ends and repeat to find the corner across from B. |
| `square.name` | 檢查有沒有歪 | Check that it is square |
| `square.text` | 兩個新角之間應該是 6.10 公尺，兩條對角線也應該一樣長。差 2 公分以內就可以（本站建議值），超過就重新量一次。 | The two new corners should be 20 ft (6.10 m) apart, and the two diagonals should match. Within about 1 in (2 cm) is close enough (our suggestion). If you are off by more, measure again. |
| `marks.name` | 標出廚房線、球網和中線 | Mark the Kitchen lines, net, and centerline |
| `marks.text` | 沿兩條邊線，從底線往球網量：4.57 公尺是廚房線，6.71 公尺是球網。再到底線和廚房線上，各找出離左右邊線都是 3.05 公尺的點，兩點連起來就是中線。另一邊半場也一樣。 | Along both sidelines, measure from the baseline toward the net: 15 ft (4.57 m) is the Kitchen line and 22 ft (6.71 m) is the net. Then find the point 10 ft (3.05 m) from both sidelines on the baseline and on the Kitchen line. The centerline connects those two points. Do the same on the other half. |
| `tapeDown.name` | 貼上膠帶 | Put down the tape |
| `tapeDown.text` | 用寬約 5 公分、顏色和地板差很多的膠帶。尺寸都量到線的外緣，所以底線和邊線貼在記號內側，廚房線貼在記號靠球網的一側。中線以記號為中心，貼到廚房線為止。 | Use tape about 2 in (5 cm) wide in a color that stands out from the floor. Measurements go to the outside edge of the lines, so lay the baselines and sidelines just inside your marks and the Kitchen lines on the net side of theirs. Center the centerline on its marks and stop at the Kitchen line. |
| `netHeight.name` | 球網高度 | Net height |
| `netHeight.text` | 球網架在兩條底線的正中間。邊線上方要 91.4 公分，正中央要 86.4 公分，架好後用捲尺量。羽球網在邊線上方高 1.55 公尺，不能直接拿來打。 | Set the net halfway between the baselines. It should be 36 in (91.4 cm) high at the sidelines and 34 in (86.4 cm) at the center. Check with a tape measure once it is up. A badminton net is 5 ft 1 in (1.55 m) high at the sidelines, so you can't use it as is. |
| `space.name` | 四周空間 | Space around the court |
| `space.text` | 連同四周，至少要有 9.14 × 18.29 公尺，也就是兩側各留約 1.5 公尺，底線後各留約 2.4 公尺。比賽建議 10.36 × 19.51 公尺。 | Allow at least 30 × 60 ft (9.14 × 18.29 m) in total: about 5 ft (1.5 m) on each side and 8 ft (2.4 m) behind each baseline. For tournaments, 34 × 64 ft (10.36 × 19.51 m) is recommended. |
| `cleanUp.name` | 打完就撕掉 | Take the tape up afterward |
| `cleanUp.text` | 膠帶可能留下殘膠，打完當天就撕掉。 | Tape can leave residue, so remove it the same day. |
| `diagramLabel` | 半場示意圖：廚房線離網 2.13 公尺，比離網 1.98 公尺的羽球前發球線更靠近底線 | Half-court diagram: the Kitchen line is 7 ft (2.13 m) from the net, closer to the baseline than the badminton short service line at 6 ft 6 in (1.98 m) |
| `diagramCaption` | 半場示意圖，數字是離網的距離。另一邊相同。 | Half of the court, with distances from the net. The other half is the same. |
| `diagramNet` | 球網 | Net |
| `diagramKitchenDistance` | 2.13 公尺 | 7 ft (2.13 m) |
| `diagramServiceDistance` | 1.98 公尺 | 6 ft 6 in (1.98 m) |
| `diagramLegend` | 圖例 | Legend |
| `diagramTape` | 要貼的廚房線 | Kitchen line to tape |
| `diagramReuse` | 沿用的羽球線 | Badminton lines to use |
| `diagramIgnore` | 不算的羽球線 | Badminton lines to ignore |
| `matchmakerLink` | 場地好了，安排誰跟誰打 | Court ready? Set up your matches |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 前發球線（羽球） | short service line |
| 雙打後發球線（羽球） | doubles long service line |
| 單打邊線（羽球） | singles sideline |

## 既有測試

- 首頁中文快照因入口更新，差異只限入口文字。
- `canonical`、`layout.metadata`、`sitemap` 的清單各加一筆。

## Risks

- [Risk] 場館不允許貼膠帶 → Mitigation：第一步就是先問場館。
- [Risk] 規則書改版後尺寸不同 → Mitigation：頁面寫明版次，`CLAUDE.md` 的換版說明加上本頁。

### 審查處置

獨立審查（opus）0 critical、8 warning、6 suggestion，全部處理：

- 廚房線改從底線量；網柱也要移開；試貼移到第一步；空地段先寫所需空間與兩條長捲尺。
- 中線的說明改為「離左右邊線都是 3.05 公尺的點」，並寫明膠帶以記號為中心。
- 檢查直角加上 2 公分的容許誤差，註明是本站建議值。四捨五入後照做，兩角距離算出來是 6.09 公尺，在容許範圍內。
- 英文統一為 centerline，且一律先英制後公制；示意圖加上單位、字放大、圖例有自己的名稱。
- 測試補上英制、羽球數字、出現順序，以及示意圖其他線條的位置。
- 羽球尺寸改以 BWF 原文核對；新術語排入合併時的工作。
