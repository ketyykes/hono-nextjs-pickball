# Test Plan: add-skills-and-levels-guide

> **RED-phase 承諾書**。只寫「先寫哪些測試、斷言什麼、為什麼先寫」，不寫實作邏輯。
>
> Tier：`unit`（前端 Vitest＋happy-dom）；`e2e`（Playwright，五個 browser project）。
>
> **it／test 名稱 MUST 與 delta spec 的「驗收」錨點逐字一致。**
>
> **授權改寫的既有測試（僅限下列；其餘既有 it／test 的名稱、斷言與 setup 一律不得修改）**：
> - `nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`：
>   - it「表單提供新手 1.00、中階 3.00、高階 5.00 三顆快速帶入按鈕」→ **改名**為「表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕」，按鈕名稱斷言同步改
>   - it「點擊快速帶入按鈕後強度分數欄位填入該級別的兩位小數分數」、「快速帶入按鈕不會觸發表單送出」、「快速帶入後手動改為超出範圍的分數時驗證失敗且不夾值」、「編輯模式同樣提供三顆快速帶入按鈕並可覆蓋既有分數」→ 名稱不變，只把「中階 3.00」「高階 5.00」改為「初中階 3.00」「半職業 5.00」
> - `nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`：test「以快速分數新增的參賽者，卡片顯示對應強度」的 `"中階 3.00"` 改為 `"初中階 3.00"`；`addPlayerViaDialog` 上方註解中的「中階 3.00」範例同步改
>
> 以上改寫都是**真紅**：改寫後、GREEN 前產品碼仍是舊標籤，`getByRole("button", { name: "初中階 3.00" })` 找不到元素。
>
> **regression guard（加入即綠，誠實標註，不偽造紅燈）**：
> - 「Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現」：三個資料檔都建立後才寫，內容稿本來就合規
> - 「編輯模式不顯示實力分級表提示」：目前任何模式都沒有提示，寫下即綠；它守的是 GREEN 不得把提示也放進編輯模式
> - 既有 it「每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性」與 `app/emojiFree.test.ts`：不改，作為回歸

## pickleball-guide-page

### Requirement: 首頁顯示含 Part 01～03 的完整匹克球指南

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `TOC 依序列出 Part 01、Part 02、Part 03 共 13 個錨點`（`tocItems.test.ts`，新增） | TocBar 於頁面載入即顯示並列出全部 section 連結 | `tocItems.map(i => i.id)` 等於 court…starter、shots、habits、levels 的 13 元素陣列；最後三項 label 依序為「擊球術語」「好習慣」「實力分級」 | 真紅：目前只有 10 項；是 TOC 順序與標籤唯一的字面值鎖定點 | unit |
| `TocBar 列出 13 個錨點且 Part 03 三項位於最後`（`guide-skills.spec.ts`，新增） | TocBar 於頁面載入即顯示並列出全部 section 連結 | 開 `/`，TocBar 內連結 13 個，最後三個 `href` 依序為 `#shots`、`#habits`、`#levels` | 真紅；驗證實際渲染（含 mobile project 橫向捲動） | e2e |
| `每個 TOC item 的 id 都能在 guide section 元件中找到對應 id 屬性`（`tocItems.test.ts`，既有不改） | 每個 section 都有對應錨點 id | 13 個 id 皆能在 `components/guide/*.tsx` 找到 `id="..."` | regression guard：TOC 新增後若 section 漏掛 id 會轉紅 | unit |
| （既有、無自動測試）Hero badge、TocBar 位置、透明態 | 訪問首頁可看到 Hero badge 與主標題／TocBar 位置／TocBar 透明態無 border-b 切割 | 行為未變；由 C5 全瀏覽器 gate 與既有測試回歸 | regression | e2e |

### Requirement: 拆檔結構符合 components / data / hooks 三層

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收 C7 | HomePage 不含資料宣告 | `app/page.tsx` 不含 `shotTerms`、`playHabits`、`skillLevels` 識別字，也沒有新增 inline 陣列 | 結構檢查，無行為 | unit |
| 指令驗收 C8 | 每個 data 檔以 named export 提供常數／guide 目錄頂層含全部必要元件檔／shared 目錄含全部必要共用元件 | 三個新 section 檔與三個新資料檔存在，資料檔各有具型別標註的 named export | 結構檢查，無行為 | unit |

### Requirement: Part 03 技術與實力進階內容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明`（`shotTerms.test.ts`，新增） | 擊球術語恰為 10 則且依指定順序 | `shotTerms.length === 10`；`english` 依序為 Volley…Backspin；每則 `chinese`、`description` 為 trim 後非空字串 | 真紅（模組不存在）；golden path | unit |
| `該做與不該做各恰 10 條且組內不重複`（`playHabits.test.ts`，新增） | 該做與不該做各 10 條 | `dos.length === 10`、`donts.length === 10`；每條 trim 後非空；`new Set(dos).size === 10`、`new Set(donts).size === 10` | 真紅（模組不存在）；golden path | unit |
| `實力分級恰為 10 級，級別由低到高且分類名稱符合規格`（`skillLevels.test.ts`，新增） | 實力分級恰為 10 級且由低到高 | `level` 依序為 1.0、1.5、2.0、2.5、3.0、3.5、4.0、4.5、5.0、5.5+；`name` 依序為新手、新手、初學者、入門級、初中階、中階、進階、菁英、半職業、職業選手；每級 `description` 非空 | 真紅（模組不存在）；也是 PlayerForm 名稱一致性測試的資料來源 | unit |
| `Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現`（`shotTerms.test.ts`，新增） | 資料檔不出現未附中文的 Kitchen | 串接三個資料檔的所有字串，每個 `Kitchen` 的出現位置前三個字元皆為「廚房（」 | **regression guard**（三檔建立後才寫，加入即綠） | unit |
| `Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列`（`guide-skills.spec.ts`，新增） | Part 03 位於 Part 02 與 Conclusion 之間 | heading「技術與實力進階」可見；以 `compareDocumentPosition` 斷言 `#starter` → 該 heading → `#shots` → `#habits` → `#levels` → Conclusion 區塊的文件順序 | 真紅（區塊不存在） | e2e |
| `該做與不該做各 10 條並以圖示標示`（`guide-skills.spec.ts`，新增） | 該做與不該做以圖示呈現且不含 emoji | `#habits` 內「該做」「不該做」兩組各 10 個 `li`，每個 `li` 含一個 `svg[aria-hidden="true"]`；標語文字可見 | 真紅（區塊不存在） | e2e |
| `app/emojiFree.test.ts`（既有不改） | 該做與不該做以圖示呈現且不含 emoji | 新增的 components 與 data 檔無 emoji／✓／✕ | regression guard | unit |
| `實力分級以文字呈現 10 級並附 DUPR 說明`（`guide-skills.spec.ts`，新增） | 實力分級以文字呈現且附 DUPR 說明 | `#levels` 內 heading「實力分級參考（自評用）」可見；10 個級別文字與其分類名稱可見；含「DUPR」的說明可見；`#levels img` 數量為 0 | 真紅（區塊不存在） | e2e |
| `375px 寬時實力分級不需水平捲動`（`guide-skills.spec.ts`，新增） | 窄螢幕閱讀實力分級不需水平捲動 | `setViewportSize({ width: 375, ... })` 後逐列量測：每個子元素右緣不超出列表且 `scrollWidth <= clientWidth + 1`；分類與級別同一行、說明在兩者下方且撐滿列寬；`document` 不需水平捲動（`#levels` 有 `overflow-hidden`，只比區塊 scrollWidth 會漏掉溢出） | 真紅（區塊不存在）；鎖住 design「單一 grid 列表」的 RWD 承諾 | e2e |

## player-roster

### Requirement: 快速帶入強度分數

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `快速帶入的級別名稱與實力分級表同分數的分類名稱一致`（`PlayerForm.test.tsx`，新增） | 快速帶入的級別名稱與實力分級表一致 | 新增模式下取三顆快速帶入按鈕的名稱，拆成「級別名稱 分數」；以 `Number(分數).toFixed(1)` 找 `skillLevels` 中同 `level` 的項目，斷言 `name` 相等 | 真紅（「中階」≠「初中階」）；兩處名稱漂移的唯一守門 | unit |
| `表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕`（改名改寫既有 it） | 三個級別的快速帶入按鈕齊備 | 三顆按鈕可及名稱分別為「新手 1.00」「初中階 3.00」「半職業 5.00」且 `type="button"` | 真紅 | unit |
| `點擊快速帶入按鈕後強度分數欄位填入該級別的兩位小數分數`（改寫既有 it 的標籤） | 點擊快速帶入按鈕填入該級別分數 | 點「初中階 3.00」→ `"3.00"`、「半職業 5.00」→ `"5.00"`、「新手 1.00」→ `"1.00"` | 真紅 | unit |
| `快速帶入後仍可手動改為 1.00～8.00 範圍內的兩位小數分數並送出`（既有不改） | 快速帶入後仍可手動輸入任意合法分數 | 只用「新手 1.00」，行為不變 | regression guard | unit |
| `快速帶入按鈕不會觸發表單送出`（改寫既有 it 的標籤） | 快速帶入按鈕不觸發表單送出 | 點「半職業 5.00」後 `onSubmit` 未被呼叫、無錯誤訊息 | 真紅 | unit |
| `快速帶入後手動改為超出範圍的分數時驗證失敗且不夾值`（改寫既有 it 的標籤） | 快速帶入後手動改為超出範圍的分數時驗證失敗 | 點「半職業 5.00」→ 改 `8.01` 送出 → 未送出、欄位仍 `"8.01"` | 真紅 | unit |
| `編輯模式同樣提供三顆快速帶入按鈕並可覆蓋既有分數`（改寫既有 it 的標籤） | 編輯模式同樣提供快速帶入按鈕 | 編輯 `4.37` 的球員，三顆新名稱按鈕存在；點「初中階 3.00」→ `"3.00"` | 真紅 | unit |
| `以快速分數新增的參賽者，卡片顯示對應強度`（`player-roster.spec.ts`，改寫既有 test 的標籤） | 於名單頁以快速分數新增參賽者 | 以「初中階 3.00」新增「小強」→ 卡片顯示「強度 3.00」 | 真紅（找不到按鈕） | e2e |

### Requirement: 新增參賽者時提示參考實力分級表

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| `新增模式在強度分數下方提示參考實力分級表並另開分頁`（`PlayerForm.test.tsx`，新增） | 新增模式顯示提示與另開分頁的分級表連結 | `mode="add"`：可見完整文案（可及文字比對，連結內的視覺隱藏文字不影響可見文案判定）；連結可及名稱完整比對為「實力分級表（另開分頁）」（首尾錨定）且視覺隱藏元素文字為「（另開分頁）」；`href` 為 `/#levels`、`target` 為 `_blank`、`rel` 含 `noopener` | 真紅（提示不存在）；golden path | unit |
| `編輯模式不顯示實力分級表提示`（`PlayerForm.test.tsx`，新增） | 編輯模式不顯示分級表提示 | `mode="edit"`＋既有球員：`queryByRole("link", { name: /實力分級表/ })` 為 null，且無「第一次不知道填多少？」文字 | **regression guard**（目前即綠）；守住提示不得進入編輯模式 | unit |
| `新增參賽者時點實力分級表連結，於新分頁開啟首頁分級段落且表單保留`（`player-roster.spec.ts`，新增） | 由名單頁點連結於新分頁抵達首頁實力分級段落 | 開新增 Dialog、填姓名；`context.waitForEvent("page")` 搭配點擊連結；新分頁 URL 的 pathname 為 `/`、hash 為 `#levels`，heading「實力分級參考（自評用）」可見且在視窗內（`toBeInViewport`）；原分頁 Dialog 仍開啟、姓名欄位值不變 | 真紅（連結不存在）；需 §3 首頁段落已存在 | e2e |

## 指令驗收

| 編號 | 指令與期望 |
|------|-----------|
| C1 | 三段 typecheck：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、後端、核心 `typecheck` 皆 exit 0 |
| C2 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball lint`（雙鎖）0 errors、warning 不多於基線 |
| C3 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（雙鎖）三組皆綠；前端檔數＝基線＋3（`shotTerms`、`playHabits`、`skillLevels` 三個測試檔）、測試數＝基線＋8（tocItems 1、資料檔 4、PlayerForm 3） |
| C4 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball build`（雙鎖）exit 0；建置後 `git status --porcelain` 為空 |
| C5 | 全瀏覽器 gate（coordinator）：各 project 數量＝基線＋6（`guide-skills.spec.ts` 5 條＋`player-roster.spec.ts` 1 條）且 0 failed；user-data 全 passed |
| C6 | 舊標籤清除：`grep -rn "中階 3.00\|高階 5.00" /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.open-next \| grep -v "初中階 3.00"` 無輸出 |
| C7 | `grep -n "shotTerms\|playHabits\|skillLevels" /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/app/page.tsx` 無輸出；`git diff main -- nextjs-pickball/app/page.tsx` 只新增 import 與 JSX 組合 |
| C8 | `ls` 下列六檔皆存在：`components/guide/{ShotTermsSection,PlayHabitsSection,SkillLevelsSection}.tsx`、`data/guide/{shotTerms,playHabits,skillLevels}.ts`；三個資料檔各以 `export const` 匯出具型別標註的常數 |
| C9 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` ⊆ proposal Impact；既有測試的刪除行只出現在檔頭授權的 it／test 內；`openspec/specs/**`、`openspec/schemas/**`、`docs/prd.md` 未動 |
| C10 | `DO_NOT_TRACK=1 openspec validate add-skills-and-levels-guide --strict` 通過 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test（結構類 Scenario 由 C7、C8 覆蓋）
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例：與 spec 驗收錨點逐字一致的中文 it 名稱）
