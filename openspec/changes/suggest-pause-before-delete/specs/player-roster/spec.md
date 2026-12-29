## ADDED Requirements

### Requirement: 刪除前建議改為暫停

刪除參賽者的確認視窗 SHALL 說明：這一輪還有該員未打完的比賽時，刪除後那一場會送不出比分。該員為出場狀態時 SHALL 另外建議改為暫停，並提供與參賽者卡片同名的「設為暫停」按鈕；按下後 MUST 只切換出場狀態並關閉視窗，SHALL NOT 刪除。該員已暫停時 SHALL NOT 顯示這項建議與按鈕。說明 MUST 屬於視窗的無障礙描述。

#### Scenario: 改為暫停

- **WHEN** 對出場中的參賽者按「刪除」，在確認視窗按「設為暫停」；再對已暫停的參賽者按「刪除」
- **THEN** 前者視窗的描述含兩句說明，按下後切換該員的出場狀態一次、沒有刪除、視窗關閉；後者只有未打完場次的說明，沒有「設為暫停」按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`，it 名稱「刪除確認提醒未打完的場次，並可改為暫停而不刪除」
