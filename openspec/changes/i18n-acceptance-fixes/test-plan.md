# Test Plan: i18n-acceptance-fixes

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest 的 it 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。斷言片段的完整清單見 design「Decision: 測試設計」的「斷言片段」表，本檔每列的 Assertion 為摘要，兩者不一致時以 design 為準。
> 真紅燈只來自單元測試：五個 TDD 列在文案修正前執行必紅（propose 時以 design 定稿對 `main@e0c33983` 模擬：五列改前皆不成立、改後皆成立，腳本 `/tmp/r2-scripts/simulate.py`）。若某列在實作前執行就綠燈，誠實改標 regression guard，**不得改斷言偽造紅燈**。
> A12 是 spec 文字，以 `openspec validate` 與 openspec parser 量測驗收（見「指令驗收」），不寫單元測試。
> 本 change **不新增、不修改 E2E**；既有 E2E 由 coordinator 在合併前全瀏覽器 gate 跑一次作為零迴歸守門，實作期間只做 `playwright test --list` 載入檢查。

單檔指令（`--run` 前不可加 `--`；不要用 `pnpm --dir <root> --filter`）：
`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run messages/en-acceptance.test.ts`

## i18n

### Requirement: 英文文案與中文原意及站內稱呼一致（ADDED）

測試檔：`nextjs-pickball/messages/en-acceptance.test.ts`（以值匯入 `@/messages/en.json`、`@/data/quiz/questions.en` 的 `QUESTION_BANK_EN`；以 key 路徑取值、路徑不存在或非字串時丟出帶 key 的錯誤；以 id 取題、找不到時以帶 id 的訊息失敗）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 名單頁的英文稱呼統一為 the Players page | 名單頁的英文稱呼統一為 the Players page | `insufficientPlayers`、`noPlayersDescription` 含 `on the Players page`；`emptyMatches.description` 含 `Go to the Players page`；`goToRoster` `toBe` `Go to Players`；`en.json` 所有字串值命中 `/roster page/i` 的 key 清單 `toEqual([])` → 改前三個值含 `roster page` 即紅 | golden path：同一頁面兩種叫法 | unit |
| 台灣在地價位與全球品牌的英文描述與中文一致 | 台灣在地價位與全球品牌的英文描述與中文一致 | `tour.carbonDesc` `toBe` `Responsive, great control, mid-to-high price in Taiwan`；`tour.fiberglassDesc` `toBe` `Affordable in Taiwan, durable, powerful`；`guide.brands.title` `toBe` `Well-known global brands, each with its own strengths (stars show Taiwan price levels)` → 改前紅 | golden path：台灣在地價位必須標示台灣 | unit |
| 指南段落標題使用 sentence case | 指南段落標題使用 sentence case | `guide.twMarket.title` `toBe` `Where to buy in Taiwan: Taiwan market prices (NT$)`；`guide.levels.title` `toBe` `Skill level guide (for self-assessment)`；`guide.conclusion.title` `toBe` `Conclusion: key decisions from rules to gear` → 改前為 Title Case 即紅 | golden path | unit |
| 指南與測驗的英文敘述不弱化或漏譯中文原意 | 指南與測驗的英文敘述不弱化或漏譯中文原意 | `serve.p1` 含 A3 定稿首句、不含 `(unlike tennis)`；`scoring.tip` 含 A4 定稿句尾、不含 `may not`；`twMarket.p1` 含 A15b 定稿 `<strong>Decathlon</strong> (the most convenient option)`、不含 `the easiest way to get started` 與 `the most convenient place to buy`；`score-04` 英文解說含 `so the score is called 0-0-2, and losing one rally is a side out.` → 改前紅 | golden path：規則語意（15.C.2 禁止）與漏譯 | unit |
| 資料工具的英文說明與錯誤訊息符合中文所述條件 | 資料工具的英文說明與錯誤訊息符合中文所述條件 | `appendRuleSamePerson` 以 A10 定稿首句開頭、不含 `whose name matches one already in the cloud exactly`；`invalidJson` 含 A11 定稿、不含 `It may be damaged`；`localStorageUnavailable`、`unsupportedVersion` 各含 `, so no data was imported.`、不含 `, and no data was imported` → 改前紅 | golden path：說明與實作條件（id 或名稱）一致 | unit |
| zh-TW 與 en 的 key 集合完全相同／每個 key 在兩個語系的 ICU 參數名稱相同／en 翻譯不含中日韓字元／每個值都是非空字串且不含 TODO（既有 `messages/messages.test.ts`，不改檔） | 名單頁的英文稱呼統一為 the Players page（ICU 結構不動） | 不變 → **regression guard** | 定稿不破壞 key、ICU 與字元守門 | unit |
| 每個 key 在兩個語系使用相同的 rich text 標籤（既有 `messages/rich-tags.test.ts`，不改檔） | 指南與測驗的英文敘述不弱化或漏譯中文原意（`<strong>` 保留） | 不變 → **regression guard** | `serve.p1`、`scoring.tip`、`twMarket.p1` 保留原 `<strong>` | unit |
| serve.p1 下手方式與三項限制只適用凌空發球／scoring.tip 拉力計分的決勝分不限發球方且屬暫行規則（既有 `messages/guide-rules.test.ts`，不改檔） | 指南與測驗的英文敘述不弱化或漏譯中文原意 | 不變；新定稿仍含 `unlike tennis`、不含 `there is no second serve`，仍含 `provisional rule` 等 → **regression guard** | 守住 R1 規則勘誤不被翻譯驗收回退 | unit |
| score-04 發球員編號於每次換邊後依站位決定且開局報 0-0-2（既有 `data/quiz/questions.rules.test.ts`，不改檔） | 指南與測驗的英文敘述不弱化或漏譯中文原意 | 不變 → **regression guard** | 同上 | unit |
| 英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變（既有 `messages/tw-market-label.test.ts`，不改檔） | 指南段落標題使用 sentence case | 不變 → **regression guard** | sentence case 後仍含 `Taiwan`、`NT$` | unit |
| 英文語系的資料驅動段落顯示英文資料（既有 `components/guide/sections.en-data.test.tsx`，不改檔） | 台灣在地價位與全球品牌的英文描述與中文一致 | 標題以 `guide.brands.title`、`guide.twMarket.title`、`guide.levels.title` 動態比對 → **regression guard** | 新標題照常渲染 | unit |

## pickleball-guide-page

### Requirement: 首頁的英文語系呈現（MODIFIED）

本文只刪除重複括註「（英文術語卡不顯示中文名稱）」，510 → 496 字；六個 Scenario 原文不變，既有測試照綠（中文首頁不受本 change 影響）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的首頁文字與無障礙名稱不含中日韓字元／英文語系的首頁顯示英文的 Part 標題與頁尾（既有 `app/[locale]/page.en.test.tsx`，不改檔） | 英文首頁不含中日韓字元 | 不變 → **regression guard** | 英文定稿不含中日韓 | unit |
| 英文語系的 Hero 顯示英文標章、標題、統計與 CTA／英文語系的目錄列出 13 個英文錨點連結且 href 不變（既有，不改檔） | 英文 Hero 與目錄 | 不變 → **regression guard** | 不在範圍 | unit |
| 英文語系的擊球術語卡片不顯示中文名稱列（既有 `components/guide/sections.en-data.test.tsx`，不改檔） | 英文擊球術語卡片不顯示中文名稱列 | 不變 → **regression guard**；被刪括註的語意由此 Scenario 與本文第三句承接 | 縮短本文不弱化約束 | unit |
| 中文首頁的文字與無障礙名稱與變更前逐字相同（既有 `app/[locale]/page.zh-text.test.tsx`，測試檔與快照皆不改） | 中文首頁逐字不變 | 本 change 不改中文，快照照綠 → **regression guard** | 證明中文未動 | unit |
| 英文首頁的 Hero、目錄與三個 Part 標題為英文／英文首頁可見文字不含中日韓字元且沒有缺漏翻譯（既有 `tests/e2e/i18n/guide.spec.ts`，不改檔） | 英文首頁在瀏覽器中沒有中文與缺漏翻譯 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |
| 關閉 JavaScript 時英文首頁的伺服器輸出為英文（既有，不改檔） | 關閉 JavaScript 時英文首頁仍為英文 | 不變 → **E2E 驗收（合併前 gate）** | regression guard | e2e |

---

## 指令驗收（tasks §3，非 RED）

| 檢查 | 預期 |
|---|---|
| `pnpm --dir <repo> -r exec tsc --noEmit` | exit 0 |
| `pnpm --dir <repo>/nextjs-pickball lint`（雙鎖） | 0 errors，warning ≤ tasks 1.1 基線 |
| `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；前端檔數＝1.1 基線＋1、測試數＝基線＋5；後端、核心不變（§4 追加 A13～A16 不新增 it，數量不變） |
| `playwright test --list` | 總數與各 project 數量與 1.1 基線相同 |
| `git diff main --stat -- '*.test.ts' '*.test.tsx' '*.snap' 'nextjs-pickball/tests/**'` | 只有新增的 `messages/en-acceptance.test.ts`；既有檔零變動 |
| `git diff main -- nextjs-pickball/messages/zh-TW.json nextjs-pickball/data/quiz/questions.ts` | 無輸出（中文逐字不變） |
| `git diff main --numstat -- nextjs-pickball/messages/en.json nextjs-pickball/data/quiz/questions.en.ts` | `en.json` 13／13、`questions.en.ts` 1／1；python 比對 `en.json` 除 design 表列 13 個 key 外完全相同，13 個值與 design 定稿逐字相同（§4 後：`en.json` 17／17，除 17 個 key 外完全相同，A15 的兩個 key 以最終定稿為準） |
| `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| `DO_NOT_TRACK=1 openspec validate i18n-acceptance-fixes --strict` | valid |
| openspec parser 模擬封存後主 spec（`/tmp/r2-scripts/reqlen.mjs`） | 「首頁的英文語系呈現」本文 496（≤ 500）；新 Requirement「英文文案與中文原意及站內稱呼一致」本文 ≤ 500 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致）
