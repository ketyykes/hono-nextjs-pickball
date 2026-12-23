# Delta：site-navbar

## ADDED Requirements

### Requirement: 對話框與下拉選單疊在導覽列之上

共用的對話框、確認框（含兩者的遮罩）與下拉選單（`nextjs-pickball/components/ui/{dialog,alert-dialog,select}.tsx`）的層級 MUST 高於導覽列（110）與計分板換發提示（120），一律為 130。三者同層，後開啟者在上，因此對話框內的下拉選單 MUST 顯示在對話框之上。

對話框開啟時，導覽列與頁面其他內容一樣被遮罩蓋住，SHALL NOT 蓋住對話框的標題或關閉鈕。導覽列自身的層級與樣式不變。

#### Scenario: 層級高於導覽列與換發提示

- **WHEN** 渲染開啟中的對話框、確認框與下拉選單，並讀取 `SiteNavbar.tsx`、`Scoreboard.tsx` 固定定位元素的層級
- **THEN** 對話框與確認框的內容和遮罩、下拉選單的層級相同，且大於後兩者
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「對話框、確認框與下拉選單的層級高於導覽列與換發提示」

#### Scenario: E2E 直向小螢幕的對話框疊在導覽列之上

- **GIVEN** viewport 375×553，開啟 `/matchmaker/players`
- **WHEN** 開啟新增參賽者對話框
- **THEN** 對話框標題的上緣小於 56，標題中心實際命中標題；導覽列範圍內、對話框以外的位置命中遮罩
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中」（E2E 驗收，合併前 gate）

#### Scenario: E2E 英文對話框的標題不被導覽列蓋住

- **GIVEN** viewport 375×667，開啟 `/en/matchmaker/players`
- **WHEN** 開啟新增參賽者對話框
- **THEN** 標題的上緣小於 56，標題中心實際命中標題
- **驗收**：`nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`，test 名稱「英文新增參賽者對話框在 375x667 疊在導覽列之上」（E2E 驗收，合併前 gate）
