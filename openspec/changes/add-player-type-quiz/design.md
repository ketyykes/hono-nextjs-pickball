# Design: add-player-type-quiz

## Context

讀檔時 `pre-develop` 為 `3acbfc74`，工作樹停在其他 change 的分支；本 change 以「前面七個 change 都已合併封存」的程式碼為基準。路徑除另註明外皆在 `nextjs-pickball/` 下。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 可用素材 | `data/guide/shotTerms.ts` 10 個擊球術語、`playHabits.ts` 要做與不要做各 10 條、`skillLevels.ts` 的預判、誘敵、站位與分工，以及廚房與發球規則。打法與術語只用這些內容（drive 一律寫「平擊」，不寫「抽球」）；情境另用少量每個人都遇過的雙打場面（熱身、喊球、補後面的空位），不當成站內的打法知識 |
| 2 | 寫死漢字 | `i18n/hardcoded-han-final.test.ts` 以完整清單釘住允許清單，新增中文資料模組會轉紅。所以題目與型別說明放翻譯檔，不放資料模組 |
| 3 | 翻譯檔限制 | `messages/messages.test.ts`：key 為 camelCase、深度最多 3 層，中英 key 與 ICU 參數一致，英文不含中日韓字元 |
| 4 | client 範圍 | `CLIENT_NAMESPACES.quiz` 恰為 `["quiz"]`，由 `client-namespaces-quiz.test.ts` 釘住 |
| 5 | 題庫匯入守門 | `components/quiz/question-bank-imports.test.ts` 禁止 `components/quiz/` 與 `lib/quiz/` 以值匯入 `data/quiz/`，所以題目權重放 `lib/quiz/` |
| 6 | 靜態路由 | `app/[locale]/layout.tsx` 有 `generateStaticParams` 與 `dynamicParams = false`。Next.js 16.2.9 文件（Context7）：子層的 `generateStaticParams` 對父層每組參數各執行一次；`dynamicParams = false` 時沒列出的代號回 404 |
| 7 | 404 | 前端 `CLAUDE.md`：在路由層判為未匹配時由 `app/global-not-found.tsx` 回完整 404。`next dev`／`next start`：`next/dist/server/lib/router-server.js` 接住 `NoFallbackError` 後繼續比對，沒有匹配時回 404。Workers：`@opennextjs/aws` 的 `core/routing/matcher.js` 由 `handleFallbackFalse` 對 `fallback: false` 且未預產的路徑改寫到 `/404`，與既有未知網址相同。實際畫面由 E2E 與 preview 確認 |
| 8 | server 端的 `Link` | 前端 `CLAUDE.md`：server component 不得以 `Button asChild` 包 `Link`；純 `Link` 可以，按鈕要放 client 元件 |
| 9 | 巢狀 namespace | next-intl 4.16.3 的 `getTranslations` 接受巢狀 namespace；`playerTypes.${PlayerType}` 可傳入 `pageMetadata` |
| 10 | 導覽列 | `lib/navActive.ts` 以 `href + "/"` 判定子路由，`/quiz/type` 仍標示「測驗」為目前頁 |
| 11 | hooks 清單 | `hooks/hooksInventory.test.ts` 要求每支 hook 列在 `pickleball-guide-page` 主 spec；本 change 不新增 hook 檔 |
| 12 | 既有決策 | openspec 與 docs 查無球友類型測驗的相關決策 |
| 13 | 試跑 | 2026-12-23 在 repo 外以本 design 的程式碼執行：窮舉 6,561 種作答，六型占比為 17.5%、15.8%、15.8%、17.8%、15.3%、17.8%；`tsc`（strict，前面 change 的模組以替身代替）0 錯誤；`eslint --stdin` 五個檔案 0 問題；全部文案經 next-intl 格式化後與原文相同（審查後修改的文案已重跑這一項） |
| 14 | 開工前比對（tasks 1.2） | 介面、`PUBLIC_PATHS`、20 個網址與 `i18n` delta 皆相符。一處不符：`fix-contrast-and-dark-mode-leak` 規定焦點框不得被 `opacity` 淡化，`add-daily-quiz-challenge` 規定分享進行中用 `aria-disabled` 而不用 `disabled`（避免失去焦點）。D4 的選項與 D6 的分享按鈕已依此修正，寫法與 `QuestionCard`、`DailyResultSummary` 相同 |

前面 change 的介面，讀自各自的 design 與 delta（撰寫時尚未全部合併，tasks 1.2 要核對）：

| 來源 | 本 change 使用的部分 |
|---|---|
| `improve-quiz-answer-feedback-a11y` | `quiz.progressBarLabel`；換題移動焦點的寫法 |
| `add-next-step-and-live-share-entry` | `lib/share/share-text.ts` 的 `shareText`、`browserShareDeps`、`ShareTextResult` |
| `add-share-preview-and-search-metadata` | `i18n/seo.ts` 的 `PUBLIC_PATHS`、`canonicalFor`；`pageMetadata` 的 `extra` 可帶 `alternates`；`canonical.test.ts`、`sitemap.test.ts` |
| `add-daily-quiz-challenge` | `/quiz` 的每日挑戰連結（入口放在它之後）；`PUBLIC_PATHS` 已有 `/quiz/daily` |

### 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `app/[locale]/canonical.test.ts` | `PUBLIC_CASES` 加七筆（期望網址寫死；結果頁的 `generate` 包一層，補上 `slug`）；「每個頁面檔都列為公開頁或不索引的頁面」中，把 `/quiz/type/[slug]` 以該頁的 `generateStaticParams()` 展開為六個路由；it 名稱與其他斷言不變 |
| `app/sitemap.test.ts` | 期望網址加 14 筆，總數 20 改為 34 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加 `quiz/type` 與 `quiz/type/[slug]`（以 `slow-cooker` 補上 `slug`）兩筆 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 在 `/en/quiz/daily` 之後加 `/en/quiz/type`（等待「Question 1 of 8」）與 `/en/quiz/type/slow-cooker`（等待 level 1 標題） |

其他既有測試轉紅時停下回報，不改測試遷就。`/quiz` 入口文字不含「測驗」「計分板」，不會影響以這兩個名稱找連結的既有 E2E。

## 使用者可見文案

中英各 100 個 key，以下為定稿，實作時原樣貼入。英文是重寫語氣，不是逐句直譯；型別代號與權重兩語系相同。

題材界線：只開打法與場上反應的玩笑；SHALL NOT 提到年齡、體型、性別、初學者，也不給實力高低的評價。搭檔一律稱「搭檔」，不用「他／她」或 he／she 指稱；指對手的「他們」不在此限。

### `quiz.type`（接在 `quiz.daily` 之後，會送到瀏覽器）

zh-TW：

```json
"type": {
	"entryLink": "你是哪一型球友？8 題看出你的廚房人格",
	"previous": "上一題",
	"loadingResult": "出菜中，馬上揭曉",
	"share": "分享給球友",
	"shareCopied": "已複製，可以貼到聊天群組",
	"shareFailed": "無法自動複製，請複製網址列的網址",
	"takeQuiz": "我也要測"
}
```

en：

```json
"type": {
	"entryLink": "What's your pickleball type? Find out in 8 questions",
	"previous": "Previous question",
	"loadingResult": "Plating your result",
	"share": "Share with friends",
	"shareCopied": "Copied. Paste it into your group chat.",
	"shareFailed": "Couldn't copy automatically. Copy the link from your address bar instead.",
	"takeQuiz": "Find my type"
}
```

### `typeQuiz`（新的頂層 key，接在 `quiz` 之後；只在伺服器端使用）

zh-TW：

```json
"typeQuiz": {
	"metaTitle": "你是哪一型球友？ | 匹克球指南",
	"metaDescription": "8 題球場情境，看看你的打法是小火慢燉還是大火快炒。趣味測驗，不用登入，做完就能傳給球友。",
	"heading": "你是哪一型球友？",
	"intro": "匹克球場上有個廚房（非截擊區），球友也分成六種廚房人格。看 8 個球場情境，選你真的會做的那一個，沒有標準答案。",
	"disclaimer": "純屬趣味，不是實力評分，也沒有任何研究根據。",
	"styleHeading": "場上的你",
	"strengthHeading": "招牌菜",
	"improveHeading": "還差一點鹽",
	"partnerHeading": "最佳搭檔",
	"guideKitchen": "複習廚房規則",
	"guideShots": "複習擊球術語",
	"guideHabits": "看看該做與不該做的習慣",
	"shareText": "我在匹克球場上是「{name}」：{tagline}\n你是哪一型？",
	"q1": {
		"prompt": "熱身時間，你實際上在做什麼？",
		"a": "站在底線全力平擊，看球能飛多遠",
		"b": "在廚房線前丁克，丁到有人問可以開始了嗎",
		"c": "一邊對打，一邊默默記下每個人的弱側"
	},
	"q2": {
		"prompt": "你們發球，對方回得很深，兩個人也都站上廚房線了。第三拍怎麼打？",
		"a": "放短，再帶點下旋，讓球賴在廚房裡不走",
		"b": "高吊過他們頭頂，再叫搭檔一起往前衝",
		"c": "平擊一顆穩穩過網，先求不失誤"
	},
	"q3": {
		"prompt": "比分報完，輪到你發球。你心裡想的是？",
		"a": "先進再說。只有一次機會，不急",
		"b": "這次換個旋轉，想看他們接到時的表情",
		"c": "又深又快，直接送到對方的弱側"
	},
	"q4": {
		"prompt": "丁克來回第十五拍，四個人都不敢眨眼。你會？",
		"a": "突然高高吊一顆，讓大家抬頭活動一下脖子",
		"b": "突然換方向，丁到沒人顧的那一角",
		"c": "繼續丁。我可以丁到場館關燈"
	},
	"q5": {
		"prompt": "對方把球打高了，就飄在你面前。你會？",
		"a": "扣殺。這顆球上面寫著我的名字",
		"b": "先不扣。看清楚空檔，再輕輕送過去",
		"c": "假裝要扣，最後輕輕放進廚房"
	},
	"q6": {
		"prompt": "對方一顆高吊球飛過你頭頂。你會？",
		"a": "追到底線，也回一顆一樣高的，再慢慢走回來",
		"b": "大喊「交換！」，音量大到隔壁場也跟著換",
		"c": "背對球網也要撈回去。怎麼過網的，別問"
	},
	"q7": {
		"prompt": "球往你和搭檔的正中間飛來。你會？",
		"a": "大喊「我的！」，喊的時候球已經打出去了",
		"b": "讓搭檔打，自己補好後面的空位",
		"c": "高吊到對方後場，讓兩個人都有時間站好"
	},
	"q8": {
		"prompt": "10 比 10，每一分都很關鍵。你會？",
		"a": "跟搭檔咬耳朵：他們太靠近網子，吊後面",
		"b": "拿出練了好幾個月、一次都還沒成功的那招",
		"c": "跟第一分一樣打。球又不知道現在幾比幾"
	}
}
```

en：

```json
"typeQuiz": {
	"metaTitle": "What's Your Pickleball Type? | Pickleball Guide",
	"metaDescription": "Eight on-court situations, six kitchen-inspired types. Are you a Slow Cooker or a Blowtorch? Just for fun, no sign-in needed.",
	"heading": "What's Your Pickleball Type?",
	"intro": "Every court has a Kitchen (Non-Volley Zone), and every player has a role in it. Picture eight situations and pick what you'd really do. There are no right answers.",
	"disclaimer": "Just for fun. This isn't a skill rating, and there's no research behind it.",
	"styleHeading": "You on the court",
	"strengthHeading": "Signature dish",
	"improveHeading": "Needs a pinch of salt",
	"partnerHeading": "Pairs well with",
	"guideKitchen": "Review the Kitchen rules",
	"guideShots": "Review the shot terms",
	"guideHabits": "See the dos and don'ts",
	"shareText": "On the pickleball court, I'm {name}. {tagline}\nWhat's your type?",
	"q1": {
		"prompt": "It's warm-up time. What are you actually doing?",
		"a": "Ripping drives from the baseline to see how far they go",
		"b": "Dinking at the Kitchen line until someone asks if we can start",
		"c": "Rallying politely while noting everyone's weaker side"
	},
	"q2": {
		"prompt": "Your team served, the return came back deep, and both opponents are at the Kitchen line. What's your third shot?",
		"a": "A soft drop with some backspin, so it moves into the Kitchen and won't leave",
		"b": "A lob over their heads, then \"Go, go, go!\" to my partner",
		"c": "A steady drive over the net. No drama, no mistakes"
	},
	"q3": {
		"prompt": "You've called the score and it's your serve. What's going through your head?",
		"a": "Just get it in. I only get one, so no rush",
		"b": "New spin this time. I want to see their faces",
		"c": "Deep, fast, and straight at the weaker side"
	},
	"q4": {
		"prompt": "Fifteen dinks into the rally, nobody dares to blink. What do you do?",
		"a": "Lob one sky-high. Everyone's neck could use a stretch",
		"b": "Change direction and dink to the corner nobody's watching",
		"c": "Keep dinking. I've got all night"
	},
	"q5": {
		"prompt": "They pop one up, and it's floating right in front of you. What do you do?",
		"a": "Smash it. That ball has my name on it",
		"b": "Wait a beat, find the gap, and place it there gently",
		"c": "Wind up for a smash, then drop it softly into the Kitchen"
	},
	"q6": {
		"prompt": "A lob sails over your head. What do you do?",
		"a": "Chase it down, send one back just as high, and stroll into position",
		"b": "Yell \"Switch!\" so loudly that the next court switches too",
		"c": "Scoop it back while facing the fence. Don't ask how it cleared the net"
	},
	"q7": {
		"prompt": "The ball is heading right between you and your partner. What do you do?",
		"a": "Shout \"Mine!\" about a second after I've hit it",
		"b": "Let my partner take it and cover the space behind",
		"c": "Lob it deep so we both have time to reset"
	},
	"q8": {
		"prompt": "It's 10-10, and every point counts. What do you do?",
		"a": "Whisper to my partner: \"They're crowding the net. Go over them.\"",
		"b": "Bring out the shot I've practiced for months and never once landed",
		"c": "Play it like the first point. The ball doesn't know the score"
	}
}
```

### `playerTypes`（新的頂層 key，接在 `typeQuiz` 之後；只在伺服器端使用）

zh-TW：

```json
"playerTypes": {
	"slowCooker": {
		"metaTitle": "小火慢燉型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "不急。這一分，我還可以再燉十拍。做 8 題，看看你是哪一型球友。",
		"name": "小火慢燉型",
		"tagline": "不急。這一分，我還可以再燉十拍。",
		"style": "你守在廚房線前，一顆一顆丁克，像在顧一鍋湯。對手在等你失誤，等到最後，失誤的是他們自己。",
		"strength": "耐心和手感。球又低又軟，對手想攻也找不到地方施力。",
		"improve": "湯燉好了就要端上桌。對方把球打高時，記得把火開大，把這一分收下來。",
		"partner": "你把對手燉到手軟，球一飄高，搭檔就開大火收尾。"
	},
	"blowtorch": {
		"metaTitle": "大火快炒型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "大火開下去，三拍之內上菜。做 8 題，看看你是哪一型球友。",
		"name": "大火快炒型",
		"tagline": "大火開下去，三拍之內上菜。",
		"style": "能平擊就不放短，能扣殺就不丁克。你一準備揮拍，對面兩個人就很有默契地往後退半步。",
		"strength": "進攻果斷。對方把球打高的那一刻，這一分差不多就結束了。",
		"improve": "不是每道菜都要開大火。多加幾顆丁克，你的重砲會更難猜。",
		"partner": "搭檔耐心把球燉到對方打高，你只要準備好點火。"
	},
	"pizzaTosser": {
		"metaTitle": "甩餅師傅型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "沒有什麼是往上甩一顆不能解決的。做 8 題，看看你是哪一型球友。",
		"name": "甩餅師傅型",
		"tagline": "沒有什麼是往上甩一顆不能解決的。",
		"style": "別人的球在球網的高度飛，你的球在天花板的高度飛。對手剛在廚房線站穩，就得轉身往後跑。",
		"strength": "改變節奏。一顆高吊球，就能把對方的攻勢和站位一起打散。",
		"improve": "餅甩得不夠遠，就是送對方一顆扣殺。先想深度，再想高度。",
		"partner": "你把球甩上天，萬一落得太短，搭檔會把對方的扣殺救回來。"
	},
	"secretSauce": {
		"metaTitle": "獨門醬汁型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "配方不能說。老實說，我自己也不太確定。做 8 題，看看你是哪一型球友。",
		"name": "獨門醬汁型",
		"tagline": "配方不能說。老實說，我自己也不太確定。",
		"style": "上旋、下旋、假扣真放短，你的球落地之後才開始表演。對手拍子都揮了，才發現球不在那裡。",
		"strength": "變化多。對手很難連續兩次猜中你要做什麼。",
		"improve": "醬汁再好，也要有主菜。先練好一顆穩定的基本球，再把變化加上去。",
		"partner": "你負責出其不意，搭檔負責記得這一分原本的計畫。"
	},
	"dishwasher": {
		"metaTitle": "洗碗機型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "再油的球，我都洗乾淨還給你。做 8 題，看看你是哪一型球友。",
		"name": "洗碗機型",
		"tagline": "再油的球，我都洗乾淨還給你。",
		"style": "平擊、扣殺、擦網球，丟進來的你都收，再乾乾淨淨送回去。打到後來，對手會開始數你們這邊到底有幾個人。",
		"strength": "腳步和穩定。你得分的方式，是讓對手再多打一顆，然後再多打一顆。",
		"improve": "不用每一顆都客氣地還回去。機會來了就主動進攻，別只等對方失誤。",
		"partner": "搭檔一顆高吊球飛上去，你剛好有時間跑回定位。"
	},
	"headChef": {
		"metaTitle": "主廚型：你是哪一型球友？ | 匹克球指南",
		"metaDescription": "「我的！」「你的！」「上菜！」做 8 題，看看你是哪一型球友。",
		"name": "主廚型",
		"tagline": "「我的！」「你的！」「上菜！」",
		"style": "你一邊打球，一邊指揮出菜。球還沒過網，你已經知道該往哪裡打、搭檔該站哪裡。",
		"strength": "看得懂整個球場。你會找出對手的弱側，也不會讓自己這邊留下空位。",
		"improve": "主廚不必每道菜都自己炒。留點空間給搭檔，也讓搭檔喊一次「我的！」。",
		"partner": "你把這一分安排得清清楚楚，搭檔再加一味沒人料到的。"
	}
}
```

en：

```json
"playerTypes": {
	"slowCooker": {
		"metaTitle": "The Slow Cooker: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "No rush. I can let this point simmer for ten more dinks. Answer 8 questions to find your own type.",
		"name": "The Slow Cooker",
		"tagline": "No rush. I can let this point simmer for ten more dinks.",
		"style": "You settle in at the Kitchen (Non-Volley Zone) line and dink, and dink, and dink, like someone watching a pot of soup. Opponents wait for you to miss. Then they miss.",
		"strength": "Patience and touch. You keep the ball so low and soft that there's nothing to attack.",
		"improve": "Sooner or later, soup has to be served. When they pop the ball up, turn up the heat and finish the point.",
		"partner": "You wear them down. The moment a ball floats up, your partner finishes the job."
	},
	"blowtorch": {
		"metaTitle": "The Blowtorch: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "Dinner is served in three shots or less. Answer 8 questions to find your own type.",
		"name": "The Blowtorch",
		"tagline": "Dinner is served in three shots or less.",
		"style": "If it can be driven, you drive it. If it can be smashed, you already have. When you wind up, the other side quietly takes half a step back.",
		"strength": "You commit. When a ball pops up, the point is pretty much over.",
		"improve": "Not every dish needs an open flame. Mix in some dinks, and your big shots get much harder to read.",
		"partner": "Your partner simmers until someone pops one up. All you have to do is light it."
	},
	"pizzaTosser": {
		"metaTitle": "The Pizza Tosser: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "There's no problem a good high toss can't fix. Answer 8 questions to find your own type.",
		"name": "The Pizza Tosser",
		"tagline": "There's no problem a good high toss can't fix.",
		"style": "Other people's shots fly at net height. Yours fly at ceiling height. Just as your opponents get settled at the Kitchen (Non-Volley Zone) line, they have to turn and run.",
		"strength": "You change the pace. One lob breaks up their attack and their formation.",
		"improve": "A short lob is a free smash for the other side. Think depth first, height second.",
		"partner": "You send it to the ceiling. If it comes down short, your partner digs out the smash."
	},
	"secretSauce": {
		"metaTitle": "The Secret Sauce: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "The recipe is a secret. Honestly, even I'm not sure what's in it. Answer 8 questions to find your own type.",
		"name": "The Secret Sauce",
		"tagline": "The recipe is a secret. Honestly, even I'm not sure what's in it.",
		"style": "Topspin, backspin, a huge windup that turns into a soft drop. Your ball saves its best trick for after the bounce, and opponents swing at where it was supposed to be.",
		"strength": "Variety. Nobody guesses you right twice in a row.",
		"improve": "Sauce needs something to go on. Build one shot you can count on, then add the flavor.",
		"partner": "You bring the surprises. Your partner remembers what the plan was."
	},
	"dishwasher": {
		"metaTitle": "The Dishwasher: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "Send me your worst. It's coming back spotless. Answer 8 questions to find your own type.",
		"name": "The Dishwasher",
		"tagline": "Send me your worst. It's coming back spotless.",
		"style": "Drives, smashes, balls that clip the net: whatever they load in, you send back clean. By the end of the rally, they're counting how many of you there are.",
		"strength": "Footwork and consistency. You win points by making them hit one more ball, and then one more.",
		"improve": "You don't have to politely return everything. When you get a chance, attack instead of waiting for a mistake.",
		"partner": "One lob from your partner buys you just enough time to get back into position."
	},
	"headChef": {
		"metaTitle": "The Head Chef: What's Your Pickleball Type? | Pickleball Guide",
		"metaDescription": "\"Mine!\" \"Yours!\" \"Order up!\" Answer 8 questions to find your own type.",
		"name": "The Head Chef",
		"tagline": "\"Mine!\" \"Yours!\" \"Order up!\"",
		"style": "You play and call the orders at the same time. Before the ball crosses the net, you know where it should go and where your partner should stand.",
		"strength": "You read the whole court. You find their weaker side and never leave a gap on yours.",
		"improve": "A head chef doesn't cook every dish. Give your partner some room, and let them call \"Mine!\" once in a while.",
		"partner": "You plan the point. Your partner adds the one ingredient nobody saw coming."
	}
}
```

用語：雙打互換左右位置寫「交換」，因為站內的「換邊」專指換邊發球（side out）；英文為 Switch，沒有這個問題。

廚房全稱規則：術語表規定測驗的閱讀單位是「每一題」，那是給規則測驗的；球友類型測驗是**刻意的例外，以整頁為閱讀單位**。它一定從第 1 題開始，說明文字與每一題都在同一頁、作答期間不會移除，所以由說明寫一次 `the Kitchen (Non-Volley Zone)`，q1、q2、q5 只寫 `the Kitchen`；逐題重複會讓短句變長，也打斷語氣。結果頁可能直接進入，各為一個單位，內文提到廚房的 `slowCooker`、`pizzaTosser` 各在第一處寫全稱。這個例外要在封存時補進術語表。

### 新增翻譯用語

封存時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 你是哪一型球友？ | What's Your Pickleball Type? | 測驗名稱；內文用 pickleball type（來源 change `add-player-type-quiz`） |
| 小火慢燉型／大火快炒型／甩餅師傅型 | The Slow Cooker／The Blowtorch／The Pizza Tosser | 型別名稱，不直譯（來源同上） |
| 獨門醬汁型／洗碗機型／主廚型 | The Secret Sauce／The Dishwasher／The Head Chef | 同上（來源同上） |
| 場上的你／招牌菜／還差一點鹽／最佳搭檔（結果頁段落） | You on the court／Signature dish／Needs a pinch of salt／Pairs well with | 廚房主題的段落標題；統計頁的「最常搭檔」仍為 Top partner（來源同上） |
| 我也要測 | Find my type | 按鈕（來源同上） |
| 分享給球友 | Share with friends | 按鈕（來源同上） |
| 交換（雙打互換左右位置時的喊聲） | Switch! | 不寫「換邊」，與換邊發球（side out）區隔（來源同上） |

同時在術語表的「Kitchen 全稱規則」段末追加一句：「球友類型測驗（`/quiz/type`）為例外，以整頁為一個單位，由頁首說明寫全稱，各題不重複；六個結果頁各為一個單位（來源 change `add-player-type-quiz`）。」

## Goals

- 一分鐘內做完，結果有趣、不傷人，能拿去和搭檔比對。
- 朋友點開連結就看得懂，並能立刻自己測。
- 六型機會接近，相同作答結果相同。
- 不影響 `/quiz`、每日挑戰與對戰分配。

## Non-Goals

- 每型專屬預覽圖、雙打默契配對、作答統計。
- 保存結果、帶入名單或強度、與帳號同步。
- 改動 navbar、首頁或題庫。

## Decisions

### Decision D1：六型以「廚房人格」為主題

**Choice**：六型都是廚房角色，各對應站內已有的打法（出處見 Context 1）：

| 型別 | 打法 | 最佳搭檔 | 指南段落 |
|---|---|---|---|
| `slowCooker` 小火慢燉型 | 丁克、耐心 | `blowtorch` | `kitchen` |
| `blowtorch` 大火快炒型 | 平擊、扣殺 | `slowCooker` | `habits` |
| `pizzaTosser` 甩餅師傅型 | 高吊球、改變節奏 | `dishwasher` | `shots` |
| `secretSauce` 獨門醬汁型 | 旋轉、誘敵、放短 | `headChef` | `shots` |
| `dishwasher` 洗碗機型 | 腳步、防守、穩定 | `pizzaTosser` | `habits` |
| `headChef` 主廚型 | 預判、瞄準弱側、站位與分工 | `secretSauce` | `habits` |

最佳搭檔兩兩成對，兩個人比對結果時不會出現單方面配對。

**Rationale**：廚房（Kitchen）是匹克球最特別的場地用語，中英都能用同一個雙關，沒打過的人也看得懂型別名稱。結果是角色而不是分數，沒有哪一型比較差。

**Alternatives considered**：
- 直接用打法命名（丁克禪師、底線砲台）：沒打過的人看不懂。不選。
- 以壞習慣命名（廚房違規慣犯、喊 mine 不動的人）：研究中同類作法有題目被批評不當，也容易變成在笑別人。不選。
- 動物或食物：與匹克球無關，換成任何主題都成立。不選。

### Decision D2：權重平衡，同分由最後一題往前比

**Choice**：`lib/quiz/player-type.ts` 全文：

```ts
export const PLAYER_TYPES = [
	"slowCooker",
	"blowtorch",
	"pizzaTosser",
	"secretSauce",
	"dishwasher",
	"headChef",
] as const;

export type PlayerType = (typeof PLAYER_TYPES)[number];

/** 結果頁網址的代號。連結會被分享出去，上線後不可改名。 */
export const PLAYER_TYPE_SLUGS = {
	slowCooker: "slow-cooker",
	blowtorch: "blowtorch",
	pizzaTosser: "pizza-tosser",
	secretSauce: "secret-sauce",
	dishwasher: "dishwasher",
	headChef: "head-chef",
} as const satisfies Record<PlayerType, string>;

export type PlayerTypeSlug = (typeof PLAYER_TYPE_SLUGS)[PlayerType];

export function playerTypeFromSlug(slug: string): PlayerType | null {
	return PLAYER_TYPES.find((type) => PLAYER_TYPE_SLUGS[type] === slug) ?? null;
}

interface PlayerTypeProfile {
	/** 最佳搭檔，兩兩互為搭檔 */
	partner: PlayerType;
	/** 指南首頁的段落 id */
	guideAnchor: "kitchen" | "shots" | "habits";
}

export const PLAYER_TYPE_PROFILES: Record<PlayerType, PlayerTypeProfile> = {
	slowCooker: { partner: "blowtorch", guideAnchor: "kitchen" },
	blowtorch: { partner: "slowCooker", guideAnchor: "habits" },
	pizzaTosser: { partner: "dishwasher", guideAnchor: "shots" },
	secretSauce: { partner: "headChef", guideAnchor: "shots" },
	dishwasher: { partner: "pizzaTosser", guideAnchor: "habits" },
	headChef: { partner: "secretSauce", guideAnchor: "habits" },
};

/** 選項的 [主要傾向, 次要傾向]，分別得 2 分與 1 分 */
type TypeOption = readonly [PlayerType, PlayerType];

interface TypeQuestion {
	key: string;
	/** 依序對應翻譯檔的 a、b、c */
	options: readonly [TypeOption, TypeOption, TypeOption];
}

export const TYPE_OPTION_KEYS = ["a", "b", "c"] as const;

// 每題的三個選項合起來，六型各出現一次；8 題下來，每一型都有 4 次主要、4 次次要，
// 機會才會平均。改動任何一格都要重看 player-type.test.ts 的占比。
export const TYPE_QUESTIONS = [
	{ key: "q1", options: [["blowtorch", "pizzaTosser"], ["slowCooker", "secretSauce"], ["headChef", "dishwasher"]] },
	{ key: "q2", options: [["secretSauce", "slowCooker"], ["pizzaTosser", "headChef"], ["dishwasher", "blowtorch"]] },
	{ key: "q3", options: [["dishwasher", "slowCooker"], ["secretSauce", "pizzaTosser"], ["blowtorch", "headChef"]] },
	{ key: "q4", options: [["pizzaTosser", "blowtorch"], ["headChef", "secretSauce"], ["slowCooker", "dishwasher"]] },
	{ key: "q5", options: [["blowtorch", "pizzaTosser"], ["slowCooker", "headChef"], ["secretSauce", "dishwasher"]] },
	{ key: "q6", options: [["pizzaTosser", "slowCooker"], ["headChef", "blowtorch"], ["dishwasher", "secretSauce"]] },
	{ key: "q7", options: [["blowtorch", "secretSauce"], ["dishwasher", "headChef"], ["pizzaTosser", "slowCooker"]] },
	{ key: "q8", options: [["headChef", "pizzaTosser"], ["secretSauce", "blowtorch"], ["slowCooker", "dishwasher"]] },
] as const satisfies readonly TypeQuestion[];

function pointsFor(type: PlayerType, [primary, secondary]: TypeOption): number {
	if (type === primary) return 2;
	if (type === secondary) return 1;
	return 0;
}

function keepHighest(types: readonly PlayerType[], pointsOf: (type: PlayerType) => number): readonly PlayerType[] {
	const highest = Math.max(...types.map(pointsOf));
	return types.filter((type) => pointsOf(type) === highest);
}

/**
 * 由每題所選的選項索引（0～2）算出型別。
 * 同分時從最後一題往前比，留下在該題得分較高的型別。同一個選項給兩型的分數不同，
 * 得分最高的型別不可能每題都相同，所以最後一定只剩一個。
 */
export function resolvePlayerType(answers: readonly number[]): PlayerType {
	const chosen: TypeOption[] = TYPE_QUESTIONS.map((question, index) => question.options[answers[index]]);
	let candidates = keepHighest(PLAYER_TYPES, (type) =>
		chosen.reduce((sum, option) => sum + pointsFor(type, option), 0),
	);
	for (const option of [...chosen].reverse()) {
		candidates = keepHighest(candidates, (type) => pointsFor(type, option));
	}
	return candidates[0];
}
```

檔案開頭另加一行註解：`// 球友類型測驗的型別、題目權重與計分；題目與說明文字在翻譯檔的 typeQuiz、playerTypes。`

**Rationale**：每題六型各出現一次且各型主要、次要次數相同，不必調參數就能讓機會接近。只有三個選項，375×667 下中文不必捲動就能看完；英文句子較長，第三個選項要小幅捲動才看得完整（以本文案與相同尺寸的靜態 HTML 量測：選項下緣中文最多 591px，英文 699～786px，系統字型、屬近似值），可以接受，不為此縮短說明或移動趣味說明。同分規則只靠作答內容，不用固定的優先順序，否則排在前面的型別會偏多。

**Alternatives considered**：
- 每題四個選項：32 個選項無法平分給六型，要另外調權重。不選。
- 每個選項只對一型：同分很多，結果多半由同分規則決定。不選。
- 多向度計分（像 MBTI）：八題撐不起多個向度，也容易讓人以為有研究依據。不選。
- 隨機打破同分：同樣的作答會得到不同結果。不選。

### Decision D3：文案放翻譯檔的兩個伺服器端 namespace

**Choice**：題目與頁面文字在 `typeQuiz`，型別說明在 `playerTypes`，兩者都不登記為 client namespace。伺服器端把題目取成字串後以 props 傳給 `PlayerTypeQuiz`；client 元件需要的六個短句與 `/quiz` 的入口文字放 `quiz.type`，沿用既有的 `CLIENT_NAMESPACES.quiz`。登記表不變，只是多兩個頁面傳入，所以 `i18n`「登記的範圍」的傳入位置由逐一列出改為 `app/[locale]/quiz/` 下的每個 `page.tsx`。

`i18n/page-metadata.ts` 的 `PageNamespace` 加 `"typeQuiz"` 與 `` `playerTypes.${PlayerType}` ``（`import type { PlayerType } from "@/lib/quiz/player-type"`）。

**Rationale**：評選時建議放資料模組，但中文資料模組必須加入「只減不增」的允許清單；翻譯檔已有中英 key 一致、英文不含中日韓字元等守門，不必另寫。題目與型別說明共約 8 KB，不會放進送往瀏覽器的翻譯資料。

**Alternatives considered**：
- 每語系一個資料模組：要放寬允許清單規則並改三支守門測試。不選。
- 全部放 `quiz` namespace：`/quiz` 與每日挑戰會多送用不到的題目與說明，深度也會超過 3 層。不選。
- 新增 client 範圍：要增加登記的範圍，並改 `i18n`「client 元件只收到所需的 namespace」的範圍數與測試，只為六個短句不值得。不選。

### Decision D4：作答元件只保存一個作答陣列

**Choice**：`components/quiz/PlayerTypeQuiz.tsx` 全文：

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { PLAYER_TYPE_SLUGS, resolvePlayerType } from "@/lib/quiz/player-type";
import { cn } from "@/lib/utils";

export interface PlayerTypeQuestionText {
	prompt: string;
	options: readonly string[];
}

interface PlayerTypeQuizProps {
	/** 由伺服器端依語系取好的題目，順序與 TYPE_QUESTIONS 相同 */
	questions: readonly PlayerTypeQuestionText[];
}

export function PlayerTypeQuiz({ questions }: PlayerTypeQuizProps) {
	const t = useTranslations("quiz");
	const router = useRouter();
	const [answers, setAnswers] = useState<readonly number[]>([]);
	const headingRef = useRef<HTMLHeadingElement>(null);

	const total = questions.length;
	const isFinished = answers.length === total;
	// 選完最後一題後停在該題，直到結果頁載入
	const currentIndex = Math.min(answers.length, total - 1);
	const previousIndexRef = useRef(currentIndex);
	const question = questions[currentIndex];

	// 與前一題比較而不是用「是否首次執行」判斷，理由同 QuizShell：Strict Mode 會重跑 effect
	useEffect(() => {
		if (previousIndexRef.current === currentIndex) return;
		previousIndexRef.current = currentIndex;
		headingRef.current?.focus({ preventScroll: true });
		headingRef.current?.scrollIntoView({ block: "nearest" });
	}, [currentIndex]);

	function handleSelect(option: number) {
		if (isFinished) return;
		const nextAnswers = [...answers, option];
		setAnswers(nextAnswers);
		if (nextAnswers.length === total) {
			const slug = PLAYER_TYPE_SLUGS[resolvePlayerType(nextAnswers)];
			router.push(`/quiz/type/${slug}`, { transitionTypes: ["nav-forward"] });
		}
	}

	return (
		<div className="flex flex-col gap-6">
			<div
				role="progressbar"
				aria-label={t("progressBarLabel")}
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={answers.length}
				className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
			>
				<div
					className="h-full rounded-full bg-primary transition-all duration-300"
					style={{ width: `${(answers.length / total) * 100}%` }}
				/>
			</div>

			<p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
				{t("progress", { current: currentIndex + 1, total })}
			</p>
			<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold leading-snug">
				{question.prompt}
			</h2>
			{/* 換題時整組重新掛載，剛按過的選項才不會把 hover 或焦點樣式留在下一題 */}
			<div key={currentIndex} className="flex flex-col gap-3">
				{question.options.map((option, index) => (
					<button
						key={option}
						type="button"
						// 不用 disabled：按下的選項會失去焦點；也不用 opacity：焦點框會跟著變淡
						aria-disabled={isFinished}
						onClick={() => handleSelect(index)}
						className={cn(
							"w-full rounded-lg border bg-background px-4 py-3 text-left text-sm font-medium transition-colors",
							isFinished
								? "cursor-default border-border/50 text-foreground/50"
								: "border-border hover:border-slate-400 hover:bg-muted",
						)}
					>
						{option}
					</button>
				))}
			</div>

			{answers.length > 0 && !isFinished && (
				<Button variant="ghost" className="self-start" onClick={() => setAnswers(answers.slice(0, -1))}>
					{t("type.previous")}
				</Button>
			)}
			<p role="status" className="min-h-5 text-sm text-muted-foreground">
				{isFinished ? t("type.loadingResult") : ""}
			</p>
		</div>
	);
}
```

**Rationale**：目前題號、進度與是否完成都由 `answers` 推得，不會互相矛盾。沒有亂數也不讀瀏覽器儲存，可以正常在伺服器渲染，第一題會出現在 HTML 中。從結果頁按瀏覽器的上一頁會重新掛載，從第 1 題開始。

**Alternatives considered**：
- 沿用 `useQuiz`、`QuestionCard`：它們以正解與揭曉為核心，這裡沒有對錯。不選。
- 選了之後要再按「下一題」：八題多八次點擊；按錯時已有「上一題」。不選。
- 「上一題」保留先前選擇的標示：要另外保存目前位置；重選只差一次點擊。不選。
- 抽出換題移動焦點的 hook：兩處各約 6 行，且要改 hooks 清單的主 spec。不選。
- 在同一頁顯示結果：沒有可分享的網址。不選。

### Decision D5：結果頁為 `[slug]` 靜態頁

**Choice**：`app/[locale]/quiz/type/page.tsx` 全文：

```tsx
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PlayerTypeQuiz } from "@/components/quiz/PlayerTypeQuiz";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { TYPE_OPTION_KEYS, TYPE_QUESTIONS } from "@/lib/quiz/player-type";

interface PlayerTypeQuizPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: PlayerTypeQuizPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "typeQuiz", { alternates: canonicalFor(locale, "/quiz/type") });
}

export default async function PlayerTypeQuizPage({ params }: PlayerTypeQuizPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "typeQuiz" });
	const messages = await getMessages();
	// typeQuiz 不登記為 client namespace：client 只需要題目文字，其餘文案由這裡輸出
	const questions = TYPE_QUESTIONS.map(({ key }) => ({
		prompt: t(`${key}.prompt`),
		options: TYPE_OPTION_KEYS.map((option) => t(`${key}.${option}`)),
	}));

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<div className="mb-8">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>
					<p className="mt-2 text-sm text-muted-foreground">{t("disclaimer")}</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<PlayerTypeQuiz questions={questions} />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
```

`app/[locale]/quiz/type/[slug]/page.tsx` 全文：

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { PlayerTypeActions } from "@/components/quiz/PlayerTypeActions";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { PLAYER_TYPE_PROFILES, PLAYER_TYPE_SLUGS, playerTypeFromSlug, type PlayerType } from "@/lib/quiz/player-type";

// 沒有列出的代號一律 404，不在執行期渲染
export const dynamicParams = false;

export function generateStaticParams() {
	return Object.values(PLAYER_TYPE_SLUGS).map((slug) => ({ slug }));
}

interface PlayerTypePageProps {
	params: Promise<{ locale: Locale; slug: string }>;
}

const GUIDE_LINK_KEYS = {
	kitchen: "guideKitchen",
	shots: "guideShots",
	habits: "guideHabits",
} as const;

function requirePlayerType(slug: string): PlayerType {
	return playerTypeFromSlug(slug) ?? notFound();
}

export async function generateMetadata({ params }: PlayerTypePageProps): Promise<Metadata> {
	const { locale, slug } = await params;
	const type = requirePlayerType(slug);
	return pageMetadata(locale, `playerTypes.${type}`, {
		alternates: canonicalFor(locale, `/quiz/type/${PLAYER_TYPE_SLUGS[type]}`),
	});
}

export default async function PlayerTypePage({ params }: PlayerTypePageProps) {
	const { locale, slug } = await params;
	setRequestLocale(locale);
	const type = requirePlayerType(slug);
	const { partner, guideAnchor } = PLAYER_TYPE_PROFILES[type];
	const t = await getTranslations({ locale, namespace: "typeQuiz" });
	const tTypes = await getTranslations({ locale, namespace: "playerTypes" });
	const messages = await getMessages();
	const name = tTypes(`${type}.name`);
	const tagline = tTypes(`${type}.tagline`);
	const sections = [
		{ heading: t("styleHeading"), text: tTypes(`${type}.style`) },
		{ heading: t("strengthHeading"), text: tTypes(`${type}.strength`) },
		{ heading: t("improveHeading"), text: tTypes(`${type}.improve`) },
	];

	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto flex max-w-[640px] flex-col gap-8 px-6 py-12">
				<div>
					<p className="text-sm font-medium text-muted-foreground">{t("heading")}</p>
					<h1 className="mt-2 font-outfit text-4xl font-bold tracking-tight">{name}</h1>
					<p className="mt-3 text-lg font-medium">{tagline}</p>
				</div>
				{sections.map(({ heading, text }) => (
					<section key={heading}>
						<h2 className="text-xl font-semibold">{heading}</h2>
						<p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
					</section>
				))}
				<section className="rounded-lg border px-4 py-4">
					<h2 className="text-xl font-semibold">{t("partnerHeading")}</h2>
					<p className="mt-2">
						<Link
							href={`/quiz/type/${PLAYER_TYPE_SLUGS[partner]}`}
							transitionTypes={["nav-forward"]}
							className="font-semibold underline underline-offset-4"
						>
							{tTypes(`${partner}.name`)}
						</Link>
					</p>
					<p className="mt-2 leading-relaxed text-muted-foreground">{tTypes(`${type}.partner`)}</p>
				</section>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<PlayerTypeActions slug={PLAYER_TYPE_SLUGS[type]} text={t("shareText", { name, tagline })} />
				</NextIntlClientProvider>
				<div className="flex flex-col items-start gap-3 text-sm">
					<Link
						href={`/#${guideAnchor}`}
						transitionTypes={["nav-back"]}
						className="font-medium underline underline-offset-4"
					>
						{t(GUIDE_LINK_KEYS[guideAnchor])}
					</Link>
					<p className="text-muted-foreground">{t("disclaimer")}</p>
				</div>
			</div>
		</main>
	);
}
```

`i18n/seo.ts` 的 `PUBLIC_PATHS` 在 `"/quiz/daily"` 之後依序加：

```ts
"/quiz/type",
"/quiz/type/slow-cooker",
"/quiz/type/blowtorch",
"/quiz/type/pizza-tosser",
"/quiz/type/secret-sauce",
"/quiz/type/dishwasher",
"/quiz/type/head-chef",
```

**Rationale**：路徑寫死在清單中，`canonicalFor` 的參數才有型別檢查；少列任何一型時 tsc 會失敗，多列時 `canonical.test.ts` 會失敗。`i18n`「每個頁面檔都已歸類」的規定是「頁面檔對應的路由恰為公開頁加三個不索引的頁面」，`[slug]` 對應的就是六個路由，所以規定仍成立，不需 MODIFIED。

**Alternatives considered**：
- 六個資料夾各一個 `page.tsx`：不必改守門測試，但有六份幾乎相同的檔案。不選。
- `/quiz/type?result=…`：頁面變成動態，且主要網址只能指向同一頁。不選。
- 結果頁設 `noindex`：研究顯示公開型別頁本身就是入口。不選。
- 指南連結另開分頁：錯題回顧要另開是因為會弄丟作答，結果頁沒有這個問題。不選。

### Decision D6：分享按鈕與入口

**Choice**：`components/quiz/PlayerTypeActions.tsx` 全文：

```tsx
"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import type { PlayerTypeSlug } from "@/lib/quiz/player-type";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

interface PlayerTypeActionsProps {
	slug: PlayerTypeSlug;
	/** 分享文字，由伺服器端依語系組好，不含網址 */
	text: string;
}

export function PlayerTypeActions({ slug, text }: PlayerTypeActionsProps) {
	const t = useTranslations("quiz.type");
	const locale = useLocale();
	const [isSharing, setIsSharing] = useState(false);
	const [result, setResult] = useState<ShareTextResult | null>(null);

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setResult(null);
		const url = `${window.location.origin}${getPathname({ href: `/quiz/type/${slug}`, locale })}`;
		setResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let message = "";
	if (result === "copied") message = t("shareCopied");
	if (result === "failed") message = t("shareFailed");

	return (
		<div className="flex w-full max-w-xs flex-col gap-3 self-center text-center">
			<Button
				size="lg"
				// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下。
				aria-disabled={isSharing}
				className="w-full aria-disabled:cursor-default aria-disabled:bg-primary/50"
				onClick={() => void handleShare()}
			>
				{t("share")}
			</Button>
			<p role="status" className="min-h-5 text-sm text-muted-foreground">
				{message}
			</p>
			<Button variant="outline" size="lg" className="w-full" asChild>
				<Link href="/quiz/type" transitionTypes={["nav-forward"]}>
					{t("takeQuiz")}
				</Link>
			</Button>
		</div>
	);
}
```

`/quiz` 入口：`app/[locale]/quiz/page.tsx` 在每日挑戰的 `Link` 之後加：

```tsx
<Link
	href="/quiz/type"
	transitionTypes={["nav-forward"]}
	className="mt-2 block w-fit text-sm font-medium underline underline-offset-4"
>
	{t("type.entryLink")}
</Link>
```

**Rationale**：分享文字由伺服器端組好，型別說明不必送到 client。網址在點擊時才組，不會有 hydration 不一致。按鈕包 `Link` 必須在 client 元件內（Context 8）。

**Alternatives considered**：
- 畫面上先顯示分享文字供選取（每日挑戰的作法）：這裡的內容就是標題與標語，頁面上已經看得到，複製失敗時用網址列即可。不選。
- 分享文字加上作答或百分比：沒有統計來源，也會洩漏作答內容。不選。
- 放進 navbar：窄螢幕已無空間。不選。

### Decision D7：`nextjs-pickball/CLAUDE.md` 的改動

「多語系」的「client namespace」一條，把 `quiz` 的「`app/[locale]/quiz/page.tsx` 包住 `QuizClient`」改為「`app/[locale]/quiz/` 下的每個 `page.tsx` 都傳」，該括號內其餘說明不變。

「目錄約定」的「每日挑戰」一條之後新增一條：

```
- **球友類型測驗**（`/quiz/type`、`/quiz/type/[slug]`）：`lib/quiz/player-type.ts` 放型別、網址代號、題目權重與計分；每題三個選項合計六型各一次、每型主要與次要各 4 次，改權重要維持這個平衡（`player-type.test.ts` 窮舉守住）。網址代號已被分享出去，**不可改名**；增減型別時同步 `i18n/seo.ts` 的 `PUBLIC_PATHS`。文案在翻譯檔的 `typeQuiz`（題目與頁面）與 `playerTypes`（型別說明），兩者只在 server 端使用、不登記 client namespace，client 用的短句在 `quiz.type`。只開打法的玩笑，不提年齡、體型、性別、初學者，每頁都要有「純屬趣味」說明。作答不保存
```

### Decision D8：TDD 分層與預期紅燈

| 檔案 | it 數 | 寫入時的預期 | 失敗原因 |
|---|---|---|---|
| `lib/quiz/player-type.test.ts` | 6 | 整檔載入失敗 | 模組不存在 |
| `components/quiz/PlayerTypeQuiz.test.tsx` | 4 | 整檔載入失敗 | 模組不存在 |
| `components/quiz/PlayerTypeActions.test.tsx` | 4 | 整檔載入失敗 | 模組不存在 |
| `app/[locale]/quiz/type/page.test.tsx` | 2 | 整檔載入失敗 | 模組不存在 |
| `app/[locale]/quiz/type/[slug]/page.test.tsx` | 3 | 整檔載入失敗 | 模組不存在 |
| `app/[locale]/quiz/type-entry.test.tsx` | 1 | 1 failed | 找不到連結 |

合計 6 檔、20 個 it，全部是真紅燈；「整檔載入失敗」時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。`canonical.test.ts`（整檔載入失敗）與 `sitemap.test.ts`（1 failed／1 passed）加入新路由後同樣先紅，隨頁面實作轉綠。`layout.metadata.test.ts` 加兩筆為 regression guard。E2E 由合併前 gate 驗收，不宣稱紅燈。

### Decision D9：審查處置

2026-12-23 獨立審查 warning 1、suggestion 4。D4～D6 的程式碼片段與本節不同之處，以本節與實際程式碼為準。

| 意見 | 處置 |
|---|---|
| W1 第 7 題連點兩下會誤選第 8 題，且沒有「上一題」可補救 | 選擇後 300ms 內選項為 `aria-disabled` 並忽略點擊，外觀不變。不用 `event.detail` 判斷：手機連點時的值沒有驗證 |
| S1 由往返快取還原時停在已完成的畫面 | `pageshow` 且 `persisted` 時清空作答。以單元測試模擬事件，沒有在瀏覽器重現 |
| S2 手機觸控高度低於 44px | 「上一題」、結果頁兩顆按鈕與指南連結加 `max-md:min-h-11`，英文 E2E 量高度 |
| S3 結果頁送出整份 `quiz` 翻譯（約 2.6 KB） | 維持現狀：量小，範圍登記方式與其他頁一致 |
| S4 `CLAUDE.md` 漏列 `lib/wait-at-most.ts` | 已補（檔案來自 `add-session-recap-image`） |

## Risks / Trade-offs

- [Risk] 好不好笑無法用測試判斷 → Mitigation: 文案集中在本檔，使用者可在推送前審閱；要改字只動翻譯檔。真的不滿意時，拿掉 `/quiz` 的入口連結即可先不曝光。
- [Risk] 被當成實力評分或有根據的測驗 → Mitigation: 測驗頁與每個結果頁都有趣味說明；不接強度分數、不顯示統計。
- [Risk] 快速連點可能多選一題 → Mitigation: 選擇後 300ms 內不接受下一次選擇（D9）。
- [Risk] 未知代號在 Workers 環境沒有回 404 → Mitigation: E2E 與 preview（tasks 7.8）各驗一次。
- [Risk] iPhone 的系統分享只能由真機確認 → Mitigation: 單元測試守住呼叫內容；列入 Open Questions。
- [Trade-off] 結果頁的 HTML 會帶整份 `quiz` 翻譯，實際只用到 4 個短句 → 接受；量小，且不必新增 client 範圍。
- [Trade-off] 所有型別共用同一張預覽圖 → 接受；聊天軟體的標題與描述仍是各型別自己的。

## Migration Plan

沒有資料與設定變更。回復方式為 revert 合併 commit；已分享出去的結果頁連結會變成 404。

## Open Questions

1. 文案是否合乎使用者的口味：不阻擋合併到本機 `pre-develop`，推送部署前請使用者看過「使用者可見文案」一節。
2. iPhone、Android 真機的系統分享畫面未驗證，需要實體裝置；不阻擋合併。
