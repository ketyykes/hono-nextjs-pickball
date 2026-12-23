# Design: expand-quiz-question-bank

## Context

- `getDailyQuestions` 每 `floor(題數 / 5)` 天為一輪，題數改變會換掉每天的題目。每日挑戰只在本機的 `pre-develop`，尚未上線。
- 單選題的正解一律放在第一個選項，由 `useQuiz` 與每日挑戰洗牌。
- 爭議頁 `/rulings` 已逐條對照過 2026 與 2027 年版規則書；指南的犯規段落有前往該頁的入口。

## Goals

- 題目考「這時候該怎麼判」，而不是背數字。
- 一路按「正確」不再能拿高分。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：40 題

5 的倍數，每日挑戰一輪剛好 8 天、沒有剩餘題目。不為了湊數加入冷門規則。

**Alternatives considered**：一次加到 50 題以上——每題都要逐條對照兩版規則書並寫中英文，品質會下降；可日後再加。

### D2：新題只收兩版規則書答案相同的情境

以程式取出 2026 與 2027 年版的條文逐條比對。差異只在用詞或條號（例如 2027 把界外判定的條文往後移一號、把「截擊時碰到廚房」的物品範圍寫得更清楚），答案都相同。條號以 2027 年版為準，寫在中文題庫的註解，供日後改版時查核。

### D3：是非題以「錯誤」為主

新增 7 題是非題中 6 題答案為「錯誤」，合計 10 題正確、8 題錯誤。以測試守住「正確」佔四成到六成。

### D4：看規則的去處

`guideAnchor` 沿用指南段落：廚房題到「廚房」、發球與站位題到「發球」（`serve-09` 考的是球打到人，到「犯規」）；界內外與來回中的情境到「犯規」，那一段有「有爭議？看這球怎麼判」的入口。

### D5：題目附加在最後

既有 25 題的順序、`id` 與內容都不動，新題依情境分組接在後面。

## 新增題目

正解在單選題為第一個選項。解說與其他選項見題庫檔。

| id | 2027 條號 | 題目 | 正解 | English | Answer |
|---|---|---|---|---|---|
| `kitchen-01` | 11.A.2 | 你在廚房（非截擊區）外截擊，球在對方場內彈了兩次之後，你才被衝力帶進廚房。這樣合法。 | 錯誤 | You volley from outside the Kitchen, the ball bounces twice on the other side, and only then does your momentum carry you into the Kitchen. This is legal. | False |
| `kitchen-02` | 11.A.3 | 你剛踩進廚房（非截擊區）打了一顆落地球，接著想截擊。你要先做到什麼？ | 雙腳都踩到廚房外的地面 | You just stepped into the Kitchen to hit a ball off the bounce, and now you want to volley. What must you do first? | Get both feet on the ground outside the Kitchen |
| `kitchen-03` | 3.A.4.c、11.A | 球過網後，你站在廚房（非截擊區）外，把球拍伸到廚房上方截擊。從頭到尾都沒有碰到廚房，這樣合法。 | 正確 | After the ball crosses the net, you stand outside the Kitchen and reach over it to volley. Nothing touches the Kitchen at any point. This is legal. | True |
| `kitchen-04` | 10.J、11.A.1 | 你在廚房（非截擊區）外截擊，帽子因為這個動作掉進廚房。結果是？ | 你犯規 | You volley from outside the Kitchen, and the motion makes your hat fall into the Kitchen. What happens? | It is a fault on you |
| `serve-06` | 7.C.3、7.D | 用落地發球（Drop Serve）時，下列哪一種做法是犯規？ | 把球用力往地上丟 | Which of these is a fault on a drop serve? | Throwing the ball down at the ground |
| `serve-07` | 5.A.1 | 單打時你的分數是 7 分，輪到你發球。你要從哪一邊發？ | 左側 | In singles, your score is 7 and it is your serve. Which side do you serve from? | The left side |
| `serve-08` | 4.A、5.B.3、5.B.5 | 傳統計分制（只有發球方能得分）的雙打中，接球方贏了這一球，兩位隊友就要互換左右位置。 | 錯誤 | In doubles with traditional (side-out) scoring, when the receiving side wins a rally, those two partners switch left and right sides. | False |
| `serve-09` | 7.E.5 | 雙打時，對方發的球還沒落地，就打到你的搭檔。結果是？ | 你們這一隊犯規 | In doubles, the other side's serve hits your partner before it bounces. What happens? | It is a fault on your team |
| `line-01` | 8.E、8.F | 沒有裁判時，看不清楚球有沒有壓線，可以先喊出界。 | 錯誤 | With no referee, if you can't tell whether the ball touched the line, you may call it out. | False |
| `line-02` | 8.I | 雙打沒有裁判時，球落在你們這一邊，你喊出界，搭檔說界內。這一球怎麼算？ | 界內 | In doubles with no referee, the ball lands on your side. You call it out, but your partner says it was in. What is the call? | In |
| `line-03` | 8.G.1、8.G.4 | 球還在空中，搭檔就喊「出界」。這一球算出界，可以停下來。 | 錯誤 | The ball is still in the air when your partner yells “Out!” The ball is out, so you can stop playing. | False |
| `play-01` | 10.C.3 | 來回對打時（不是發球），球打到你正握著球拍的手指。這樣算犯規。 | 錯誤 | During a rally, a shot other than the serve hits your fingers while they are holding the paddle. This is a fault. | False |
| `play-02` | 13.C、13.D、13.E | 回擊時，球從網柱外側繞過去，沒有經過網子上方，但落在對方場內。這樣算犯規。 | 錯誤 | During a rally, your shot goes around the outside of the net post instead of over the net and lands in the opponents' court. This is a fault. | False |
| `play-03` | 10.C.3 | 你站在底線後方，對手回擊的球眼看就要出界，卻在落地前打到你的腳。結果是？ | 你犯規 | You are standing behind the baseline. Your opponent's shot is clearly going out, but it hits your foot before it lands. What happens? | It is a fault on you |
| `play-04` | 9.B.1、13.G.1 | 你在網前截擊，球在對方場內彈了兩次之後，你的球拍才碰到網子。結果是？ | 你贏了這一球 | You volley at the net, the ball bounces twice on the other side, and only then does your paddle touch the net. What happens? | You win the rally |

## 新增翻譯用語

無。沿用術語表的 Kitchen、volley、fault、drop serve、line call。

## 既有測試

- `questions.test.ts` 的「題庫至少提供 25 題」改為 40 題。
- `guide-anchors.test.ts` 的對應表加上新題。
- `DailyChallenge.test.tsx` 有一個 it 假設第 16 次挑戰的第 1 題是是非題；題數改變後當天的題目不同，改為找出當天的是非題再放入超出範圍的索引，驗證的行為不變。
- 其餘逐題結構、每日挑戰與作答流程的測試不改，直接涵蓋新題。

## Risks

- [Risk] 規則改版後答案過時 → Mitigation：條號寫在註解；正解與關鍵說法有測試。
- [Risk] 題目比現有的長，窄螢幕要多捲動 → Mitigation：最長的題目在 320 寬目視；既有 E2E 檢查水平捲動。

### 審查處置

獨立審查（opus）0 critical、3 warning、7 suggestion，全部處理：

- `play-01` 題目排除發球（發球打到握拍的手仍是犯規）；`play-03` 解說補「握拍的手除外」。
- 四題「結果是？」的正解原本都是「你犯規」，形成新的作答捷徑：`play-04` 改為球彈第二次後才碰網，正解為「你贏了這一球」。
- `line-01` 解說補發球壓到廚房線的例外；`kitchen-01` 改為「這樣合法」，避免雙重否定；`serve-08` 寫明計分制的意思，英文寫明左右互換。
- `play-02`、`serve-06` 補齊解說依據的條號；`serve-06` 正解縮短，不再是最長的選項。
- 測驗頁的搜尋描述原本寫「25 道題庫」（下一個 change 的審查發現），拿掉題數以免再過期。
- 是非題比例的測試加上下限；英文撇號統一為直撇號。
