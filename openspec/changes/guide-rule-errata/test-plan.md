# Test Plan: guide-rule-errata

> RED 階段承諾文件。斷言片段的逐字內容見 design「既有測試檔變動清單」的斷言片段表，定稿見 design「中英對照表」。
> **Why first** 標「真紅燈」者：測試直接匯入 `messages/*.json` 或題庫模組，在 HEAD 上必定失敗（propose 實測 3 failed／18 passed，design D3）。標「regression guard」者加入即綠，照實記錄，不得偽造紅燈。
> 單檔測試：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不可加 `--`）。

## quiz

### Requirement: 測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `court-04 球網兩側高度在邊線處量測`（`data/quiz/questions.rules.test.ts`，新增） | 場地題與規則書一致 | 兩語系 `court-04` 解說：中文含「兩側邊線處高度為 36 英吋」且不含「柱子」；英文含 `36 inches (91.44 cm) at the sidelines` 且不含 `at the posts` | 真紅燈（HEAD 中文為「柱子兩側」、英文為 `at the posts`） | unit |
| `勘誤題目的題型、選項數與正解不變`（既有 it，`multipleChoiceIds` 加 `court-04`） | 勘誤不改變題目結構與正解 | 兩語系 `court-04` 為單選、4 個選項、`correctIndex` 0；原七題照舊 | regression guard（加入即綠） | unit |
| `serve-05 …`、`serve-01 …`、`serve-02 …`（既有，不改） | 發球題與規則書一致 | 同主 spec | regression guard（不改，照綠） | unit |
| `score-01 …`、`score-03 …`、`score-04 …`（既有，不改） | 計分題與規則書一致 | 同主 spec | regression guard（不改，照綠） | unit |
| `foul-04 接球方隊友場內場外皆可站`（既有，不改） | 站位題與規則書一致 | 同主 spec | regression guard（不改，照綠） | unit |
| `two-bounce-03 兩語系皆說明前兩拍須落地`（既有，不改） | 已對齊的兩跳規則題維持正確說法 | 同主 spec | regression guard（不改，照綠） | unit |

## pickleball-guide-page

### Requirement: 指南的規則敘述與 2026 USA Pickleball 規則書一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `scoring.tip 拉力計分只報兩個數字且雙打換邊前只有一位發球員`（`messages/guide-rules.test.ts`，新增） | 計分敘述正確 | 中文含「此制度下報分只報兩個數字（發球方分數—接球方分數）」「雙打每次換邊前只有一位發球員」「發球方輸掉回合即換邊發球」；英文含 `Under rally scoring, the score is called as two numbers (the serving side's score, then the receiving side's score)`、`in doubles only one player serves before each side out`、`side out; once the serving side loses a rally, it is a side out` | 真紅燈（HEAD 兩語系皆無這兩點） | unit |
| `scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則`（既有，不改） | 計分敘述正確 | R1 片段（「決勝分也不例外」「暫行規則」…、`provisional rule` …）仍在 | regression guard（GREEN 後照綠＝既有句保留） | unit |
| `scoring.p1 接球方贏得回合不得分且結果依單打與雙打發球員而定`（既有，不改） | 計分敘述正確 | 同主 spec | regression guard（不改，照綠） | unit |
| `fouls.p2 發球方犯規時由發球員失去發球權`（`messages/guide-rules.test.ts`，新增） | 犯規後果敘述正確 | 中文含「發球方犯規時，發球員失去發球權」「單打的發球員或雙打的第二發球員即換邊發球」「雙打的第一發球員則換隊友發球」「接球方犯規則發球方得一分」，不含「發球方犯規則失去發球權」「換下一位發球員」；英文含 `if the serving side faults, the server loses the serve`、`when the second server is serving in doubles, it is a side out`、`the serve passes to their partner`、`if the receiving side faults, the serving side scores a point`，不含 `it loses the serve`、`the serve passes to the next server` | 真紅燈（HEAD 為「發球方犯規則失去發球權」與 `it loses the serve`） | unit |
| `starter.tip …`、`JOOLA 產地 …`（既有，不改） | 器材與品牌敘述正確 | 同主 spec | regression guard（不改，照綠） | unit |
| `serve.p1 …`、`serve.p2 …`、`serve.p3 …`、`serve.tip …`（既有，不改） | 發球敘述正確 | 同主 spec | regression guard（不改，照綠） | unit |
| `kitchen.p2 動量犯規以動量結束為限`（既有，不改） | 動量規則敘述正確 | 同主 spec | regression guard（不改，照綠） | unit |

### 連帶守門（無 delta，GREEN 後須照綠）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `中文首頁的文字與無障礙名稱與變更前逐字相同`（`app/[locale]/page.zh-text.test.tsx`，主 spec `pickleball-guide-page`「中文首頁逐字不變」） | （主 spec）中文首頁逐字不變 | GREEN 改內容後先失敗；`-u` 更新後綠；舊→新快照的差異恰為 design D4 兩組替換，`emphasis`、`ariaLabels` 不變 | 快照更新（預期中的失敗，不算 TDD 紅燈） | unit |
| `指南與測驗的英文敘述不弱化或漏譯中文原意`（`messages/en-acceptance.test.ts`，主 spec `i18n`） | （主 spec）英文文案與中文原意及站內稱呼一致 | `scoring.tip` 仍含 `though it is not allowed in some events (…).`、不含 `may not` | regression guard（不改，照綠） | unit |
| `messages.test.ts`、`rich-tags.test.ts`、`questions.en.test.ts`（既有） | （主 spec）key 集合／rich tag／題庫結構一致 | key 集合、`<strong>` 標籤、英文題庫結構與中文一致 | regression guard（不改，照綠） | unit |
| 全瀏覽器 E2E gate | （無 delta） | 各 project 全綠；中文可見文字只差 tasks 3.6 列出的兩段 | E2E 驗收（合併前 gate，coordinator） | e2e |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 it 名稱的中文敘述句為慣例，與主 spec 驗收行逐字相同）
