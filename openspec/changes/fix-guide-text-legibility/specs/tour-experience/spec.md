## ADDED Requirements

### Requirement: 互動體驗的次要文字清楚可讀

`/tour` 深色底上的白色文字（含 SVG 圖中的文字）不透明度 MUST ≥ 50%，對 `slate-900` 的對比因此 ≥ 4.5:1。廚房段落地板色帶上的文字，在警戒紅顯示時對色帶的對比 MUST ≥ 4.5:1。

#### Scenario: 白色文字的不透明度

- **WHEN** 讀取 `components/tour/` 下所有元件的原始碼
- **THEN** `text-white/<數字>` 皆 ≥ 50；`<text>` 的 `rgba(255,255,255,…)` 填色皆 ≥ 0.5
- **驗收**：`nextjs-pickball/components/tour/text-contrast.test.ts`，it 名稱「白色文字的不透明度至少 50%」

#### Scenario: 廚房色帶上的文字

- **WHEN** 依動畫進度 0.5～1 計算警戒紅色帶疊在深色底上的實際顏色
- **THEN** 「廚房」與「還沒落地！」的文字色對它的對比皆 ≥ 4.5:1
- **驗收**：`nextjs-pickball/components/tour/text-contrast.test.ts`，it 名稱「廚房色帶上的文字對警戒紅至少 4.5:1」
