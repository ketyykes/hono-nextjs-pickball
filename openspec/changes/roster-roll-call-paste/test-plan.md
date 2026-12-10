# Test Plan: roster-roll-call-paste

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱（繁體中文，與 delta spec 的「驗收」逐字一致）。
> **真紅燈**：標「**真紅燈**」的列在寫測試當下（實作前）執行必定失敗，預期失敗內容見各列與 design D11。
> **整合守門**：行為由既有程式提供、本 change 只負責接線的列，紅燈原因是「入口不存在」，照實標註。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：E2E spec 在實作期間撰寫，但任何角色都不執行 `playwright test`（`--list` 除外），由 coordinator 在合併前全瀏覽器 gate 一次執行。

單檔指令（cwd 必須在 repo 內；`--run` 前不可加 `--`）：
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run lib/matchmaker/roll-call.test.ts`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run lib/matchmaker/roll-call.preview.test.ts`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/matchmaker/RollCallDialog.test.tsx`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run components/matchmaker/RollCallDialog.en.test.tsx`
- `cd C:/Users/user/Desktop/project/hono-nextjs-pickball && pnpm --filter ./nextjs-pickball test --run "app/[locale]/matchmaker/players/page.roll-call.test.tsx"`

測試替身與資料約定（只描述測試環境，不描述實作）：
- **接龍樣本**：S1～S11 照 design D3 表逐字寫成檔內常數（`\n` 換行；S8 以 `\r\n`）；S10 以程式產生 500／501 個互不相同、只含英文字母的姓名（例如兩三個字母的組合），每行 `<n>. <name>`。樣本皆為自擬，不放真實群組內容。
- **比對夾具**：`roll-call.preview.test.ts` 與 `RollCallDialog*.test.tsx` 各自在檔內建 design D4 的八位參賽者（id `p1`～`p8`），欄位齊全（`gender`、`rating`、`colorFrom`、`colorTo`、`createdAt` 皆給固定值）；不匯入其他測試檔。
- **休息次數基準**：`roll-call.preview.test.ts` 的 A～E、N 夾具照 delta「點名寫入的變更與休息次數基準」各 Scenario；「重貼」it 以 `lib/matchmaker/roster.ts` 的 `updatePlayer`、`addPlayer`（固定 `id`、`now`）套用第一次的變更後再預覽。
- **翻譯**：單元測試一律經全域翻譯替身渲染（預設 `zh-TW`；英文用 `tests/i18n-mock.ts` 的 `setTestLocale("en")`）。期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；帶 ICU 參數者以同一替身渲染後比對，或以 `toHaveTextContent` 比對不含參數的片段。
- **頁面測試**：`page.roll-call.test.tsx` 比照 `hooks/useRosterStore.test.tsx` 以 `vi.mock("@/hooks/useSession")` 控制登入狀態、`vi.stubGlobal("fetch", fetchMock)` 攔截 `/api/matchmaker/*`；本機案例預置 `matchmaker:roster:v1`，每個 it 前清空 `localStorage`。雲端案例的 GET 回固定名單，PUT 依 id 回 200（回傳 `version + 1`）或 409。

## player-roster

### Requirement: 接龍文字的解析

新增 `nextjs-pickball/lib/matchmaker/roll-call.test.ts`（12 個 it）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 樣本 S1：LINE 接龍取出編號姓名，略過標題、說明、例句與空號 | 編號接龍取出姓名並略過標題、說明與空號 | S1 → `ok: true`；姓名 `王小明`(行 6)、`李大華`(7)、`Amy`(8)；`emptySlots` 2；未採用為第 1～4 行、原因 `rollCall.reasonUnnumbered`；`companionsTotal` 0 | **真紅燈**（golden path）：模組不存在 | unit |
| 樣本 S2：辨識半形全形數字、頓號、括號、數字後空白、圈號與 keycap 編號 | 各種編號格式皆可辨識 | S2 → 十一個姓名依序 `陳一`…`孫大`；未採用 0、空號 0 | **真紅燈**：編號規則 M1～M5 的邊界 | unit |
| 樣本 S3：剝除括號附註、@ 提及與表情符號，+N 記為未具名的同行者 | 附註剝除且 +N 記為未具名的同行者 | S3 → 姓名與同行者數照 design D3；第 9 行空號；`companionsTotal` 4；每個姓名不含 `+`、`＋`、括號、`@`、`\p{Extended_Pictographic}` | **真紅燈**：附註剝除是最常見的誤判來源 | unit |
| 樣本 S4：英文姓名保留空白，含漢字的姓名依第一個空白截斷規則處理 | 姓名內的空白依是否含漢字處理 | S4 → `Amy Chen`、`bob`、`Carol Lee`、`王 小明`、`歐陽` | **真紅燈**：N7 的邊界（含已知代價 `歐陽`） | unit |
| 樣本 S5：沒有編號行時逐行解析並略過不像姓名的行 | 沒有編號時逐行解析 | S5 → 逐行模式；姓名 `週六打球名單`、`王小明`、`李大華`、`Amy`、`Bob`；第 6 行原因 `rollCall.reasonNotName` | **真紅燈**：模式切換與已知限制 | unit |
| 樣本 S6：重複的名字只保留第一次，重複行的同行者仍計入 | 重複的名字只計一次 | S6 → 姓名 `王小明`(行 1、同行者 1)、`李大華`；`duplicates` 為行 3、4 的 `王小明`；`companionsTotal` 1 | **真紅燈**（edge case） | unit |
| 樣本 S7：不像姓名的編號行列為未採用，只有表情符號的編號行為空號 | 不像姓名的編號行列為未採用 | S7 → 姓名只有 `王小明`；第 2、3、5、6、7 行原因 `{ key: "rollCall.reasonNotName", params: { max: 20 } }`；`emptySlots` 1 | **真紅燈**：X1～X7 全覆蓋 | unit |
| 樣本 S8：全形空白、行尾空白與 CRLF 不影響解析 | 全形空白與換行符號不影響解析 | S8 → `王小明`(1)、`李大華`(2)；未採用 0 | **真紅燈**（edge case：LINE 複製常帶全形空白） | unit |
| 樣本 S9：英文接龍以同一套規則解析 | 英文接龍以同一套規則解析 | S9 → `Amy`、`Bob`(同行者 1)；空號 1；第 1、2 行 `rollCall.reasonUnnumbered` | **真紅燈**：英文使用者的同一份規則 | unit |
| 樣本 S10：姓名恰為 500 個時照常解析，501 個時回傳超過上限 | 姓名超過上限時拒絕 | 500 → `ok: true`、500 個姓名；501 → `ok: false`、`reason` 為 `{ key: "rollCall.tooManyNames", params: { max: 500 } }` | **真紅燈**（上限邊界） | unit |
| 樣本 S11：空白或只有標題的文字沒有任何姓名 | 空白或只有標題的文字沒有任何姓名 | `""`、`"   \n\n"` → `ok: true`、姓名 0、未採用 0；`#接龍\n地點：大安` → 姓名 0、未採用 2（`rollCall.reasonNotName`） | **真紅燈**（edge case：元件據此顯示 `noNames`） | unit |
| 解析結果的翻譯 key 在兩個翻譯檔的 players namespace 皆存在 | 解析結果的翻譯 key 在兩個翻譯檔皆存在 | 收集 S1、S7、S10(501) 結果中所有 `key`，逐一在 `zhTW.players`、`en.players` 以 `.` 路徑取值，皆為字串 | **真紅燈**：防止 lib 回傳不存在的 key（比照 `section-nav.keys.test.ts`） | unit |

### Requirement: 接龍姓名與名單的比對

新增 `nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`（與下一個 Requirement 共 13 個 it）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 完全相符者列為到場，原為暫停者標記恢復出場 | 完全相符者列為到場 | 比對夾具 → `present` 的 `id`／`restoring`／`companions` 依序為 `p1/false/0`、`p2/true/1`、`p3/false/0` | **真紅燈**（golden path）：`previewRollCall` 不存在 | unit |
| 未列在接龍上的出場中參賽者列為未到，已暫停者不列入 | 未列在接龍上的出場中參賽者 | `absent` 的 id 恰為 `["p4"]`；`p5` 不在 `present`、`absent`、`uncertain` | **真紅燈** | unit |
| 名單上沒有的名字列為新名字並預設勾選 | 名單上沒有的名字列為新名字 | `newNames` 為 `[{ name: "bob", similarTo: "Bob", selected: false }, { name: "新人甲", similarTo: null, selected: true }]` | **真紅燈** | unit |
| 名單上同名多人時列入需要確認且不列為到場或未到 | 名單上同名多人時不自動判定 | `uncertain` 含 `{ kind: "sameName", name: "張三", count: 2 }`；`p6`、`p7` 不在 `present`、`absent` | **真紅燈**（edge case：誤判會把另一位設為暫停） | unit |
| 只是寫法相近時列入需要確認，新名字預設不勾選 | 寫法相近時不自動判定 | `uncertain` 含 `{ kind: "similar", name: "Bob", pasted: "bob" }`；`absent` 不含 `p8` | **真紅燈**（edge case） | unit |
| 預覽帶出同行者總數、空號、重複與未採用的行 | 預覽帶出同行者、空號、重複與未採用的行 | 自組解析結果（同行者 3、空號 1、重複 1、未採用 2）→ 預覽四個欄位與輸入相同 | **真紅燈** | unit |

### Requirement: 點名寫入的變更與休息次數基準

同檔 `nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 恢復出場的休息次數以點名前後皆出場者的最小值為基準 | 恢復出場以持續出場者的最小值為基準 | A4、B6、C2、D(暫停)1、E(暫停)9；接龍 A、B、D、E、N；`pauseAbsent: true`、`addNames: ["N"]` → `updates` 恰為 C `{ isActive: false }`、D `{ isActive: true, restCount: 4 }`、E `{ isActive: true, restCount: 9 }`；`additions` 恰為 `[{ name: "N", gender: "other", rating: 3 }]` | **真紅燈**（golden path，與 P5 的關係）：`rollCallChanges` 不存在 | unit |
| 名字順序不同時點名的變更完全相同 | 名字順序不影響結果 | 接龍改為 N、E、D、B、A → 回傳值 `toEqual` 上一列 | **真紅燈**：順序無關是 design D6 的核心性質 | unit |
| 沒有點名前後皆出場者時恢復出場保留本人的休息次數 | 沒有持續出場者時保留本人的休息次數 | A3、D(暫停)1、E(暫停)5；接龍 D、E；`pauseAbsent: true` → A `{ isActive: false }`、D `restCount` 1、E `restCount` 5 | **真紅燈**（edge case：基準為 `null`） | unit |
| 關閉未到者設為暫停時不產生暫停的變更 | 關閉未到者設為暫停 | 第一列的名單與接龍、`pauseAbsent: false` → 無 C 的變更；D `restCount` 2、E 9 | **真紅燈** | unit |
| 只新增勾選的新名字並帶預設性別與強度 | 只新增勾選的新名字 | 新名字 `新人甲`、`新人乙`；`addNames: ["新人乙"]` → `additions` 恰為 `[{ name: "新人乙", gender: "other", rating: 3 }]`，物件不含 `colorFrom`、`colorTo` | **真紅燈** | unit |
| 套用變更後以同一段文字再點名沒有任何變更 | 重貼同一段文字沒有任何變更 | 第一列的變更以 `updatePlayer`、`addPlayer` 套用後，以同一段接龍 `previewRollCall` → `rollCallChanges`（新名字全選）→ `updates`、`additions` 皆 `[]` | **真紅燈**：雲端「重貼收斂」（design D7）的根據 | unit |
| 名單與接龍一致時變更為空 | 名單已與接龍一致時沒有變更 | 全員出場中且恰為接龍上的名字 → `updates`、`additions` 皆 `[]` | **真紅燈**（元件據此停用確認鈕） | unit |

### Requirement: 參賽者頁的接龍點名入口與預覽

新增 `nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`（5 個 it）與 `nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`（與下一個 Requirement 共 4 個 it）；新增 `nextjs-pickball/tests/e2e/specs/roll-call.spec.ts`（1 個 test）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 貼上接龍後預覽列出到場、未到、新名字、需要確認、同行者與未採用的行 | 預覽列出各區 | 比對夾具＋含空號、重複、未採用行的接龍；按「預覽」→ 依序出現 `presentHeading`、`absentHeading`、`newHeading`、`uncertainHeading` 四個區塊標題（`count` 參數正確）與其名字；`companions`、`emptySlots`、`duplicatesHeading`、`ignoredHeading` 各出現一次；`newDefaults` 出現 | **真紅燈**（golden path）：元件不存在 | unit |
| 確認點名依勾選與開關把變更交給 onApply | 確認點名依勾選與開關套用 | 取消勾選 `新人甲`、取消勾選「將他們設為暫停出場」後按「確認點名」→ `onApply` 恰呼叫一次，參數 `toEqual` `rollCallChanges(夾具, 預覽, { pauseAbsent: false, addNames: [] })`；對話框關閉 | **真紅燈** | unit |
| 取消、關閉或返回修改都不呼叫 onApply | 取消不改變名單 | 預覽後按「取消」、重開預覽後按 Esc、重開預覽後按「返回修改」→ `onApply` 呼叫 0 次；返回修改後 textarea 的值等於原文字 | **真紅燈**（使用者指定：取消不改變名單） | unit |
| 沒有任何變更時確認點名停用並顯示說明 | 沒有變更時確認鈕停用 | 名單恰為接龍上的出場中者 → 「確認點名」`toBeDisabled()`，`noChanges` 出現 | **真紅燈** | unit |
| 找不到名字或超過上限時顯示訊息且不進入預覽 | 找不到名字或超過上限 | 只有標題的文字 → `role="alert"` 為 `noNames`；501 個姓名 → `role="alert"` 為 `tooManyNames`（`max` 500）；兩者 textarea 仍在、預覽區塊不存在 | **真紅燈**（edge case） | unit |
| 本機模式點名後名單與 LocalStorage 依預覽更新，新參賽者的休息次數取點名後出場中者的最小值 | 本機模式點名後名單與 LocalStorage 更新 | 訪客、預置 A4、B6、C2、D(暫停)1；點「貼上接龍點名」→ 貼 `1. A\n2. B\n3. D\n4. 新人` → 預覽 → 確認 → `matchmaker:roster:v1` 中 C `isActive: false`、D `isActive: true, restCount: 4`、`新人` `isActive: true, gender: "other", rating: 3, restCount: 4`；畫面卡片數 5 | **真紅燈**（golden path）：入口按鈕不存在 | integration |
| 名單為空時仍可點名並新增所有名字 | 空名單時點名建立名單 | 訪客、空名單；點名 `1. 甲\n2. 乙` 並確認 → 儲存兩位、`restCount` 皆 0、兩人 `colorFrom` 不同 | **真紅燈**：入口按鈕不存在（空名單時 header 仍要有入口） | integration |
| 貼上接龍點名：預覽後確認才更新名單，取消則不變 | E2E 預覽後確認才更新名單 | 訪客、預置四位；貼上→預覽→取消 → `matchmaker:roster:v1` 逐字不變；再貼→取消勾選一個新名字→確認 → 卡片與儲存內容符合預覽、未勾選的名字不存在；文案取自 `messages/zh-TW.json` | **E2E 驗收（合併前 gate）**：真實瀏覽器的貼上、對話框與 LocalStorage | e2e |

### Requirement: 雲端模式的接龍點名

同檔 `nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`；新增 `nextjs-pickball/tests/e2e/user-data/roll-call-sync.spec.ts`（1 個 test）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雲端模式點名以逐筆 PUT 送出狀態變更與新增 | 雲端模式點名逐筆送出 | 登入、GET 回 A(3,v1)、B(暫停 1,v2)、C(5,v4)；點名 `1. A\n2. B\n3. 新人` 並確認 → `fetchMock` 的 PUT 恰 3 筆：`/players/B` body `version` 2、`isActive` true、`restCount` 3；`/players/C` `version` 4、`isActive` false；`/players/<新 id>` `version` 0、`name` `新人`、`restCount` 3；沒有任何請求路徑含 `/players/import`；最終 `data-sync-status` 為 `synced` | **真紅燈**（golden path）：入口按鈕不存在 | integration |
| 雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突 | 雲端模式點名遇到衝突 | 同上，C 的 PUT 回 409、之後的 GET 回另一份名單 → 畫面名單等於第二次 GET；`data-sync-status` 為 `conflict` | **真紅燈（整合守門）**：紅燈原因為入口不存在；轉綠後驗證點名走既有衝突處理 | integration |
| 登入時貼上接龍點名後雲端名單依比對結果更新 | E2E 登入時點名寫入雲端 | 測試帳號、雲端三位；點名並確認、等 `synced`、重新整理 → 名單等於確認前預覽的結果；`matchmaker:roster:v1` 未改變；文案取自 `messages/zh-TW.json` | **E2E 驗收（合併前 gate）**：真實後端的逐筆 PUT 與版本 | e2e |

### Requirement: 接龍點名依語系呈現

新增 `nextjs-pickball/components/matchmaker/RollCallDialog.en.test.tsx`（1 個 it）與 `nextjs-pickball/tests/e2e/i18n/roll-call.spec.ts`（1 個 test）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系下點名對話框與預覽為英文 | 英文語系的點名對話框 | `setTestLocale("en")`；英文名單與接龍（含一行未採用、一個新名字）→ 觸發鈕、標題、`preview`、四個區塊標題、`newDefaults`（性別渲染為 `Other`）、`reasonUnnumbered` 皆為 `en.json` 的值；除使用者名字外不含 `\p{Script=Han}` | **真紅燈**：元件不存在 | unit |
| 英文語系的接龍點名對話框、預覽與結果為英文 | E2E 英文語系點名 | `/en/matchmaker/players`、訪客、英文名單；點名並確認 → 對話框文字取自 `en.json`、不含中日韓字元；確認後卡片更新 | **E2E 驗收（合併前 gate）**：`players` namespace 在 client 端實際載入 | e2e |

## 指令驗收（記入 tasks 紀錄）

| 檢查 | 指令（皆先 `cd C:/Users/user/Desktop/project/hono-nextjs-pickball`） | 期望 |
|---|---|---|
| 不改既有測試檔 | `git diff main --name-status --diff-filter=M -- '*.test.ts' '*.test.tsx' '*.spec.ts'` | 無輸出 |
| 範圍 | `git diff main --stat -- hono-pickball packages nextjs-pickball/i18n nextjs-pickball/hooks nextjs-pickball/lib/matchmaker/roster.ts nextjs-pickball/playwright.config.ts openspec/specs pnpm-lock.yaml package.json nextjs-pickball/package.json` | 無輸出 |
| 新文案兩語系同 key | `pnpm --filter ./nextjs-pickball test --run messages/` | 全綠 |
| 寫死漢字 | `pnpm --filter ./nextjs-pickball test --run i18n/hardcodedHan.test.ts i18n/hardcoded-han-final.test.ts i18n/hardcoded-han-matchmaker-data.test.ts` | 全綠（允許清單零修改） |
| 新增 key 數 | `node -e` 讀兩檔 `players.rollCall` 的 key | 兩檔皆恰 30 個、集合相同 |
| 不新增相依 | `git diff main -- '**/package.json' pnpm-lock.yaml` | 無輸出 |
| E2E 載入 | `pnpm --filter ./nextjs-pickball exec playwright test --list` | 1.1 實測總數 **+7**、檔數 **+3**；`specs/roll-call.spec.ts` 出現在五個瀏覽器 project，`user-data/roll-call-sync.spec.ts` 出現在 `user-data`，`i18n/roll-call.spec.ts` 出現在 `i18n` |
| E2E 不含寫死字面量 | 逐行檢視三個新 spec（Stage 1 審查同步確認） | 除 `test(...)` 名稱、註解與接龍樣本的名字外，字串字面量不含介面文案；文案皆取自 `zh`／`en` 或 `createTranslator` |
| delta 驗收錨點 | delta 中每個 it／test 名稱以 `git grep -cF "<名稱>"` 在對應測試檔各恰 1 次 | 全部恰 1 次（38 個：新增 it 35、新增 E2E test 3） |
| 型別 | `pnpm -r exec tsc --noEmit` | exit 0 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文 it／test 名稱為準）
