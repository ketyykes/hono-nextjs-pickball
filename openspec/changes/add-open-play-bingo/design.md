# Design: add-open-play-bingo

## Context

- 站上已有固定種子的亂數與洗牌（`lib/quiz/shuffle.ts`）、分享按鈕（`components/rulings/ShareRulingButton.tsx`）。

## Goals

- 打開就能玩，手機鎖屏或重新整理後不會換卡。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：四乘四，不留中間的免費格

最窄的手機（320 寬）上，五乘五每格約 54px，英文放不下。四乘四每格約 69px，字級 12px，最長的題目也放得進去，由 E2E 逐題檢查。

### D2：只存種子與記號

卡片由種子洗牌得出，本機只存 `{ seed, marked }`，鍵為 `bingo:card:v1`。內容不正確時當作沒有卡，重新抽一張。

### D3：分享的是這一頁，不是這張卡

大家的卡不同才有輸贏，所以分享固定的網址，各自打開各自抽卡。

### D4：題目要善意

只收等上場時看得到、會讓人笑的事；不指名、不嘲笑，人人都會碰到的小狀況（忘記比分、發球掛網）可以收。不收遲到這類針對某個人的題目，也不收要自己打得好才點得到的題目。題目由本站撰寫，沒有外部來源。

### D5：沿用既有元件

分享按鈕直接使用常見爭議頁的元件，沒有改名或搬移，避免更動無關的檔案。

### D6：記號不只靠顏色

有記號的格子右上角有打勾圖示；連成一線的格子有粗框，並附讀屏文字。底色與陰影在強制高對比模式會消失，所以粗框是真正的框線，不用 `ring`。

### D7：清除與換卡可以復原

兩顆按鈕相鄰，換卡會丟掉進度。不用確認視窗，改放一顆「復原」；連續清除或換卡時，復原的是最早更動之前的卡；再點任何格子後就不能復原。沒有可復原的內容時用 `aria-disabled`，按下後焦點才不會不見。

### 審查處置（2026-12-29）

critical 0、warning 5、suggestion 10，全部處理：

- warning：加上非顏色的提示（D6）；不含中文的 E2E 等卡片出現才檢查；補分享內容的測試；換掉針對某個人與要靠球技的題目（D4）；擦網球的中英意思對齊。
- suggestion：縮短英文題目並在 E2E 檢查格子等高；加復原（D7）與告知；分享鈕與訊息靠右對齊；E2E 確認四個記號的位置；補儲存不可用時仍可玩的測試與 test-plan 兩列；換掉少見的題目；載入時預留下方高度。

## 文案

| key | zh-TW | en |
|---|---|---|
| `bingo.metaTitle` | 匹克球賓果：臨打時一起玩的觀察遊戲 \| 匹克球指南 | Pickleball Bingo for Open Play \| Pickleball Guide |
| `bingo.metaDescription` | 每個人一張不一樣的賓果卡，看到「有人忘記比分」「球滾到隔壁場」就點一格，先連成一線的人贏。免費，不用登入。 | Everyone gets a different card. Tap a square when someone forgets the score or a ball rolls away. First to get a line wins. Free, with no sign-in. |
| `bingo.heading` | 匹克球賓果 | Pickleball Bingo |
| `bingo.intro` | 等上場的時候，看到卡片上的事就點一格。橫、直、斜先連成一線的人贏。 | While you wait to play, tap a square when you see it happen. The first to fill a row, column, or diagonal wins. |
| `bingo.howTo` | 把這一頁傳到群組，每個人打開都會拿到不同的卡。卡片和記號只存在自己的手機。 | Send this page to your group, and everyone gets a different card. Your card and marks stay on your phone. |
| `bingo.entryLink` | 等上場時玩匹克球賓果 | Play pickleball bingo while you wait |
| `bingo.cardLabel` | 賓果卡 | Bingo card |
| `bingo.lines` | 連成 {count} 條線！ | {count, plural, one {# line!} other {# lines!}} |
| `bingo.noLines` | 還沒連成一線 | No lines yet |
| `bingo.onLine` | （已連成一線） |  (on a line) |
| `bingo.cleared` | 記號已清除 | Marks cleared |
| `bingo.newCardReady` | 換好新的卡了 | Here's your new card |
| `bingo.undo` | 復原 | Undo |
| `bingo.clear` | 清除記號 | Clear marks |
| `bingo.newCard` | 換一張卡 | New card |
| `bingo.share` | 傳給球友 | Send to friends |
| `bingo.shareLabel` | 傳給球友：匹克球賓果 | Send to friends: pickleball bingo |
| `bingo.shareText` | 來玩匹克球賓果，每個人的卡都不一樣，先連成一線的贏！ | Let's play pickleball bingo! Everyone gets a different card, and the first line wins. |
| `bingo.shareCopied` | 已複製，可以貼到群組了。 | Copied. Paste it into your group chat. |
| `bingo.shareFailed` | 無法分享或複製，請直接複製網址列的網址。 | Couldn't share or copy. Copy the address from your browser instead. |
| `bingo.items.forgotScore` | 有人忘記比分 | Someone forgets the score |
| `bingo.items.askServer` | 有人問「現在第幾發？」 | Someone asks “Who's serving?” |
| `bingo.items.strayBall` | 球滾到隔壁場 | A ball rolls onto the next court |
| `bingo.items.kitchenCall` | 有人喊「廚房！」提醒 | Someone shouts Kitchen! |
| `bingo.items.netCord` | 球擦網後掉進廚房 | Net clip, into the Kitchen |
| `bingo.items.bothCall` | 兩個人同時喊「我的」 | Both partners yell “Mine!” |
| `bingo.items.nobodyGoes` | 兩個人都以為對方會接 | Both partners leave a ball |
| `bingo.items.longDinks` | 短吊球來回超過五下 | Over five dinks in a row |
| `bingo.items.lastGame` | 有人說「最後一局」 | Someone says “Last game!” |
| `bingo.items.oneMore` | 說好最後一局，又打一局 | “Last game” wasn't the last |
| `bingo.items.newFace` | 有新球友加入 | A new player joins |
| `bingo.items.newPartner` | 跟沒搭檔過的人一隊 | You get a brand-new partner |
| `bingo.items.lobOver` | 高吊球飛過頭頂 | A lob sails overhead |
| `bingo.items.tenAll` | 打到 10 比 10 | A game hits 10–10 |
| `bingo.items.lineTalk` | 討論有沒有壓線 | A line call gets debated |
| `bingo.items.paddleTap` | 打完四個人碰拍 | All four players tap paddles |
| `bingo.items.snacks` | 有人帶點心來 | Someone brings snacks |
| `bingo.items.newPaddle` | 有人換了新球拍 | Someone has a new paddle |
| `bingo.items.checkBall` | 有人檢查球有沒有裂 | Someone checks a ball for cracks |
| `bingo.items.serveNet` | 發球掛網 | A serve goes into the net |
| `bingo.items.twoWins` | 有人連贏兩局 | A team wins two in a row |
| `bingo.items.niceShot` | 有人喊「好球！」 | Someone yells “Nice shot!” |
| `bingo.items.nextTime` | 有人揪下次打球 | Someone plans the next session |
| `bingo.items.stillChatting` | 打完還在場邊聊天 | People stay to chat after |
| `tools.bingo.name` | 匹克球賓果 | Pickleball bingo |
| `tools.bingo.text` | 等上場時一起玩，每個人的卡都不一樣。 | Play while you wait. Everyone gets a different card. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 賓果 | bingo |
| 連成一線 | line（get a line） |

## Risks

- [Risk] 題目不好笑或不符合台灣球場 → Mitigation：題目集中在一個清單，容易更換；請使用者看過。
- [Risk] 之後增減題目會讓已存的卡換內容 → Mitigation：在資料檔與 `CLAUDE.md` 註明；影響只有玩到一半的卡。
