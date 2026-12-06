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

雙語系批次完成後，`hardcoded-han-allowlist.ts` 的每一項 `removeIn` SHALL 為 `null`、`path` SHALL NOT 以 `/` 結尾（只剩逐檔項目），且項目恰為三類：`packages/pickball-core/src` 的 9 個逐檔項目、change `i18n-scoreboard`～`i18n-quiz` 各自定下的逐檔永久項目、`nextjs-pickball/i18n/locale-names.ts`。完整路徑清單由守門測試逐字列出；日後新增介面文字 MUST 進翻譯檔，SHALL NOT 新增允許項目。負責移除的 change 皆已封存，`removeIn` 的型別 MUST 只允許 `null`，型別與守門測試 SHALL NOT 再以 change id 篩選項目或保留有效 change id 清單（主 spec 以名稱引用的既有 it 名稱沿用）。

#### Scenario: 允許清單只剩永久項目

- **WHEN** 讀取允許清單
- **THEN** 每一項 `removeIn` 皆為 `null`、`path` 皆不以 `/` 結尾；`path` 集合與測試內列出的最終清單完全相同（含 `nextjs-pickball/i18n/locale-names.ts`）
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-final.test.ts`，it 名稱「允許清單只剩永久項目且與最終清單完全相同」

#### Scenario: 允許清單不再列舉待移除的 change id

- **WHEN** 檢查 `hardcoded-han-allowlist.ts` 的型別與守門測試
- **THEN** `HardcodedHanAllowance` 的 `removeIn` 型別為 `null`，檔內沒有 change id 的聯集型別；守門測試對每一項斷言 `removeIn` 為 `null`，不再保留有效 change id 清單；`pnpm -r exec tsc --noEmit` exit 0
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」，以及 tasks.md 的指令驗收紀錄（grep 與 tsc）

### Requirement: 寫死漢字的允許清單只減不增

允許清單為 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 匯出的陣列，每項為 `{ path, removeIn, reason }`：`path` 為 repo root 相對路徑（以 `/` 結尾為目錄前綴，否則為單一檔案）；`removeIn` 一律為 `null`（負責移除的 change 皆已封存）；`reason` 非空。初始清單為 change `i18n-routing-foundation` 開始時所有含漢字介面文字的路徑，該 change 已翻譯的三個檔 SHALL NOT 列入。清單 SHALL 只減不增，以涵蓋範圍判定：不得擴大或放寬；目錄項目換成其範圍內的逐檔項目屬於收窄，負責的 change 可在 design 寫明理由後設為永久。`packages/pickball-core/src` 下的項目 MUST 以單一檔案為單位。唯一例外為 change `i18n-launch` 新增的永久項目 `nextjs-pickball/i18n/locale-names.ts`（語系切換鈕上的語言名稱）。

#### Scenario: 允許清單沒有過期項目

- **WHEN** 檢查允許清單的每一項
- **THEN** 每一項都至少涵蓋一個仍含漢字介面文字的檔案；不涵蓋者列出並失敗
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的每一項都還涵蓋含漢字的原始碼」

#### Scenario: 路徑不重複且永久項目寫明理由

- **WHEN** 檢查允許清單
- **THEN** `path` 不重複；每項 `reason` 為非空字串；`removeIn` 為 `null`
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「允許清單的路徑不重複且永久項目寫明理由」

#### Scenario: 本 change 已翻譯的檔案不在清單內

- **WHEN** 讀取允許清單
- **THEN** 沒有任何項目涵蓋 `nextjs-pickball/app/[locale]/layout.tsx`、`nextjs-pickball/app/[locale]/not-found.tsx`、`nextjs-pickball/app/[locale]/health/page.tsx`
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」（三個檔含漢字時即失敗）與 tasks.md 指令驗收 C13 的允許清單閱讀紀錄

#### Scenario: 核心套件的項目為逐檔永久項目

- **WHEN** 讀取允許清單中 `path` 以 `packages/pickball-core/src/` 開頭的項目
- **THEN** 沒有任何一項以 `/` 結尾；每項的 `removeIn` 皆為 `null`；項目恰為 `api/{import,history,players}.ts` 與 `matchmaker/{round,round-types,allocation,rating,transfer-types,labels}.ts` 共 9 個檔；整份清單沒有 `removeIn` 為 `core-error-codes` 的項目
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-core.test.ts`，it 名稱「核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目」
