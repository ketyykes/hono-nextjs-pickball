## MODIFIED Requirements

### Requirement: 互動體驗在手機橫放時不裁切

視窗高度不超過 480px 且寬度至少 480px 時，`/tour` 與 `/en/tour` 的六個 stage SHALL 改用矮視窗版面：縮小標題、圖與間距，需要時圖文左右並排。每個 stage 的標題 SHALL 完整在導覽列以下，文字與圖 SHALL 完整在 stage 可視範圍內，且 SHALL NOT 與「跳過」按鈕重疊；最後一個 stage 的按鈕 SHALL 完整可見。以上完整性在寬 640px、高 290px 以上的視窗 SHALL 成立；更小的橫放視窗不保證。球場大小、兩跳規則與廚房三個 stage 的內容比可用高度高時，SHALL 從 stage 上方開始排、只往下延伸，這是 stage 垂直置中的例外。停靠捲動、內容與順序不變。這些樣式 SHALL 集中以 `nextjs-pickball/app/globals.css` 自訂的 `short` 變體表達，SHALL NOT 影響其他視窗大小。

#### Scenario: 矮視窗樣式的生效範圍

- **WHEN** 以 Tailwind 編譯 `app/globals.css`，同時使用一個 `short:` 與一個 `max-md:` 的高度 class
- **THEN** `short:` 的規則限定在寬度至少 480px 且高度不超過 480px，並排在 `max-md:` 的規則之後，因此會蓋過它
- **驗收**：`nextjs-pickball/app/globals.short-viewport.test.ts`，it 名稱「矮視窗樣式只在橫放的矮視窗生效，並蓋過寬度斷點」

#### Scenario: 中文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360、802×293 與 640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同「320px 寬時中文互動體驗不裁切且不與跳過按鈕重疊」，左右範圍改為該視窗寬度；兩跳規則 stage 的兩種說明都納入檢查
- **驗收**：`nextjs-pickball/tests/e2e/specs/tour.spec.ts`，test 名稱「手機橫放時互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）

#### Scenario: 英文互動體驗橫放

- **GIVEN** 視窗依序為 667×375、844×390、640×360、802×293 與 640×290，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，逐一把六個 stage 捲進視窗
- **THEN** 檢查項目同上一個 Scenario
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「手機橫放時英文互動體驗不裁切且不與跳過按鈕重疊」（E2E 驗收，合併前 gate）
