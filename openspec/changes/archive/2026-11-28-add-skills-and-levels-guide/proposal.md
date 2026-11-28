# Proposal: add-skills-and-levels-guide

## Why

首頁指南目前只有「規則」（Part 01）與「球拍選購」（Part 02），讀完的新手知道怎麼計分、該買什麼拍，卻不知道該練哪些擊球、哪些習慣該養成或避免，也沒有一把尺能自評目前程度。同時，對戰分配機的主持人新增球員時常不知道強度分數該填多少，快速帶入的「新手／中階／高階」只有名稱、沒有任何描述可對照。

## What Changes

- 首頁新增 **Part 03「技術與實力進階」**，接在 Part 02 之後、Conclusion 之前，含三個 section：
  - `#shots` 擊球術語：Volley、Dink、Drop Shot、Lob、Smash、Drive、Third Shot Drop、Groundstroke、Topspin、Backspin 共 10 則，英文名＋中文名＋說明
  - `#habits` 該做與不該做：各 10 條，兩欄對照；勾／叉以 `lucide-react` 的 `Check`／`X` 圖示呈現（不用 emoji），結尾附標語「聰明打球。正確打球。掌握比賽。好習慣贏得分數。好態度贏得尊重。」
  - `#levels` 實力分級參考（自評用）：1.0～5.5+ 共 10 級的級別、分類名稱與技術特徵，**以文字呈現、不放圖片、不標註出處**；另附一行說明 DUPR 是依比賽結果計算的另一套系統
- 內容資料放 `nextjs-pickball/data/guide/`（`shotTerms.ts`、`playHabits.ts`、`skillLevels.ts`），TocBar 由 10 項增為 13 項
- 用詞統一：素材中的「Kitchen」一律寫成「廚房（Kitchen）」或「廚房」，與既有指南一致
- 對戰分配機 `PlayerForm`：
  - 快速帶入按鈕改名對齊分級表：「新手 1.00／初中階 3.00／半職業 5.00」（**數值不變**，只改級別名稱）
  - **僅新增模式**在強度分數欄下方顯示提示「第一次不知道填多少？可參考實力分級表估個起點，之後會依比賽勝負自動調整」，「實力分級表」連到 `/#levels` 並另開分頁（避免填到一半的表單遺失）

### 明確不做

- 不把擊球術語加入 `/quiz` 題目
- 不放分級表原圖、不標註內容出處
- 不宣稱強度分數等同分級表級別或 DUPR：`match-rating` 規定強度只代表群體內相對排序，提示文案只說「估個起點」
- 不改強度分數的數值、範圍、評分公式；不改後端、核心套件；不新增 npm 相依

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：
  - REMOVED「首頁顯示完整匹克球指南」＋ ADDED「首頁顯示含 Part 01～03 的完整匹克球指南」——結構加入 Part 03，TocBar 錨點由 10 個改為 13 個（新增 `shots`、`habits`、`levels`）。以取代而非 MODIFIED，是因為原 Scenario 名稱寫死「10 個」，MODIFIED 不能改既有 Scenario 名稱；新 Scenario 名稱不再寫死數量
  - MODIFIED「拆檔結構符合 components / data / hooks 三層」——必要檔案清單加入三個新 section 元件與三個新資料檔
  - ADDED「Part 03 技術與實力進階內容」——三個 section 的內容、呈現方式與用詞規範
- `player-roster`：
  - MODIFIED「快速帶入強度分數」——三顆按鈕的級別名稱改為新手／初中階／半職業，相關 Scenario 的可及名稱同步更新
  - ADDED「新增參賽者時提示參考實力分級表」——僅新增模式顯示、連到 `/#levels` 另開分頁、文案不得把強度標示為通用等級

## Impact

- **前端產品程式碼**：
  - 新增 `nextjs-pickball/components/guide/ShotTermsSection.tsx`、`PlayHabitsSection.tsx`、`SkillLevelsSection.tsx`
  - 新增 `nextjs-pickball/data/guide/shotTerms.ts`、`playHabits.ts`、`skillLevels.ts`
  - 修改 `nextjs-pickball/data/guide/tocItems.ts`（加 3 項）、`nextjs-pickball/app/page.tsx`（加 Part 03 組合）
  - 修改 `nextjs-pickball/components/matchmaker/PlayerForm.tsx`（`RATING_PRESETS` 標籤、新增模式提示）
- **測試**：
  - `nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`：三則引用「中階 3.00」「高階 5.00」的 it 名稱與斷言改寫；新增提示顯示／不顯示的 it
  - `nextjs-pickball/data/guide/` 新增資料檔測試；`tocItems.test.ts` 的 id 耦合檢查自動涵蓋新錨點
  - `nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`：引用「中階 3.00」處改為「初中階 3.00」
  - 新增首頁 Part 03 的 E2E
  - `app/emojiFree.test.ts` 不改，作為「勾／叉不得用 emoji」的回歸守門
- **文件**：`nextjs-pickball/CLAUDE.md` 架構總覽中 `/` 的描述加入 Part 03
- **不改**：後端 `hono-pickball/**`、`packages/pickball-core/**`、`docs/prd.md`（已歸檔的歷史紀錄，4.1.3 的舊級別名稱保留原樣，以主 spec 為準）
- **相依**：不新增。**migration**：無（只改按鈕標籤，不動已存的 `rating` 值）
- **使用者可見**：首頁變長、目錄多三個項目；名單頁新增參賽者時多一行提示與連結，快速帶入按鈕名稱改變
