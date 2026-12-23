## ADDED Requirements

### Requirement: 廚房段落的說明文字與螢幕邊緣保持距離

`/tour` 與 `/en/tour` 在寬 360～430px 的直向手機視窗，廚房段落的說明文字 SHALL 距離螢幕左右緣至少 16px。

#### Scenario: 常見手機寬度下說明文字不貼邊

- **GIVEN** 視窗高 667px、寬依序為 360、375、390、412、430px，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，等字型載入完成後量測廚房段落說明文字的每一行
- **THEN** 每一行的左緣不小於 16px，右緣不大於視窗寬度減 16px
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「手機直向時廚房段落的說明文字離螢幕兩側至少 16px」（E2E 驗收，合併前 gate）
