# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 球場示意圖的左右發球區

首頁球場示意圖（`nextjs-pickball/components/guide/CourtDiagram.tsx`）的發球區標籤 SHALL 以該半場球員面向球網的方向區分左右，與 2026 USA Pickleball 規則書圖 3-1 一致：下半場的右發球區在中線右側、左發球區在中線左側；上半場相反。同名的兩個發球區因此 SHALL 互為對角（7.E：發球須落在對角的發球區）。

#### Scenario: 下半場的右發球區在中線右側

- **WHEN** 渲染 `CourtDiagram`，取球網以下的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線右側，「左發球區」在中線左側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「下半場的右發球區在中線右側、左發球區在左側」

#### Scenario: 上半場的左右與下半場相反

- **WHEN** 渲染 `CourtDiagram`，取球網以上的兩個發球區標籤
- **THEN** 「右發球區」的水平位置在中線左側，「左發球區」在中線右側
- **驗收**：`nextjs-pickball/components/guide/CourtDiagram.test.tsx`，it 名稱「上半場面向球網時左右相反，同名發球區互為對角」

## MODIFIED Requirements

### Requirement: 指南的規則敘述與 2026 USA Pickleball 規則書一致

首頁指南（`guide` namespace 與 `data/guide/brands{,.en}.ts`）下列內容 SHALL 中英同步，規則敘述與 2026 USA Pickleball Official Rulebook 一致、器材與品牌敘述與規則書及品牌官方資料一致，且 SHALL NOT 再出現已勘誤說法：`starter.tip`（室內球孔洞較大）、JOOLA `origin`（美國，源自德國桌球品牌）、`scoring.p1`（接球方贏得回合不得分）、`scoring.tip`（拉力計分含決勝分皆由回合勝方得分、報兩個數字、雙打換邊前僅一位發球員，屬暫行規則）、`serve.p1`（下手與三項限制只適用凌空發球）、`serve.p2`（擊球瞬間判定、至少一腳著地）、`serve.p3`（每局開始、發球員與隊友互換）、`serve.tip`（落地發球彈跳次數不限）、`kitchen.p2`（動量犯規以動量結束為限）、`fouls.p1`（第四拍起才可截擊）、`fouls.p2`（發球員失去發球權）。勘誤 SHALL NOT 改變 key 集合與 rich text 標籤。

#### Scenario: 器材與品牌敘述正確

- **WHEN** 讀取兩語系的 `guide.starter.tip`、`guide.twMarket.tip`，以及 `brands`、`brandsEn` 中 JOOLA 的 `origin`
- **THEN** `starter.tip` 寫室內球孔洞較大、室外球孔洞較小且較多（英文含 `indoor balls have larger holes` 與 `outdoor balls have smaller, more numerous holes`），不再出現相反的舊說法；JOOLA 的 `origin` 分別為美國國旗加「美國（源自德國桌球品牌）」與美國國旗加 `USA (originally a German table tennis brand)`；`twMarket.tip` 仍稱 JOOLA 為美國品牌
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「starter.tip 室內球孔洞較大、室外球孔洞較小」「JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌」

#### Scenario: 計分敘述正確

- **WHEN** 讀取兩語系的 `guide.scoring.p1` 與 `guide.scoring.tip`
- **THEN** `scoring.p1` 寫明接球方贏得回合不得分，並區分單打、雙打第一發球員與第二發球員的結果，且以「發球員」失去發球權為主詞，不再出現「只是拿回發球權」與 `wins back the serve`；`scoring.tip` 寫明決勝分同樣由回合勝方取得、屬暫行規則（`provisional`）且錦標賽由主辦單位決定是否採用，並寫明報分只報兩個數字、雙打每次換邊前只有一位發球員（英文 `called as two numbers`、`only one player serves before each side out`），不再出現「決勝分仍須由發球方取得」「僅限部分錦標賽」與 `must still be won by the serving side`、`only in some tournaments`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定」「scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則」「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」

#### Scenario: 發球敘述正確

- **WHEN** 讀取兩語系的 `guide.serve.p1`、`serve.p2`、`serve.p3`、`serve.tip`
- **THEN** `serve.p1` 以「不像網球有第二發」說明只有一次發球機會（不再出現「沒有「第二發」」與 `there is no second serve`），把下手方式限定為凌空發球的要求，三項限制為球拍呈明顯向上弧線、球不得高於腰部、拍頭最高點不得高於手腕關節最高處，不再出現「匹克球的發球必須以」「手臂揮動」「擊球點必須低於腰部」與 `Every pickleball serve must be hit`、`the arm must swing`、`contact must be below the waist`；`serve.p2` 以擊球瞬間判定並要求至少一腳著地，不再出現「踏出邊線及中線的延長線外」與 `When serving, at least one foot must be behind the baseline`；`serve.p3` 中文為「每局開始時」「發球員與隊友互換」，不再出現「每場比賽開始時」「雙方互換」；`serve.tip` 寫明彈跳次數不限，不再出現「彈跳一次」與 `bounce once`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「serve.p1 下手方式與三項限制只適用凌空發球」「serve.p2 發球站位只在擊球瞬間判定且至少一腳著地」「serve.p3 每局開始且由發球員與隊友互換位置」「serve.tip 落地發球彈跳次數不限」

#### Scenario: 動量規則敘述正確

- **WHEN** 讀取兩語系的 `guide.kitchen.p2`
- **THEN** 內容寫明動量犯規以截擊產生的動量結束為限，並說明動量未結束是尚未恢復平衡與控制、且仍朝廚房移動（英文 `before you regain your balance and control or stop moving toward the Kitchen`），不再出現「甚至比賽已結束」「沒有時間限制」與 `the game is over`、`there is no time limit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「kitchen.p2 動量犯規以動量結束為限」

#### Scenario: 雙彈跳後可截擊的時機正確

- **WHEN** 讀取兩語系的 `guide.fouls.p1`
- **THEN** 中文寫明前兩拍回球是「接球方回發球、發球方打第三拍」，且「從第四拍開始」才可以選擇截擊，不再出現「從第三拍開始」；英文維持 `the first two shots of every rally (the serve and the return) must bounce before they are hit`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p1 發球與回發球落地後，從第四拍起才可以截擊」

#### Scenario: 犯規後果敘述正確

- **WHEN** 讀取兩語系的 `guide.fouls.p2`
- **THEN** 發球方犯規時以「發球員」失去發球權為主詞，並區分單打或雙打第二發球員換邊、雙打第一發球員換隊友（英文 `the server loses the serve`、`the serve passes to their partner`），與 `scoring.p1` 用語一致；接球方犯規則發球方得一分；不再出現「發球方犯規則失去發球權」「換下一位發球員」與 `it loses the serve`、`the serve passes to the next server`
- **驗收**：`nextjs-pickball/messages/guide-rules.test.ts`，it 名稱「fouls.p2 發球方犯規時由發球員失去發球權」
