# Design: add-warmup-timer

## Context

- 手機立在場邊，人在一兩公尺外看，手上可能拿著球拍。
- 計分板已有 `lib/scoreboard/screen-wake-lock.ts`，失敗時完全靜默，即時看板也在用。

## Goals

- 按一次開始，就能從頭跟到尾。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：時間由時間點相減

狀態只有「已累積的毫秒數」與「開始的時間點」，目前的動作與秒數都由兩者算出。分頁在背景被放慢時，回到前景仍然正確。跳過就是把累積時間設為下一個動作的開頭，不需另外記錄第幾個；下一個以畫面上的動作為準，畫面還沒更新時才不會多跳一個。計算是純函式，放在 `lib/warmup/clock.ts`。

### D2：沿用計分板的螢幕常亮

只在計時中持有，暫停、完成、離開頁面都放開。不支援時不提示，和計分板相同。

### D3：一顆主要按鈕

開始、暫停、繼續、再做一次是同一顆，焦點不會不見。「跳過這個」只在做到一半時出現；做完時它會消失，焦點若在它上面，先移到主要按鈕，不論是按跳過或自然做完。

### D4：念出換動作，不念秒數

`role="status"` 只在換動作與完成時改變內容。秒數用 `role="timer"`，預設不會自動念。

### D5：秒數與按鈕放在文字之上

每個動作的說明長短不同，英文在 320 寬最多五行。按鈕放在文字下面會隨動作上下跳；放在上面位置就固定，不必猜要保留多少高度。秒數只有數字用大字，單位用小字，才不會因為「seconds」折行而改變高度。

由頭開始時把計時區捲到導覽列下方，手機立好後不必再伸手滑；暫停與繼續不捲動。

### D6：動作與來源

動作取自 [Pickleball.com 訪問物理治療師 Mark Hamm 的暖身教學](https://pickleball.com/learn/a-step-by-step-warmup-routine-for-your-next-pickleball-match)（2024-08-31，13 個動作，多為 10～20 下，全長約 5 分鐘）。選其中 10 個；每個 30 秒是本站的安排，頁面上會寫明。不收：軀幹後仰、滑雪步、相撲深蹲（文字難說明，或與其他動作重複）。

「打完再拉筋」「先輕鬆對打短吊球」取自 [Pickleball.com 說明文件](https://pickleball.com/docs/en/article/how-do-you-warm-up-for-pickleball)。「覺得痛、頭暈或胸悶就停」「有舊傷先問醫師」是一般的安全提醒，來源沒有寫。

### D7：入口

練習菜單頁的說明之後放一個文字連結；工具總覽頁列在練習菜單之前。

### 審查處置（2026-12-29）

critical 1、warning 5、suggestion 9：

- critical：英文窄螢幕換動作時按鈕會跳動 → 依 D5 調整順序，E2E 改查 320 與 375 寬，並在剩一秒時再比一次。
- warning 全部修正：自然做完時的焦點、跳過以畫面上的動作為準、弓步說明、兩條沒有測試的要求。
- suggestion 全部採納；S9（tasks 勾選）於驗收時由 `land.sh` 一併記錄。

## 文案

| key | zh-TW | en |
|---|---|---|
| `warmup.metaTitle` | 匹克球 5 分鐘暖身：跟著倒數做 \| 匹克球指南 | 5-Minute Pickleball Warm-Up Timer \| Pickleball Guide |
| `warmup.metaDescription` | 上場前跟著畫面做 10 個動作，每個 30 秒，時間到自動換下一個。不用器材，在場邊就能做。 | Ten moves, 30 seconds each. The timer moves you to the next one automatically. No equipment needed, so you can do it courtside. |
| `warmup.heading` | 5 分鐘暖身 | 5-Minute Warm-Up |
| `warmup.intro` | 按下開始，把手機立在旁邊，跟著做就好。10 個動作，每個 30 秒，時間到會自動換下一個。 | Press start, prop up your phone, and follow along. There are 10 moves of 30 seconds each, and the timer switches for you. |
| `warmup.caution` | 動作放輕鬆。覺得痛、頭暈或胸悶就停下來。有舊傷、心臟疾病，或很久沒運動，先問過醫師。 | Keep it easy. Stop if anything hurts, or if you feel dizzy or tight in the chest. If you have an old injury or a heart condition, or haven't exercised in a while, check with your doctor first. |
| `warmup.source` | 動作整理自下面這篇教學，每個 30 秒是本站的安排。 | The moves come from the routine below. The 30-second timing is ours. |
| `warmup.sourceLink` | Pickleball.com：物理治療師示範的暖身（英文）<srOnly>（另開分頁）</srOnly> | Pickleball.com: a warm-up routine from a physical therapist<srOnly> (opens in a new tab)</srOnly> |
| `warmup.entryLink` | 上場前先暖身：跟著做 5 分鐘 | Warm up first: a 5-minute follow-along |
| `warmup.timerLabel` | 暖身計時 | Warm-up timer |
| `warmup.start` | 開始暖身 | Start |
| `warmup.pause` | 暫停 | Pause |
| `warmup.resume` | 繼續 | Resume |
| `warmup.again` | 再做一次 | Do it again |
| `warmup.skip` | 跳過這個 | Skip |
| `warmup.progress` | 第 {current}／{total} 個 | Move {current} of {total} |
| `warmup.seconds` | <big>{count}</big> 秒 | <big>{count}</big> {count, plural, one {second} other {seconds}} |
| `warmup.next` | 下一個：{name} | Next: {name} |
| `warmup.last` | 最後一個 | Last one |
| `warmup.doneTitle` | 暖身完成 | You're warmed up |
| `warmup.doneText` | 先跟球友在廚房線輕鬆打幾分鐘短吊球，再開始比賽。長時間的拉筋，留到打完再做。 | Trade easy dinks at the Kitchen line for a few minutes before you play. Save long stretches for after the game. |
| `warmup.listTitle` | 10 個動作 | The 10 moves |
| `warmup.jog.name` | 原地慢跑 | Jog in place |
| `warmup.jog.text` | 放輕鬆跑，讓身體熱起來。 | Keep it light, just enough to warm up. |
| `warmup.highKnees.name` | 抬膝 | High knees |
| `warmup.highKnees.text` | 兩手往前伸平，左右輪流抬膝蓋。用走的或用跳的都可以。 | Hold your arms straight out in front and lift one knee at a time. March or hop. |
| `warmup.buttKicks.name` | 後踢 | Butt kicks |
| `warmup.buttKicks.text` | 腳跟輪流往屁股踢，膝蓋不要往前抬。 | Kick your heels up toward your backside. Don't let your knees drift forward. |
| `warmup.straightKicks.name` | 直腿前踢 | Straight-leg kicks |
| `warmup.straightKicks.text` | 兩手往前伸平，腿伸直，輪流往前踢。踢到舒服的高度就好。 | Hold your arms straight out in front and kick one straight leg up at a time. Go only as high as is comfortable. |
| `warmup.sideBends.name` | 側彎 | Side bends |
| `warmup.sideBends.text` | 兩手舉高，身體慢慢往左彎，再往右彎。 | Reach both arms overhead and lean slowly to the left, then to the right. |
| `warmup.heelRaises.name` | 踮腳尖 | Heel raises |
| `warmup.heelRaises.text` | 慢慢踮高，再慢慢放下。站不穩就扶著牆或圍網。 | Rise onto your toes, then lower slowly. Hold on to a wall or fence if you need to. |
| `warmup.sideLunges.name` | 側弓步 | Side lunges |
| `warmup.sideLunges.text` | 往旁邊跨一大步，彎那一側的膝蓋，蹲到舒服的深度，另一隻腳伸直。左右輪流。 | Take a wide step to the side and bend that knee, only as low as is comfortable. Keep the other leg straight. Switch sides each time. |
| `warmup.lunges.name` | 前後弓步 | Front and back lunges |
| `warmup.lunges.text` | 往前跨一步，兩膝彎曲往下蹲，舒服的深度就好。站回來，同一隻腳再往後跨一步。做幾次就換腳。 | Step forward and bend both knees, only as low as is comfortable. Stand up, then step the same leg back and repeat. Switch legs after a few. |
| `warmup.armCircles.name` | 手臂畫圈 | Arm circles |
| `warmup.armCircles.text` | 兩手往旁邊伸平，先往前畫圈，再往後畫圈。 | Hold your arms out to the sides. Circle forward, then backward. |
| `warmup.wrists.name` | 手腕伸展 | Wrist stretch |
| `warmup.wrists.text` | 手臂伸直，用另一隻手輕輕把手掌往後扳，再往下壓。換手。 | Hold one arm out and use your other hand to ease the palm back, then down. Switch hands. |
| `tools.warmup.name` | 5 分鐘暖身 | 5-minute warm-up |
| `tools.warmup.text` | 上場前跟著倒數做 10 個動作，不用器材。 | Follow the timer through 10 moves before you play. No equipment. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 暖身 | warm-up（動詞 warm up） |
| 弓步 | lunge |

## Risks

- [Risk] 動作做錯而受傷 → Mitigation：都是不負重的一般動作，頁首有注意事項，抬腿與弓步都寫明「舒服的高度／深度就好」。
- [Risk] 螢幕常亮在部分手機無效 → Mitigation：回到畫面時時間仍正確；列入真機確認。
