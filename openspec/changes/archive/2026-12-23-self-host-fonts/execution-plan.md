<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: self-host-fonts

## Mode

subagent-driven

由 coordinator 依序派工，不並行；subagent 不再派 subagent。

| 組 | tasks | 可新增或修改的檔案（皆在 `nextjs-pickball/` 下，另註明者除外） |
|---|---|---|
| A | §2 字型 | `app/fonts.test.ts`、`app/site-document.test.tsx`（新增）、`app/fonts.ts`、`app/fonts.css`（新增）、`app/site-document.tsx`、`package.json`、repo root 的 `pnpm-lock.yaml` |
| B | §3 文件 | `CLAUDE.md`、`README.md`、`tests/e2e/i18n/navbar.spec.ts` 與 `tests/e2e/specs/navbar-account-entry.spec.ts` 的註解 |

§1 與 §4 由 coordinator 執行。

## Per-task contract

派工時逐字貼進 prompt：

- tasks.md 該組完整文字與檔頭說明
- test-plan.md 檔頭與兩個 capability 的表格（A）；C4 一列（B）
- delta spec 全文：A 給兩份；B 給 `specs/dev-workflow/spec.md`
- design.md：A 給 Context、D1～D4、Risks；B 給 D5；兩組都給 Non-Goals 與「既有測試檔變動清單」
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/self-host-fonts`（environment.md，不用 worktree）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md` 全文
- **不給**：另一組的 tasks、其他 change 的文件、overview.md；缺少資訊時回報 `NEEDS_CONTEXT`

派工單必帶的限制：

- 程式碼、樣式表與測試照 design 定稿，不自行增刪 it、改數值或改用其他載入方式。
- 紅燈要實際看到，並回報每個 it 的失敗訊息與 failed／passed 數。
- 只有 A 組可以執行 design D1 的 `pnpm add`；不得執行 `pnpm update` 或升級其他套件。
- commit 用繁體中文 Conventional Commits，不加任何 footer，只 `git add` 自己的檔案。
- 不跑 E2E、build、dev server、全套測試；不改 `openspec/**`、`globals.css`、`next.config.ts`。

## Roles

每次呼叫都要明確指定模型；本專案的實作不使用 `haiku`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：內容已在 design 定稿，照稿實作並忠實回報紅燈即可。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**：
  - 紅燈數或失敗原因與 tasks 不符
  - vitest 載入套件樣式表或 `new URL` 時出錯
  - 回報 `BLOCKED`，或被同一 reviewer 退回 3 次

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐項比對 spec、定稿與 diff。
- **Review checklist**:
  - [ ] it 名稱與 delta spec 的「驗收」逐字一致？
  - [ ] 三個套件版本與 design D1 相同、沒有 `^`，lockfile 沒有其他版本變動？
  - [ ] CSS 變數名稱、家族名稱與後備字型的數值與 D3 相同？
  - [ ] RED commit 只含測試，紅燈原因與 test-plan 一致？
  - [ ] 沒有超出該組範圍的檔案？
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：重點是註解是否說明原因，以及測試在升級套件時是否真的會轉紅。
- **Review checklist**:
  - [ ] 註解說明「為什麼」，用語為台灣繁體中文，沒有 change 名稱或 task 編號？
  - [ ] 套件改家族名稱、改檔名或改成多字重時，測試會失敗？
  - [ ] 新檔為 LF、檔尾有換行，縮排與同層檔案一致？
  - [ ] ESLint 0 errors、tsc exit 0？
- **Never reviews**: spec 是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：確認整體 diff 沒有超出 proposal，且沒有殘留舊載入方式的敘述。
- **Review checklist**:
  - [ ] `git diff change/improve-quiz-answer-feedback-a11y...HEAD --stat` 符合 test-plan C5？
  - [ ] `CLAUDE.md`、`README.md` 的描述與 `fonts.ts`、`fonts.css` 的實際內容一致？
  - [ ] `git grep "next/font" -- nextjs-pickball` 只剩 `CLAUDE.md` 的禁用說明？
  - [ ] 全套單元測試在最終狀態為綠？
- **Never reviews**: 單一 task 的細節

## Escalation

- Implementer 被同一 reviewer 連續退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → coordinator 釐清 spec，必要時詢問使用者
- 風格歧見 → 以現有程式碼為準
- C2 顯示 preload 網址與樣式表不一致，或 C1 因其他連線而失敗 → 停下，記入 design 的 Open Questions，由 coordinator 決定
- 任一階段 `BLOCKED` 超過 30 分鐘 → 回報使用者
