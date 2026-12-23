## ADDED Requirements

### Requirement: 互動體驗的圖中文字在手機上可讀

`/tour` 與 `/en/tour` 的 SVG 圖中文字，在直放 320×568 以上與橫放 640×290 以上的視窗，實際顯示大小 SHALL 至少 10px，包含切到犯規對照時才出現的文字。文字 MUST 完整落在圖內，彼此 MUST NOT 重疊。

#### Scenario: 圖中文字的最小字級

- **WHEN** 分別以中文與英文渲染互動體驗頁，切到犯規對照，依每張圖的 `viewBox` 與小螢幕、橫放（視窗高 290px）兩組版面的寬高換算字級，倍率取寬、高兩者較小的
- **THEN** 每個 `<text>` 都至少 10px
- **驗收**：`nextjs-pickball/components/tour/diagram-text-size.test.tsx`，it 名稱「中文的圖中文字在最窄版面至少 10px」與「英文的圖中文字在最窄版面至少 10px」

#### Scenario: 瀏覽器中的字級與範圍

- **GIVEN** 視窗依序為 320×568、375×553、430×660、375×661，以及橫放的 667×375、844×390、640×360、802×293、640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 每個 `<text>` 的實際字級至少 10px、外框在所屬的圖內，同一張圖的文字外框互不重疊
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts` 與 `nextjs-pickball/tests/e2e/i18n/tour.spec.ts` 既有的窄螢幕、較矮直放與橫放 test（共用 `tests/e2e/helpers/tour-narrow-layout.ts`；E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 互動體驗在 320px 寬不裁切、不與跳過按鈕重疊

`/tour` 與 `/en/tour` 在 320×568 的視窗 SHALL NOT 水平捲動；六個 stage 的文字元素（含標題、說明、按鈕、材質卡片與球場計數列）與圖（`<svg>` 及球場對比圖外框）SHALL 完整落在視窗左右緣內，stage 內容 SHALL NOT 超出 stage 可視高度，且 SHALL NOT 與右下角「跳過」按鈕重疊；最後一個 stage 的「回到完整指南」按鈕 SHALL 完整落在 `<main>` 可視範圍內。直放、寬度小於 480px 且可視高度不超過 660px 的手機（瀏覽器工具列占去高度時）SHALL 使用同一組版面，並在寬 375px、高 553px 以上符合相同的要求。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `compact` 變體表達（左右內距除外）；橫放的矮視窗見「互動體驗在手機橫放時不裁切」，標題的左右內距見「標題不與左側進度條重疊」。左側進度條是 4px 寬的裝飾，與圖重疊不在此限。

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

#### Scenario: 小螢幕樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `compact:` 與一個 `max-md:` 的 class
- **THEN** `compact:` 的規則限定在寬度小於 375px，或寬度小於 480px 且高度不超過 660px，並排在 `max-md:` 的規則之後
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「小螢幕樣式在窄螢幕與較矮的直放手機生效，並蓋過寬度斷點」

#### Scenario: 較矮的直放手機

- **GIVEN** 視窗依序為 375×553、430×660 與 375×661，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour` 與 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「直放高度較矮時互動體驗不裁切且不與跳過按鈕重疊」；`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「直放高度較矮時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 375px 以上的版面不變

- **WHEN** 檢查調整窄螢幕或矮視窗版面的 change 對 `nextjs-pickball/components/tour/` 的 diff，內容重做的兩跳規則 stage 與放大圖中文字的 change 除外
- **THEN** 只有新增的 class token，且每個新增 token 都以 `max-[375px]:`、`compact:` 或 `short:` 開頭，例外只有讓標題避開左側進度條、讓廚房段落說明文字離開螢幕邊緣的 `min-[375px]:max-md:px-10`，與球場大小段落為「跳過」留空間的 `max-md:pb-14`；既有 token 除 `max-[375px]:` 改名為 `compact:` 外沒有刪除或改寫；既有 test「375px 寬時英文互動體驗的 stage 內容與圖中文字不超出範圍」照常通過
- **驗收**：tasks.md 指令驗收紀錄（token 比對）與合併前 gate
