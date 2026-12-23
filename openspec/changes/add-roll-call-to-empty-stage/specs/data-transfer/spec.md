# Specification: data-transfer

## ADDED Requirements

### Requirement: 對戰頁的本機資料匯入提示

雲端模式下，雲端名單載入完成（`synced`）且為空、目前沒有回合，而本機有可匯入的資料（`hasImportableLocalData()`）時，`/matchmaker` MUST 在空白球場上方顯示與參賽者頁相同的 `LocalImportNotice`，連結到資料頁的匯入區塊：在這裡貼上接龍會讓雲端不再是空的，之後就無法直接匯入本機資料。提示 SHALL NOT 阻擋貼上接龍。訪客、雲端名單非空或本機無資料時 SHALL NOT 顯示。

#### Scenario: 雲端名單為空且本機有資料時提示

- **GIVEN** 已登入、雲端沒有參賽者與回合，本機有訪客時期的名單
- **WHEN** 開啟對戰頁
- **THEN** 空白球場上方顯示匯入提示，連結為 `/matchmaker/data#local-import`；「貼上接龍點名」仍可使用
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「雲端名單為空且本機有資料時對戰頁顯示匯入提示」

#### Scenario: 不需要提示的情況

- **WHEN** 分別以訪客且本機只有歷史、已登入且雲端名單非空、已登入且本機沒有資料開啟對戰頁
- **THEN** 三種情況都不顯示匯入提示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「訪客、雲端名單非空或本機無資料時對戰頁不顯示匯入提示」

#### Scenario: E2E 對戰頁的匯入提示

- **GIVEN** 以測試帳號登入、雲端資料已清空，本機有訪客名單
- **WHEN** 開啟 `/matchmaker`，再貼上接龍並確認
- **THEN** 確認前顯示提示，確認後提示消失；本機名單內容不變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`，test 名稱「雲端名單為空且本機有資料時對戰頁顯示匯入提示，點名後消失」
