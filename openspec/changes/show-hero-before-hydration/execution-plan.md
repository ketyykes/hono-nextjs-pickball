# Execution Plan: show-hero-before-hydration

## Mode

`subagent-driven`

依序派工，每組一個全新 Implementer。所有路徑在 `nextjs-pickball/` 下：

| 組 | tasks | 內容 | 可新增或修改的檔案 |
|---|---|---|---|
| A | §2 | 首屏（2 個 RED＋GREEN） | 新增 `components/guide/Hero.test.tsx`；修改 `components/guide/Hero.tsx` |
| B | §3 | 章節分隔與指南段落（2 個 RED＋GREEN） | 新增 `components/guide/PartDivider.test.tsx`；修改 `components/guide/PartDivider.tsx`、`components/guide/shared/Section.tsx`、`components/guide/shared/Section.test.tsx`（只新增一個 it） |
| C | §4 | 裝飾動畫與換發提示（1 個 RED＋GREEN） | 新增 `app/globals.reduced-motion.test.ts`；修改 `app/globals.css` |
| D | §5、§6 | E2E 撰寫（不執行）與文件 | 新增 `tests/e2e/specs/home-motion.spec.ts`；修改 `tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/i18n/guide.spec.ts`、`CLAUDE.md` |

§1 由 leader 執行（1.2 的 LCP 由 coordinator）；§7 前半由 leader、後半由 coordinator 執行（tasks 內標明）。
不使用 git worktree，在主 repo 分支進行（environment.md）。

## Per-task contract

subagent 不繼承主對話內容，派工時逐字貼入：

- `~/pickball-e2e-resume/brief.md` 全文與 tasks.md 檔頭
- tasks.md 該組完整文字（含 RED 與 GREEN）
- test-plan.md 檔頭與對應表格：A → tour-experience；B → 「章節分隔…」與「section 捲入視窗…」；C → 「keyframes…」與 scoreboard；D → 所有 `e2e` 列
- 對應的 delta spec Requirement 與 Scenario：A → tour-experience；B → pickleball-guide-page 的 ADDED 與「section 捲入視窗…」；C → pickleball-guide-page 的「keyframes…」與 scoreboard；D → 所有標示 E2E 驗收的 Scenario
- 對應的 design 段落：A → D1、D2、D5；B → D2、D5；C → D3、D5；D → D4、D5；全部組別 → Non-Goals、「既有檔案變動清單」、Risks
- 工作位置：`/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/show-hero-before-hydration`
- **不提供**：其他組的 tasks、無關的 capability spec、過去 change 的文件。缺資訊時回報 `NEEDS_CONTEXT`

## Roles

### Implementer

- **default_model**: `haiku`
- **upgrade_to_sonnet_when**：D 組（跨 4 個檔案的 E2E）；或測試失敗原因與 tasks 記載不同
- **upgrade_to_opus_when**：BLOCKED 後重新派工

### Spec Reviewer (Stage 1)

- **default_model**: `sonnet`
- **rationale**：比對 spec 與程式碼需要中等判斷力
- **Review checklist**：
  - [ ] 先複述收到的 spec 與 test-plan 段落標題，與 task 不符就回報 `NEEDS_CONTEXT`
  - [ ] 每個 Scenario 都有對應測試，名稱逐字一致？
  - [ ] RED 有實際紅燈紀錄，失敗原因正確、數量與 tasks 相符？
  - [ ] 首屏沒有任何透明度變化？`PartDivider` 與 `Section` 的一般情況沒有改動？
  - [ ] 沒有新增 `useReducedMotion` 的使用，`Section` 既有的 hook 與三個既有 it 未動（design D2）？
  - [ ] 改動沒有超出授權清單？
- **Never reviews**：命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：CSS 優先順序與動畫細節最需要仔細判斷
- **Review checklist**：
  - [ ] 減少動態規則在 cascade layer 之外、確實優先於 `.animate-*`？
  - [ ] 換發提示的水平置中有保留？
  - [ ] 測試在區塊或元素找不到時會失敗，不會零比對就通過？
  - [ ] E2E 沒有固定等待，context 有在 `finally` 關閉？
  - [ ] 註解為繁體中文且與程式碼一致？
- **Never reviews**：spec 是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：需要一次看完整個 change
- **Review checklist**：
  - [ ] `Hero.tsx`、`PartDivider.tsx`、`Section.tsx` 的減少動態寫法與註解一致？
  - [ ] 合併後的 diff 在 proposal 範圍內，沒有動到翻譯檔與其他既有測試？
  - [ ] CLAUDE.md 的說明與實作相符？
  - [ ] 全套單元測試、tsc、lint 全綠？
- **Never reviews**：單一 task 的細節

## Escalation

- 同一 reviewer 連續退回 3 次 → 升級模型重新派工
- Spec Reviewer 判斷前後矛盾 → 交 coordinator 釐清 spec
- 風格爭議 → 以既有程式碼風格為準
- 任何階段 BLOCKED 超過 30 分鐘 → 回報 coordinator
