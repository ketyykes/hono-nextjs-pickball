# Test Plan: guide-quiz-rules-corrections

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest 的 it 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。斷言片段的完整清單見 design「Decision: 測試設計」的「斷言片段」表，本檔每列的 Assertion 為摘要，兩者不一致時以 design 為準。
> 真紅燈只來自單元測試：每個 TDD 列在內容修正前執行必紅（propose 時以 design 定稿對 `main@0667e797` 的內容模擬：16 個 TDD 列改前皆不成立、改後皆成立；2 個 regression guard 前後皆成立）。若某列在實作前執行就綠燈，誠實改標 regression guard，**不得改斷言偽造紅燈**。
> 本 change **不新增、不修改 E2E**；既有 E2E 由 coordinator 在合併前全瀏覽器 gate 跑一次作為零迴歸守門，實作期間只做 `playwright test --list` 載入檢查。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`

## quiz

### Requirement: 測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致（ADDED）

測試檔：`nextjs-pickball/data/quiz/questions.rules.test.ts`（匯入 `QUESTION_BANK` 自 `./questions`、`QUESTION_BANK_EN` 自 `./questions.en`；以 id 取題，找不到時以 id 命名的訊息失敗）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| serve-05 發球落在 Kitchen 線的結果為失去發球權 | 發球題與規則書一致 | 中文選項 0 `toBe`「失誤，失去發球權」且不含「換邊」，解說含「失去發球權」「單打」「第一發球員」「第二發球員」；英文選項 0 `toBe` `Fault, loss of serve`，解說含 `loses the serve`、`in singles`、`server 1`、`server 2` → 改前中文選項為「失誤，換邊發球」即紅 | golden path：使用者指定的首要錯誤 | unit |
| serve-01 三項揮拍限制只適用凌空發球且不以肚臍定義腰部 | 發球題與規則書一致 | 中文題目含「凌空發球」、解說含「落地發球」「不受這三項限制」「拍頭最高點不得高於手腕關節最高處」、題目＋解說不含「肚臍」「下手式」「擊球點」；英文題目含 `volley serve`、解說含 `drop serve is exempt`、`highest part of the wrist joint`、題目＋解說不符合 `/navel\|underhand/i` → 改前紅 | golden path | unit |
| serve-02 發球站位只在擊球瞬間判定且延長線本身合法 | 發球題與規則書一致 | 中文題目含「擊球瞬間」、解說含「著地」「踩在延長線上不算犯規」、題目＋解說不含「直到球被擊出」「延伸線」；英文題目含 `At the moment the serve is hit`、解說含 `on the ground`、`imaginary extensions of the sideline and centerline`、`touching an extension itself is legal`、`may touch the ground outside the imaginary extensions`，題目＋解說不含 `until the ball is struck`、解說不含 `neither foot may be outside` → 改前紅 | golden path；是非題改寫題目，與 regression guard 合看真假不變 | unit |
| score-01 接球方贏得 rally 的結果依單打與雙打發球員而定 | 計分題與規則書一致 | 中文解說含「不得分」「單打」「第一發球員」「第二發球員輸球才換邊」、不含「只會獲得發球權」；英文解說含 `scores nothing`、`in singles`、`server 1`、`only when server 2 loses a rally`、不含 `at most` → 改前紅 | golden path | unit |
| score-03 報分以發球方與接球方稱呼 | 計分題與規則書一致 | 中文解說含「發球方分數–接球方分數」、不含「我方」「對方」；英文解說含 `serving side score – receiving side score`（英文不改，同 it 內守門）→ 改前中文紅 | golden path（僅中文修正） | unit |
| score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2 | 計分題與規則書一致 | 中文解說含「每次換邊後」「依比分應站在右側」「0-0-2」「每局開局時，首發方只有一位發球員」「2 號輸球才換邊」（守門）、不含「每隊各有 1 號和 2 號發球員」「再失去才換邊」（守門）；英文解說含 `After each side out`、`according to the team's score`、`0-0-2`、`when server 2 loses a rally`（守門）、不含 `Each team has a server 1 and a server 2`、`also loses` → 改前紅 | golden path：常見誤解 | unit |
| foul-04 接球方隊友場內場外皆可站 | 站位題與規則書一致 | 中文選項 0 含「場外」、解說含「場內場外」、兩者合併不含「場內任何合法位置」；英文選項 0 與解說皆含 `off the court`、合併不含 `Any legal position on the court` → 改前紅 | golden path | unit |
| 勘誤題目的題型、選項數與正解不變 | 勘誤不改變題目結構與正解 | 兩語系皆存在七題；`serve-05`、`serve-01`、`score-01`、`score-04`、`foul-04` 為單選、4 個選項、`correctIndex` 0；`serve-02`、`score-03` 為是非、`correct` 為 `true` → 改前改後皆綠：**regression guard** | 守住「正解索引與真假一律不變」 | unit |
| 英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致（既有 `data/quiz/questions.en.test.ts`，不改檔） | 勘誤不改變題目結構與正解 | 不變 → **regression guard** | 既有結構一致性 | unit |
| two-bounce-03 兩語系皆說明前兩拍須落地 | 已對齊的兩跳規則題維持正確說法 | 中文解說含「前兩拍」；英文解說含 `the first two shots of every rally` → 改前改後皆綠：**regression guard** | 核對 L8 已改的英文與查證一致 | unit |

### Requirement: 題庫依語系分為資料模組（MODIFIED）

本文只把中文題庫的「內容不變」改為「除勘誤外不變」；四個 Scenario 原文不變，既有測試照綠。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文題庫與中文題庫的題目 id、題型、選項數與正解逐題一致（既有，不改檔） | 中英題庫逐題結構一致 | 不變 → **regression guard** | 勘誤後結構仍一致 | unit |
| 英文題庫的題目、選項與解說皆為非空且不含中日韓字元（既有，不改檔） | 英文題庫文字完整且不含中日韓字元 | 不變；英文定稿不含中日韓、單選選項不重複 → **regression guard** | 定稿英文的守門 | unit |
| 英文題庫 serve-04 同樣反映廢除 Let serve 的新規（既有，不改檔） | 英文 serve-04 反映 2021 後新規 | 不變 → **regression guard** | `serve-04` 不在範圍 | unit |
| 英文題庫只以型別匯入中文題庫（既有 `components/quiz/question-bank-imports.test.ts`，不改檔） | 英文題庫只以型別匯入中文題庫 | 不變 → **regression guard** | 匯入方式不動 | unit |

## pickleball-guide-page

### Requirement: 指南的規則敘述與 2026 USA Pickleball 規則書一致（ADDED）

測試檔：`nextjs-pickball/messages/guide-rules.test.ts`（以值匯入 `@/messages/zh-TW.json`、`@/messages/en.json`、`@/data/guide/brands`、`@/data/guide/brands.en`；JOOLA 以 `name === "JOOLA"` 取筆，找不到時明確失敗）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| starter.tip 室內球孔洞較大、室外球孔洞較小 | 器材與品牌敘述正確 | 中文含「室內球孔洞較大」「室外球孔洞較小且較多」、不含「室內球孔洞較小」「室外球孔洞較大」；英文含 `indoor balls have larger holes`、`outdoor balls have smaller, more numerous holes`、不含 `indoor balls have smaller holes`、`outdoor balls have larger holes` → 改前紅 | golden path：與測驗 `equip-04` 矛盾 | unit |
| JOOLA 產地兩語系皆為美國並註明源自德國桌球品牌 | 器材與品牌敘述正確 | `brands` 的 JOOLA `origin` `toBe`「🇺🇸 美國（源自德國桌球品牌）」、`brandsEn` `toBe` `🇺🇸 USA (originally a German table tennis brand)`；`guide.twMarket.tip` 中文含「JOOLA 等美國品牌」、英文含 `JOOLA and other American brands` → 改前紅 | golden path：同頁前後矛盾 | unit |
| scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定 | 計分敘述正確 | 中文含「也不得分」「發球員失去發球權」「第一發球員」「第二發球員」「單打」（守門）「單打的發球員或雙打的第二發球員輸球時」、不含「只是拿回發球權」「單打，或雙打的第二發球員」；英文含 `scores nothing`、`the server loses the serve`、`side out`、`first server`、`second server`、`in singles`（守門）、不含 `wins back the serve` → 改前紅 | golden path | unit |
| scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則 | 計分敘述正確 | 中文含「決勝分也不例外」「暫行規則」「主辦單位決定」「USA Pickleball 全國錦標賽」、不含「決勝分仍須由發球方取得」「僅限部分錦標賽」；英文含 `including the game-winning point`、`provisional rule`、`tournament directors decide`、`USA Pickleball National Championships`、不含 `must still be won by the serving side`、`only in some tournaments` → 改前紅 | golden path | unit |
| serve.p1 下手方式與三項限制只適用凌空發球 | 發球敘述正確 | 中文含「不像網球有第二發」「凌空發球（球未落地就擊球）必須以」「球拍須呈明顯的向上弧線」「球不得高於腰部」「拍頭最高點不得高於手腕關節最高處」、不含「匹克球的發球必須以」「沒有「第二發」」「手臂揮動」「擊球點必須低於腰部」；英文含 `unlike tennis`、`A volley serve (hitting the ball before it bounces) must be hit`、`the paddle must be moving in a clear upward arc`、`the ball must be no higher than the waist`、`highest part of the wrist joint`、不含 `Every pickleball serve must be hit`、`there is no second serve`、`the arm must swing`、`contact must be below the waist` → 改前紅 | golden path | unit |
| serve.p2 發球站位只在擊球瞬間判定且至少一腳著地 | 發球敘述正確 | 中文含「擊球瞬間」「著地」「不得觸碰底線或場內」、不含「踏出邊線及中線的延長線外」；英文含 `At the moment the serve is hit`、`on the ground behind the baseline`、`may touch the ground outside the imaginary extensions`、不含 `When serving, at least one foot must be behind the baseline`、`neither foot may be outside` → 改前紅 | golden path | unit |
| serve.p3 每局開始且由發球員與隊友互換位置 | 發球敘述正確 | 中文含「每局開始時」「發球員與隊友互換左右位置」「第一發球員從右側開始」、不含「每場比賽開始時」「雙方互換」；英文含 `At the start of each game`、`partners swap`（英文不改，同 it 內守門）→ 改前中文紅 | golden path（僅中文修正） | unit |
| serve.tip 落地發球彈跳次數不限 | 發球敘述正確 | 中文含「彈跳幾次都可以」、不含「彈跳一次」「三項揮拍限制」；英文含 `as many times as you like`、不含 `bounce once`、`swing requirements` → 改前紅 | golden path | unit |
| kitchen.p2 動量犯規以動量結束為限 | 動量規則敘述正確 | 中文含「動量還沒結束」「尚未恢復平衡與控制，且仍朝廚房移動」「進入廚房，都會被追溯為犯規」、不含「甚至比賽已結束」「沒有時間限制」「因此進入廚房」；英文含 `before the momentum from your volley ends`、`before you regain your balance and control or stop moving toward the Kitchen`、不含 `the game is over`、`there is no time limit` → 改前紅 | golden path | unit |
| 每個 key 在兩個語系使用相同的 rich text 標籤（既有 `messages/rich-tags.test.ts`，不改檔） | 器材與品牌敘述正確（「勘誤 SHALL NOT 改變 key 集合與 rich text 標籤」） | 不變 → **regression guard** | 定稿保留原 `<strong>` | unit |
| zh-TW 與 en 的 key 集合完全相同（既有 `messages/messages.test.ts`，不改檔） | 器材與品牌敘述正確（同上） | 不變 → **regression guard** | key 不增減 | unit |

### Requirement: 首頁的英文語系呈現（MODIFIED）

本文只為「中文首頁逐字相同」加上勘誤例外；Scenario「中文首頁逐字不變」的 THEN 改為「快照只隨勘誤更新、差異限於勘誤文字」。其餘五個 Scenario 原文不變。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文首頁的文字與無障礙名稱與變更前逐字相同（既有 `app/[locale]/page.zh-text.test.tsx`，測試檔不改；快照於 tasks 3.2 更新） | 中文首頁逐字不變 | 內容修正後先單檔執行，貼出快照不符的失敗輸出（**預期失敗，不是 TDD 紅燈**）；`-u` 更新後綠燈；python 替換比對：舊快照把九個舊值（去 `<strong>` 標籤）各 2 處替換成新值後與新快照完全相同（verify 第 1 輪再改五個中文 key 時同法比對），`ariaLabels`、`emphasis` 零差異 | 守住「快照差異只含勘誤文字」 | unit |
| 英文語系的首頁文字與無障礙名稱不含中日韓字元／英文語系的首頁顯示英文的 Part 標題與頁尾（既有 `app/[locale]/page.en.test.tsx`，不改檔） | 英文首頁不含中日韓字元 | 不變 → **regression guard** | 英文定稿不含中日韓 | unit |
| 英文語系的 Hero 顯示英文標章、標題、統計與 CTA／英文語系的目錄列出 13 個英文錨點連結且 href 不變（既有，不改檔） | 英文 Hero 與目錄 | 不變 → **regression guard** | 不在範圍 | unit |
| 英文語系的擊球術語卡片不顯示中文名稱列（既有，不改檔） | 英文擊球術語卡片不顯示中文名稱列 | 不變 → **regression guard** | 不在範圍 | unit |
| 英文首頁的 Hero、目錄與三個 Part 標題為英文／英文首頁可見文字不含中日韓字元且沒有缺漏翻譯（既有 `tests/e2e/i18n/guide.spec.ts`，不改檔） | 英文首頁在瀏覽器中沒有中文與缺漏翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 關閉 JavaScript 時英文首頁的伺服器輸出為英文（既有，不改檔） | 關閉 JavaScript 時英文首頁仍為英文 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |

### Requirement: 指南資料每語系一個模組並以結構一致性綁住（MODIFIED）

本文只把中文資料模組的「內容與匯出不變」改為「匯出不變，內容除勘誤外不變」；六個 Scenario 原文不變。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文資料模組與中文版的筆數、順序與識別欄位一致／英文資料模組只以型別匯入中文模組（既有 `data/guide/bilingual.test.ts`，不改檔） | 兩語系的筆數、順序與識別欄位一致 | `brands` 只改 `origin`，筆數、順序、`priceStars`、名稱不變 → **regression guard** | 勘誤不破壞結構 | unit |
| 英文資料模組不含中日韓字元／英文資料模組的 Kitchen 一律首字大寫（既有，不改檔）；guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣（既有 `data/guide/priceStars.test.ts`，不改檔） | 英文資料模組不含中日韓字元與金額 | 新 `origin` 不含中日韓與金額 → **regression guard** | 定稿守門 | unit |
| 依語系回傳對應語系的指南資料（既有，不改檔） | 依語系選取資料 | 不變 → **regression guard** | 不在範圍 | unit |
| client 元件不匯入指南資料模組（目錄列除外）（既有，不改檔） | client 元件不匯入指南資料 | 不變 → **regression guard** | 不在範圍 | unit |
| 英文語系的資料驅動段落顯示英文資料（既有 `components/guide/sections.en-data.test.tsx`，不改檔） | 英文段落顯示英文資料 | 品牌卡產地以 `brand.origin` 動態比對 → **regression guard** | 新產地照常渲染 | unit |
| 首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯（既有 `tests/e2e/i18n/guide.spec.ts`，不改檔） | 頁面 HTML 只含當前語系的資料 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |

---

## 指令驗收（tasks §4，非 RED）

| 檢查 | 預期 |
|---|---|
| `pnpm --dir <repo> -r exec tsc --noEmit` | exit 0 |
| `pnpm --dir <repo>/nextjs-pickball lint`（雙鎖） | 0 errors，warning ≤ tasks 1.1 基線 |
| `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；前端檔數＝1.1 基線＋2、測試數＝基線＋18；後端、核心不變 |
| `rm -rf nextjs-pickball/.next && pnpm build`（雙鎖） | 前端路由表與 1.1 逐列相同（`/[locale]`、`/[locale]/quiz` 兩語系仍為 ●） |
| `playwright test --list` | 總數與各 project 數量與 1.1 基線相同（本 change 不新增 E2E） |
| `git diff main --stat -- '*.test.ts' '*.test.tsx' '*.snap' 'nextjs-pickball/tests/**'` | 既有檔只有 `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`；新增 2 檔 |
| `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| `git diff main -- nextjs-pickball/messages` | 只有 `guide` 八個 key 的值（`zh-TW.json` 8 行、`en.json` 7 行）；python 比對兩檔除這些 key 外完全相同 |
| 題庫結構 | python 比對 `git show main:` 與 HEAD 的兩個題庫：每題 `id`、`type`、選項個數、`correctIndex`、`correct` 全同；文字差異只在 design 總表列出的欄位 |
| `messages/en.json`、`questions.en.ts`、`brands.en.ts` | 不含中日韓字元 |
| `DO_NOT_TRACK=1 openspec validate guide-quiz-rules-corrections --strict` | 通過 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致）

> verify 第 1 輪（2026-12-06）：上列 serve-02、score-04、scoring.p1、scoring.tip、serve.p2、serve.p3、serve.tip、kitchen.p2 依 design「Verify 處置紀錄」補斷言，不新增 it；標「（守門）」者改前改後皆成立，屬 regression guard，不算紅燈。
