<!--
This file is a mandatory schema output; the apply phase reads it to dispatch
subagents and assign models.
-->

# Execution Plan: trim-font-css-and-cache-static-assets

## Mode

subagent-driven

由 coordinator 依序派工，兩組不可並行；subagent 不再派 subagent。

| 組 | tasks | 可新增或修改的檔案（皆在 `nextjs-pickball/` 下） |
|---|---|---|
| A | §2 字型 | `app/fonts.test.ts`（新增）、`app/fonts.ts` |
| B | §3 快取標頭、§4 文件 | `static-asset-headers.test.ts`（新增）、`public/_headers`（新增）、`CLAUDE.md` |

§1 與 §5 由 coordinator 執行。

## Per-task contract

派工時逐字貼進 prompt：

- tasks.md 該組完整文字與檔頭說明
- test-plan.md 檔頭與該組的表格（A：`pickleball-guide-page`；B：`dev-workflow`）
- 該組的 delta spec 全文（A：`specs/pickleball-guide-page/spec.md`；B：`specs/dev-workflow/spec.md`）
- design.md：A 給 D1、D2、D3、D6 的 `fonts.test.ts`；B 給 D4、D6 的 `static-asset-headers.test.ts`；兩組都給 Non-Goals、「既有測試檔變動清單」、Risks
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/trim-font-css-and-cache-static-assets`（environment.md，不用 worktree）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md` 全文
- **不給**：另一組的 tasks、其他 capability 的 spec、其他 change 的文件、overview.md；缺少資訊時回報 `NEEDS_CONTEXT`

派工單必帶的限制：

- 測試與實作內容照 design D1、D4、D6 的定稿，不自行增刪 it 或規則。
- 紅燈要實際看到，並回報失敗訊息與 failed／passed 數；標為 regression guard 的 it 加入即綠，照實回報。
- 每個 RED、GREEN 各一個 commit，繁體中文 Conventional Commits，不加任何 footer，只 `git add` 自己的檔案。
- 不跑 E2E、build、dev server、全套測試；不改既有測試、`package.json`、lockfile、`wrangler.jsonc`、`openspec/**`。

## Roles

每次呼叫都要明確指定模型；本專案的實作不使用 `haiku`。

### Implementer

- **default_model**: `sonnet`
- **rationale**：內容已在 design 定稿，照稿實作並忠實回報紅燈即可。
- **upgrade_to_sonnet_when**：（已是 sonnet）
- **upgrade_to_opus_when**：
  - 紅燈數或失敗原因與 tasks 不符
  - 回報 `BLOCKED`，或被同一 reviewer 退回 3 次

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：逐項比對 spec、定稿與 diff。
- **Review checklist**:
  - [ ] it 名稱與 delta spec 的「驗收」逐字一致？
  - [ ] A：只有 `notoSansTc` 的 `weight` 與註解改變，Outfit、Bebas Neue 未動？
  - [ ] B：`_headers` 只有一條規則，`CLAUDE.md` 只有 design D4 的兩處？
  - [ ] RED commit 只含測試，紅燈原因與 test-plan 一致？
  - [ ] 沒有超出該組範圍的檔案？
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：重點是註解是否說明原因，以及測試是否真的守住規則。
- **Review checklist**:
  - [ ] 註解說明「為什麼」，用語為台灣繁體中文，沒有 change 名稱或 task 編號？
  - [ ] 測試會在規則被擴大、刪除或改值時失敗？
  - [ ] 新檔為 LF、檔尾有換行，縮排與同層檔案一致？
  - [ ] ESLint 0 errors？
- **Never reviews**: spec 是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：確認整體 diff 沒有超出 proposal。
- **Review checklist**:
  - [ ] `git diff pre-develop --stat` 符合 test-plan C5？
  - [ ] `CLAUDE.md` 的描述與 `fonts.ts`、`_headers` 的實際內容一致？
  - [ ] commit 序列為 test → feat，各組可對應？
  - [ ] 全套單元測試在最終狀態為綠？
- **Never reviews**: 單一 task 的細節

## Escalation

- Implementer 被同一 reviewer 連續退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → coordinator 釐清 spec，必要時詢問使用者
- 風格歧見 → 以現有程式碼為準
- 任一階段 `BLOCKED` 超過 30 分鐘 → 回報使用者
- build 連不到 Google 字型服務 → 重跑一次；仍失敗則記錄並等待網路恢復，不改程式碼
