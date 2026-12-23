# Specification: player-roster

## ADDED Requirements

### Requirement: 接龍點名對話框的開團文入口

接龍點名對話框在貼上文字的步驟 SHALL 提供前往開團文產生器的連結，預覽步驟 SHALL NOT 顯示。

#### Scenario: 還沒有接龍文字

- **WHEN** 以兩個語系開啟對話框，貼上文字後按預覽
- **THEN** 貼上步驟有指向 `/signup-post` 的連結，預覽步驟沒有
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.signup-post.test.tsx`，it 名稱「貼上文字的步驟提供開團文連結，預覽時不顯示」
