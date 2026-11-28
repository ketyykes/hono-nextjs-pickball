# Overview: add-skills-and-levels-guide

## Scope

首頁指南新增 Part 03「技術與實力進階」，包含擊球術語、該做與不該做、實力分級參考三段。對戰分配機新增參賽者時，多一行提示連到分級表，快速帶入按鈕也改名，與分級表一致。

**Size**: medium — 影響 2 個 capability（`pickleball-guide-page`、`player-roster`），新增 3 個 section 元件與 3 個資料檔，tasks 約 15 項。
**Frontend involved**: yes — 新增首頁區塊、表單提示與按鈕標籤。
**DB schema touched**: no — 只有前端靜態內容與按鈕標籤，`rating` 欄位與後端不變。
**Data migration**: no — 已存的強度分數值不變，只改快速帶入按鈕的名稱。
**Cross-component flow**: no — 唯一跨頁互動是一個另開分頁的普通連結，沒有非同步或多服務流程。

---

## What Changes

- 首頁在 Part 02 與 Conclusion 之間新增 Part 03（`#shots`、`#habits`、`#levels`），TocBar 由 10 項變 13 項
- 該做／不該做的勾叉用 lucide `Check`／`X`；分級表以文字呈現，標題為「實力分級參考（自評用）」，附 DUPR 說明
- 快速帶入：中階 3.00 → 初中階 3.00、高階 5.00 → 半職業 5.00（數值不變）
- 新增參賽者表單多一行提示，「實力分級表」另開分頁連到 `/#levels`；編輯模式不顯示

Before / after 對照：

```
=== Before ===
/            Hero > TOC(10) > Part01(5) > Part02(5) > Conclusion
PlayerForm   rating [____]  [新手 1.00] [中階 3.00] [高階 5.00]

=== After ===
/            Hero > TOC(13) > Part01(5) > Part02(5)
               > Part03(shots, habits, levels) > Conclusion
PlayerForm   rating [____]  [新手 1.00] [初中階 3.00] [半職業 5.00]
             (add only) hint + link "/#levels" (new tab)
```

---

## UI Mockups

首頁 Part 03 三段的桌機版面（State 1～3）、分級表在窄螢幕的排列（State 4），以及新增參賽者表單點連結前後（State 5～6）。

```
=== State 1: Part 03 opening + #shots (desktop) ===

              03
       技術與實力進階
           ────

  擊球術語
  先聽懂球友在說什麼：十個常見擊球術語
  ┌──────────────────────┐ ┌──────────────────────┐
  │ Volley               │ │ Dink                 │
  │ 截擊                 │ │ 短吊球/丁克          │
  │ 在球落地前直接擊球...│ │ 一種輕柔的擊球...    │
  └──────────────────────┘ └──────────────────────┘
  ... (10 cards, 2 columns on sm+, 1 column on mobile)


=== State 2: #habits (desktop) ===

  該做與不該做
  好習慣比大力更能贏球
  ┌─ 該做 ───────────────┐ ┌─ 不該做 ─────────────┐
  │ v 及早向前移至廚房線 │ │ x 不要輕易把球打高   │  ← v/x = lucide
  │ v 使用輕柔的丁克球   │ │ x 不要在底線停留太久 │    Check / X icon
  │ ... (10)             │ │ ... (10)             │
  └──────────────────────┘ └──────────────────────┘
  ┌──────────────────────────────────────────────┐
  │ 聰明打球。正確打球。掌握比賽。               │  ← HighlightBox
  │ 好習慣贏得分數。好態度贏得尊重。             │
  └──────────────────────────────────────────────┘


=== State 3: #levels (desktop, sm+) ===

  實力分級
  實力分級參考(自評用)
  ┌──────┬──────────┬──────────────────────────────┐
  │ 1.0  │ 新手     │ 完全新手,無規則與擊球概念... │
  │ 1.5  │ 新手     │ 初步了解規則,能嘗試發球...   │
  │ ...  │ ...      │ ...                          │
  │ 5.5+ │ 職業選手 │ 國際級或巡迴職業選手...      │
  └──────┴──────────┴──────────────────────────────┘
  本表為自評參考。DUPR 是依實際比賽結果計算的
  動態評分(2.000~8.000),兩者是不同的系統。


=== State 4: #levels (375px) ===

  ┌───────────────────────────┐
  │ 1.0  新手                 │
  │ 完全新手,無規則與擊球概念 │  ← description wraps
  │ ,需要從握拍、發球...      │    below, full width
  ├───────────────────────────┤
  │ 1.5  新手                 │
  │ ...                       │
  └───────────────────────────┘   no horizontal scroll


=== State 5: Add player dialog ===

┌─ 新增參賽者 ──────────────────────────────┐
│ 姓名      [小強]                          │
│ 性別      [男 ▼]                          │
│ 強度分數  [3.00]                          │
│ [新手 1.00] [初中階 3.00] [半職業 5.00]   │
│ 第一次不知道填多少?可參考 實力分級表 估個 │  ← link, new tab
│ 起點,之後會依比賽勝負自動調整             │
│                     [取消] [新增參賽者]   │
└───────────────────────────────────────────┘
              │
              │ click "實力分級表"
              ▼

=== State 6: New tab opens /#levels, dialog kept ===

  tab 1: /matchmaker/players   dialog still open, name [小強]
  tab 2: /#levels              "實力分級參考(自評用)" in view


=== State 7: Edit player dialog (unchanged except labels) ===

┌─ 編輯參賽者 ──────────────────────────────┐
│ 強度分數  [4.37]                          │
│ [新手 1.00] [初中階 3.00] [半職業 5.00]   │
│                         [取消] [儲存變更] │  ← no hint
└───────────────────────────────────────────┘
```

---

## Architecture

資料與元件的依賴：首頁只組合元件，元件讀 `data/guide`；PlayerForm 只以連結指向首頁，名稱一致性由測試綁住，不在執行期相依。

```
app/page.tsx
   │ composes
   ▼
components/guide/
  ShotTermsSection ──► data/guide/shotTerms.ts
  PlayHabitsSection ─► data/guide/playHabits.ts   (+ lucide Check/X,
  SkillLevelsSection ► data/guide/skillLevels.ts     HighlightBox)
  TocBar ──────────► data/guide/tocItems.ts (+3)

components/matchmaker/PlayerForm.tsx
  RATING_PRESETS (labels renamed)
  <a href="/#levels" target="_blank">  ──(link only)──► /#levels

PlayerForm.test.tsx ──(test-only import)──► data/guide/skillLevels.ts
  keeps preset names == skill level names
```
