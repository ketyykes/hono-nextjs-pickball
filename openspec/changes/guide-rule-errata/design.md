# Design: guide-rule-errata

## Context

- 來源：`followup-runbook-f1-f4.md`「V2 中文內容勘誤」，使用者 2026-12-07 裁決「開 change，三項中英同步修改」。比照 R1（`openspec/changes/archive/2026-12-06-guide-quiz-rules-corrections/`）：同屬內容勘誤、授權中英一起改，不受 i18n 批次「中文逐字不變」約束。
- 分支 `change/guide-rule-errata` 由 coordinator 從 `main@483c4f3b` 建立；本檔行號與原文皆以 `483c4f3b` 為準。
- 內容位置：
  - 測驗題庫：`nextjs-pickball/data/quiz/questions.ts:81`（中文 `court-04` 解說）、`questions.en.ts:50`（英文）。題庫不在翻譯檔，也不在任何快照內。
  - 指南散文：`nextjs-pickball/messages/zh-TW.json:269`、`en.json:269`（`guide.scoring.tip`），`zh-TW.json:279`、`en.json:279`（`guide.fouls.p2`），由 `components/guide/ScoringSection.tsx`、`FoulsSection.tsx` 以 `t.rich` 渲染。
  - 中文首頁逐字快照：`nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`；兩個指南 key 的舊值各在快照出現 2 次（`blocks`、`text`），不在 `emphasis`／`ariaLabels` 內。
- 主 spec 釘住的位置（propose 以 grep `36 英吋`、`court-04`、`scoring.tip`、`fouls.p2`、`柱子`、`at the posts` 掃 `openspec/specs/**`）：
  - `quiz`「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」（本文 489 字）：列舉 R1 勘誤七題，未含 `court-04`。
  - `pickleball-guide-page`「指南的規則敘述與 2026 USA Pickleball 規則書一致」（本文 494 字）：列舉含 `scoring.tip`，未含 `fouls.p2`；Scenario「計分敘述正確」驗收 `scoring.tip`。
  - `i18n`「英文文案與中文原意及站內稱呼一致」（第 707～709 行）與 Scenario（第 731～732 行）釘住 `scoring.tip` 英文的 `though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).`，以及不含 `may not`。本 change 這句逐字保留，**不需改 `i18n`**（`messages/en-acceptance.test.ts:86-89` 照綠）。
  - `pickleball-guide-page`「首頁的英文語系呈現」與「指南資料每語系一個模組…」、`quiz`「題庫依語系分為資料模組」都以「列出的勘誤」引用上面兩條 Requirement；只要列舉擴充，就不必改這三條。
- 現有測試釘住舊文字的位置：只有中文首頁快照（`柱子`、`at the posts`、`發球方犯規則失去發球權`、`it loses the serve` 在 E2E 與其他單元測試中都沒有出現）。

## Goals

1. 三項內容與 2026 USA Pickleball Official Rulebook 一致，中英同步。
2. 每一項都有單元測試守住：新說法的關鍵片段存在、舊說法不再出現；新 it 先真紅燈。
3. 題目 `id`、題型、選項數、`correctIndex`，翻譯檔 key 集合與 rich text 標籤皆不變；`emphasis`、`ariaLabels` 快照不變。

## Non-Goals

- 不改 V4 的「未唱報即發球屬犯規」與 JOOLA 代理說法（使用者裁決暫不處理）。
- 不改 `guide.court.p3`（已是「兩側邊線處」與 `at the sidelines`）與 `court-04` 的題目、選項。
- 不補 15.C.2 另外列出的「2026 USA Pickleball Golden Ticket events」：現句是「例如」，不是完整清單，且 `i18n` 主 spec 釘住英文整句。
- 不改 E2E、`playwright.config.ts`、`i18n` 主 spec、術語表；不新增依賴。

## 查證依據

主要來源：**2026 USA Pickleball Official Rulebook**，https://usapickleball.org/docs/rules/USAP-Official-Rulebook.pdf （propose 時 2026-12-07 下載，封面與每頁頁尾為「2026 USA Pickleball Official Rulebook」；與 R1 同一份）。引號內為原文。

| 條號 | 原文摘要 | 用於 |
|---|---|---|
| 3.B.2 | 網柱內緣相距 22 英尺（場寬 20 英尺），即網柱在邊線外 | `court-04` |
| 3.B.6 | Sideline Net Height：「36 inches … above the playing surface where the net crosses the outer edge of the sidelines」 | `court-04` |
| 3.B.7 | Center Net Height：中心點 34 英吋 | `court-04`（不變） |
| 14.A | 「(Provisional Rule) Rally Scoring Option. Rally scoring may be used for singles and doubles.」 | `scoring.tip`（既有） |
| 14.A.2 | 「A point is scored by the singles player or doubles team that wins each rally.」 | `scoring.tip`（既有） |
| 14.A.3 | Calling the Score：「The score must be called as two numbers: server's score, then receiver's score.」 | `scoring.tip` 新句 |
| 14.A.5 | One Server (Doubles)：「Only one player on a team will serve before a side out is declared. After the serving team loses the rally, a side out will occur」 | `scoring.tip` 新句 |
| 2（Fault 定義） | 「A rules violation that results in a dead ball and the loss of a rally.」 | `fouls.p2` |
| 4.A | 「A point is scored by serving the ball and winning the rally.」（接球方犯規＝發球方得分） | `fouls.p2`（後半句不變） |
| 5.A.3 | 單打「A side out occurs after the server loses a rally.」 | `fouls.p2` |
| 5.B.5、5.B.6 | 雙打第一發球員輸掉回合後「The serve then passes to the second server」；第二發球員輸掉回合「results in a side out」 | `fouls.p2` |

**與 runbook 描述的比對**：

- 三個條號（3.B.6、14.A.3、14.A.5）與 runbook 相符，內容也一致。
- **不符之處（交 coordinator 確認）**：runbook 寫 `scoring.tip` 與 `fouls.p2`「建議定稿見 R1 封存 design『Verify 處置紀錄』」，但該節只有「S6：不改；列 runbook 後續候選」與「`guide.fouls.p2` … 列 runbook 後續候選（附 verify 建議定稿）」，**沒有任何具體定稿文字**（R1 tasks 4.8 與 runbook 也沒有）。下方 D1 的兩句定稿是本 change 依規則書原文與 `scoring.p1` 現行用語撰寫的，請 coordinator 確認可用（Open Questions 1）。

## 中英對照表（舊 → 新）

「現有原文」取自 `main@483c4f3b`，「定稿」為 apply 時**逐字**寫入的值（中文全形標點照錄；`—` 為 U+2014，與 `scoring.calloutDoubles`／`calloutSingles` 同字元；英文撇號為 ASCII `'`，與 `en.json` 既有值一致）。

### E1 測驗 `court-04` 解說（`explanation`）

| | 現有原文 | 定稿 |
|---|---|---|
| 中文 `questions.ts:81` | 球網中心高度為 34 英吋（約 86 公分），柱子兩側高度為 36 英吋（91.44 公分），中間稍低。 | 球網中心高度為 34 英吋（約 86 公分），兩側邊線處高度為 36 英吋（91.44 公分），中間稍低。 |
| 英文 `questions.en.ts:50` | The net is 34 inches (about 86 cm) high at the center and 36 inches (91.44 cm) at the posts, so it dips slightly in the middle. | The net is 34 inches (about 86 cm) high at the center and 36 inches (91.44 cm) at the sidelines, so it dips slightly in the middle. |

### E2 `guide.scoring.tip`

| | 現有原文 | 定稿 |
|---|---|---|
| 中文 `zh-TW.json:269` | 新增了<strong>拉力計分法（Rally Scoring）</strong>作為選擇性規則，每回合勝方皆可得分，決勝分也不例外。此制度屬暫行規則，單打與雙打皆可採用；錦標賽由主辦單位決定是否採用（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽）。 | 新增了<strong>拉力計分法（Rally Scoring）</strong>作為選擇性規則，每回合勝方皆可得分，決勝分也不例外；此制度下報分只報兩個數字（發球方分數—接球方分數），雙打每次換邊前只有一位發球員，發球方輸掉回合即換邊發球。此制度屬暫行規則，單打與雙打皆可採用；錦標賽由主辦單位決定是否採用（部分賽事不得採用，例如雙敗淘汰制的雙打與 USA Pickleball 全國錦標賽）。 |
| 英文 `en.json:269` | `<strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores a point, including the game-winning point. It is a provisional rule for singles and doubles; tournament directors decide whether to use it, though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).` | `<strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores a point, including the game-winning point. Under rally scoring, the score is called as two numbers (the serving side's score, then the receiving side's score), and in doubles only one player serves before each side out; once the serving side loses a rally, it is a side out. It is a provisional rule for singles and doubles; tournament directors decide whether to use it, though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).` |

（英文值以反引號包住，避免 `<strong>` 被當成 HTML；反引號本身不是值的一部分。）

### E3 `guide.fouls.p2`

| | 現有原文 | 定稿 |
|---|---|---|
| 中文 `zh-TW.json:279` | 犯規後果：發球方犯規則失去發球權（雙打中換下一位發球員，或換邊）；接球方犯規則發球方得一分。 | 犯規後果：發球方犯規時，發球員失去發球權（單打的發球員或雙打的第二發球員即換邊發球，雙打的第一發球員則換隊友發球）；接球方犯規則發球方得一分。 |
| 英文 `en.json:279` | What happens after a fault: if the serving side faults, it loses the serve (in doubles, the serve passes to the next server, or it is a side out); if the receiving side faults, the serving side scores a point. | What happens after a fault: if the serving side faults, the server loses the serve (in singles, or when the second server is serving in doubles, it is a side out; when the first server is serving in doubles, the serve passes to their partner); if the receiving side faults, the serving side scores a point. |

**新增翻譯用語**：無。用到的 serving side／receiving side、server、first server／second server、side out（句中小寫）、rally、rally scoring、sideline、call the score 皆已在 `docs/i18n-runbook-l1-l9.md`「術語表」；`provisional rule` 為既有值。合併時術語表不追加。

## Decisions

### Decision D1: 定稿措辭

**Choice**：照上表 E1～E3。

- E1 只換量測位置一詞，與 `guide.court.p3`「球網兩側邊線處高度為」、`at the sidelines` 同用語；不寫「外緣」以免與指南不同步（3.B.6 的 outer edge 是量測細節，對 36 英吋的數值沒有影響）。
- E2 把兩條新規則接在「決勝分也不例外」之後、以分號連成同一句，後面「此制度屬暫行規則…」與英文 `It is a provisional rule …` 整段逐字保留，讓 `i18n` 主 spec 與 R1 的斷言片段都不受影響。英文 `the serving side's score, then the receiving side's score` 依術語表「發球方＝serving side」，雙打報的是隊伍分數，比規則原文 `server's score` 更貼近雙打情境；補一句 `once the serving side loses a rally, it is a side out`（以分號接在上一子句後） 對應 14.A.5 第二句。
- E3 主詞改為「發球方犯規時，發球員失去發球權」：犯規者可能是發球員的隊友（Fault 定義是輸掉 rally），所以前半維持「發球方犯規」，失去發球權的主詞改成「發球員」，括號內的單打／雙打兩種結果與 `scoring.p1`「單打的發球員或雙打的第二發球員輸球時，即換邊發球；雙打的第一發球員輸球時，則換隊友發球」同句構。英文同理沿用 `scoring.p1` 的 `the server loses the serve`、`the serve passes to their partner`。

**Rationale**：只補規則書明文且使用者裁決要補的內容，其他句子逐字不動，可把快照與既有斷言的影響壓到最小。

**Alternatives considered**：
- E3 改成「發球員犯規則失去發球權」：會漏掉隊友犯規的情況，反而不正確。
- E2 另起一句「拉力計分的報分…」放在暫行規則句之後：英文要拆動 `i18n` 主 spec 釘住的那句前後文，風險較高。
- E1 改寫成「在邊線外緣量測」：與指南措辭不同，日後又要同步兩處。

### Decision D2: delta spec——兩條 MODIFIED，擴充列舉並壓縮本文以守住 500 字

**Choice**：

- `quiz`「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」MODIFIED：列舉最前面加 `court-04`（36 英吋於邊線處量測）；為守住 500 字，路徑改寫為 `nextjs-pickball/data/quiz/questions{,.en}.ts`（與 `brands{,.en}.ts` 同寫法）。新增 Scenario「場地題與規則書一致」；「勘誤不改變題目結構與正解」的 WHEN 由七題改為八題、單選題清單加 `court-04`。其餘 Scenario 逐字不變。
- `pickleball-guide-page`「指南的規則敘述與 2026 USA Pickleball 規則書一致」MODIFIED：`scoring.tip` 括註加「報兩個數字、雙打換邊前僅一位發球員」，列舉末尾加 `fouls.p2`（發球員失去發球權）。為守住 500 字，同時壓縮既有措辭（意思不變）：刪「翻譯檔的 」、`nextjs-pickball/data/guide/brands{,.en}.ts` → `data/guide/brands{,.en}.ts`、「規則書圖說」→「規則書」、「已勘誤的舊說法」→「已勘誤說法」、`starter.tip` 括註「室外球孔洞較小且較多」→「室外較小且較多」、「JOOLA 的 `origin`」→「JOOLA `origin`」、`scoring.p1` 括註「單打與雙打」→「單雙打」、`serve.p1` 括註「下手方式」→「下手」、`serve.p3` 括註「每局開始時」→「每局開始」。Scenario「計分敘述正確」THEN 補兩點、驗收加新 it；新增 Scenario「犯規後果敘述正確」。其餘 Scenario 逐字不變。
- 兩條都在各自主 spec 檔尾，MODIFIED 封存後位置不變；所有舊 Scenario 名稱都保留，**不需 RENAMED／REMOVED／ADDED 三步**（教訓 23 不適用）。

本文字數（`DO_NOT_TRACK=1 openspec show guide-rule-errata --json --deltas-only` 的 `requirement.text` 長度）：`quiz` **499**、`pickleball-guide-page` **498**（改前主 spec 分別為 489、494）。

**Rationale**：兩條 Requirement 本來就是「R1 勘誤清單」，把 V2 的項目併進同一清單，讓三條引用「列出的勘誤」的 Requirement（首頁快照例外、指南資料模組、題庫資料模組）自動涵蓋本 change，不必再 MODIFIED 那三條（其中「首頁的英文語系呈現」本文已 496 字，再加字必超過 500）。

**Alternatives considered**：
- 各 ADDED 一條新 Requirement（例如「指南的計分與犯規後果敘述…」）：三條引用處都得 MODIFIED 加上新名稱，「首頁的英文語系呈現」會超過 500 字並多一個 WARNING。
- MODIFIED 不壓縮、接受超過 500 字：違反本批「delta Requirement 本文 ≤ 500」規則，且主 spec WARNING 會由 162 增為 164。

### Decision D3: TDD——三個新 it 真紅燈，其餘為 regression guard

**Choice**：

- **真紅燈**（新 it，斷言新片段＋排除舊說法；測試直接匯入 `messages/*.json` 與題庫模組，舊值在 HEAD 上必定讓 `includes` 失敗）：
  - `data/quiz/questions.rules.test.ts`「court-04 球網兩側高度在邊線處量測」
  - `messages/guide-rules.test.ts`「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」
  - `messages/guide-rules.test.ts`「fouls.p2 發球方犯規時由發球員失去發球權」
- **regression guard**：既有 it「勘誤題目的題型、選項數與正解不變」的 `multipleChoiceIds` 加入 `court-04`（加入即綠，守住題型、選項數、正解不被動到）；既有 it「scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則」與 `en-acceptance.test.ts`「指南與測驗的英文敘述不弱化或漏譯中文原意」不改，GREEN 後照綠即證明既有片段保留。新 it 內「接球方犯規則發球方得一分」與 `if the receiving side faults, the serving side scores a point` 兩個片段改前即成立，屬同一 it 內的守門。
- **快照**：`page.zh-text.test.tsx` 不是 TDD 對象；GREEN 後它預期失敗（快照不符），於同一 commit 以 `-u` 更新並以 D4 的機械比對證明只有勘誤文字改變。
- RED 只改測試檔、不匯入不存在的模組，tsc 在 RED 時仍為 0（主 repo 的 Stop hook 不會擋）。

**propose 實測**（`/tmp` APFS 複本，HEAD `483c4f3b`＋本 change artifact）：照 tasks 2.1 寫入三個新 it 與 `court-04` guard 後，在複本的 `nextjs-pickball/` 執行 `pnpm test --run data/quiz/questions.rules.test.ts messages/guide-rules.test.ts` 為 **2 檔 21 測試 3 failed／18 passed**，失敗即上列三個新 it，訊息為「應含『兩側邊線處高度為 36 英吋』」「應含『報分只報兩個數字（發球方分數—接球方分數）』」「應含『發球方犯規時，發球員失去發球權』」（`expected false to be true`）。套用 E1～E3 後：上述 2 檔全綠；`messages/`、`data/quiz/`、`app/[locale]/page*` 共 11 檔 49 測試中只有快照 1 failed，`-u` 後全綠；`components/guide`、`components/quiz`、`app/`、`i18n/`、`hooks/useQuiz` 共 58 檔 144 測試全綠；`pnpm -r exec tsc --noEmit` exit 0。

**Alternatives considered**：
- 只改既有 it 的片段：既有 it 名稱描述的是 R1 的勘誤，塞進新內容會讓名稱與斷言不符，也無法在 spec 驗收行分開指認。
- 寫 E2E 斷言頁面文字：內容是靜態資料，單元測試直接讀來源即可；E2E 只會延到 gate 才看到紅燈。

### Decision D4: 中文首頁快照只在 GREEN commit 內更新，並以機械比對限縮差異

**Choice**：比照 R1。GREEN（tasks 2.2）改完四個內容檔後，單檔跑 `app/[locale]/page.zh-text.test.tsx` 貼出快照不符的失敗；以 `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run "app/[locale]/page.zh-text.test.tsx" -u` 更新，再不帶 `-u` 跑一次確認綠燈；接著以 python 取 `git show HEAD:nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`，把下列兩組舊字串（已去 `<strong>`）逐一替換為新字串，每組舊字串在舊快照**恰好出現 2 次**，替換結果 MUST 與新快照**完全相同**：

1. 「決勝分也不例外。此制度屬暫行規則」→「決勝分也不例外；此制度下報分只報兩個數字（發球方分數—接球方分數），雙打每次換邊前只有一位發球員，發球方輸掉回合即換邊發球。此制度屬暫行規則」
2. 「犯規後果：發球方犯規則失去發球權（雙打中換下一位發球員，或換邊）；接球方犯規則發球方得一分。」→「犯規後果：發球方犯規時，發球員失去發球權（單打的發球員或雙打的第二發球員即換邊發球，雙打的第一發球員則換隊友發球）；接球方犯規則發球方得一分。」

propose 實測：兩組各出現 2 次，替換結果與 `-u` 後的新快照完全相同（`mechanical match: True`）；`emphasis`（含 `strong:拉力計分法（Rally Scoring）`）與 `ariaLabels` 無差異。

**Rationale**：快照是「中文首頁逐字不變」的守門；把更新綁在內容 commit 並證明只有勘誤文字變，保留它原本的守門力道。主 spec「中文首頁逐字不變」已允許快照隨「指南的規則敘述…」列出的勘誤更新，D2 已把兩個 key 列入，不需改該 Scenario。

**Alternatives considered**：另開 commit 更新快照——中間會有一個紅燈 HEAD。

### Decision D5: 英文用語照術語表，不新增譯名

**Choice**：見「中英對照表」末段；本 change 沒有術語表外的新譯名。

**Alternatives considered**：英文報分寫 `server's score, receiver's score`（規則原文）——術語表「發球方＝serving side」，且雙打報的是隊伍分數，`serving side's score` 較精確；`calloutSingles` 的 `server's score` 是單打語境，不衝突。

### Decision D6: 不修改 `i18n` 主 spec

**Choice**：`i18n` 釘住的 `scoring.tip` 英文整句（`though it is not allowed in some events (…).`）與不含 `may not` 在定稿中都成立；「翻譯檔的命名與型別」的「中文值與搬移前逐字相同」規範的是搬移動作，與 R1 相同解讀，不構成衝突。

**Alternatives considered**：MODIFIED `i18n` 加入新英文片段——多動一個 capability，且該 Requirement 管的是「不弱化或漏譯」，不是規則內容。

### Decision D7: E2E 與可見文字 gate

**Choice**：本 change 不改 E2E，但改了首頁與測驗的使用者可見內容，合併前照 target-score-lock-reason tasks 4.6 跑全瀏覽器 gate 與中文可見文字比對（本 change tasks 3.6）。`/quiz` 首屏只顯示隨機首題的題目與選項，`court-04` 解說要作答後才出現，所以頁面擷取比對預期**看不到** E1；E1 由單元測試與 tasks 3.3 的 diff 檢查守住。build 路由表預期與 V5 相同，preview 預設不跑（tasks 3.7）。

**Alternatives considered**：比照 F4 以「程式碼樹 0 bytes 差異」取代 gate——本 change 改了產品內容，不適用。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `nextjs-pickball/data/quiz/questions.rules.test.ts` | 第 42 行 `describe` 內最前面新增 it「court-04 球網兩側高度在邊線處量測」；第 166 行 `multipleChoiceIds` 加 `'court-04'` | 新 it 為 E1 的真紅燈；`court-04` 加入結構守門（regression guard），對應 delta「勘誤不改變題目結構與正解」改為八題 |
| `nextjs-pickball/messages/guide-rules.test.ts` | 第 108 行 it「serve.p1 …」之前新增 it「scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員」；第 160 行 it「kitchen.p2 …」之前新增 it「fouls.p2 發球方犯規時由發球員失去發球權」 | E2、E3 的真紅燈；既有 it 不改 |
| `nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | GREEN commit 內以 `-u` 更新 | 中文首頁勘誤的必然結果，差異以 D4 機械比對限縮；測試檔 `page.zh-text.test.tsx` 本身不改 |

新 it 的斷言片段（`includes`＝須含、`excludes`＝不得含；中文全形標點照錄）：

| it 名稱 | 中文 | 英文 |
|---|---|---|
| court-04 球網兩側高度在邊線處量測 | 解說 includes「兩側邊線處高度為 36 英吋」；excludes「柱子」 | 解說 includes `36 inches (91.44 cm) at the sidelines`；excludes `at the posts` |
| scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員 | includes「此制度下報分只報兩個數字（發球方分數—接球方分數）」「雙打每次換邊前只有一位發球員」「發球方輸掉回合即換邊發球」 | includes `Under rally scoring, the score is called as two numbers (the serving side's score, then the receiving side's score)`、`in doubles only one player serves before each side out`、`side out; once the serving side loses a rally, it is a side out` |
| fouls.p2 發球方犯規時由發球員失去發球權 | includes「發球方犯規時，發球員失去發球權」「單打的發球員或雙打的第二發球員即換邊發球」「雙打的第一發球員則換隊友發球」「接球方犯規則發球方得一分」（守門）；excludes「發球方犯規則失去發球權」「換下一位發球員」 | includes `if the serving side faults, the server loses the serve`、`when the second server is serving in doubles, it is a side out`、`the serve passes to their partner`、`if the receiving side faults, the serving side scores a point`（守門）；excludes `it loses the serve`、`the serve passes to the next server` |

寫法沿用各檔既有 helper（`getMultipleChoice`、`mustInclude`、`mustExclude`）與格式（`questions.rules.test.ts` 兩格空白、單引號、無分號；`guide-rules.test.ts` tab、雙引號、分號）。`scoring.tip` 新 it 不重複排除既有 it 已排除的片段。

## Risks / Trade-offs

- [Risk] 兩條 MODIFIED 本文 498、499 字，貼近上限，apply 或 verify 若再改措辭容易超過 → Mitigation：tasks 3.5 以 `openspec show --json --deltas-only` 重量；要加字時先在同段落找可壓縮的措辭。
- [Risk] D2 的壓縮改了 R1 已封存的列舉措辭，讀者可能誤以為規則內容有變 → Mitigation：本檔逐項列出改動，皆為同義縮寫；Scenario 內的細節未動。
- [Risk] runbook 所說的「R1 建議定稿」實際不存在，本檔 E2、E3 屬新撰 → Mitigation：列 Open Questions 1 交 coordinator 確認；verify 時請以本節「查證依據」逐句核對。
- [Risk] 英文 `scoring.tip` 變長，可能影響首頁提示卡版面 → Mitigation：提示卡為自動換行的文字段落，E2E gate 的 i18n project 會載入 `/en` 首頁；`guide.spec.ts` 只檢查示意圖與 console。若需要可在 gate 時人工看一眼 375 寬。

## Migration Plan

無資料或結構遷移。回滾：revert 本 change 的 GREEN commit 即恢復原文字與快照。

## Verify 處置紀錄

- verify 前（coordinator，依 apply 審查低嚴重度建議）：`scoring.tip` 的報分句緊接 `calloutDoubles`「三個數字」之後易混淆，中文改為「此制度下報分只報兩個數字」、英文前加「Under rally scoring,」；英文「before each side out: once…」冒號讓通則句讀似只講雙打，改為分號（中文原為逗號，語意即通則）。先改 `guide-rules.test.ts` 片段並見紅燈（1 failed：缺「此制度下…」），再改兩個翻譯檔與中文首頁快照（機械比對：舊快照「決勝分也不例外；報分」2 處替換為「…；此制度下報分」後與新快照完全相同）
- 第 1 輪（HEAD `c53bf5c1`）：0 CRITICAL／2 WARNING／1 SUGGESTION，全部處理——W1、W2 design 斷言片段表與 test-plan 第 26 行英文片段仍為改措辭前的舊值：改為與 `guide-rules.test.ts` 逐字相同；S1 tasks 未對照措辭調整的 commit：於 3.8 紀錄補 `aa31f6d7`（RED，1 failed）、`b484df7a`、`c53bf5c1`
- 第 2 輪（HEAD `7e8524ae`）：0 CRITICAL／0 WARNING／1 SUGGESTION，已處理——S1 E2 說明段把新增子句誤寫成含上一子句結尾的 `side out; once…`：改回 `once…side out` 並註明以分號接續
- 第 3 輪（HEAD `5924098a`）：0 CRITICAL／1 WARNING／0 SUGGESTION，已處理——W1 第 1 輪 S1 稱已補 tasks 3.8 紀錄但實際未落地：於 tasks 3.8 補上措辭調整 commit 與各輪數字
- 第 4 輪（HEAD `4b471671`）：0 CRITICAL／0 WARNING／0 SUGGESTION，收斂

## Open Questions

1. **（交 coordinator）E2、E3 定稿來源**：runbook「V2」說建議定稿在 R1 封存 design「Verify 處置紀錄」，但該節沒有具體文字（見「查證依據」末段）。本檔定稿依規則書 14.A.3、14.A.5、5.A.3、5.B.5、5.B.6 與 `scoring.p1` 現行用語撰寫；請確認可用，或指定其他措辭。
   - **coordinator 裁決（2026-12-07）**：接受 E2 `scoring.tip`、E3 `fouls.p2` 的中英定稿，apply 逐字照「中英對照表」寫入。runbook 所稱「R1 建議定稿」實際不存在，本 change 的措辭依規則書條文撰寫（見「查證依據」）。
2. **（交 coordinator）是否在 `court-04` 寫出「外緣」**：本檔選擇與 `guide.court.p3` 同用語「兩側邊線處／at the sidelines」，不寫 3.B.6 的「outer edge」。若要更精確，需連 `guide.court.p3` 一起改（範圍擴大、快照多一處）。
   - **coordinator 裁決（2026-12-07）**：`court-04` 維持「兩側邊線處／at the sidelines」，與 `guide.court.p3` 同用語；不寫「外緣／outer edge」，不改 `guide.court.p3`。
3. **apply 1.2 對齊與重新查證（leader，2026-12-07）**：全部相符，無需回報。
   - ① `git log --oneline 483c4f3b..main` 無輸出（main 未前進）。
   - ② python 逐字比對：`questions.ts:81`、`questions.en.ts:50`、`zh-TW.json:269`／`:279`、`en.json:269`／`:279` 與「中英對照表」現有原文逐字相同（4 個 JSON 值 `==` 皆 True，2 個題庫字串 `in` 皆 True）；`questions.rules.test.ts:42` 為 `describe('題庫規則勘誤'`、`:166` 為 `multipleChoiceIds`、`guide-rules.test.ts:108` 為 it「serve.p1 …」、`:160` 為 it「kitchen.p2 …」。
   - ③ grep（排除 archive、`docs/`、runbook、本 change 目錄）：`柱子`、`at the posts` 只在 `questions.ts:81`、`questions.en.ts:50`；`發球方犯規則失去發球權` 只在 `zh-TW.json:279` 與中文首頁快照（2 次）；`it loses the serve` 只在 `en.json:279`。
   - ④ `DO_NOT_TRACK=1 openspec validate guide-rule-errata --strict` valid，issues 0。
