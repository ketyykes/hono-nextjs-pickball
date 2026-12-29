# Design: add-team-name-ideas

## Context

- 專案規定不得新增寫死漢字的例外，所以隊名放翻譯檔，不放資料檔。

## Goals

- 幾秒內得到一個可以用的隊名。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：精選清單，不用詞彙組合

自動組合容易產生不通順或冒犯的名字。48 個都由人寫好，抽選只是從中挑。

### D2：中英各自取名

雙關語無法翻譯，兩個語系各有 48 個，數量與分類相同，同一個 key 的內容不必對應。

### D3：取名的原則

不用真實球隊、品牌或商標，不取笑年齡、性別、體型或特定的人。英文常見清單裡的樂團名諧音（如 Dink Floyd）也不收。

### D4：文案由伺服器傳入

抽選元件只收隊名與按鈕文字，不登記 client namespace，避免整份翻譯再送一次。

### D5：連續抽不會相同

抽的時候排除目前這一個，否則看起來像沒反應。

## 文案

| key | zh-TW | en |
|---|---|---|
| `teamNames.metaTitle` | 匹克球隊名靈感：好笑、霸氣、可愛都有 \| 匹克球指南 | Pickleball Team Name Ideas: Punny, Bold, and Cute \| Pickleball Guide |
| `teamNames.metaDescription` | 比賽或球團要取隊名？按一下隨機抽一個，或從 48 個匹克球隊名裡挑。抽到喜歡的可以直接複製，不用登入。 | Need a team name for a tournament or club night? Draw one at random or pick from 48 pickleball names. Copy the one you like, with no sign-in. |
| `teamNames.heading` | 匹克球隊名靈感 | Pickleball Team Names |
| `teamNames.intro` | 想不到隊名？按一下抽一個，或直接從下面挑。 | Stuck for a name? Draw one, or browse the list below. |
| `teamNames.drawLabel` | 隨機隊名 | Random team name |
| `teamNames.draw` | 抽一個 | Draw a name |
| `teamNames.again` | 再抽一個 | Draw another |
| `teamNames.copy` | 複製 | Copy |
| `teamNames.copied` | 已複製，可以貼上了。 | Copied. Paste it anywhere. |
| `teamNames.copyFailed` | 無法複製，請手動選取文字。 | Couldn't copy. Select the text and copy it instead. |
| `teamNames.empty` | 還沒抽 | Nothing drawn yet |
| `teamNames.jumpLabel` | 隊名分類 | Name styles |
| `teamNames.drawLink` | 隊名取好了？抽籤排對戰 | Got your names? Draw the matchups |
| `teamNames.entryLink` | 還沒有隊名？看看靈感 | No team name yet? Get ideas |
| `teamNames.funTitle` | 好笑的 | Punny |
| `teamNames.boldTitle` | 霸氣的 | Bold |
| `teamNames.cuteTitle` | 可愛的 | Cute |
| `teamNames.pairTitle` | 兩個人的 | For two |
| `teamNames.fun.n1` | 廚房重地閒人勿進 | Dink Different |
| `teamNames.fun.n2` | 今晚誰掌廚 | Dill With It |
| `teamNames.fun.n3` | 廚房不開火 | Kitchen Nightmares |
| `teamNames.fun.n4` | 油煙味很重 | Too Hot for the Kitchen |
| `teamNames.fun.n5` | 我的我的你的 | Mine, Yours, Oops |
| `teamNames.fun.n6` | 沒有要扣殺喔 | Net Gains |
| `teamNames.fun.n7` | 短吊到天亮 | Dinking Problem |
| `teamNames.fun.n8` | 先報分再吵架 | Out by an Inch |
| `teamNames.fun.n9` | 擦網不是故意的 | Zero Zero Who |
| `teamNames.fun.n10` | 第三拍再說 | One More Game |
| `teamNames.fun.n11` | 出界了吧 | Third Shot Flop |
| `teamNames.fun.n12` | 最後一局真的 | Lob and Order |
| `teamNames.bold.n1` | 廚房霸主 | Kitchen Kings |
| `teamNames.bold.n2` | 底線守護者 | Baseline Guardians |
| `teamNames.bold.n3` | 網前鐵壁 | The Net Wall |
| `teamNames.bold.n4` | 雷霆第三拍 | Third Shot Thunder |
| `teamNames.bold.n5` | 扣殺聯盟 | Smash Alliance |
| `teamNames.bold.n6` | 零失誤特攻隊 | Zero Faults |
| `teamNames.bold.n7` | 強攻先鋒 | Drive Force |
| `teamNames.bold.n8` | 極速回防 | Fast Hands Club |
| `teamNames.bold.n9` | 場上風暴 | Court Storm |
| `teamNames.bold.n10` | 決勝十一分 | Eleven and Done |
| `teamNames.bold.n11` | 不敗之拍 | Paddle Legends |
| `teamNames.bold.n12` | 全場壓制 | Full Court Press |
| `teamNames.cute.n1` | 小黃瓜特攻隊 | The Little Gherkins |
| `teamNames.cute.n2` | 酸黃瓜俱樂部 | Sour Pickle Club |
| `teamNames.cute.n3` | 洞洞球家族 | The Holey Rollers |
| `teamNames.cute.n4` | 啵啵短吊球 | Soft Dinks Only |
| `teamNames.cute.n5` | 蹦蹦跳跳隊 | The Bouncy Bunch |
| `teamNames.cute.n6` | 軟綿綿回球 | Tiny Taps |
| `teamNames.cute.n7` | 廚房小幫手 | Kitchen Helpers |
| `teamNames.cute.n8` | 圓滾滾球友會 | Dilly Dalliers |
| `teamNames.cute.n9` | 早起的球拍 | Early Bird Paddles |
| `teamNames.cute.n10` | 慢慢來隊 | Slow and Steady |
| `teamNames.cute.n11` | 笑著撿球 | Smiles and Strays |
| `teamNames.cute.n12` | 點心時間 | Snack Break |
| `teamNames.pair.n1` | 一左一右 | Left and Right |
| `teamNames.pair.n2` | 你發我接 | You Serve, I Return |
| `teamNames.pair.n3` | 兩人一鍋 | Two Peas in a Paddle |
| `teamNames.pair.n4` | 左右護法 | Double Dills |
| `teamNames.pair.n5` | 中間你的 | You Take Middle |
| `teamNames.pair.n6` | 默契滿點 | In Sync |
| `teamNames.pair.n7` | 剛剛好兩拍 | Just Two Paddles |
| `teamNames.pair.n8` | 隔壁老搭檔 | Old Partners |
| `teamNames.pair.n9` | 輪流掌廚 | Two Cooks |
| `teamNames.pair.n10` | 雙人份酸黃瓜 | Pair of Pickles |
| `teamNames.pair.n11` | 你高吊我扣殺 | You Lob, I Smash |
| `teamNames.pair.n12` | 有你就夠 | You're All I Need |
| `tools.teamNames.name` | 隊名靈感 | Team name ideas |
| `tools.teamNames.text` | 隨機抽一個，或從 48 個匹克球隊名裡挑。 | Draw one at random, or pick from 48 pickleball names. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 隊名 | team name |

## Risks

- [Risk] 隊名不好笑 → Mitigation：集中在翻譯檔，容易更換；請使用者看過。
