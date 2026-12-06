# Proposal: spec-hygiene

## Why

雙語系 L9 verify 與 F2 留下三處主 spec 措辭問題（`followup-runbook-f1-f4.md`「F4 `spec-hygiene`（只改 spec）」）：`site-navbar` 的一個括註在加入語系切換鈕後已不精確、`backend-database` 與 `player-roster` 各有一組同名 Scenario、`i18n`「各頁 metadata 依語系產生」的頁面列舉在 F2 補了對戰分配五頁後已不是完整清單。這些都只是文字，但會讓下一個讀 spec 的人誤判範圍，或讓「主 spec 零重複標題」的判準一直無法達成。F1～F3 已合併，本 change 收尾。

## What Changes

- **`site-navbar` 括註**：Requirement「navbar 帳號入口於各寬度可見且預留固定寬度」的 Scenario「帳號入口：session 回應前後導航連結位置不變」中「（header 內層容器中 `<nav>` 之後的元素）」改為「（header 內層容器中緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列）」。同檔另兩處「`<nav>` 之後」的敘述仍正確，不改（判斷見 design D1）。
- **重複 Scenario 標題改名**（只改標題，Scenario 內文逐字不變）：
  - `player-roster`「參賽者的新增、編輯與刪除」的「刪除參賽者」→「刪除參賽者後其餘參賽者順序不變」。openspec 1.17 的 MODIFIED 不允許改 Scenario 名稱（validate 與 archive 都以「省略既有 Scenario」拒絕），改以「RENAMED 為暫名 → REMOVED 暫名 → ADDED 原名」三步完成；Requirement 標題與內文不變，封存後該 Requirement 移到檔尾（design D2、D3）。
  - `backend-database`「對戰分配機參賽者資料表由 migration 建立」的「user_id 必須參照既有使用者」→「matchmaker_players 的 user_id 必須參照既有使用者」，同樣以三步寫法完成。該 Requirement 本文原本就有 826 字（> 500），change 層級 `validate --strict` 因此有 1 個 WARNING，屬記錄在案的例外；封存後主 spec 仍為 0 ERROR／164 WARNING（design D4）。
- **`i18n` metadata 頁面列舉**：Requirement「各頁 metadata 依語系產生」本文括號改為「例如 …」，表明所列是代表頁、非完整清單；Scenario 不改（design D5）。
- 沒有任何程式碼、測試、翻譯檔或文件變更；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-navbar`：MODIFIED「navbar 帳號入口於各寬度可見且預留固定寬度」（只改一個 Scenario 的括註）。
- `backend-database`：以 RENAMED＋REMOVED＋ADDED 重寫「對戰分配機參賽者資料表由 migration 建立」（只改一個 Scenario 標題）。
- `player-roster`：以 RENAMED＋REMOVED＋ADDED 重寫「參賽者的新增、編輯與刪除」（只改一個 Scenario 標題）。
- `i18n`：MODIFIED「各頁 metadata 依語系產生」（本文括號加「例如」）。

## Impact

- **產品程式碼、測試、翻譯檔、文件**：無。`git diff main --stat` 只含 `openspec/changes/spec-hygiene/`。
- **主 spec**：封存時同步上述四份；封存後四份皆以 root `CLAUDE.md` 的 python 計數法回報「無重複」，`DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 維持 164。
- 被改名的兩個 Scenario 標題沒有被任何測試檔或現行文件以名稱引用（測試以 it 名稱對應，it 名稱不變；歷史紀錄見 design Context）。
- 不改任何既有測試檔；沒有程式碼變更，TDD 不適用（design D6）；合併前以「程式碼樹與 F3 gate 相同」取代全瀏覽器 E2E（design D7）。
- 無新增翻譯用語、無相依變更、無 migration、無遠端 CF 操作。
