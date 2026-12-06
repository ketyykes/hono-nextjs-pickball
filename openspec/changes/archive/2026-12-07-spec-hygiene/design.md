# Design: spec-hygiene

## Context

來源：root `followup-runbook-f1-f4.md`「F4 `spec-hygiene`（只改 spec）」三項。以下現況皆以 `main@b16f83f7`（分支起點）為準，propose 時逐項以 grep、`openspec` 實際執行查證。

| # | 項目 | 查證結果 | 處置 |
|---|---|---|---|
| 1 | `site-navbar` 括註 | 第 310 行 Scenario「帳號入口：session 回應前後導航連結位置不變」的 WHEN 寫「帳號入口根元素（header 內層容器中 `<nav>` 之後的元素）」。L9 起 header 內層容器在 `<nav>` 之後有**兩個**元素（帳號入口、語系切換鈕；第 447 行 Requirement「navbar 語系切換鈕」），括註不再能唯一指出帳號入口。對應 E2E `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts:56` 以 `document.querySelector("header > div > nav ~ *")` 取「第一個」後續兄弟元素，即緊接在 `<nav>` 之後的帳號入口，與新括註一致 | **納入**（D1） |
| 1' | 同檔其他「`<nav>` 之後」 | 全檔 `<nav>` 共 7 處：第 232 行（同一 Requirement 本文「`SiteNavbar` SHALL 在 `<nav>` 之後渲染 `AccountEntry.tsx`」）、第 320 行（同一 Requirement 另一個 Scenario 的 THEN「帳號入口右緣不小於『對戰分配』右緣（位於 `<nav>` 之後）」）屬同類敘述；第 100、169、346、449、487 行講的是 `<nav>` 本身的間距、區段導覽或切換鈕位置，與本項無關 | 232、320 **不改**（D1） |
| 2 | 重複 Scenario 標題 | 以 root `CLAUDE.md` 的 python 計數法：`backend-database`「user_id 必須參照既有使用者」×2（第 95 行屬「計分板目前比賽資料表由 migration 建立」、第 141 行屬「對戰分配機參賽者資料表由 migration 建立」）；`player-roster`「刪除參賽者」×2（第 109 行屬「參賽者的新增、編輯與刪除」、第 590 行屬「登入時名單以雲端為準」）。其餘兩份 spec（`site-navbar`、`i18n`）無重複 | 兩者皆**納入**：`player-roster`（D2、D3）、`backend-database`（D2、D4；coordinator 裁決採 Open Questions 1 選項 A） |
| 2' | openspec 對 Scenario 改名的限制 | openspec 1.17.0：MODIFIED 區塊少了主 spec 既有的任一 Scenario 名稱時，`validate` 回 ERROR「MODIFIED … omits scenario(s) the current spec still has」，`archive` 也以同一比對拒絕套用（`dist/core/specs-apply.js`、`validation/validator.js` 的 `diffScenarioNames`）。propose 時實測：直接以 MODIFIED 改標題，`backend-database`、`player-roster` 兩份 delta 皆 ERROR。另外 ADDED 區塊的本文 > 500 字時，`validate <change> --strict` 會報 WARNING 而判定失敗（MODIFIED 不量） | 改用 D2 的三步寫法 |
| 2'' | 改名對象是否被引用 | `git grep` 兩個舊標題（排除 `openspec/changes/archive/`）：測試檔只以 it 名稱對應（`hono-pickball/test/d1-schema.test.ts:206`、`:288` 的 it 名稱本來就帶表名前綴；`nextjs-pickball/lib/matchmaker/roster.test.ts` 的 it 為「removePlayer 移除指定 id 並保持其餘順序」），沒有測試以 Scenario 名稱引用。文件只有歷史紀錄 `docs/backend-scoring-runbook-b1-b9.md:613-614`、`docs/i18n-runbook-l1-l9.md:946`（記錄「有重複」這件事，不需改）與 runbook 本身。其他命中（`hono-pickball/test/matchmaker-players.test.ts:352`、`version-floor.test.ts` 的 it、`messages/zh-TW.json` 的 `deleteTitle`、`user-data-sync` 主 spec 的「版本下限：刪除參賽者…」）只是字串含「刪除參賽者」，與這兩個 Scenario 無關 | 改名不連動任何檔案 |
| 3 | `i18n` metadata 列舉 | 第 335 行 Requirement「各頁 metadata 依語系產生」本文括號列 `login`、`scoreboard`、`tour`、`quiz`、`health` 的 `page.tsx`；第 350 行 Scenario「英文各頁的文件標題」列同 5 頁。F2 以 ADDED「對戰分配五頁各有依語系的頁面標題」（第 788 行）補五頁，其 `generateMetadata` 同樣以 `params` 的語系呼叫 `pageMetadata`（3 頁放在區段 `layout.tsx`），五個 namespace 只有 `metaTitle`、沒有 `metaDescription`，與本 Requirement 的規則相容。本文以 `openspec show i18n --type spec --json` 量測 **497 字** | **納入**（D5） |

### 使用者可見文案

本 change 不新增、不修改任何使用者可見文案與翻譯檔；**沒有新增翻譯用語**，術語表不追加。

## Goals

- `site-navbar` 括註能唯一指出帳號入口。
- `backend-database`、`player-roster` 封存後以 python 計數法回報「無重複」。
- `i18n`「各頁 metadata 依語系產生」不再被誤讀為完整清單。
- 封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 0 ERROR、WARNING 維持 164（不增加）。
- `DO_NOT_TRACK=1 openspec validate spec-hygiene --strict` 0 ERROR，WARNING 只有 D4 記錄的那 1 個（記錄在案的例外）。

## Non-Goals

- 不改任何程式碼、測試檔、翻譯檔、`docs/`、`CLAUDE.md`（**本 change 不改任何既有測試檔**）。
- 不拆分或縮短任何 Requirement 本文，不處理主 spec 既有的 164 個 WARNING。
- 不改 `navbar-account-entry.spec.ts:42` 的註解（「`:last-child` 在入口不存在時會取到 `<nav>` 本身」——L9 後 `:last-child` 實為語系切換鈕，註解理由已不完整，但屬測試檔，見 Open Questions 2）。

## Decisions

### Decision D1：`site-navbar` 只改第 310 行括註，第 232、320 行不動

**Choice**：MODIFIED「navbar 帳號入口於各寬度可見且預留固定寬度」，整段複製（本文與 10 個 Scenario），只把 Scenario「帳號入口：session 回應前後導航連結位置不變」WHEN 中的「（header 內層容器中 `<nav>` 之後的元素）」改為「（header 內層容器中緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列）」（runbook 指定字句）。

**Rationale**：
- 第 310 行是**定義**：用位置說明「帳號入口根元素」指哪個元素，`<nav>` 之後有兩個元素時定義就不唯一。
- 第 232 行「SHALL 在 `<nav>` 之後渲染 `AccountEntry`」是**渲染順序**的規定，加了切換鈕後仍然成立；緊接關係已由「navbar 語系切換鈕」本文「在帳號入口之後渲染」與其 Scenario「其前一個兄弟元素為帳號入口根元素」釘住，不需在這裡重複。
- 第 320 行「（位於 `<nav>` 之後）」是解釋「帳號入口右緣 ≥ 對戰分配右緣」的理由，仍然正確。
- 改的字在 Scenario 內，Requirement 本文逐字不變。

**Alternatives considered**：
- 一併把第 232 行改為「緊接在 `<nav>` 之後」：語意更精確，但與切換鈕 Requirement 重複，且屬可有可無的改寫，違反「只改目標字句」。
- 改用 CSS 選擇器描述（`nav ~ *` 的第一個）：把測試實作細節寫進 spec，可讀性較差。

### Decision D2：Scenario 改名以「RENAMED 為暫名 → REMOVED 暫名 → ADDED 原名」完成

**Choice**：delta 檔內依序寫
1. `## RENAMED Requirements`：`FROM: ### Requirement: <原名>`、`TO: ### Requirement: <原名>（Scenario 改名前的暫名）`；
2. `## REMOVED Requirements`：`### Requirement: <暫名>`，附 **Reason**（openspec 不允許 MODIFIED 改 Scenario 名稱）與 **Migration**（同名 Requirement 由 ADDED 原樣重新加入，只改一個 Scenario 標題）；
3. `## ADDED Requirements`：以**原名**整段複製主 spec 的 Requirement（本文與全部 Scenario），只改目標 Scenario 標題。

archive 的套用順序為 RENAMED → REMOVED → MODIFIED → ADDED，暫名只存在於 delta，封存後主 spec 不會出現。

**Rationale**：openspec 1.17 的 MODIFIED 以 Scenario 名稱比對，少了任何舊名都會被 validate 與 archive 拒絕（Context 2'），這是防止誤刪 Scenario 的保護，沒有「改名」專用語法。ADDED 與 REMOVED 同名會被判為衝突（`Requirement present in both ADDED and REMOVED`），所以先 RENAMED 讓舊 block 換名、再移除，最後以原名 ADDED。propose 時在 `/tmp` APFS 複本實測 `openspec archive spec-hygiene -y` 成功（納入 `backend-database` 後為 Totals: + 2, ~ 2, - 2, → 2；納入前為 + 1, ~ 2, - 1, → 1）。

**代價（已實測）**：
- ADDED 的 Requirement 會被放到主 spec 檔尾（archive 只對既有 block 保留原順序）。`player-roster`「參賽者的新增、編輯與刪除」由第 2 條移到最後一條，內容不變。
- 原 block 結尾的分隔線 `---`（主 spec 第 122 行）屬原 block 的一部分，隨之移除；ADDED 版不帶分隔線（`player-roster` 只有前段 Requirement 之間有 `---`（第 77、122、146、240、263 行），「重置名單與二次確認」起的各條之間都沒有，移到檔尾後與後段一致）。

**Alternatives considered**：
- 直接 MODIFIED 改標題：validate ERROR、archive 拒絕（實測）。
- REMOVED 原名＋ADDED 新名（改 Requirement 標題）：Requirement 標題跟著變，同樣移到檔尾，多一個非必要的改名。
- 在 MODIFIED 中保留舊名、另加新名的 Scenario：重複仍在，且同一測試對應兩個 Scenario。
- 只用 RENAMED：RENAMED 只能改 Requirement 標題，改不到 Scenario 標題。

### Decision D3：`player-roster` 改「參賽者的新增、編輯與刪除」中的那一個，新標題「刪除參賽者後其餘參賽者順序不變」

**Choice**：改第 109 行（純函式 `removePlayer` 的 Scenario），新標題「刪除參賽者後其餘參賽者順序不變」；第 590 行（雲端 `removePlayer` 送出 `DELETE`）維持「刪除參賽者」。

**Rationale**：
- 新標題反映該 Scenario 實際驗的事：THEN「回傳僅含另外兩位的新陣列，順序不變」，對應 it「removePlayer 移除指定 id 並保持其餘順序」；與雲端版（「立即自名單移除並送出 DELETE」）一眼可分。
- D2 的寫法要以 ADDED 重新加入整個 Requirement，而 ADDED 本文 > 500 字會讓 `validate spec-hygiene --strict` 失敗（Context 2'）。「參賽者的新增、編輯與刪除」本文 **359 字**；「登入時名單以雲端為準」本文 **2,395 字**，只能選前者。
- 本文 ≤ 500，封存後不新增 WARNING。

**Alternatives considered**：
- 改第 590 行（重複是 B6 加入雲端版時產生的，照理改後到者）：ADDED 本文 2,395 字，strict 失敗；且要整段複製 20 個 Scenario。
- 新標題「removePlayer 移除指定參賽者並保持其餘順序」：與 it 名稱貼近，但同一 Requirement 其他 Scenario 標題（「新增參賽者」「編輯既有參賽者」）都不以函式名開頭。

### Decision D4：`backend-database` 改「對戰分配機參賽者資料表由 migration 建立」中的那一個，新標題「matchmaker_players 的 user_id 必須參照既有使用者」；接受 change 層級 strict 的 1 個 WARNING（記錄在案的例外）

**Choice**：依 D2 三步寫法（暫名「對戰分配機參賽者資料表由 migration 建立（Scenario 改名前的暫名）」），ADDED 以原名整段複製主 spec 第 108～152 行的 Requirement（本文、表格與 4 個 Scenario），只把第 141 行 `#### Scenario: user_id 必須參照既有使用者` 改為 `#### Scenario: matchmaker_players 的 user_id 必須參照既有使用者`。第 95 行（計分板表）維持原標題。coordinator 裁決採 Open Questions 1 的選項 A。

**Rationale**：
- 新標題與該 Scenario 的 WHEN（以不存在的 `user_id` 插入一位**參賽者**）及 it 名稱「matchmaker_players 的 user_id 必須參照既有使用者」逐字一致；重複是 B6 加入參賽者表時產生，改後到者；同一 Requirement 的「matchmaker_players 可寫入並讀回」已用同樣前綴。
- 兩個所屬 Requirement 本文都 > 500（計分板 **636 字**、參賽者 **826 字**），改哪一個都得以 ADDED 重新加入超長本文，不拆分就不可能讓 change 層級 strict 0 WARNING。
- **記錄在案的例外**：change 層級 strict 有 1 個 WARNING，來源是主 spec 原本就超過 500 字的本文（該 Requirement 在基線 164 個 WARNING 中本來就佔 1 個）；封存後主 spec 維持 **0 ERROR／164 WARNING**，淨增 0（舊 block 連同其 WARNING 移除、內容相同的新 block 帶回同一個 WARNING）。propose 時 `/tmp` APFS 複本預演實測如此（tasks 2.4）。
- 封存後該 Requirement 由 `backend-database` 第 4 條移到檔尾（第 7 條）；原 block 沒有結尾分隔線，無 `---` 遺失。

**Alternatives considered**：
- 改第 95 行（計分板表，本文 636 字）：同樣超過 500，且不是後到者。
- 拆分 Requirement 讓本文 ≤ 500（Open Questions 1 選項 B）：strict 可 0 WARNING，但改寫主 spec 結構、要重新安排 Scenario 歸屬，超出「只改標題」。
- 不處理（選項 C）：runbook 整批完成判準 3 無法達成。

### Decision D5：`i18n` 本文括號改為「例如」，不補列

**Choice**：MODIFIED「各頁 metadata 依語系產生」，整段複製（本文與 3 個 Scenario），只把「有自有 metadata 的頁面（`login`、…」改為「有自有 metadata 的頁面（例如 `login`、…」。Scenario「英文各頁的文件標題」與「各頁 generateMetadata 依語系回傳」不改。改後本文 **500 字**（原 497 字），未超過上限。

**Rationale**：
- 本 Requirement 的主詞是「有自有 metadata 的頁面」，其中 `pageMetadata` 的取值規則（以 `params` 語系呼叫 `pageMetadata`、有 `metaDescription` 才輸出 `description`、不輸出 `undefined`）對 F2 的對戰分配五頁同樣成立（Context 第 3 列），括號只是代表例；加「例如」後既不排除五頁，也不必在兩條 Requirement 重複列舉。
- 補列五頁要加約 80 字以上，本文超過 500，封存後主 spec WARNING 由 164 變 165，違反「WARNING 不增加」。而且五頁中有三頁的 `generateMetadata` 在 `layout.tsx`，括號的「的 `page.tsx`」要跟著改寫；「中文值 MUST 與變更前逐字相同」對五頁（F2 才新增的標題）也不適用，補列會帶出更多改寫。五頁的位置、回傳欄位與驗收已由「對戰分配五頁各有依語系的頁面標題」完整規範。括號內的「`page.tsx`」與本文末句「中文值 MUST 與變更前逐字相同」描述的是所列代表頁；對戰分配五頁的檔案位置與回傳欄位以「對戰分配五頁各有依語系的頁面標題」為準，兩者並存時以後者為準。
- 兩個 Scenario 描述的是本 Requirement 原始代表頁的驗收（`metadata.test.ts` 的 `PAGE_CASES`、`metadata.spec.ts` 的同名 test），內容仍正確；五頁的 Scenario 在 F2 的 Requirement 內。

**Alternatives considered**：
- 補列五頁（runbook 列的另一選項）：WARNING +1，且需改寫括號其他字句，見上。
- 括號後加一句指向 F2 的 Requirement：同樣超過 500 字。

### Decision D6：沒有程式碼變更，TDD 不適用；不改任何既有測試檔

**Choice**：本 change 只有 openspec delta，`git diff main --stat` 只含 `openspec/changes/spec-hygiene/`。tasks 全部是 delta 核對與驗收指令，沒有 RED／GREEN 對，標 **不適用 TDD**；沒有 regression guard、沒有 E2E 新增或修改；沒有新增翻譯用語。

**Rationale**：三項都是 spec 措辭修正，被改名的 Scenario 所對應的 it 名稱與斷言不變（Context 2''），沒有可紅燈的行為。依 root `CLAUDE.md`，不得以 mutation 偽造紅燈。

**Alternatives considered**：補寫「Scenario 標題不重複」的自動檢查（例如 vitest 讀主 spec）：屬新功能，超出本 change；python 計數法已是 root `CLAUDE.md` 的指定做法。

### Decision D7：以「產品與測試程式碼樹與 F3 gate 相同」取代全瀏覽器 E2E gate

**Choice**：合併前不跑全瀏覽器 E2E。coordinator 改以 `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` **無輸出**作為 gate（tasks 3.1）。

**Rationale**：F3 的合併前 gate 在 HEAD `ed24983b` 跑完全瀏覽器 E2E 全綠（F3 封存 tasks 6.6）。`ed24983b..b16f83f7` 之間只有 F3 合併、封存與 runbook 紀錄，propose 時實測上述 diff 無輸出；本 change 又只改 `openspec/changes/spec-hygiene/`。E2E 的受測對象（前端、後端、核心三個 workspace 的程式碼與測試檔）與 `ed24983b` 逐位元相同，重跑不會得到新資訊，只會耗用約一小時的重負載鎖。若合併前 `main` 有新 commit 動到這三個目錄，此條件不成立，必須回到正常 gate。

**Alternatives considered**：
- 照慣例跑全瀏覽器 gate：結果可預期，成本高（雙鎖、load 限制）。
- 完全不檢查：無法排除分支期間有人改到程式碼。

## Risks / Trade-offs

- [Risk] D2 的三步寫法非 openspec 慣用法，verify 或日後讀者可能誤以為 Requirement 被刪除 → Mitigation：REMOVED 的 Reason／Migration 寫明用途；tasks 2.4 以 `/tmp` APFS 複本實跑 archive，確認主 spec 的 diff 只有「Requirement 移到檔尾＋一個 Scenario 標題」（`player-roster` 另移除一條 `---`）。
- [Risk] change 層級 strict 帶 1 個 WARNING，verify 或日後讀者可能當成新增的超長 Requirement → Mitigation：D4 記錄為例外並附預演數字；tasks 2.2 明定「0 ERROR、只有這 1 個 WARNING」，出現任何其他 WARNING 即不通過。
- [Risk] `player-roster`「參賽者的新增、編輯與刪除」、`backend-database`「對戰分配機參賽者資料表由 migration 建立」移到檔尾，與相鄰 Requirement 分開 → 取捨：內容與名稱不變、以名稱查找不受影響；要回到原位只能直接編輯主 spec，違反規則。
- [Risk] 「例如」讓 Requirement 適用範圍較寬鬆 → 取捨：規則本身對所有「有自有 metadata 的頁面」皆成立，五頁另有專屬 Requirement 釘住細節。
- [Risk] `main` 在分支期間有新 commit 動到 `openspec/specs/{site-navbar,player-roster,i18n,backend-database}` → Mitigation：tasks 1.1 對齊 main；delta 是從 `b16f83f7` 的主 spec 整段複製，主 spec 若變動須重新複製，否則 archive 會把新內容蓋掉（或因 Scenario 缺漏被拒）。

## Migration Plan

無資料或部署遷移；本 change 不影響部署產物。回滾即 revert 本分支的合併 commit 與封存 commit。

## Verify 處置紀錄

- 第 1 輪（HEAD `b265bb7c`）：0 CRITICAL／0 WARNING／3 SUGGESTION，全部處理——
  S1 tasks 2.6 紀錄稱 D2 預演數字「未處理」：該建議已於 `b265bb7c` 修正，於 tasks 2.6 紀錄後加註；
  S2 D5 Rationale 易讀成五頁也受「`page.tsx`」「與變更前逐字相同」約束：補一句代表頁與 F2 Requirement 的適用關係，並把「規則對五頁同樣成立」限縮為 `pageMetadata` 取值規則（spec 本文已 500 字，不改）；
  S3 overview「tasks 約 10 項」改為「12 項（leader 8、coordinator 4）」
- 第 2 輪（HEAD `5858895e`）：0 CRITICAL／0 WARNING／1 SUGGESTION，已處理——S1 D5 Rationale 新增句易讓人以為「與變更前逐字相同」也在括號內：改為「本文末句『中文值 MUST 與變更前逐字相同』」
- 第 3 輪（HEAD `694366c1`）：0 CRITICAL／0 WARNING／0 SUGGESTION，收斂

## Open Questions

1. **（已裁決：coordinator 採選項 A，並接受 D2 三步寫法；落實見 D4）`backend-database` 的重複 Scenario 標題**。建議改「對戰分配機參賽者資料表由 migration 建立」中的「user_id 必須參照既有使用者」為「matchmaker_players 的 user_id 必須參照既有使用者」（與 it 名稱逐字相同；重複是 B6 加入該表時產生，改後到者；同一 Requirement 其他 Scenario 已帶 `matchmaker_players` 前綴）。依 D2 寫法，可選：
   - **A（建議）**：照 D2 三步加入 `specs/backend-database/spec.md`，接受 `validate spec-hygiene --strict` 的 1 個 WARNING（ADDED 本文 826 字 > 500）。propose 時已在 `/tmp` APFS 複本實測：四份 delta 一起 archive 成功，封存後 `backend-database`、`player-roster` python 計數法皆「無重複」，`validate --specs --strict` **0 ERROR／164 WARNING**（舊 block 的 WARNING 被移除、新 block 的 WARNING 補上，淨增 0）。這個 WARNING 指的是主 spec 原本就有的超長本文，不是新增的超長 Requirement。
   - **B**：同 A，但把該 Requirement 拆成數條 ≤ 500 字的 Requirement（例如表格欄位、複合主鍵、migration 產生方式各一條），strict 0 WARNING，封存後 WARNING 減少；代價是改寫主 spec 結構，需要重新設計各 Scenario 的歸屬，超出「只改 spec 措辭」。
   - **C**：本 change 不處理，runbook「整批完成判準」3 改為只要求 `player-roster` 無重複，`backend-database` 另列待辦。
   已依選項 A 加入 `specs/backend-database/spec.md`，proposal、D4、test-plan、tasks 2.1～2.4 已同步更新；重跑預演結果記於 tasks 2.4 的預期值與 environment.md。
2. **（範圍外附記，交 coordinator 判斷是否列待辦）** `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts:42` 註解「入口根元素用 `nav ~ *` 取得：`:last-child` 在入口不存在時會取到 `<nav>` 本身」——L9 後 `:last-child` 是語系切換鈕，註解所述理由已不完整（選擇器本身正確）。本 change 不改測試檔。
