# Specification: tour-experience

## ADDED Requirements

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊

`/tour` 與 `/en/tour` 在 320×568 的視窗 SHALL NOT 水平捲動；六個 stage 的文字元素（含標題、說明、按鈕、材質卡片與球場計數列）與圖（`<svg>` 及球場對比圖外框）SHALL 完整落在視窗左右緣內，stage 內容 SHALL NOT 超出 stage 可視高度，且 SHALL NOT 與右下角「跳過」按鈕重疊；最後一個 stage 的「回到完整指南」按鈕 SHALL 完整落在 `<main>` 可視範圍內。修正 SHALL 只作用於寬度小於 375px 的視窗（Tailwind `max-[375px]:`），375px 以上的版面 SHALL NOT 改變。左側進度條是 4px 寬的裝飾，與圖重疊不在此限。

#### Scenario: 320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 各 stage 捲到上緣與 `<main>` 上緣對齊（差 ≤ 1px）後量測，不可見或寬高為 0 的元素不計；頁面與 `<main>` 皆不水平捲動；每個 stage 的 `scrollHeight` 不大於 `clientHeight`；stage 內每個含直接文字的非 SVG 元素與每個最外層 `<svg>` 的左右緣都在 0～320 之內、上下緣在 `<main>` 可視範圍內，且外框都不與「跳過」按鈕外框相交（容差 1px）；最後一個 stage 的「回到完整指南」按鈕完整落在 `<main>` 可視範圍內
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊

- **GIVEN** 視窗 320×568，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等字型載入完成後逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario；按鈕以 `messages/en.json` 的 `tour.skip`、`tour.backToGuide` 定位
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 375px 以上的版面不變

- **WHEN** 檢查本 change 對 `nextjs-pickball/components/tour/` 的 diff
- **THEN** 只有新增的 class token，且每個新增 token 都以 `max-[375px]:` 開頭；既有 token 沒有刪除或改寫；既有 test「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」照常通過
- **驗收**：tasks.md 指令驗收紀錄（token 比對）與合併前 gate
