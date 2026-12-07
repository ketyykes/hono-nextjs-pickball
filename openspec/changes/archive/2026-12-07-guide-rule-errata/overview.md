# Overview: guide-rule-errata

## Scope

依 2026 USA Pickleball 規則書修正三處內容，中英同步：測驗 `court-04` 解說的網高量測位置、指南 `guide.scoring.tip` 補上拉力計分的報分與雙打發球員規則、指南 `guide.fouls.p2` 改以「發球員」為失去發球權的主詞。每處都由新單元測試先紅後綠守住。

**Size**: medium — 影響 `quiz`、`pickleball-guide-page` 兩個 capability；tasks 約 15 項。
**Frontend involved**: yes（只有文字）— 首頁兩段文字與測驗一題的解說改變，版面與互動不變，因此不畫 UI Mockups。
**DB schema touched**: no — 不碰後端。
**Data migration**: no — 沒有資料搬移。
**Cross-component flow**: no — 只改靜態內容。

---

## What Changes

- `court-04` 解說：柱子兩側 → 兩側邊線處（en: at the posts → at the sidelines）
- `guide.scoring.tip`：補「只報兩個數字」「雙打換邊前只有一位發球員」
- `guide.fouls.p2`：發球方犯規時，由「發球員」失去發球權（單打／雙打兩種結果）
- 兩條主 spec Requirement 的勘誤列舉擴充（MODIFIED，本文 ≤ 500 字）
- 3 個新 it（真紅燈）、1 個既有 it 加 `court-04`、中文首頁快照更新

下圖對照前後內容（只列有改變的部分）。

```
=== Before ===
court-04 explanation : 36 in "at the posts"
scoring.tip          : rally scoring, incl. game point, provisional
fouls.p2             : serving side faults -> "it" loses the serve
quiz rules req       : 7 questions, 489 chars, 5 scenarios
guide rules req      : 9 items, 494 chars, 4 scenarios

=== After ===
court-04 explanation : 36 in "at the sidelines" (same as guide.court.p3)
scoring.tip          : + two-number score call (14.A.3)
                       + one server per side out in doubles (14.A.5)
fouls.p2             : serving side faults -> the server loses the serve
                       (singles / 2nd server: side out; 1st: partner)
quiz rules req       : 8 questions, 499 chars, 6 scenarios
guide rules req      : 10 items, 498 chars, 5 scenarios
```

---

## Architecture

改動檔案與守門測試的關係。GREEN 必須在同一 commit 更新中文首頁快照。

```
+---------------------------+     +-----------------------------------+
| data/quiz/questions.ts    |<----| data/quiz/questions.rules.test.ts |
| data/quiz/questions.en.ts |     |  + court-04 it (red -> green)     |
+---------------------------+     +-----------------------------------+

+---------------------------+     +-----------------------------------+
| messages/zh-TW.json       |<----| messages/guide-rules.test.ts      |
| messages/en.json          |     |  + scoring.tip it, + fouls.p2 it  |
|  guide.scoring.tip        |     +-----------------------------------+
|  guide.fouls.p2           |<----| messages/en-acceptance.test.ts    |
+---------------------------+     |  (unchanged, must stay green)     |
            |                     +-----------------------------------+
            v rendered by ScoringSection / FoulsSection
+-----------------------------------------------+
| app/[locale]/page.zh-text.test.tsx (snapshot) |
|  updated with -u in the GREEN commit          |
+-----------------------------------------------+
```
