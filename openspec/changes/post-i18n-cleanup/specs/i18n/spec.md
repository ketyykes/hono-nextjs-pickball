# Specification: i18n

## ADDED Requirements

### Requirement: 英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤

`/en` 與 `/en/tour` 的 E2E 在載入、hydration 並把頁面內容捲到底的過程中，SHALL NOT 出現任何 console error 或未捕捉的例外（`pageerror`），不只限於 next-intl 的 `MISSING_MESSAGE`；開發模式下才出現的 React 警告（例如陣列元素缺 key）同樣算錯誤。測試 SHALL 收集全部錯誤後斷言為空；確屬環境雜訊而非產品錯誤者，只能以測試檔內寫明理由的白名單逐條排除，SHALL NOT 改回只篩 `MISSING_MESSAGE`。

#### Scenario: 英文首頁捲到頁尾時 console 沒有錯誤

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en`，等 Hero hydration 後捲到頁尾
- **THEN** 收集到的 console error 與 `pageerror` 訊息（扣除測試檔內寫明理由的白名單）為空陣列
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 英文互動體驗逐一捲過六個 stage 時 console 沒有錯誤

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器 `reducedMotion: "reduce"`
- **WHEN** 開啟 `/en/tour`，等 hydration 後逐一把六個 stage 捲進視窗
- **THEN** 收集到的 console error 與 `pageerror` 訊息（扣除測試檔內寫明理由的白名單）為空陣列
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tour.spec.ts`，test 名稱「英文互動體驗可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 允許清單的最終狀態

雙語系批次完成後，`hardcoded-han-allowlist.ts` 的每一項 `removeIn` SHALL 為 `null`、`path` SHALL NOT 以 `/` 結尾（只剩逐檔項目），且項目恰為三類：`packages/pickball-core/src` 的 9 個逐檔項目、change `i18n-scoreboard`～`i18n-quiz` 各自定下的逐檔永久項目、`nextjs-pickball/i18n/locale-names.ts`。完整路徑清單由守門測試逐字列出；日後新增介面文字 MUST 進翻譯檔，SHALL NOT 新增允許項目。負責移除的 change 皆已封存，`removeIn` 的型別 MUST 只允許 `null`，型別與守門測試 SHALL NOT 再列舉任何 change id。

#### Scenario: 允許清單只剩永久項目

- **WHEN** 讀取允許清單
- **THEN** 每一項 `removeIn` 皆為 `null`、`path` 皆不以 `/` 結尾；`path` 集合與測試內列出的最終清單完全相同（含 `nextjs-pickball/i18n/locale-names.ts`）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-final.test.ts`，it 名稱「允許清單只剩永久項目且與最終清單完全相同」

#### Scenario: 允許清單不再列舉待移除的 change id

- **WHEN** 檢查 `hardcoded-han-allowlist.ts` 的型別與守門測試
- **THEN** `HardcodedHanAllowance` 的 `removeIn` 型別為 `null`，檔內沒有 change id 的聯集型別；守門測試對每一項斷言 `removeIn` 為 `null`，不再保留有效 change id 清單；`pnpm -r exec tsc --noEmit` exit 0
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」，以及 tasks.md 的指令驗收紀錄（grep 與 tsc）
