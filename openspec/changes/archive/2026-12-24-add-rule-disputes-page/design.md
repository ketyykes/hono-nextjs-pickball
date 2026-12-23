# Design: add-rule-disputes-page

## Context

- 速查表規格規定不得提供指南沒有的規則說法，且須維持一張 A4，因此新判定另開一頁。
- `lib/share/share-text.ts` 的 `shareText` 優先系統分享，不支援或失敗時複製；取消不算失敗。
- 站上「沒報分就發球算犯規」與 2027 版 6.G 不同。使用者 2026-12-07 對這句裁決暫不處理，本頁不收這一條，也不改那一句。

## Goals

- 打開就看到答案，每條可單獨分享；判定與規則書一致。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：一頁加錨點，全部展開

11 條分三組，每條為一個 `<article>`，`id` 即錨點。答案緊接在問題之後，不用摺疊：爭執當下要能直接指給對方看。經錨點進來的那一條以 `target:` 加深外框。

**Alternatives considered**：每條一頁——內容太短，搜尋引擎視為薄弱內容，也要多維護 22 個網址。

### D2：條號與順序在 `data/rulings.ts`，文字在 `rulings` namespace

條號與語系無關，集中一處，改版時只改一個檔。規則書版次寫在頁首與分享文字。

### D3：分享

分享文字依序為問題、答案、版次與條號，加上該條網址（`absoluteUrlFor` 加錨點，與速查表相同，一律指向正式站）。不含理由，貼在群組才夠短。文字由伺服器端組好傳入，按鈕不需要 client namespace。分享中的按鈕以 `aria-disabled` 停用，保留焦點；結果訊息放在按鈕之後並預留一行，按鈕不會移動。

### D4：入口

首頁犯規段落在犯規清單之後、`p2` 之前；速查表在「常見犯規」的完整說明旁。兩者都在 `data-print="hide"` 內，紙本不變。

## 規則核對

兩版規則書原文於 2026-12-23 下載核對。答案在 2026 版也成立；`ask-opponent`、`kitchen-dispute`、`stray-ball` 三條理由裡的期限以 2027 版為準。

| id | 2027 條號 | 2026 版的不同處 |
|---|---|---|
| `line-unclear` | 8.D、8.E、8.F | 條號不同（看不清楚為 8.D、8.E），內容相同 |
| `who-calls` | 8.A | 無 |
| `partners-disagree` | 8.I | 條號為 8.H，內容相同 |
| `ask-opponent` | 8.J | 條號為 8.I；期限是下一次發球擊出前，2027 提早到開始報分前 |
| `out-in-air` | 8.G.1、8.G.3、8.G.4 | 條號為 8.F.x，內容相同 |
| `paddle-hand` | 7.E.4、7.E.5、10.C.3 | 10.C 本文沒有提到用手擊球，例外只寫在 10.C.3 |
| `double-hit` | 10.D | 無 |
| `around-post` | 13.C、13.D、13.E | 無 |
| `kitchen-dispute` | 9.B.3 | 期限是下一次發球擊出前，2027 提早到開始報分前 |
| `stray-ball` | 9.C | 沒有寫明期限，2027 規定須在球結束前喊；「影響到打球」出自名詞定義 Hinder |
| `let-serve` | 7.E | 無 |

規則書 PDF 內沒有寫生效日，頁面只寫版次。速查表仍寫「依 2026 年規則書」：那一頁要改版次，得先決定「沒報分就發球」怎麼寫，留給使用者決定。指南與速查表的「（握拍的手除外）」不含發球的例外，是篇幅所限的簡化，完整說法在本頁。

## 文案

`rulings` namespace；各條為 `<id 的 camelCase>.{question,answer,reason}`（翻譯檔規定最多三層）：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 這球怎麼判？匹克球常見爭議 \| 匹克球指南 | How to Call It: Common Pickleball Disputes \| Pickleball Guide |
| `metaDescription` | 有沒有壓線、球打到手、搭檔說法不同、對手踩廚房：常見爭議一條一句答案，附規則書條號，可以直接貼到群組。 | Was it on the line? Did it hit your hand? Did they step in the Kitchen? One-line answers with rule numbers, ready to share with your group. |
| `heading` | 這球怎麼判？ | How to Call It |
| `intro` | 沒有裁判的球局常見的爭議，先看答案，再看理由。依 USA Pickleball 2027 年版規則書整理，條號也以這一版為準；正式比賽以裁判與主辦單位的判定為準。 | Common disputes in games without a referee: the answer first, then the reason. Based on the 2027 USA Pickleball rulebook, including the rule numbers. In tournaments, the referee and tournament director have the final say. |
| `rulebookLink` | USA Pickleball 2027 年版規則書（英文 PDF）<srOnly>（另開分頁）</srOnly> | 2027 USA Pickleball rulebook (PDF)<srOnly> (opens in a new tab)</srOnly> |
| `jumpLabel` | 爭議分類 | Dispute topics |
| `linesTitle` | 界內還是界外 | In or Out |
| `contactTitle` | 碰到球算不算 | Touching the Ball |
| `replayTitle` | 重打還是繼續打 | Replay or Play On |
| `rule` | 規則 {rule} | Rule {rule} |
| `share` | 分享 | Share |
| `shareLabel` | 分享：{question} | Share: {question} |
| `shareText` | {question}\n{answer}\n（USA Pickleball 2027 年版規則書 {rule}） | {question}\n{answer}\n(2027 USA Pickleball rulebook, {rule}) |
| `shareCopied` | 已複製，可以貼到群組了。 | Copied. Paste it into your group chat. |
| `shareFailed` | 無法分享或複製，請改為手動選取文字。 | Couldn't share or copy. Select the text and copy it instead. |
| `quizLink` | 測測看你懂多少規則 | Test your rules knowledge |
| `entryLink` | 有爭議？看這球怎麼判 | Can't agree on a call? See how to call it |

| id | 欄位 | zh-TW | en |
|---|---|---|---|
| `line-unclear` | question | 看不清楚有沒有壓線？ | Can't tell if the ball hit the line? |
| `line-unclear` | answer | 算界內。 | It's in. |
| `line-unclear` | reason | 要清楚看到球和線之間有空隙，才能喊出界。沒把握時，判定要對對手有利。發球例外：碰到廚房線就是出界。 | You can call it out only if you clearly see space between the ball and the line. When in doubt, the call goes in your opponent's favor. One exception: a serve that lands on the Kitchen line is out. |
| `who-calls` | question | 誰可以喊出界？ | Who gets to call a ball out? |
| `who-calls` | answer | 球落在哪一邊，就由那一邊的人喊。 | The side where the ball lands. |
| `who-calls` | reason | 雙打時兩個人都可以喊。落在對面的球由對手判定。 | In doubles, either partner can make the call. If it lands on your opponent's side, the call is theirs. |
| `partners-disagree` | question | 搭檔一個喊出界，一個說界內？ | One partner says out, the other says in? |
| `partners-disagree` | answer | 算界內。 | It's in. |
| `partners-disagree` | reason | 同一隊的說法不一致時，這一隊的判定就是界內。 | When partners disagree on a line call, the team's call is in. |
| `ask-opponent` | question | 自己沒看清楚，可以問對手嗎？ | You didn't see it. Can you ask your opponent? |
| `ask-opponent` | answer | 可以。對手說得明確，就照對手的判定。 | Yes. If they give a clear answer, their call stands. |
| `ask-opponent` | reason | 要在下一球開始報分之前問，問了就不能再改判成對自己有利。如果對手也不確定，而你原本沒有喊，就算界內。 | Ask before the next score call starts. Once you ask, you can't change the call in your own favor. If they aren't sure and you hadn't made a call, the ball is in. |
| `out-in-air` | question | 球還在空中就喊「出界」，算判定嗎？ | You yell “Out!” while the ball is still in the air. Is that a call? |
| `out-in-air` | answer | 不算，繼續打。 | No. Keep playing. |
| `out-in-air` | reason | 球落地前的提醒是搭檔之間的溝通。要判出界，等球落地後馬上喊；球已經打回去的話，要在對手擊球前喊。 | Before the ball lands, it's just partners talking. To call it out, call it right after it lands. If you've already hit it back, call it before your opponent hits the ball. |
| `paddle-hand` | question | 球打到握拍的手？ | The ball hit your paddle hand? |
| `paddle-hand` | answer | 發球以外，打到手掌、手背或手指就繼續打。 | Except on a serve, play on if it hit your hand below the wrist. |
| `paddle-hand` | reason | 前提是那隻手正握著球拍；打到身體其他部位，是被打到的人犯規。發球不一樣，不論碰到哪個部位都算：還沒落地就碰到接球方的人，是接球方犯規；碰到發球方自己人，是發球方犯規。 | That hand must be holding the paddle. If the ball hits you anywhere else, it's your fault. On a serve, any part of the body counts: hitting the receiver or their partner before the bounce is a fault on the receiving side, and hitting the server or their partner is a fault on the serving side. |
| `double-hit` | question | 一次揮拍碰到球兩次？ | The paddle touched the ball twice in one swing? |
| `double-hit` | answer | 同一個人、同一方向的連續動作，就算數。 | It counts if it's one player's continuous motion in one direction. |
| `double-hit` | reason | 停頓或改變方向後再打一次，或兩個搭檔都打到球，就是犯規。 | Stopping or changing direction and hitting it again is a fault. So is both partners hitting it. |
| `around-post` | question | 球從網柱外側繞過去，算數嗎？ | The ball went around the net post. Does it count? |
| `around-post` | answer | 算數，只要落在對方場內。 | Yes, as long as it lands in your opponent's court. |
| `around-post` | reason | 規則允許把球從網柱外側打回去，不一定要從網子上方過。從網下，或網子和網柱之間穿過去，就是犯規。 | The rules let you return the ball around the outside of the post. It doesn't have to go over the net. Hitting it under the net, or between the net and the post, is a fault. |
| `kitchen-dispute` | question | 你說對手踩廚房截擊，對手說沒有？ | You say they volleyed from the Kitchen. They say they didn't? |
| `kitchen-dispute` | answer | 重打這一球。 | Replay the rally. |
| `kitchen-dispute` | reason | 兩隊說法不同就重打；如果你的搭檔也不同意你，就不算犯規。要在下一球開始報分之前喊。除了廚房犯規和發球的腳步犯規，其他犯規不能替對手喊。 | When the teams disagree, you replay it. If your own partner disagrees with you, there's no fault. Make the call before the next score call starts. Kitchen faults and service foot faults are the only ones you can call on your opponent. |
| `stray-ball` | question | 隔壁場的球滾進來？ | A ball rolls in from the next court? |
| `stray-ball` | answer | 影響到打球，而且在球還在進行時喊停，就重打。 | If it interferes with play and you call it while the ball is live, replay the rally. |
| `stray-ball` | reason | 場上任何一位球員都可以喊。這一球已經結束才喊，結果照算。 | Any player can call it. If you wait until the rally is over, the result stands. |
| `let-serve` | question | 發球擦網，要重發嗎？ | The serve clipped the net. Do you re-serve? |
| `let-serve` | answer | 不用，落在正確的發球區就繼續打。 | No. If it lands in the correct service court, play on. |
| `let-serve` | reason | 擦網後落在廚房、廚房線上或其他地方，就是發球犯規。 | If it clips the net and lands in the Kitchen, on the Kitchen line, or anywhere else, it's a fault. |

修改既有文字：

| key | zh-TW | en |
|---|---|---|
| `guide.fouls.otherFaults` 的「球擊中身體」 | 球擊中身體（握拍的手除外） | being hit by the ball (except on your paddle hand) |
| `cheatsheet.faultsTouch` 的後半 | 或自己被球打到（握拍的手除外） | or being hit by the ball (except on your paddle hand) |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 爭議（判定） | dispute | 常見爭議頁 |
| 重打 | replay (the rally) | 這一球不算，重新打 |
| 握拍的手 | paddle hand | 規則書寫作 hand in contact with the paddle |
| 發球的腳步犯規 | service foot fault | 依規則書用語 |

## 既有測試

- `canonical.test.ts`、`layout.metadata.test.ts`、`sitemap.test.ts` 的清單各加本頁；首頁中文快照加上入口文字與「（握拍的手除外）」。
- `cheatsheet/page.test.tsx` 檢查「各區塊連回指南」時略過前往本頁的連結。
- 不修改其他斷言。

## Risks

- [Risk] 判錯傷信任 → Mitigation：測試鎖住每條的答案與條號，附規則書連結。
- [Risk] 規則書每年改版，條號會移動 → Mitigation：條號集中在一個檔，版次寫在頁面上。
- [Risk] 速查表多一個連結與幾個字後超過一頁 → Mitigation：連結不列印；既有 E2E 實際計算頁數。

### 審查處置

獨立審查（opus）0 critical、5 warning、11 suggestion，全部處理：

- 規則文字：`line-unclear` 補發球碰廚房線的例外；`paddle-hand` 的答案排除發球並補發球方被碰到的情況與條號；`stray-ball` 加上「影響到打球」；`out-in-air` 補喊的期限；`kitchen-dispute` 補搭檔不同意的情況；`double-hit` 補改變方向；`around-post` 補網下與網柱間的犯規。
- 「規則核對」改正兩格並說明三條期限以 2027 版為準。
- 補 `pickleball-guide-page` 的 MODIFIED，首頁入口由五個改為六個。
- E2E 改為比對分享的完整文字與正式站網址，並確認按鈕不因訊息移動。
- 規則書連結加上「另開分頁」的讀屏說明；由錨點進來的卡片外框加粗。
- 速查表版次與「（握拍的手除外）」的簡化不改，理由記在「規則核對」。
