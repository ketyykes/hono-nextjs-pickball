# Execution Plan: add-share-preview-and-search-metadata

## Mode

subagent-driven

由 coordinator 依序派工，三組不可並行；subagent 不再派 subagent。

| 組 | tasks | 可新增或修改的檔案（皆在 `nextjs-pickball/` 下） |
|---|---|---|
| A | §2 正式站網址與預覽圖 | `lib/site-origin.ts`、`lib/site-origin.test.ts`、`i18n/seo.ts`、`i18n/seo.test.ts`、`i18n/share-image.test.ts`、`app/[locale]/layout.tsx`、`app/[locale]/layout.metadata.test.ts`、`messages/*.json`、`scripts/build-share-images.mjs`、`public/share-preview-*.png` |
| B | §3 描述、§4 主要網址 | `messages/*.json`、`i18n/seo.ts`、`i18n/page-metadata.ts`、`app/[locale]/` 的首頁與 design D3 表列八檔、`app/[locale]/{metadata,layout.metadata,canonical}.test.ts`、`app/[locale]/live/metadata.test.ts` |
| C | §5 網站地圖、§6 E2E、§7 文件 | `app/sitemap.ts`、`app/robots.ts` 與各自的測試、`tests/e2e/i18n/seo.spec.ts`、`tests/e2e/i18n/metadata.spec.ts`、`CLAUDE.md` |

§1 與 §8 由 coordinator 執行。

## Per-task contract

派工時逐字貼進 prompt：

- tasks.md 該組完整文字與檔頭說明
- test-plan.md 檔頭與該組 Requirement 的表格
- 該組的 delta spec（A：`i18n`「分享預覽圖…」「兩個語系的公開頁…」；B：`i18n`「公開頁宣告…」「各頁 metadata…」「對戰分配五頁…」、`scoreboard`、`live-board`；C：`i18n`「提供網站地圖與 robots」、`tour-experience`）
- design.md：A 給 D1、D2、D7；B 給 D3、D5、D7；C 給 D4、D7、D8；三組都給 Non-Goals、「授權修改的既有測試」、Risks
- 工作位置：主 repo `/Users/m2_24gb/Desktop/project/nextjs-pickball`，分支 `change/add-share-preview-and-search-metadata`（environment.md，不用 worktree）
- 共用守則 `/Users/m2_24gb/pickball-e2e-resume/brief.md` 全文
- **不給**：其他組的 tasks、無關 capability 的 spec、其他 change 的文件、overview.md；缺少資訊時回報 `NEEDS_CONTEXT`

派工單必帶的限制：

- 程式碼、文案與網址照 design 定稿，不自行增刪欄位或改寫文字。
- 紅燈要實際看到，回報失敗訊息與 failed／passed 數；regression guard 照實回報。
- RED 與 GREEN 各一個 commit、同一次派工內完成，不加任何 footer，只 `git add` 自己的檔案。
- 不跑 E2E、build、dev server、全套測試；不改 `package.json`、lockfile、`middleware.ts`、`next.config.ts`、`wrangler.jsonc`、`openspec/specs/**`。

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
  - [ ] it／test 名稱與 delta 的「驗收」逐字一致？
  - [ ] 文案、網址、圖片規格與 design 逐字相同？
  - [ ] B：九頁都宣告，且 layout、login、health、live、not-found 都沒有？
  - [ ] 既有測試只有授權的改動，既有 it 名稱未變？
  - [ ] 沒有超出該組範圍的檔案？
- **Never reviews**: 命名、結構、品質

### Code-Quality Reviewer (Stage 2)

- **default_model**: `opus`
- **rationale**：錯誤的主要網址會讓頁面不被收錄，需要確認測試真的守得住。
- **Review checklist**:
  - [ ] 期望網址在測試中寫死，沒有用同一個函式算出來自我比對？
  - [ ] 沒有值為 `undefined` 的 metadata 欄位，頁面沒有回傳 `openGraph`？
  - [ ] 註解說明原因、使用台灣繁體中文，沒有 change 名稱或 task 編號？
  - [ ] A：親自打開兩張 PNG，確認字形、截斷與重疊？
  - [ ] ESLint 0 errors？
- **Never reviews**: spec 是否正確

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**：確認網站地圖、主要網址、分享標籤三者一致。
- **Review checklist**:
  - [ ] `SITE_ORIGIN` 是產品程式碼中唯一的正式站網址？
  - [ ] 網站地圖與主要網址都由 `absoluteUrlFor` 產生？
  - [ ] `CLAUDE.md` 的說明與實作一致？
  - [ ] 整體 diff 沒有超出 proposal，全套單元測試為綠？
- **Never reviews**: 單一 task 的細節

## Escalation

- Implementer 被同一 reviewer 連續退回 3 次 → 升級模型重派
- Spec Reviewer 判斷前後不一致 → coordinator 釐清 spec，必要時詢問使用者
- 風格歧見 → 以現有程式碼為準
- 任一階段 `BLOCKED` 超過 30 分鐘 → 回報使用者
- 產圖回報字型沒有載入 → 確認已執行 `pnpm install`、字型套件的家族名稱沒有改變；不改用系統字型
