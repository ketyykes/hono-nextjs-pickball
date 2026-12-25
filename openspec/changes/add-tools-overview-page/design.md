# Design: add-tools-overview-page

## Context

- 公開頁清單的唯一來源是 `i18n/seo.ts` 的 `PUBLIC_PATHS`。
- 導覽列在 320 寬已放滿五個連結、帳號與語系切換。

## Goals

- 任何一個工具都能在首頁點兩次內到達。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：說明文字另外寫，不沿用各頁的 `intro`

各頁的 `intro` 是給已經進到該頁的人看，長度不一，有的超過三行。總覽每項只要一句，說清楚什麼時候用得到。

### D2：以測試比對 `PUBLIC_PATHS`

總覽最容易發生的問題是新增頁面後忘了加。測試直接比對清單，例外寫死在測試裡。

### D3：首頁放兩處

速查表旁的入口給回來找工具的人，結語的入口給讀完指南的人。

### D4：整張卡片是連結

名稱與說明都在同一個連結內，手機上好點。讀屏會連說明一起讀出，長度只有一句，可以接受。

## 文案

以下 key 都在 `tools` namespace 下。

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球工具與教學總覽 | 匹克球指南 | Pickleball Tools and Guides | Pickleball Guide |
| `metaDescription` | 匹克球揪團、對戰分配、計分、比賽賽程、規則查詢與練習，全部免費，不用登入就能使用。 | Free pickleball tools for sign-ups, matchmaking, scoring, tournaments, rules, and practice. No sign-in needed. |
| `heading` | 工具與教學 | Tools and guides |
| `intro` | 全部免費，不用登入就能使用。 | Everything is free, and you don't need to sign in. |
| `entryLink` | 看全部工具：揪團、計分、賽程與練習 | All tools: sign-ups, scoring, schedules, and practice |
| `conclusionLink` | 看全部工具 | See all tools |
| `playDayTitle` | 揪團與打球 | Set up and play |
| `signupPost.name` | 開團文產生器 | Sign-up post maker |
| `signupPost.text` | 填好日期、地點與人數，產生可以貼進群組的接龍報名文字。 | Fill in the date, place, and spots to get a sign-up list for your group chat. |
| `matchmaker.name` | 對戰分配 | Matchmaker |
| `matchmaker.text` | 輸入球友名單，依程度排出每一場的搭檔與對手。 | Add your players and get balanced partners and opponents for every court. |
| `rotation.name` | 雙打輪轉表 | Doubles round-robin tables |
| `rotation.text` | 5 到 16 人照表輪流換搭檔，不用輸入名字，可以印出來。 | Rotate partners with 5 to 16 players. No names to enter, and the tables are printable. |
| `scoreboard.name` | 計分板 | Scoreboard |
| `scoreboard.text` | 用手機計分，也能錄影並把比分顯示在影片上。 | Keep score on your phone, or record the match with the score in the video. |
| `courtSetup.name` | 場地貼線教學 | Court setup guide |
| `courtSetup.text` | 羽球場多貼兩條線、換上匹克球網就能打，附步驟與尺寸。 | Turn a badminton court into a pickleball court with two lines of tape and a pickleball net. |
| `tournamentTitle` | 辦比賽 | Run a tournament |
| `schedules.name` | 比賽賽程表 | Tournament schedules |
| `schedules.text` | 循環賽 3 到 8 隊、單淘汰 4 到 16 隊，照表打，也可以印出來。 | Round robin for 3 to 8 teams, single elimination for 4 to 16. Printable. |
| `teamDraw.name` | 隊伍抽籤 | Team draw |
| `teamDraw.text` | 輸入隊名，隨機抽號碼並排好對戰。 | Enter team names to draw numbers and set the matchups. |
| `rulesTitle` | 查規則 | Look up the rules |
| `cheatsheet.name` | 規則速查表 | Rules cheat sheet |
| `cheatsheet.text` | 上場前快速複習，可以印成一張。 | A quick review before you play. Prints on one page. |
| `rulings.name` | 這球怎麼判？ | How to call it |
| `rulings.text` | 常見爭議的一句話答案，附規則書條號。 | One-line answers to common disputes, with rule numbers. |
| `glossary.name` | 術語表 | Glossary |
| `glossary.text` | 聽不懂球友說的詞，用中文或英文都查得到。 | Search for a term you heard on the court. |
| `learnTitle` | 學習與練習 | Learn and practice |
| `tour.name` | 互動體驗 | Interactive tour |
| `tour.text` | 往下捲動，5 分鐘看完規則與器材重點。 | Scroll through the key rules and gear in 5 minutes. |
| `drills.name` | 練習菜單 | Practice plans |
| `drills.text` | 一個人、兩個人或四個人都能練，每份大約 30 分鐘。 | About 30 minutes each, for one, two, or four players. |
| `scoreCall.name` | 報分練習 | Score-calling practice |
| `scoreCall.text` | 看這球誰贏，選出下一球怎麼報。 | See who won the rally, then pick the next call. |
| `quiz.name` | 規則測驗 | Rules quiz |
| `quiz.text` | 隨機 10 題，每答一題就看說明。 | Ten random questions with an explanation for each. |
| `daily.name` | 每日規則挑戰 | Daily rules challenge |
| `daily.text` | 每天 5 題，所有人的題目都一樣。 | Five questions a day, the same for everyone. |
| `playerType.name` | 球友類型測驗 | Player type quiz |
| `playerType.text` | 看看你是哪一型球友，純屬趣味。 | Find out what kind of player you are, just for fun. |

### 審查處置（2026-12-24）

critical 1、warning 4、suggestion 5，全部處理：

- 首頁列印 E2E 的共用檢查把結語連結數寫死為 3，改為 4。
- 場地貼線補上「換上匹克球網」；互動體驗改為「規則與器材重點」；規則測驗與英文輪轉表的說明改得更準確。
- 滑過卡片時改變邊框而不是底色，說明文字的對比維持 4.77:1（換底色會降到 4.35:1）。
- 首頁兩個入口之間加間距，折成兩行時才分得出來。
- E2E 在兩種寬度都量高度、放寬換頁等待、網址改為完整比對。

## Risks

- [Risk] 首頁多一個連結，分散注意 → Mitigation：與速查表並列成兩行文字連結，不做按鈕。
