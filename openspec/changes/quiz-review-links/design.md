# Design: quiz-review-links

## Context

來源：`session-ops-runbook-p1-p7.md`「P3 `quiz-review-links`」與裁決 D4（一併做「只重考錯題」）。以下現況皆以 `main@83dc8e67` 為準（`3ce367f0` 之後只多了 runbook 與另兩個 change 的 artifact，未動產品碼），propose 時逐項以讀檔與 grep 查證，行號為該 commit 的行號。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 結果頁現況 | `nextjs-pickball/components/quiz/ResultScreen.tsx` 只收 `correctCount`、`total`、`onRestart`；第 43 行「再試一次」`Button`、第 46～48 行以 `@/i18n/navigation` 的 `Link` 連 `/`。`nextjs-pickball/components/quiz/QuizShell.tsx:27-35` 在 `phase === "finished"` 時只渲染 `ResultScreen`，分母 `total = questions.length`（第 24 行） |
| 2 | `useQuiz` 狀態 | `nextjs-pickball/hooks/useQuiz.ts:41-47` 的 `QuizState` 為 `questions`、`currentIndex`、`phase`、`selectedOption`、`answers: boolean[]`；`nextQuestion`（第 88～100 行）把 `selectedOption` 歸 `null`，所以結束時**已無法得知每題選了哪個選項**，要列出「你的答案」必須新增記錄。`restart()`（第 102～104 行）以同一份 `bank` 重抽 |
| 3 | 題目型別與洗牌 | `nextjs-pickball/data/quiz/questions.ts:1-28`：`MultipleChoiceQuestion`、`TrueFalseQuestion`、`ShuffledQuestion`。`useQuiz.ts:27-35` 以展開運算子建立 `ShuffledQuestion`（單選題只剔除 `correctIndex`），**題目新增的欄位會原樣帶到 client 端的題目物件**，hook 不需另外搬運 |
| 4 | 題庫 id 前綴 | 中英題庫各 25 題、順序與 id 相同：`court-01`～`04`、`serve-01`～`05`、`score-01`～`04`、`foul-01`～`05`、`equip-01`～`04`、`two-bounce-01`～`03`（`questions.ts:33-302`、`questions.en.ts:5-281`）。`questions.en.test.ts` 逐題比對 id、題型、選項數與正解，不比對其他欄位 |
| 5 | 指南錨點 | `nextjs-pickball/data/guide/tocItems.ts` 與 `tocItems.en.ts` 各 13 個 `id`、逐筆相同：`court`、`serve`、`scoring`、`fouls`、`kitchen`、`materials`、`specs`、`brands`、`tw-market`、`starter`、`shots`、`habits`、`levels`；各 `components/guide/*Section.tsx` 以同名 `id` 傳給 `Section` |
| 6 | 段落內容 | 以 `messages/zh-TW.json` 的 `guide` namespace 逐段核對（D1 的對應表依據）：`court.p2` 寫「壓線球通常算界內」；`kitchen.p1` 寫「球網兩側各 7 英尺深」「隨時都可以進入廚房，但…不能截擊」；`fouls.p1` 是雙彈跳規則；`serve.p2` 是發球站位與落點；`materials` 表格有玻璃纖維與碳纖維；`specs` 談握把與拍面寬度；`starter.tip` 寫「室內球孔洞較大…室外球孔洞較小且較多」 |
| 7 | client 匯入守門 | `components/quiz/question-bank-imports.test.ts` 掃 `components/quiz/` 下所有非測試檔，對 `data/quiz/` 只能整句 `import type`；`components/guide/client-data-imports.test.ts` 禁止 client 元件以值匯入 `@/data/guide/`（唯一例外 `TocBar`）。新元件只需要題目上的 `guideAnchor` 字串，不必匯入目錄資料 |
| 8 | 段落捲動位置 | `components/guide/shared/Section.tsx:29` 為 `py-16 scroll-mt-[70px]`，標題 `h3` 在段落上緣下方約 64px（`py-16`）＋標籤一行；fixed 的 navbar 高 `--site-nav-h: 3.5rem`（`app/globals.css:47`），`TocBar`（`components/guide/TocBar.tsx:32`，`fixed top-14`、`z-[100]`、連結 `py-4`）高約 52px，兩者合計遮住視窗頂端約 108px。依 `scroll-mt` 捲動後標題頂端約在 150px，**估算**在遮罩之下（實際以 E2E 驗收）。`globals.css` 沒有 `scroll-behavior`，捲動是瞬間完成 |
| 9 | Next 的 hash 捲動 | `node_modules/next` 為 16.2.9；`next/dist/client/components/layout-router.js:106-113` 以 `getElementById(hashFragment)` 找目標，第 132～166 行在 client 端導覽時呼叫 `domNode.scrollIntoView()`（會套用 `scroll-margin-top`）。前例：`components/tour/TourSkipButton.tsx` 的 `router.push("/#court")`，由既有 `tests/e2e/specs/tour.spec.ts:78`「Skip 按鈕導向 /#court」驗證 `#court` 在視窗內 |
| 10 | 換頁過場 | `app/site-document.tsx:41-60` 的 `<ViewTransition>` 的 `enter`／`exit`／`update` 皆為 `default: "none"`，只有帶 `nav-forward`／`nav-back` transition type 的導覽才有動畫（封存 `2026-12-07-route-view-transition` D1）。既有「回到指南」連結不帶 type。**另開分頁是全新文件的初次載入，不經 client router，不會觸發過場** |
| 11 | 另開分頁前例 | `components/matchmaker/PlayerForm.tsx:279-291`：`Link href="/#levels" target="_blank" rel="noopener noreferrer"`，文字以 `t.rich` 的 `<srOnly>（另開分頁）</srOnly>` 告知螢幕閱讀器；英文 `href` 由 `tests/e2e/i18n/routing.spec.ts:129` 以 `/^\/en\/?#levels$/` 驗證（next-intl 的輸出可能是 `/en#levels` 或 `/en/#levels`） |
| 12 | 既有 E2E 的定位方式 | `tests/e2e/specs/quiz.spec.ts` 與 `tests/e2e/i18n/quiz.spec.ts` 每題點第一個選項（對錯隨機），結果頁以 `getByRole("button", { name: "再試一次" })`／`"Try again"`、`getByRole("link", { name: "Back to the guide" })`（Playwright 預設為不分大小寫的子字串比對）、`getByText("/ 10", { exact: true })` 定位；`getByText("解說：")` 只在作答中使用。新文案「只重考錯題」「看規則」「Retry missed questions」「Read in the guide」都不含上述子字串。另：i18n 的「手機寬度不溢出」與「結果頁不含中日韓字元」兩條既有 test 之後會經常看到錯題回顧，等於順帶驗收錯題回顧的版面與英文 |
| 13 | 既有單元測試 | `ResultScreen.test.tsx`、`ResultScreen.locale.test.tsx` 以三個 props 渲染；`useQuiz.test.ts`、`QuestionCard.locale.test.tsx` 用真題庫；**`hooks/useQuiz.bank.test.ts:8-30` 以物件字面值自建 12 題 `Question`**——題目型別加必填欄位後此檔 tsc 會失敗（見「既有測試檔變動清單」） |
| 14 | 翻譯檔 | `quiz` namespace 的 key 深度已到第 3 層（`quiz.result.retry`），新 key 一律放 `quiz.result` 下；`i18n/client-namespaces.ts` 的 `quiz` 範圍為 `["quiz"]`，新元件只用 `quiz`，**不需修改**；`messages/rich-tags.test.ts` 要求同一 key 兩語系標籤集合相同 |
| 15 | hooks 清單守衛 | `hooks/hooksInventory.test.ts:49-50` 只看 `hooks/use*.ts(x)` 且排除 `.test.`；本 change 不新增 hook 檔（`useQuiz.review.test.ts` 是測試檔），`pickleball-guide-page` 主 spec 不受影響 |
| 16 | 術語表 | `docs/i18n-runbook-l1-l9.md`「術語表」沒有「錯題」「重考」「看規則」相關條目；「規則隨堂測驗＝Rules Quiz」「（另開分頁）＝(opens in a new tab)」（後者見 `players.form.levelsHint`）已有 |
| 17 | 基線數字 | E2E `--list`：**1144 tests in 53 files**（runbook 起點，`main@3ce367f0`；`83dc8e67` 未動測試）。前端單元測試：259 檔／1620 測試（其中 1 個是 Windows 特有失敗，由 P0 處理）。兩者在 apply 1.1 依當時的 `main` 重量 |
| 18 | 封存模擬 | propose 時把 `openspec/` 複製到 scratchpad 實跑 `openspec archive quiz-review-links -y`：`+ 5, ~ 1, - 0, → 0`；`quiz` Requirement 12 → 17、Scenario 40 → 60，python 計數法「無重複」；`validate --specs --strict` 封存前後皆為 **0 ERROR／150 WARNING**，`quiz` 無 issue。複本已刪除 |

### 使用者可見文案（完整中英對照）

全部放在 `quiz` namespace、兩檔同 key（`messages/zh-TW.json` 為 key 的唯一定義）：

| key | zh-TW | en | 備註 |
|---|---|---|---|
| `quiz.result.reviewHeading` | 答錯的題目 | Questions you missed | 錯題回顧的 `h2` |
| `quiz.result.yourAnswerLabel` | 你的答案： | Your answer:␠ | 寫法比照既有 `explanationLabel`（中文全形冒號、英文結尾一個半形空白） |
| `quiz.result.correctAnswerLabel` | 正確答案： | Correct answer:␠ | 同上 |
| `quiz.result.reviewRuleLink` | `看規則<srOnly>（另開分頁）</srOnly>` | `Read in the guide<srOnly> (opens in a new tab)</srOnly>` | rich text，括號內文字與 `players.form.levelsHint` 的 `srOnly` 片段逐字相同；畫面只顯示標籤外的文字，可及名稱為整串（去標籤） |
| `quiz.result.retryWrong` | 只重考錯題 | Retry missed questions | 結果頁按鈕 |
| `quiz.explanationLabel`（既有） | 解說： | Explanation:␠ | 錯題回顧沿用，不新增 key |
| `quiz.trueOption`／`quiz.falseOption`（既有） | 正確／錯誤 | True／False | 是非題的答案文字，經 `getDisplayOptions` 取得 |

（表中 `␠` 代表一個半形空白，實際值為 `"Your answer: "`、`"Correct answer: "`；`reviewRuleLink` 的英文值在 `<srOnly>` 之後緊接一個半形空白再接 `(opens in a new tab)`。）

### 新增翻譯用語

術語表沒有的新用語，合併時（tasks 9.5）追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | English | 備註 |
|---|---|---|
| 答錯的題目、錯題 | missed question(s) | 測驗結果頁；不用 wrong answers（指答案而非題目）、不用 mistakes |
| 只重考錯題 | Retry missed questions | 結果頁按鈕；與既有「再試一次＝Try again」區隔，不含 try again 字樣 |
| 看規則（測驗結果頁連到指南段落） | Read in the guide | 部分題目連到器材段落，不一定是「rule」，所以英文以 guide 表達目的地 |
| 你的答案／正確答案 | Your answer／Correct answer | 標籤，結尾冒號比照 Explanation: |

## Goals

- 結果頁看得到本輪每一題錯題的題幹、自己的答案、正確答案與解說，並可一鍵前往指南首頁的對應段落，到達時段落標題不被 navbar 與目錄列遮住。
- 結果頁可只重考本輪的錯題，可一再重考直到全對；「再試一次」不變。
- 每一題的對應段落以資料表示，並有資料守門測試保證錨點存在於兩語系目錄、兩語系一致。
- 全部答對時結果頁與變更前相同；既有測試檔只改一檔（`useQuiz.bank.test.ts` 的測試題庫欄位）。
- 不新增相依、不改 `i18n/**`、不改指南頁（含 `Section` 的 `scroll-mt`）。

## Non-Goals

- 保存測驗進度或結果（重新整理、返回上一頁後結果消失，與現況相同）。
- 連到段落內更細的位置（段落內的小標或段落）——錨點只到 `tocItems` 的 13 個段落。
- 為題目新增中英以外的語系或新題目、改寫題目內容。
- 錯題重考輪另顯示「這是重考」的標示或不同的鼓勵文字（分數已顯示「答對數 / 本輪題數」，見 D2）。
- 統計歷次錯題、跨輪累計。

## Decisions

### Decision D1：題目資料新增必填欄位 `guideAnchor`，不由 id 前綴推導

**Choice**：
- `questions.ts` 的 `MultipleChoiceQuestion` 與 `TrueFalseQuestion` 各加必填欄位 `guideAnchor: string`（檔頭註解說明其值為 `data/guide/tocItems.ts` 的 `id`、由守門測試驗證）。中英兩個題庫每題各加一行 `guideAnchor: '<id>'`，英文題庫值與中文相同。
- 25 題的對應如下（依題目實際考的規則與 Context 第 6 列的段落內容）：

| 段落 | 題目 | 說明 |
|---|---|---|
| `court` | `court-01`、`court-03`、`court-04`、`foul-01` | 場地尺寸、單雙打同場、網高；`foul-01`（壓線球算界內）只有 `court.p2` 有寫 |
| `kitchen` | `court-02`、`foul-02`、`foul-05` | 廚房深度、廚房內截擊犯規、非截擊時可進廚房 |
| `serve` | `serve-01`～`serve-05`、`foul-04` | `foul-04`（接球方隊友站位）沒有任何段落直接寫，最接近的是 `serve.p2` 的站位規定與解說中「發球員的站位有嚴格規定」 |
| `scoring` | `score-01`～`score-04` | 只有發球方得分、11 分領先 2 分、三個數字唱報 |
| `fouls` | `foul-03`、`two-bounce-01`～`two-bounce-03` | 雙彈跳規則在 `fouls.p1`；`foul-03`（回擊擦網）屬犯規與違規的範圍 |
| `materials` | `equip-01` | 碳纖維與玻璃纖維比較表 |
| `specs` | `equip-03` | 球拍尺寸規格（握把與拍面）；長加寬上限沒有段落直接寫，規格段最接近 |
| `starter` | `equip-02`、`equip-04` | 球的孔洞與室內外差異只在 `starter.tip` 出現 |

- 新增 `nextjs-pickball/data/quiz/guide-anchors.test.ts`（資料守門）：每題錨點存在於兩語系目錄、英文與中文逐題相同、且等於上表。

**Rationale**：若以前綴推導（`court`→`court`、`serve`→`serve`、`score`→`scoring`、`foul`→`fouls`、`equip`→?、`two-bounce`→`fouls`），有 7 題會連到不是最貼切的段落（`court-02`、`foul-01`、`foul-02`、`foul-04`、`foul-05`、`equip-02`、`equip-04`），而 `equip` 一個前綴對應三個段落，根本無法推導。欄位放在題目上，新增題目時 tsc 會逼著填（必填），填錯由守門測試抓；與 `id`、`type` 一樣屬於「識別與結構」，英文題庫必須相同，所以守門測試同時比對兩語系。值選用 `tocItems` 的 `id`（同時是段落元素的 `id` 與網址 hash），不另造一套代號。

**Alternatives considered**：
- **由 id 前綴推導**：如上，7 題連錯、`equip` 無法推導。不選。
- **獨立的對應表模組（`data/quiz/guide-anchors.ts`：`Record<questionId, anchor>`）**：題庫不動，但 client 端要以值匯入這份表（`question-bank-imports.test.ts` 禁止 client 以值匯入 `data/quiz/`），或改由 server 端合併後傳入，等於在 `page.tsx` 多一段轉換；新增題目時也容易漏填對應表。不選。
- **把欄位型別收窄為字面值聯集**：要在 `questions.ts` 重寫一份錨點清單（與 `tocItems` 重複），或讓 `tocItems.ts` 改成 `as const` 推導型別——會動到指南資料模組與 `TocItem` 型別，超出本 change。以守門測試保證值域即可。不選。
- **英文題庫只寫中文題庫沒有的欄位、錨點從中文題庫查**：英文題庫只能 `import type` 中文題庫（主 spec「題庫依語系分為資料模組」），不能在執行期查。不選。

### Decision D2：錯題記錄與重考由 `useQuiz` 負責；重考的規則

**Choice**：
- `QuizState` 新增 `choices: number[]`（與 `answers` 平行，記錄每題所選的選項索引），`selectOption` 時一併記錄；`restart()` 與重考時清空。
- `useQuiz` 回傳新增兩項（其餘欄位與語意不變，仍不回傳分數）：
  - `wrongAnswers: WrongAnswer[]`：由 `questions`、`answers`、`choices` 在 render 時衍生——本輪已作答且答錯的題目，依作答順序；`WrongAnswer` 為 `{ question: ShuffledQuestion; selectedOption: number }`，型別由 `hooks/useQuiz.ts` 匯出。
  - `retryWrong(): void`：只在 `phase === "finished"` 且有錯題時生效（守衛寫在 `setState` updater 內讀最新 state，比照既有 `selectOption`／`nextQuestion`），否則 no-op。
- **重考的規則**（使用者交由 design 明訂）：
  1. **題目**：本輪答錯的題目，**依原作答順序**（與錯題回顧的列表順序一致，使用者能對照）。
  2. **選項**：單選題**重新洗牌**並同步 `shuffledCorrectIndex`——作答當下已經看過綠色正解，不洗牌就只是在記位置；是非題的兩個選項固定，不變。
  3. **計分分母**：重考輪的題數（`questions.length`）。題號顯示「第 1 題，共 N 題」、結果頁顯示「答對數 / N」，鼓勵文字依同一個比例，不另做標示。
  4. **結束後**：重考輪再答錯的題目照樣列入錯題回顧、照樣提供「只重考錯題」，**可一再重考直到全對**；全對時兩者都不顯示。
  5. **「再試一次」**：行為不變，任何一輪按下都從題庫重新抽 10 題（`restart()` 不改）。

**Rationale**：`useQuiz` 已是測驗狀態的唯一來源（主 spec「作答狀態機」「計分與重玩」），錯題與重考都是狀態轉移，放在同一個 reducer 式的 `setState` 內才能沿用既有的守衛寫法；`wrongAnswers` 以衍生而非另存，避免兩份狀態不同步（與「分數由 UI 層自 `answers` 推導」同一原則）。不新增 hook 檔，`hooksInventory` 與 `pickleball-guide-page` 主 spec 不受影響。題目順序不重洗、選項重洗，是「可對照」與「不是背位置」的折衷。允許一再重考，規則最單純（「本輪有錯就能重考」），也不需要額外的輪次計數。

**Alternatives considered**：
- **在 `lib/quiz/` 寫純函式、由 `QuizShell` 組裝**：錯題的計算只是一行過濾，重考需要改 hook 的 state，仍得動 `useQuiz`；拆兩處反而要在兩處維持一致。不選。
- **`ResultScreen` 自己從 `questions`、`answers` 算錯題**：`answers` 沒有所選選項，算不出「你的答案」；且呈現元件不該持有邏輯（`nextjs-pickball/CLAUDE.md`「純呈現型元件…行為邏輯下放 hooks/、lib/」）。不選。
- **重考時題目順序也重洗**：與錯題回顧的順序不一致，使用者對照不便；單題數少時重洗的意義也小。不選。
- **只允許重考一次**：要多記一個輪次旗標，且使用者第二輪仍有錯題時沒有理由禁止。不選。
- **重考輪的分數仍以 10 為分母（只把答對的錯題加回原分數）**：需要保存上一輪分數並合併，結果頁要顯示兩種數字；與「題號：第 N 題，共 M 題」不一致。不選。

### Decision D3：結果頁呈現——新元件 `WrongAnswerReview`＋`ResultScreen` 選用 prop＋`QuizShell` 接線

**Choice**：
- 新增 `nextjs-pickball/components/quiz/WrongAnswerReview.tsx`（client，`useTranslations("quiz")`）：props `wrongAnswers: readonly WrongAnswer[]`；空陣列回傳 `null`。否則渲染 `<section aria-labelledby>`：`h2` 標題 `result.reviewHeading`，`<ol>` 每項依序為題幹、`result.yourAnswerLabel`＋所選答案、`result.correctAnswerLabel`＋正確答案、`explanationLabel`＋解說、「看規則」連結（D4）。答案文字以 `QuestionCard.tsx` 的 `getDisplayOptions(question, [t("trueOption"), t("falseOption")])` 取得；為此把 `getDisplayOptions` 由模組內函式改為**具名匯出**（函式本體不變）。所選答案以紅色系、正確答案以綠色系標示（沿用 `QuestionCard` 的配色語意），清單項目加 `break-words`，避免長字在 375px 寬溢出。
- `ResultScreen` 新增選用 prop `onRetryWrong?: () => void`：有值時在「再試一次」與「回到指南」之間渲染 `Button variant="secondary" size="lg"`（文字 `result.retryWrong`）；未提供時與變更前完全相同。
- `QuizShell` 的 `finished` 分支改為渲染 `ResultScreen`（`onRetryWrong={wrongAnswers.length > 0 ? retryWrong : undefined}`）與其下方的 `WrongAnswerReview`。
- **全部答對時**：`onRetryWrong` 不傳、`WrongAnswerReview` 回傳 `null`，結果頁 DOM 與變更前相同——不另顯示「全部答對」之類的文字（鼓勵文字已涵蓋）。
- **解說**：錯題回顧**沿用作答時的同一段 `explanation`**（兩語系題庫皆有、非空由既有測試保證），標籤沿用 `explanationLabel`。理由：使用者在作答當下可能只瞄過一眼，回顧時解說是最直接的答案依據；指南段落是延伸閱讀。

**Rationale**：錯題回顧是獨立的一塊內容，拆成元件才能單獨測試（含英文）；「只重考錯題」屬於結果頁的行動按鈕，放在「再試一次」旁邊，使用者不必捲過整串錯題才看得到。`onRetryWrong` 做成選用 prop，語意就是「這一輪有沒有可重考的錯題」，同時讓既有兩個 `ResultScreen` 測試檔不必修改。

**Alternatives considered**：
- **錯題回顧與按鈕都塞進 `ResultScreen`（props 加 `wrongAnswers`）**：`ResultScreen` 變大、既有測試要補 props（或 props 也做成選用），英文與中文的錯題測試會與既有結果頁測試混在一起。不選。
- **「只重考錯題」放在錯題清單底部**：錯題多時要捲到最下面才看得到。不選。
- **不顯示解說、只給連結**：使用者得離開結果頁才看得到答案依據；解說資料現成、兩語系齊備。不選。
- **全部答對時顯示「全部答對，沒有要複習的題目」**：多一個文案與一個狀態，且與鼓勵文字「太強了！你已經是規則達人了」重複。不選。

### Decision D4：「看規則」以 `Link` 另開分頁連到 `/#<guideAnchor>`

**Choice**：`Link`（`@/i18n/navigation`）`href={`/#${question.guideAnchor}`}`、`target="_blank"`、`rel="noopener noreferrer"`，連結文字以 `t.rich("result.reviewRuleLink", { srOnly })` 渲染（`srOnly` 包 `className="sr-only"` 的 `span`），比照 `PlayerForm` 的「實力分級表」。不帶 `transitionTypes`。英文語系由 `Link` 自動補 `/en` 前綴（`/en#kitchen` 或 `/en/#kitchen`，Context 第 11 列）。

**查證結論（同分頁與另開分頁都不會壞）**：
- **同分頁 client 導覽**：Next 16.2.9 在 client 端換頁後以 `getElementById(hash).scrollIntoView()` 捲動（Context 第 9 列），`scrollIntoView` 套用 `Section` 的 `scroll-mt-[70px]`；不帶 transition type 時 `<ViewTransition>` 為 `none`（Context 第 10 列），帶 `nav-back` 的 `TourSkipButton` 也已由 `tour.spec.ts` 驗證會捲到 `#court`。兩者不衝突。
- **另開分頁**：新分頁是全新文件載入，由瀏覽器原生的片段捲動處理，同樣套用 `scroll-margin-top`；不經 client router，與換頁過場無關。
- 標題是否被 fixed 的 navbar＋目錄列遮住：依 Context 第 8 列估算不會，但只靠閱讀無法確認（字型、裝置寬度、motion 的 `y: 24` 初始位移都會影響），列為 Open Questions 1，以 E2E 的 `elementFromPoint` 驗收。

**Rationale（為什麼另開分頁）**：測驗狀態只在記憶體（Non-Goals），同分頁離開後按「上一頁」回到 `/quiz` 會重新抽題，錯題回顧與「只重考錯題」都消失——使用者看完第一題的規則就回不來看第二題，也無法「讀完規則再重考錯題」，等於讓 D4 的前提失效。另開分頁保留結果頁，且已有 `PlayerForm` 的同款前例與螢幕閱讀器提示寫法。

**Alternatives considered**：
- **同分頁導覽（不加 `target`）**：技術上可行（見查證），但會失去結果頁。若 coordinator 偏好同分頁，需刪 `target`／`rel` 與 `<srOnly>`，並把 E2E 從「等新分頁」改為「同頁導覽」，見 Open Questions 2。
- **同分頁＋把測驗狀態存 `sessionStorage`**：要處理重新整理、語系切換、題庫版本，範圍遠大於本 change。不選。
- **帶 `transitionTypes: ["nav-back"]`**：另開分頁不經 client router，不會有過場；即使改回同分頁，既有「回到指南」也不帶 type，保持一致。不選。

### Decision D5：不改指南頁的捲動偏移

**Choice**：`Section` 的 `scroll-mt-[70px]`、`TocBar`、navbar 一律不動；本 change 只驗收「到達後標題可見且未被遮住」。

**Rationale**：`scroll-mt` 同時服務目錄列的站內錨點與 `/#court`、`/#levels` 等既有入口，改它會影響 `guide`、`tour` 的既有行為與 E2E。依估算目前值已足夠；若 gate 證明不足，屬既有問題，另開 change 處理（Open Questions 1）。

**Alternatives considered**：在錯題連結加自訂捲動（例如導覽後以 JS 再捲一次）：要在指南頁加 client 邏輯，只為一個入口。不選。

### Decision D6：`i18n` 不需 delta

**Choice**：只動 `quiz` capability。

**Rationale**：新文案都在既有 `quiz` namespace（主 spec `quiz`「測驗介面依語系呈現」已規定測驗文案取自 `quiz`）；`CLIENT_NAMESPACES.quiz` 為 `["quiz"]` 已涵蓋（Context 第 14 列）；新元件不含漢字，`i18n/hardcoded-han-allowlist.ts` 與 `hardcoded-han-quiz.test.ts` 的期望不變；`Link` 補語系前綴是 `i18n` 既有規則的直接適用，不需新條文；英文題庫的結構一致性由本 change 的 ADDED「每題標記對應的指南段落」涵蓋，不改 `quiz`「題庫依語系分為資料模組」。

**Alternatives considered**：MODIFIED `quiz`「題庫依語系分為資料模組」把 `guideAnchor` 寫進逐題一致的欄位清單：要整條複製並改既有 Scenario 的驗收（`questions.en.test.ts`），等於改既有測試檔。改用 ADDED 一條＋新測試檔，效果相同。不選。

### Decision D7：E2E 以題庫對照作答，讓錯題可預期

**Choice**：
- 新增 `nextjs-pickball/tests/e2e/specs/quiz-review.spec.ts`（2 個 test，五個瀏覽器 project 各跑一次）與 `nextjs-pickball/tests/e2e/i18n/quiz-review.spec.ts`（1 個 test）。
- 作答輔助函式：讀題目卡的 `h2` 文字，以 `text` 在 `QUESTION_BANK`／`QUESTION_BANK_EN` 找到該題（E2E 以值匯入題庫有前例 `tests/e2e/i18n/quiz.spec.ts`）；正解文字為單選題的 `options[correctIndex]`、是非題依 `correct` 取 `quiz.trueOption`／`quiz.falseOption`；錯誤選項取第一個不是正解的選項。以 `page.locator("h2 + div").getByRole("button", { name, exact: true })` 點選，等解說標籤出現後按 `quiz.nextQuestion`／`quiz.seeResults`。
- 文案一律由 `@/messages/zh-TW.json`、`@/messages/en.json` 取得；題號以 `createTranslator`（`next-intl`，前例 `tests/e2e/i18n/matchmaker-play.spec.ts`）渲染 `quiz.progress`；連結名稱以 `reviewRuleLink` 去掉 `<srOnly>…</srOnly>` 後的文字定位。**不寫死中英文字面量**（test 名稱與註解除外）。
- 新分頁：`const [guidePage] = await Promise.all([context.waitForEvent("page"), link.click()])`；斷言網址（中文 `/#<a>$`，英文 `/\/en\/?#<a>$/`）、`#<a>` 內第一個 `h3` 以 `toBeInViewport()` 判定在視窗內，再以 `expect.poll` 執行 `document.elementFromPoint(rect.left + 8, rect.top + rect.height / 2)` 並確認落在該 `h3` 內（未被 fixed 元素遮住）。
- 錯誤收集比照 `tests/e2e/specs/quiz.spec.ts` 的 `setupConsoleMonitor`（hydration、console error、page error 分流，三者皆為 0）；新分頁只收 page error。不用 `waitForTimeout`。

**Rationale**：既有測驗 E2E 每題點第一個選項，對錯隨機，無法斷言「恰 2 項錯題」與重考內容；以題庫對照作答可讓每一輪的錯題完全可預期，且只用頁面可見的題目文字，不需要測試用的後門。`elementFromPoint` 是「標題沒被 fixed 的 navbar 或目錄列蓋住」最直接的可觀察判定。

**Alternatives considered**：
- **以 `page.addInitScript` 固定 `Math.random`**：會讓抽題與洗牌結果固定，但測試綁死在洗牌演算法上，日後改洗牌就壞。不選。
- **只驗 `href`、不點進指南頁**：驗不到 Open Questions 1。不選。
- **英文 E2E 也做重考流程**：重考邏輯與語系無關，中文已在五個瀏覽器驗；英文只驗文案與 `/en` 前綴即可。不選。

### Decision D8：TDD 分層

| 組 | 項目 | 層級 | 紅燈內容（預期） |
|---|---|---|---|
| §2 | `data/quiz/guide-anchors.test.ts` 3 個 it | **真紅燈** | 題目尚無 `guideAnchor`：3 failed（值為 `undefined`，不在目錄 `id` 集合、不是非空字串、不等於對應表）；tsc 有 TS2339（RED 與 GREEN 須在同一次派工內連續完成） |
| §2 | GREEN：型別＋中英 50 行資料＋`useQuiz.bank.test.ts` 測試題庫補欄位 | — | 3 passed；`data/quiz/`、`hooks/useQuiz*` 全綠；tsc exit 0 |
| §3 | `hooks/useQuiz.review.test.ts` 6 個 it | **真紅燈** | `wrongAnswers` 為 `undefined`、`retryWrong` 不是函式：6 failed；tsc 有 TS2339 |
| §3 | GREEN：`useQuiz.ts` | — | 6 passed；`hooks/useQuiz` 三檔全綠 |
| §4 | `components/quiz/WrongAnswerReview.test.tsx` 4 個 it | **真紅燈** | 模組不存在：該檔 1 個 suite 失敗、0 個 it 執行（`./WrongAnswerReview` 解析失敗）；tsc 有 TS2307 與翻譯 key 的 TS2339 |
| §4 | GREEN：新元件＋4 個翻譯 key＋`getDisplayOptions` 具名匯出 | — | 4 passed；`components/quiz/`、`messages/` 全綠 |
| §4 | `components/quiz/ResultScreen.retry-wrong.test.tsx` 2 個 it | **真紅燈** | 帶 `onRetryWrong` 渲染時只有 1 個按鈕：2 failed（按鈕數斷言）；tsc 有 TS2322（未知 prop）與翻譯 key 的 TS2339 |
| §4 | GREEN：`ResultScreen` 選用 prop＋`retryWrong` key | — | 2 passed；既有 `ResultScreen.test.tsx`、`ResultScreen.locale.test.tsx` 不改即綠 |
| §5 | `components/quiz/QuizShell.review.test.tsx` 2 個 it | 第 1 個**真紅燈**、第 2 個 **regression guard** | 接線前結果頁沒有錯題回顧：「答錯後結果頁列出錯題…」1 failed；「全部答對時結果頁不顯示…」加入即綠（現況本來就沒有這兩者），照實標註。tsc exit 0 |
| §5 | GREEN：`QuizShell.tsx` 接線 | — | 2 passed；`components/quiz/` 全綠 |
| §6 | 兩個 E2E spec、3 個 test | E2E 驗收（合併前 gate） | 實作期間不執行，只以 `--list` 確認 +11、+2 檔 |
| §7 | `nextjs-pickball/CLAUDE.md` | 不適用 TDD | 只改文件 |

**Rationale**：每組一個 RED＋GREEN，避免第一個 GREEN 順手滿足後面的 RED 而變成假紅燈。§4 的兩組 RED 分開，因為 `ResultScreen` 的按鈕與錯題回顧是不同檔、不同 Requirement。§5 第二個 it 守的是「全對時與變更前相同」，接線前就成立，只能是 regression guard（同一檔第一個 it 為真紅燈，不會整檔空跑）。§2、§3、§4 的 RED 含型別錯誤，root `CLAUDE.md`「Hooks」明載這是合法 RED；本 change 在主 repo 進行，Stop hook 會擋 tsc 失敗，所以每組 RED 與其 GREEN 必須在同一次派工內完成。

**Alternatives considered**：§4 合併成一組（一個 RED 檔測兩個元件）：會讓 `ResultScreen` 的測試依賴新元件存在與否，紅燈原因混在一起。不選。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 | 何時 |
|---|---|---|---|
| `nextjs-pickball/hooks/useQuiz.bank.test.ts` | `buildFixtureBank()` 內兩處物件字面值各加一行 `guideAnchor: "court"`（或其他任一合法錨點）；it 名稱、斷言、題數不動 | 題目型別加必填欄位後，物件字面值缺欄位會 tsc 失敗（Context 第 13 列）；該檔驗的是「題庫由呼叫端傳入」，與錨點無關 | tasks 2.2（GREEN，與型別變更同一 commit，否則該 commit tsc 不為 0） |

其餘既有測試檔**零修改**：`data/quiz/questions.test.ts`、`questions.en.test.ts`、`questions.rules.test.ts`、`question-bank.test.ts`、`hooks/useQuiz.test.ts`、`components/quiz/ResultScreen.test.tsx`、`ResultScreen.locale.test.tsx`、`QuestionCard.locale.test.tsx`、`question-bank-imports.test.ts`、`messages/*.test.ts`、`i18n/**/*.test.ts`、`tests/e2e/specs/quiz.spec.ts`、`tests/e2e/i18n/quiz.spec.ts`。若實作中發現其他既有測試必須修改，**停下回報 coordinator**，不得自行改測試遷就。

新增檔：`components/quiz/WrongAnswerReview.tsx`、`data/quiz/guide-anchors.test.ts`、`hooks/useQuiz.review.test.ts`、`components/quiz/WrongAnswerReview.test.tsx`、`components/quiz/ResultScreen.retry-wrong.test.tsx`、`components/quiz/QuizShell.review.test.tsx`、`tests/e2e/specs/quiz-review.spec.ts`、`tests/e2e/i18n/quiz-review.spec.ts`（皆在 `nextjs-pickball/` 下）。修改：`data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`hooks/useQuiz.ts`、`components/quiz/ResultScreen.tsx`、`components/quiz/QuizShell.tsx`、`components/quiz/QuestionCard.tsx`、`messages/zh-TW.json`、`messages/en.json`、`hooks/useQuiz.bank.test.ts`、`nextjs-pickball/CLAUDE.md`。

## Risks / Trade-offs

- [Risk] 段落標題在某些瀏覽器或寬度下被 fixed 的 navbar＋目錄列遮住（例如字型載入後版面位移、WebKit 沒有捲動錨定）→ Mitigation：E2E 以 `elementFromPoint` 在五個瀏覽器 project 驗收；若 gate 失敗，停下回報，不在本 change 改 `Section`（D5、Open Questions 1）。
- [Risk] 另開分頁在行動版瀏覽器的體驗（分頁切換）不如同分頁直覺 → Mitigation：螢幕閱讀器有「另開分頁」提示，與 `PlayerForm` 一致；是否改同分頁交 coordinator（Open Questions 2）。
- [Risk] §2、§3、§4 的 RED commit 有型別錯誤，主 repo 的 Stop hook 會擋 leader 結束回合 → Mitigation：每組 RED 與 GREEN 在同一次 Implementer 派工內連續完成（environment「注意事項」）。
- [Risk] 既有測驗 E2E 每題隨機作答，之後結果頁常出現錯題回顧，可能因版面（375px 溢出）或文案（英文頁混入中文）讓既有 test 轉紅 → Mitigation：清單項目 `break-words`；錯題回顧的文字全部來自當前語系題庫與翻譯檔；§4 英文單元測試掃 `CJK_PATTERN`。這兩條既有 test 正好成為額外的驗收。
- [Risk] 錯題多（最多 10 題）時結果頁變長，按「只重考錯題」後若頁面仍停在下方，第一題可能不在視窗頂端 → Mitigation：按鈕在結果頁上方（D3），按下時使用者本來就在頂端；題目區塊高度遠小於錯題清單，瀏覽器會把捲動位置夾回頁面範圍。不另加捲動程式。
- [Risk] `guideAnchor` 型別是 `string`，打錯字 tsc 抓不到 → Mitigation：資料守門測試三個 it（存在、一致、對應表）。
- [Risk] 題目文字在 E2E 中作為查表鍵，若日後題目文字重複會查錯 → Mitigation：輔助函式找不到或找到多筆時直接丟錯並帶出文字，不靜默通過。

## Migration Plan

無資料或部署遷移。前端單獨部署即可（後端未改，部署順序規則不受影響）。回滾即 revert 本分支的合併 commit。

## Open Questions

> **coordinator 裁定（2026-12-10）**：第 2 點採本 design（「看規則」另開分頁）。第 3 點三題的對應照本 design。兩者為使用者未指定的判斷，已向使用者說明，若使用者改判再修 artifact。第 1 點照 tasks 於 gate 驗證。

1. **（gate 驗證）段落標題是否被遮住**：Context 第 8 列只是估算。tasks 1.2 以讀檔重新核對 `Section` 的 `scroll-mt`、`TocBar` 與 navbar 的定位與高度類別、`globals.css` 無 `scroll-behavior`、Next 版本仍為 16.2.9；真正的判定在合併前 gate（tasks 9.1）的 `quiz-review.spec.ts` 五個瀏覽器與 i18n 的英文 test。若某瀏覽器的 `elementFromPoint` 斷言失敗，**停下回報 coordinator**，不得改 `Section`、`TocBar` 或放寬斷言。
2. **（coordinator 確認）「看規則」另開分頁（D4）**：使用者的描述沒有指定分頁行為。propose 建議另開分頁以保留結果頁；若 coordinator 偏好同分頁，需同步改 delta「看規則連結指向指南首頁對應段落並另開分頁」「E2E 從結果頁看規則後…」「E2E 英文結果頁…」三個 Scenario、`reviewRuleLink` 文案（刪 `<srOnly>`）、test-plan 與 tasks 4.1、6.1、6.2。
3. **（coordinator 確認）三題的對應屬判斷**：`foul-04`（接球方隊友站位）→ `serve`、`foul-03`（回擊擦網）→ `fouls`、`equip-03`（球拍長寬上限）→ `specs`，指南都沒有直接寫到這三條規則，只是最接近的段落（D1）。若要改，只需改 delta 對應表 Scenario、tasks 2.2 與兩個題庫的值。

### apply 1.2 查證結果（2026-12-12，分支起點 `main@f124c371`）

全部與 design 假設相符，無需改寫 design 或 delta：

- ① `git diff 83dc8e67 main --stat` 對 `components/quiz/**`、`hooks/useQuiz*`、`data/quiz/**`、`messages/*.json`、`Section.tsx`、`TocBar.tsx`、兩個既有測驗 E2E spec、主 spec `quiz` 皆**無輸出**（P0、P2 合併未動這些檔）。
- ② `ResultScreen` 三個 props 為 `correctCount`／`total`／`onRestart`，「回到指南」為 `<Link href="/">`；`QuizState` 五欄位為 `questions`／`currentIndex`／`phase`／`selectedOption`／`answers`；`CLIENT_NAMESPACES.quiz` 為 `["quiz"]`；中英題庫各 25 題（`questions.ts` 內另有兩個 `type:` 是介面定義，不是題目）；`tocItems` 與 `tocItems.en` 皆含 `court`、`serve`、`scoring`、`fouls`、`kitchen`、`materials`、`specs`、`starter`（另有 `brands`、`tw-market`、`shots`、`habits`、`levels`）。
- ③ `Section.tsx` 為 `py-16 scroll-mt-[70px]`；`TocBar.tsx` 為 `fixed top-14`、連結 `py-4`；`app/globals.css` 的 `--site-nav-h` 為 `3.5rem`，無 `scroll-behavior`；`next` 為 16.2.9，`layout-router.js` 內有 `scrollIntoView`（6 處）；`app/site-document.tsx` 的 `<ViewTransition>` 三者 `default` 皆 `"none"`；`PlayerForm.tsx` 以 `Link href="/#levels"`＋`target="_blank"`＋`srOnly` 連結。**Open Questions 1 的「段落標題是否被遮住」仍依 Context 估算，留給 §9 的 E2E gate 以 `toBeInViewport` 驗證**。
- ④ 既有測驗 E2E 的定位字串（`再試一次`、`解說：`、`/ 10` 等）存在，且新文案 5 個 key 的值都不含它們。
- ⑤ 以物件字面值建立 `Question` 的檔案只有 `data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`hooks/useQuiz.bank.test.ts`。
- ⑥ 八個新增檔皆不存在；`openspec validate quiz-review-links --strict` valid。

### apply 的執行方式（2026-12-12）

coordinator 先派 opus leader，但巢狀 agent 沒有 Agent 工具、無法派 subagent，leader 回報 BLOCKED 且沒有任何改動。依 runbook 備案（「巢狀 leader 無法運作時改由 coordinator 依 `execution-plan.md` 直接派 Implementer／Reviewer，模型規定不變」），**由 coordinator 擔任 leader**：§1、§8 自己執行，A～E 五組各派全新的 sonnet Implementer、Stage 1 sonnet、Stage 2 opus，Final 用 opus，每次皆帶 `model` 與 `effort: "high"`。


### Verify 處置紀錄

- **第 1 輪（2026-12-12，E2E gate 前）**：CRITICAL 0／WARNING 1／SUGGESTION 3。
  - Completeness：24/29 task 完成，其餘 9.1～9.5 為合併前 gate 與封存，本就待做；delta 五條 ADDED 與一條 MODIFIED 皆有實作與測試，20 個驗收名稱各恰 1 次。
  - WARNING：D3 寫「結果頁 DOM 與變更前相同」，但 `QuizShell` 結果頁多包一層 `<div>`。處置：改為 Fragment（`refactor:`），前端 quiz 測試 15／15、tsc、ESLint 皆通過。
  - SUGGESTION：`WrongAnswerReview` 相對路徑匯入 `./QuestionCard`（同目錄慣例，不改）；E2E helper 在新舊 quiz spec 重複（超出本 change 範圍，日後另案抽共用）；按下「只重考錯題」後焦點掉回 body（與既有「再試一次」一致、spec 未要求，另案）。
  - 三項 E2E Scenario 尚未實際執行，待 9.1 gate 判定。
- **第 2 輪（2026-12-12，E2E gate 與 preview 通過後）**：CRITICAL 0／WARNING 0／SUGGESTION 0（第 1 輪 SUGGESTION 三項維持不處理）。三個新 E2E 在五個瀏覽器與 `i18n` 皆通過，Open Question 1 成立。
