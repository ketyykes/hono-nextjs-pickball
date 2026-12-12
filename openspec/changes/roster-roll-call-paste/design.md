# Design: roster-roll-call-paste

## Context

propose 撰寫時 `main` HEAD 為 `8b244fc95753e752a86bb7317e9a02beddf894bb`（「docs: runbook 記錄 P5 propose、模擬結果與定案規則」）。以下行號皆以此為準；本 change 在 P0、P2～P5 合併封存後才 apply，apply 1.2 以分支起點重新核對。

| # | 現況 | 位置 |
|---|---|---|
| 1 | `addPlayer` 目前固定 `restCount: 0`；**P5 合併後**改為 `restCountOnJoin(roster, id, 0)`（新增前名單中出場中者的最小值，無則 0） | `nextjs-pickball/lib/matchmaker/roster.ts:86-99`；P5 `specs/player-roster/spec.md`「新增參賽者時休息次數取出場中參賽者的最小值」 |
| 2 | P5 的 `restCountOnJoin(players, selfId, own)`：基準＝排除 `selfId` 與暫停者後的 `restCount` 最小值；基準為 `null` 時回 `own`，否則 `max(own, 基準)` | P5 `specs/round-lifecycle/spec.md`（第 9～10 行）；模組 `packages/pickball-core/src/matchmaker/rest-baseline.ts`（P5 新增） |
| 3 | `updatePlayer` 是覆寫語意，可一次寫入 `isActive` 與 `restCount` | `lib/matchmaker/roster.ts:109`（`UpdatePlayerPatch`） |
| 4 | 本機名單 store 以 reducer 處理 `ADD_PLAYER`／`UPDATE_PLAYER`，寫回 LocalStorage 的 effect 在每次 render 後執行一次 | `hooks/useRosterStore.ts:63-80`、`:149` |
| 5 | 雲端名單 store：`addPlayer`、`updatePlayer` 皆同步讀寫 `playersRef` 後以**每筆一個** latest-wins 佇列送 `PUT`；store 未就緒（載入、衝突重載、重置中、401）時直接返回 | `hooks/useRemoteRosterStore.ts:324-346` |
| 6 | 參賽者頁 header 按鈕列為「新增參賽者」「重置名單」；`isContentBlocked` 時整頁只顯示同步提示 | `app/[locale]/matchmaker/players/page.tsx:60`、`:88-89` |
| 7 | 名單 CSV 匯入在資料頁，**不經名單 store**：本機直接讀寫 LocalStorage 後 `location.reload()`，雲端走 `POST /players/import` | `components/matchmaker/RosterCsvImportSection.tsx` |
| 8 | 既有姓名比對規則：`trim` 後字串完全相同才算同一人，大小寫、全形半形、中間空白不同即不同人 | `lib/sync/local-import.ts:188`（`previewAppendPlayers`）；主 spec `data-transfer`「本機備份附加到雲端」的說明 ① |
| 9 | CSV 匯入「同名視為不同人」；`PlayerSchema.name` 為 `trim().min(1)`，沒有長度上限 | 主 spec `data-transfer`；`packages/pickball-core/src/matchmaker/types.ts:12` |
| 10 | 新增表單預設性別 `male`、強度空白（必填）；快速帶入 `新手 1`、`初中階 3`、`半職業 5` | `components/matchmaker/PlayerForm.tsx:64-68`、`:113-117` |
| 11 | `MAX_PLAYERS_PER_IMPORT = 500` | `packages/pickball-core/src/api/players.ts:16` |
| 12 | 「批次寫入端點」恰為三個 import 端點；單筆 `PUT` 不屬此類、沒有 body 上限 | 主 spec `user-data-sync`「批次寫入端點的筆數與 body 上限」；`hono-pickball/CLAUDE.md` |
| 13 | 前端多筆資料一律樂觀更新、每筆一個佇列送 PUT；任一 409 → 停止所有佇列、整份重新 GET、回報 `conflict` | 主 spec `user-data-sync`「多筆使用者資料的逐筆版本化契約」 |
| 14 | 寫死漢字守門只掃字串常值、樣板字串與 JSX 文字（含以跳脫序列寫的漢字）；允許清單已凍結為最終狀態 | `i18n/hardcodedHan.test.ts:31-70`、`i18n/hardcoded-han-final.test.ts` |
| 15 | `players` 已登記在 `CLIENT_NAMESPACES.matchmaker` | `i18n/client-namespaces.ts` |
| 16 | `components/ui/` 有 `textarea`、`dialog`、`badge`、`label`，沒有 checkbox／switch | `components/ui/` |
| 17 | 暫停出場不影響目前回合：候選池以 `isActive` 過濾、換人只檢查換入者 `isActive`；回合內已排定的人照常比賽與送出比分 | `packages/pickball-core/src/matchmaker/candidates.ts:50`、`round.ts:1235`；主 spec `round-lifecycle`「臨時換人」 |
| 18 | `--list` 基線 1144 tests in 53 files（runbook 起點）；P0、P2～P5 會再增加，apply 1.1 實測 | `session-ops-runbook-p1-p7.md` |

**前置條件**：P0 `windows-test-compat`、P5 `session-rest-baseline` 已合併並封存（runbook 依序 apply）。

## Goals

- 主持人貼上 LINE 接龍文字，一次完成「誰到了、誰沒來、誰是新面孔」的名單更新。
- 先預覽、可調整、確認才寫入；取消完全不變。
- 解析規則明確、可逐條對應測試，不靠猜；無法判斷的情況交給使用者，不自動合併或刪人。
- 休息次數的起算與 P5 一致，且結果不依名字順序。

## Non-Goals

- 不自動建立 `+1` 的同行者（沒有名字，只提示人數）。
- 不做模糊比對的自動合併、不做改名或合併參賽者。
- 不新增後端端點、不改核心套件、不改名單 store 與 `roster.ts`。
- 不保存接龍文字或點名紀錄；不處理「球聚中途陸續有人到」的多次點名以外的流程（多次點名就是多貼幾次）。
- 不支援 `1:`、`1-` 這兩種編號（與時間、日期無法區分）。

## Decisions

### Decision D1：歸屬 `player-roster`，入口放參賽者頁

**Choice**：

- delta 只動 `player-roster`，全部為 ADDED。
- 入口是參賽者頁 header 的「貼上接龍點名」按鈕（「新增參賽者」與「重置名單」之間），開啟對話框 `RollCallDialog`。
- 頁面把確認後的變更交給既有的 `useRosterStore()` 回傳的 `updatePlayer`、`addPlayer`。

**Rationale**：

- 點名改的是「出場狀態」與「名單成員」，兩者都是 `player-roster` 的 Requirement（「出場狀態切換」「參賽者的新增、編輯與刪除」）；`data-transfer` 管的是檔案層級的匯入匯出與整份原子性。
- 參賽者頁已掛名單 store：本機與雲端行為（樂觀更新、逐筆佇列、同步提示）直接沿用，不必像資料頁的 CSV 匯入那樣另寫一條讀寫路徑再 `location.reload()`（Context #7）。
- 點名的結果要馬上在卡片上看到，參賽者頁正好就是那張清單；空名單時 header 按鈕仍在，可以直接用點名建立第一份名單。
- 雲端載入中、失敗或資料等待中時參賽者頁本來就以同步提示取代內容（Context #6），入口自然不出現，不需另寫停用邏輯。
- header 按鈕容器目前為 `flex gap-2`（`page.tsx:87`），多一個按鈕後改為 `flex flex-wrap gap-2`，手機寬度下可換行。

**Alternatives considered**：

- 放資料工具頁：與 CSV 匯入並列看似一致，但點名不是匯入檔案，且那裡沒有名單 store，要自行處理雲端讀寫與重新載入；主持人在現場也不會想切到「資料」分頁。
- 放對戰頁：會與回合操作擠在一起；點名是出席管理，不是回合操作。

### Decision D2：解析規則表（純結構規則，不比對中文關鍵字）

`parseRollCall(text)` 的規則如下。每條規則至少對應 D3 的一則樣本。

**前處理**

| # | 規則 |
|---|---|
| P1 | 以 `\r\n`、`\r`、`\n` 分行；行號從 1 起算，空行也佔行號 |
| P2 | 每行以 `String.prototype.trim()` 去頭尾空白（含全形空白 U+3000）；空行略過，不出現在任何結果 |

**編號**（對 trim 後的行首比對；「數字」為半形 `0-9` 或全形 `０-９`）

| # | 規則 |
|---|---|
| M1 | keycap：一或多個「數字＋可選 U+FE0F＋U+20E3」（`1️⃣`、`1️⃣2️⃣`），或 `🔟` |
| M2 | 圈號 `①`～`⑳`（U+2460～U+2473） |
| M3 | 括號包住的數字：`(` 或 `（` ＋數字＋`)` 或 `）`，內側可有空白 |
| M4 | 數字後接 `.`、`．`、`。`、`、`、`)`、`）`（之間可有空白） |
| M5 | 數字後接空白 |
| M6 | 整行只有數字 |
| — | 數字後接 `/`、`:`、`-`、漢字或其他字元**不是編號**：避開 `12/14`、`19:00`、`2026年`、`150元` |
| 模式 | 任一行有編號 → **編號模式**：只取編號行，沒有編號的行列為未採用（`rollCall.reasonUnnumbered`）。否則 → **逐行模式**：每個非空行都是候選 |

**姓名抽取**（對編號之後的文字，或逐行模式的整行，依序套用）

| # | 規則 |
|---|---|
| N1 | 去掉開頭的項目符號 `-`、`*`、`•`、`・`、`‧`、`·` 與其後空白 |
| N2 | `+` 或 `＋` 後接數字（可隔空白）：數字加進同行者數並移除；其餘單獨的 `+`／`＋` 一併移除，不計數 |
| N3 | 括號附註：`(`／`（` 到 `)`／`）`、`[`／`【` 到 `]`／`】`（半形全形可混用）連同內容移除；未閉合的左括號起到行尾移除 |
| N4 | 提及：`@`／`＠` 後接的非空白字串移除；移除後姓名為空且恰有一個提及時，改以該提及（去掉 `@`）為姓名 |
| N5 | 表情符號：移除 `\p{Extended_Pictographic}`、U+FE0F、U+200D、U+20E3、膚色修飾 U+1F3FB～U+1F3FF |
| N6 | 連續空白合併為一個半形空白並 trim |
| N7 | 截斷：若姓名含空白，且第一個空白前的片段含漢字（`\p{Script=Han}`）並至少 2 個字，姓名只取該片段（`王小明 晚到` → `王小明`；`王 小明` 不截；`Amy Chen` 不截） |

**不是名字**

| # | 規則 | 結果 |
|---|---|---|
| X1 | 姓名為空 | 編號模式記為**空號**（同行者仍計入合計）；逐行模式列為未採用 |
| X2 | 含數字（半形或全形） | 未採用 |
| X3 | 含 `:` 或 `：` | 未採用 |
| X4 | 含 `，`、`。`、`！`、`？`、`；`、`,`、`!`、`?`、`;` | 未採用 |
| X5 | 以 `#` 或 `＃` 開頭 | 未採用 |
| X6 | 不含任何文字字元（`\p{L}`） | 未採用 |
| X7 | 超過 20 個字（以 code point 計，常數 `MAX_ROLL_CALL_NAME_LENGTH`） | 未採用 |

X1（逐行模式）～X7 的原因皆為 `rollCall.reasonNotName`（參數 `max: 20`）。

**去重與上限**

| # | 規則 |
|---|---|
| U1 | 姓名完全相同者只保留第一次；之後的列入「重複」（姓名與行號），其同行者數加到第一次那筆（同行者只是提示，寧可多算也不漏掉「後來改成 +1」的情況） |
| U2 | 去重後超過 `MAX_PLAYERS_PER_IMPORT`（500）個 → 失敗 `{ key: "rollCall.tooManyNames", params: { max: 500 } }`；恰 500 照常 |

**為什麼不比對中文關鍵字**：

- 若要辨識「接龍」「日期」「地點」「費用」「例：」等字，關鍵字只能放在三個地方，三者都不行：
  1. `lib/` 的字串常值：寫死漢字守門會擋（Context #14），而允許清單已凍結、不得新增。
  2. 正規表示式常值：守門只掃字串、樣板與 JSX 文字，regex 常值技術上掃不到。但這是**繞過守門**，違反守門的本意，不採用。
  3. 翻譯檔：解析規則不能隨介面語系改變；lib 也不得以值匯入翻譯檔。
- 改用結構規則反而更穩：接龍的標題、日期、時間、地點、費用、例句幾乎都**沒有編號**（編號模式下直接略過），或帶有數字、冒號、句讀（X2～X4）。`#接龍` 以 `#` 開頭（X5）。
- 同一套規則對英文接龍同樣有效（樣本 S9）。
- 本模組（`roll-call.ts`）的字串常值與 regex 一律不含漢字；全形標點（`：`、`、`、`（`、`．`、`。`）與圈號屬 Common script，不是漢字，守門不會命中。漢字判定只用 `\p{Script=Han}` 屬性跳脫。

**Alternatives considered**：

- 中文關鍵字清單放新的詞彙模組（比照 `csv-vocabulary.zh-TW.ts`）：需要新增允許清單項目，違反「只減不增」。
- 只認編號行、不支援逐行模式：純名單（備忘錄複製的一人一行）就完全不能用。逐行模式的代價是「沒有編號的標題行會被當成新名字」（樣本 S5 的 `週六打球名單`）；預覽會列出它、使用者取消勾選即可。
- N7 一律以第一個空白截斷：英文姓名（`Amy Chen`）會被截掉；一律不截：`王小明 晚到` 變成新名字。依「是否含漢字、片段是否至少 2 字」區分，覆蓋常見寫法。已知代價：複姓加空白（`歐陽 娜娜` → `歐陽`）、單字暱稱加附註（`阿 晚到` 不截）——預覽都看得到。

### Decision D3：接龍樣本案例表（自擬樣本）

以下 11 則皆為 propose 時依 LINE 接龍常見型態**自行撰寫的樣本**，不是真實群組內容。`↵` 為換行。這張表就是 `lib/matchmaker/roll-call.test.ts` 的 RED 來源，一則一個 it。

| # | 樣本 | 預期結果 | 涵蓋規則 |
|---|---|---|---|
| S1 | `#接龍 週六匹克球`↵`12/14（六）19:00-21:00`↵`地點：大安運動中心`↵`例：王小明`↵（空行）↵`1. 王小明`↵`2. 李大華`↵`3. Amy`↵`4.`↵`5. ` | 編號模式；姓名 `王小明`（第 6 行）、`李大華`（7）、`Amy`（8）；空號 2；第 1～4 行未採用（`reasonUnnumbered`）；同行者 0 | P1、P2、M4、M6、模式、X1 |
| S2 | `1、陳一`↵`2)林二`↵`(3) 張三`↵`（４）黃四`↵`５．吳五`↵`6 劉六`↵`7️⃣蔡七`↵`⑧ 楊八`↵`9.許九`↵`🔟 鄭十`↵`11。孫大` | 十一個姓名依序取出；未採用 0；空號 0 | M1～M5 |
| S3 | `1. 王小明+1`↵`2. 李大華 ＋2`↵`3. Amy(晚到)`↵`4. 陳一（19:30到）`↵`5. 林二 @小林`↵`6. 張三🎾🔥`↵`7. @Bob`↵`8. 黃四 晚到`↵`9. +1` | 姓名 `王小明`(1)、`李大華`(2)、`Amy`、`陳一`、`林二`、`張三`、`Bob`、`黃四`；第 9 行空號；同行者合計 4 | N2～N5、N7、X1 |
| S4 | `1. Amy Chen`↵`2. bob`↵`3. Carol Lee (late)`↵`4. 王 小明`↵`5. 歐陽 娜娜` | `Amy Chen`、`bob`、`Carol Lee`、`王 小明`、`歐陽` | N3、N6、N7 的邊界 |
| S5 | `週六打球名單`↵`王小明`↵`李大華`↵（空行）↵`- Amy`↵`費用：150`↵`@Bob` | 逐行模式；姓名 `週六打球名單`、`王小明`、`李大華`、`Amy`、`Bob`；第 6 行未採用（`reasonNotName`） | 模式、N1、N4、X2／X3 |
| S6 | `1. 王小明`↵`2. 李大華`↵`3. 王小明`↵`4. 王小明 +1` | 姓名 `王小明`（第 1 行，同行者 1）、`李大華`；重複：第 3、4 行 `王小明`；同行者合計 1 | U1 |
| S7 | `1. 王小明`↵`2. 19:00 前到場`↵`3. 請準時！`↵`4. 🎾🎾`↵`5. 這是一段很長很長很長很長很長很長的說明文字`↵`6. #補位`↵`7. ~~~` | 姓名只有 `王小明`；第 2、3、5、6、7 行未採用（`reasonNotName`，`max` 20）；第 4 行空號 | X1～X7 |
| S8 | `1.　王小明　`（全形空白）↵`2. 李大華  `↵（空行），以 `\r\n` 分行 | `王小明`（1）、`李大華`（2）；未採用 0 | P1、P2 |
| S9 | `Saturday pickleball sign-up`↵`Time: 7-9 pm`↵`1. Amy`↵`2. Bob +1`↵`3.` | `Amy`、`Bob`(1)；空號 1；第 1、2 行未採用（`reasonUnnumbered`） | 英文接龍 |
| S10 | 程式產生 500／501 個互不相同、不含數字的姓名（例如以字母組合 `Aa`、`Ab`…），組成編號接龍 | 500：成功、500 個姓名；501：失敗 `rollCall.tooManyNames`（`max` 500） | U2 |
| S11 | `""`；`"   ↵↵"`；`#接龍`↵`地點：大安` | 三者皆成功、沒有姓名；第三則的兩行未採用（`reasonNotName`） | 空輸入、X3、X5 |

另有一個 it 守住「解析結果用到的翻譯 key 在兩個翻譯檔的 `players` namespace 皆存在」（比照 `lib/matchmaker/section-nav.keys.test.ts`）。

### Decision D4：姓名比對與「需要確認」

**Choice**：

- **正規化沿用既有規則**：解析出的姓名已 trim（P2、N6），與名單 `name`（`PlayerSchema` 已 trim）以 `===` 比對。大小寫、全形半形、中間空白不同即不同人，與 `previewAppendPlayers`（Context #8）一致；不另創一套比對規則。
- **分類**（`previewRollCall(roster, parsed)`）：
  - **到場**：恰有一位名單成員與姓名完全相同。原為暫停者標記 `restoring: true`。依接龍順序排列，帶同行者數。
  - **未到**：出場中、沒有任何姓名完全相同、也不在「需要確認」的名單成員，依名單順序排列。已暫停且未列在接龍上者不列入任何一類（本來就不出場，點名不改他）。
  - **新名字**：沒有任何名單成員完全相同的姓名，依接龍順序排列。預設勾選；若有「寫法相近」的名單成員（與任一名單成員寬鬆鍵相同，含已完全相符者；apply 修正，見偏離紀錄）則預設**不**勾選，並帶 `similarTo`（第一位相近者的名字）。
  - **需要確認**：
    - `sameName`：姓名與兩位以上名單成員完全相同（CSV 匯入允許同名，Context #9）。這些成員不列為到場或未到，狀態不變。
    - `similar`：某個新名字與某位名單成員的「寬鬆鍵」相同，且該成員沒有被任何姓名完全相符。寬鬆鍵＝`name.normalize("NFKC").toLowerCase()` 再移除所有空白。這位成員不列為未到，狀態不變。
  - 需要確認依接龍順序排列。
- **比對夾具**（`roll-call.preview.test.ts` 與 `RollCallDialog.test.tsx` 共用的資料形狀，各檔自建）：

  | id | 姓名 | 狀態 | `restCount` |
  |---|---|---|---|
  | p1 | 王小明 | 出場中 | 4 |
  | p2 | 李大華 | 暫停 | 1 |
  | p3 | Amy | 出場中 | 6 |
  | p4 | 陳一 | 出場中 | 2 |
  | p5 | 林二 | 暫停 | 0 |
  | p6 | 張三 | 出場中 | 5 |
  | p7 | 張三 | 暫停 | 3 |
  | p8 | Bob | 出場中 | 3 |

  接龍 `1. 王小明`↵`2. 李大華 +1`↵`3. 張三`↵`4. bob`↵`5. 新人甲`↵`6. Amy` → 到場 p1、p2（恢復、同行者 1）、p3；未到 p4；新名字 `bob`（相近 `Bob`、不勾選）、`新人甲`（勾選）；需要確認 `sameName 張三 ×2`、`similar Bob ← bob`。

**Rationale**：

- 點名寧可少判也不要錯判：同名多人時不論判誰到場都可能錯，錯的那位還會被當成「未到」設為暫停。
- 寫法相近（`Amy`／`amy`、`ＡＭＹ`、`王小明`／`王 小明`）時，若照字面當成新名字並把原本那位設為暫停，就會一次產生「重複的人＋被誤停的人」兩個錯誤。改為「新名字預設不勾選＋原本那位狀態不變」，最壞情況只是什麼都沒做，主持人看到提示自行處理。
- 寬鬆鍵只用來**避免自動動作**，不用來判定同一人，所以不違反「比對規則與既有一致」。

**Alternatives considered**：

- 寬鬆鍵直接視為同一人：等於另創一套比對規則，與附加匯入、CSV 匯入的判定不一致。
- 相近的新名字預設勾選：最常見的情況（大小寫不同）會直接造成重複參賽者。

### Decision D5：`+N` 只提示，不建立參賽者

**Choice**：`+N` 記入該姓名的同行者數與全份合計；空號上的 `+N`（如 `9. +1`）只計入合計。預覽以一句話提示「另有 N 位未具名的同行者，不會自動新增；需要時請另外新增參賽者」，並在到場與新名字的名字後標 `（+N）`。

**Rationale**：同行者沒有名字，若自動建立「王小明的朋友 1」這類參賽者，之後要改名、可能重複建立、評分也無意義。主持人通常在現場問到名字後用「新增參賽者」補上。

**Alternatives considered**：自動建立「未命名 N」參賽者：產生無法辨識的名單成員，還會進入分配與歷史。

### Decision D6：寫入的變更、預設值與 P5 起算基準

**Choice**：

- `rollCallChanges(roster, preview, { pauseAbsent, addNames })` 回傳 `{ updates, additions }`：
  - `updates` 依名單順序：到場且 `restoring` 者 `{ isActive: true, restCount }`；`pauseAbsent` 為真時未到者 `{ isActive: false }`（不帶 `restCount`，即不變）。
  - `additions` 依接龍順序：`addNames` 內的新名字 `{ name, gender: "other", rating: 3 }`，不帶顏色。
- **休息次數基準**（與 P5 的關係）：
  - 一次點名視為**同時發生**。恢復出場者的 `restCount` 為 `restCountOnJoin(stable, id, 本人值)`，`stable`＝點名前出場中、且點名後仍出場的參賽者（到場的出場中者、需要確認而狀態不變的出場中者；`pauseAbsent` 為假時再加上未到者）。`stable` 不含本人，所以結果是 `max(本人, stable 的最小值)`，`stable` 為空時保留本人的值。
  - 新名字由頁面在**套用完所有 `updates` 之後**依序呼叫 `addPlayer`。P5 的 `addPlayer` 取當下出場中者的最小值，而新增者拿到的正是那個最小值，所以多位新名字彼此不影響。
  - 因此結果**不依接龍中的名字順序**（以 `rollCallChanges` 的輸出相等驗證）。
- **與逐一套用 P5 的差異**（寫明以免誤以為不一致）：若改成逐一按「恢復出場」「設為暫停」，結果會依按的順序而不同。以 D3 之外的例子 A(出場 4)、B(出場 6)、C(出場 2，未到)、D(暫停 1，到場) 為例：先恢復 D 再暫停 C → D 取 min(A,B,C)=2；先暫停 C 再恢復 D → D 取 4。本 change 定義為後者（以點名後的在場者為準），因為 C 已經不在場，不該拉低 D 的起點。另一個差異是 `stable` 為空時：逐一恢復 D(1)、E(5) 會讓後恢復者取到先恢復者的值；本 change 讓兩人都保留本人的值。
- **預設值**（Open Question Q2，待 coordinator 裁決）：性別 `other`（「其他」，不替人選男女）、強度 `3`（快速帶入的「初中階 3.00」，三個級距的中間值）、顏色由 `addPlayer` 自動配色（同一次多人新增各取不同漸層，與 CSV 匯入相同）。常數 `ROLL_CALL_DEFAULT_GENDER`、`ROLL_CALL_DEFAULT_RATING` 放在 `roll-call.ts`；預覽的預設值說明以參數帶入這兩個常數，改值時文案自動一致。
- 預覽讓主持人知道是預設值：新名字區固定顯示「新增時使用預設值：性別「其他」、強度 3.00、顏色自動配色。之後可在參賽者卡片按「編輯」修改。」

**Rationale**：

- 用 `updatePlayer` 寫入明確的 `restCount`，而不是呼叫 `togglePlayerActive`，才能讓整批以同一個基準計算，避免順序依賴。
- 新名字沿用 `addPlayer`：顏色與 P5 基準都已在那裡定義，不重寫。
- `rating: 3`：新手 1 會讓新人在分組時被當成最弱，半職業 5 則反之；3 是三個快速帶入級距的中位數，評分會隨比賽自動調整。

**Alternatives considered**：

- 新名字也以 `stable` 的最小值寫入：與 P5「新增取出場中者最小值」不同，還得繞過 `addPlayer` 自組 `Player`。
- 預設性別 `male`（表單預設）：替不認識的人選性別，混雙分組會出錯；`other` 不影響組成判定以外的任何事。
- 新名字強制填完性別與強度才可確認：點名就是要快，逐一填等於回到手動新增。

### Decision D7：寫入路徑——本機一次寫入；雲端沿用逐筆 PUT，不新增端點

**Choice**：

- 頁面的 `onApply(changes)` 在同一個點擊 handler 內依序呼叫 `updatePlayer(id, patch)`（每筆 `updates`）與 `addPlayer(input)`（每筆 `additions`）。名單 store 與 `roster.ts` 不改。
- **本機**：React 把同一個 handler 內的 dispatch 合併為一次 render，LocalStorage 寫回 effect 只執行一次（Context #4）。不會留下半套。
- **雲端**：每筆變更由既有佇列送出 `PUT /api/matchmaker/players/:id`（帶該筆目前的 version；新名字 `version: 0`）。不使用 `POST /players/import`。

**三個方案比較**：

| 方案 | 原子性 | 需要的改動 | 中途失敗 | 重試 |
|---|---|---|---|---|
| A. 新端點 `POST /api/matchmaker/players/roll-call`（單一 batch＋整批版本守衛） | 全有全無 | 核心 schema、後端路由與 repository、預期帳號守衛樣本（P5 後 17→18）、`user-data-sync` 批次上限條目、名單 store 新的整批方法（連帶改 `UseRosterStoreResult` 與既有測試替身）；部署須先後端 | 任一筆版本不符 → 409 整份不寫 → 重新載入、重新預覽 | 重按即可 |
| **B. 既有逐筆 PUT（採用）** | 逐筆 | 無後端、無 store 改動 | 部分生效；每筆各自完整（出場狀態與休息次數同一筆寫入） | 重貼同一段文字只補未生效者 |
| C. 新名字走 `POST /players/import`、狀態走逐筆 PUT | 新增部分原子、狀態逐筆 | store 要新增整批附加的接線（改介面與既有測試替身） | 兩段之間失敗也留下半套 | 同 B |

**失敗時的畫面與可重試性（方案 B）**：

- 畫面在確認當下就呈現點名後的名單（樂觀更新）。
- 網路錯誤或 5xx：該筆自動重試（1、2、4、8 秒，之後每 8 秒），同步提示為「重試中」；重試成功後回到已同步。
- 409（另一台裝置剛改過某人）：既有規則停止全部佇列、重新載入整份名單、提示衝突。部分變更可能沒有送出；畫面顯示的是雲端實際狀態。
- 其他 4xx：提示「雲端拒絕儲存，請重新整理頁面」。
- 401：沿用既有 session 重新確認。
- **可安全重試**：點名是宣告式的（「這些人到、其他人停」）。重貼同一段文字時，已生效的人不再產生變更，已建立的新名字會比對為到場、不會再新增；只有沒生效的部分會再送一次（`roll-call.preview.test.ts`「套用變更後以同一段文字再點名沒有任何變更」驗證收斂）。
- store 未就緒時（衝突重載、重置進行中）`updatePlayer`／`addPlayer` 直接返回（Context #5）。同一個同步 handler 內就緒狀態不會改變，所以要嘛全部套用、要嘛全部沒套用，不會半套；全部沒套用時畫面不變，使用者重按即可（Risks）。

**筆數與 body 上限**：

- 方案 B 不經批次寫入端點，不受 `PLAYER_IMPORT_BODY_LIMIT_BYTES` 約束；每個 PUT 只有一位參賽者，單筆端點沒有 body 上限，也遠小於 D1 單一字串上限 2,000,000 位元組（`user-data-sync`「批次寫入端點的筆數與 body 上限」）。
- 請求數＝變更筆數（恢復＋暫停＋勾選的新名字），由解析上限 `MAX_PLAYERS_PER_IMPORT`（500 個姓名，與批次匯入同一個常數）與名單規模約束。實際球聚為 8～40 人（`prd.md` 12.1）。

**Rationale**：

- 使用者傾向不新增端點。方案 B 已做到「失敗可見、可安全重試」，且與 `user-data-sync`「前端對多筆資料採樂觀更新、每筆一個佇列」的既有契約相同。
- CSV 匯入堅持整份原子，是因為 `prd.md` 9.3.2 要求「任一列失敗整份不匯入」，而且匯入沒有「重貼收斂」的性質（重送會重複新增）。點名沒有這兩個條件。
- 不碰後端就沒有部署順序風險，也不必改 P5 剛調整過的守衛樣本表。

**Alternatives considered**：見上表。若 coordinator 認為點名必須整份原子，改採方案 A（Open Question Q1），影響範圍如表所列。

### Decision D8：對話框與預覽畫面

**Choice**：`components/matchmaker/RollCallDialog.tsx`（client），props `{ players: Player[]; onApply: (changes: RollCallChanges) => void }`，自帶觸發按鈕（`variant="outline"`）。

- **輸入**：`Textarea`（`Label` 為「接龍文字」）、「預覽」（文字 trim 後為空時停用）、「取消」。
- **按「預覽」**：
  - 解析失敗（超過上限）：以 `role="alert"` 顯示 `tooManyNames`，停留在輸入。
  - 沒有任何姓名：以 `role="alert"` 顯示 `noNames`，停留在輸入。
  - 否則以當下的 `players` 計算預覽，進入預覽。
- **預覽**（區塊依序；某區沒有內容時不渲染該區）：
  1. 到場：`presentHeading`，清單，`restoring` 者後接 `Badge`「恢復出場」，有同行者者以 `nameWithCompanions` 顯示。
  2. 未到：`absentHeading`，清單，下方一個原生 `<input type="checkbox">`＋`Label`「將他們設為暫停出場」，預設勾選。
  3. 新名字：`newHeading`，每個名字一個 checkbox（預設值依 D4），相近者下方顯示 `similarHint`；區塊末尾顯示 `newDefaults`。
  4. 需要確認：`uncertainHeading`，每項以 `uncertainSameName` 或 `uncertainSimilar` 顯示。
  5. 說明列：同行者（`companions`，合計 > 0 時）、空號（`emptySlots`，> 0 時）、重複（`duplicatesHeading`＋名字清單）。
  6. 未採用的行：`<details>`，`<summary>` 為 `ignoredHeading`，每行以 `ignoredLine` 顯示行號、原文與原因。
  7. 沒有任何變更時顯示 `noChanges`（確認鈕停用與顯示此說明是分開判定，見偏離紀錄）。
  8. 按鈕：「確認點名」（沒有變更時停用）、「返回修改」（回到輸入且保留文字）、「取消」。
- **確認**：分類取**預覽當下**的結果；休息次數基準以確認當下的名單計算（apply 修正，見偏離紀錄）；與目前的勾選、開關呼叫 `rollCallChanges`，交給 `onApply`，關閉對話框並清空狀態。
- **取消、關閉（含 Esc 與遮罩）**：清空狀態、不呼叫 `onApply`。
- 每個區塊以 `section`＋`h3` 標示，`aria-labelledby` 以 `useId` 產生；清單項目 `break-words`，避免長名字在手機上溢出。對話框內容可捲動（`max-h` 搭配 `overflow-y-auto`），按鈕在手機寬度下仍可點。

**Rationale**：

- 「預覽當下的結果」而不是確認時重新比對：使用者確認的就是他看到的。預覽期間若另一台裝置改了名單，不存在的 id 會被 `updatePlayer` 略過（既有行為），不會誤傷別人。
- 開關只控制「未到者設為暫停」一件事，符合使用者「要能整體關閉」的要求；不做逐人勾選暫停，避免預覽過於複雜（要個別處理可以確認後在卡片上切換）。

**Alternatives considered**：

- 用 `AlertDialog`：它是確認框，不適合放長內容與表單元素；沿用參賽者頁已有的 `Dialog`。
- 新增 shadcn `checkbox`／`switch` 元件：會動到 `components/ui/` 並可能需要新相依（Radix checkbox），原生 checkbox 足夠。

### Decision D9：回合進行中的點名沿用既有暫停規則

**Choice**：不新增規則。被設為暫停者若正在本輪出賽，本輪不受影響（場次照常進行、可送出比分）；下一次「產生新一輪」時不進入候選池，也不能被換入（Context #17）。這與在卡片上按「設為暫停」完全相同；預覽不另加警告。

**Rationale**：runbook 要求沿用既有規則；點名只是批次版的出場狀態切換。

**Alternatives considered**：預覽標示「本輪正在出賽」：參賽者頁沒有回合資料，要另外讀回合 store，屬新規則，不在本 change。

### Decision D10：翻譯 key 與寫死漢字守門

**Choice**：

- `roll-call.ts` 只回傳 `MessageDescriptor`（`@/i18n/message-descriptor`），key 型別以 `import type zhTW from "@/messages/zh-TW.json"` 推導（`` `rollCall.${keyof (typeof zhTW)["players"]["rollCall"]}` ``），相對於 `useTranslations("players")`。不匯入 next-intl、不以值匯入翻譯檔（`nextjs-pickball/CLAUDE.md`「非 React 模組不碰 next-intl」）。
- 回傳 key 的只有三種：`rollCall.reasonUnnumbered`、`rollCall.reasonNotName`（`max`）、`rollCall.tooManyNames`（`max`）。其餘畫面文字由元件直接以 `useTranslations("players")` 取用。
- `ignoredLine` 的 `{reason}` 由元件先翻譯原因再帶入（清單式格式，比照 `matchmakerData.rosterCsv.rowError`）。
- 新 key 全放 `players.rollCall`（深度 3），`CLIENT_NAMESPACES` 不變。
- 寫死漢字：見 D2「為什麼不比對中文關鍵字」。元件與 lib 都不含漢字字面量；**不新增允許清單項目**。

### Decision D11：TDD 分層

真紅燈（寫完測試在 shell 看到失敗，原因須為「功能不存在」）：

| task | 測試 | 預期紅燈 |
|---|---|---|
| 2.1 | `lib/matchmaker/roll-call.test.ts`（12 it） | suite 因 `./roll-call` 模組解析失敗（0 個 it 執行）。tsc 有 TS2307 |
| 3.1 | `lib/matchmaker/roll-call.preview.test.ts`（13 it；apply 後為 16） | 13 failed（`previewRollCall`／`rollCallChanges` 不是函式）。tsc 有 TS2305 |
| 4.1 | `components/matchmaker/RollCallDialog.test.tsx`（5 it）、`RollCallDialog.en.test.tsx`（1 it） | 兩個 suite 因 `./RollCallDialog` 模組解析失敗。tsc 有 TS2307 與新翻譯 key 的 TS2339 |
| 5.1 | `app/[locale]/matchmaker/players/page.roll-call.test.tsx`（4 it） | 4 failed（找不到「貼上接龍點名」按鈕）。tsc exit 0 |

- 帶型別錯誤的 RED（2.1、3.1、4.1）MUST 與其 GREEN 在同一次派工內連續完成（主 repo 的 Stop hook 會擋 tsc 紅燈）。
- 5.1 的第 4 個 it（409 重新載入）在入口完成後走的是既有 store 行為：紅燈原因同為入口不存在；GREEN 後轉綠代表接線正確，照實標註「既有衝突處理的整合守門」。
- E2E（§6）在實作期間只撰寫、不執行。

## 使用者可見文案

新增 `players.rollCall` 底下 30 個 key（zh-TW 為 key 的唯一定義，en 同 key、ICU 參數名稱相同）：

| key | zh-TW | en |
|---|---|---|
| `trigger` | 貼上接龍點名 | Roll call from sign-up list |
| `title` | 貼上接龍點名 | Roll call from a sign-up list |
| `description` | 把 LINE 群組的接龍文字貼在下方，先預覽比對結果，按「確認點名」後才會更新名單。 | Paste the sign-up list from your group chat below. Review the matches first; the roster only changes when you select Confirm roll call. |
| `textLabel` | 接龍文字 | Sign-up list |
| `textPlaceholder` | 例如：\n1. 王小明\n2. 李大華 +1\n3. Amy（晚到） | For example:\n1. Alex\n2. Sam +1\n3. Jordan (late) |
| `preview` | 預覽 | Preview |
| `back` | 返回修改 | Edit text |
| `cancel` | 取消 | Cancel |
| `confirm` | 確認點名 | Confirm roll call |
| `noNames` | 找不到任何名字。請確認貼上的是接龍文字，每位一行。 | No names found. Check that you pasted a sign-up list with one person per line. |
| `tooManyNames` | 接龍中的名字超過 {max} 個，請分成幾段貼上。 | The list has more than {max} names. Paste it in smaller parts. |
| `presentHeading` | 到場，將設為出場（{count} 位） | Here, set to playing ({count}) |
| `restoreTag` | 恢復出場 | Bring back |
| `absentHeading` | 未列在接龍上的出場中參賽者（{count} 位） | Playing but not on the list ({count}) |
| `pauseAbsent` | 將他們設為暫停出場 | Set them to sitting out |
| `newHeading` | 名單上沒有的新名字，勾選的會新增（{count} 位） | New names not on the roster; checked ones are added ({count}) |
| `newDefaults` | 新增時使用預設值：性別「{gender, select, male {男} female {女} other {其他}}」、強度 {rating}、顏色自動配色。之後可在參賽者卡片按「編輯」修改。 | New players get default values: gender {gender, select, male {Male} female {Female} other {Other}}, rating {rating}, and an automatic color. You can change them later with Edit on the player card. |
| `similarHint` | 名單上有寫法相近的「{name}」，若是同一人請不要勾選 | Similar to “{name}” on the roster. Leave it unchecked if it's the same person. |
| `uncertainHeading` | 需要你確認，出場狀態不變（{count} 項） | Check these yourself; status unchanged ({count}) |
| `uncertainSameName` | 「{name}」：名單上有 {count} 位同名參賽者，無法判斷是哪一位，請在名單上逐一切換。 | “{name}”: {count} players on the roster share this name, so we can't tell which one. Switch them one by one on the roster. |
| `uncertainSimilar` | 名單上的「{name}」與接龍上的「{pasted}」寫法相近，出場狀態不變。 | “{name}” on the roster looks similar to “{pasted}” on the list, so their status stays the same. |
| `companions` | 接龍中另有 {count} 位未具名的同行者（例如「+1」），不會自動新增；需要時請另外新增參賽者。 | The list also has {count, plural, one {# unnamed plus-one} other {# unnamed plus-ones}} (like “+1”). They aren't added automatically; add them as players if needed. |
| `nameWithCompanions` | {name}（+{count}） | {name} (+{count}) |
| `duplicatesHeading` | 重複出現的名字只計一次 | Names listed more than once are counted once |
| `emptySlots` | 略過 {count} 個沒有填名字的空號。 | Skipped {count, plural, one {# empty slot} other {# empty slots}}. |
| `ignoredHeading` | 未採用的行（{count} 行） | Lines not used ({count}) |
| `ignoredLine` | 第 {line} 行「{text}」：{reason} | Line {line} “{text}”: {reason} |
| `reasonUnnumbered` | 沒有編號，視為標題或說明 | No number, so treated as a heading or note |
| `reasonNotName` | 不像姓名（含數字、冒號、標點，或超過 {max} 個字） | Doesn't look like a name (has digits, a colon, or punctuation, or is over {max} characters) |
| `noChanges` | 名單已與接龍一致，沒有需要變更的項目。 | The roster already matches the list. Nothing to change. |

- `textPlaceholder` 的 `\n` 為 JSON 字串中的換行跳脫。
- `newDefaults` 的 `gender` 傳列舉值、`rating` 傳 `ROLL_CALL_DEFAULT_RATING.toFixed(2)`；不把已翻譯的字串當參數。
- 不新增 namespace，`CLIENT_NAMESPACES` 不變；不新增寫死漢字允許清單項目。
- 元件與 E2E 文案一律取自翻譯檔；單元測試以翻譯替身取文案（英文用 `setTestLocale("en")`）。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」（術語表既有的「暫停出場＝sitting out」「強度分數＝rating」「名單＝roster」「參賽者＝player」沿用；「恢復出場＝Bring back」沿用卡片既有按鈕）：

| 中文 | English | 備註 |
|---|---|---|
| 接龍 | sign-up list | LINE 群組報名的接龍文字；按鈕為 Roll call from sign-up list |
| 點名 | roll call | 動作名稱；確認鈕為 Confirm roll call |
| 空號 | empty slot | 接龍中編號後沒有名字的格子 |
| 未具名的同行者（+1） | unnamed plus-one | 複數 plus-ones |

## 既有測試檔變動清單

**無**。本 change 不修改任何既有測試檔。以下為已查證「預期不改即綠」的檔案，轉紅時停下回報：

- `messages/messages.test.ts`：兩檔同時新增同一組 key、ICU 參數名稱相同。
- `i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-final.test.ts`、`i18n/hardcoded-han-matchmaker-data.test.ts`：新檔不含漢字字面量，允許清單不動。
- `i18n/client-namespaces.test.ts`：`CLIENT_NAMESPACES` 不變。
- `components/matchmaker/PlayerRoster.zh.test.tsx`、`PlayerList.en.test.tsx`、`PlayerCard.en.test.tsx`、`PlayerForm*.test.tsx`：這些元件不改。
- `hooks/useRosterStore*.test.tsx`、`hooks/useRemoteRosterStore*.test.tsx`、`lib/matchmaker/roster*.test.ts`：store 與 `roster.ts` 不改。
- `components/matchmaker/RemoteStatsContent.test.tsx` 的 `mockRoster`：`UseRosterStoreResult` 介面不變，型別照舊成立。
- `hooks/hooksInventory.test.ts`：不新增 hook。
- E2E：
  - `tests/e2e/specs/player-roster.spec.ts`、`tests/e2e/user-data/roster-sync.spec.ts`：以 `getByRole("button", { name })` 定位的名稱（「新增參賽者」「重置名單」「取消」「編輯」「刪除」等）都不是新按鈕名稱的子字串，新按鈕不會被誤選；「取消」只在對話框開啟時出現。
  - `tests/e2e/i18n/dialog-close.spec.ts`：以 `exact: true` 定位「Add player」。
  - `tests/e2e/i18n/no-cjk.spec.ts`、`tests/e2e/i18n/namespaces.spec.ts`：新按鈕英文文字取自 `en.json`，`players` 已在範圍內。
  - `tests/e2e/i18n/locale-switcher.spec.ts:240,249`：只切語系、不點名，名單儲存值不變。

新增檔（apply 1.2 確認皆不存在）：`lib/matchmaker/roll-call.ts`、`lib/matchmaker/roll-call.test.ts`、`lib/matchmaker/roll-call.preview.test.ts`、`components/matchmaker/RollCallDialog.tsx`、`components/matchmaker/RollCallDialog.test.tsx`、`components/matchmaker/RollCallDialog.en.test.tsx`、`app/[locale]/matchmaker/players/page.roll-call.test.tsx`、`tests/e2e/specs/roll-call.spec.ts`、`tests/e2e/user-data/roll-call-sync.spec.ts`、`tests/e2e/i18n/roll-call.spec.ts`。

## 預估

以 apply 1.1 實測值為底數（propose 時未跑測試；底數由 leader 於 apply 前重算並回填 environment.md）：

- 前端單元測試：**＋5 檔、＋35 it（apply 後實際 ＋6、＋39，見 tasks apply 紀錄）**（`roll-call.test.ts` 12、`roll-call.preview.test.ts` 13、`RollCallDialog.test.tsx` 5、`RollCallDialog.en.test.tsx` 1、`page.roll-call.test.tsx` 4）。後端與核心不變。
- E2E：**＋3 檔、`--list` ＋7**（`specs/roll-call.spec.ts` 1 test × 5 個瀏覽器 project、`user-data/roll-call-sync.spec.ts` 1、`i18n/roll-call.spec.ts` 1）。以 runbook 起點 1144／53 為參考，實際底數為 P0、P2～P5 合併後的值。
- delta：ADDED 6 條 Requirement、38 個 Scenario；本文最長 458 字（≤ 500）。

## Risks / Trade-offs

- [Risk] 逐行模式下沒有編號的標題（如 `週六打球名單`）會被當成新名字 → Mitigation：預覽逐一列出、可取消勾選；接龍多半有編號，編號模式不受影響。
- [Risk] N7 的截斷是啟發式：`歐陽 娜娜` 會被截成 `歐陽`，`阿 晚到` 不會截 → Mitigation：結果在預覽可見；截錯的名字通常不會與名單完全相同，會落在「新名字」而非誤判到場。
- [Risk] 雲端模式部分生效（某些 PUT 衝突或被拒）→ Mitigation：既有同步提示可見；重貼同一段文字收斂（D7）。
- [Risk] 衝突重新載入與新名字的 PUT 同時在途時，重新載入的 GET 可能早於該 PUT 寫入，畫面暫時看不到剛新增的人，此時立刻重貼會再新增一次 → Mitigation：這與既有「雲端手動新增遇到衝突」是同一個競態，機率低；重複者可在卡片刪除。design 不為此新增端點（若要根治需方案 A）。
- [Risk] store 未就緒的瞬間（衝突重載、重置進行中）按確認，整批不會套用、畫面也沒變化 → Mitigation：不會半套；同步提示正顯示衝突或重置中，使用者重按即可。與卡片上其他操作的既有行為一致。
- [Risk] 預設強度 3.00 不一定符合新人實力 → Mitigation：預覽明示是預設值；評分會隨比賽自動調整；可在卡片編輯。
- [Trade-off] 點名一次送出多個 PUT（每筆變更一個）→ 實際規模 8～40 人，請求數可接受；上限由 500 個姓名約束。

## Migration Plan

- 無資料搬移、無 D1 migration、無後端或遠端資源變更。
- 只動前端：與後端部署順序無關。回滾前端即移除入口，名單資料不受影響。

## Open Questions

> **coordinator 裁定（2026-12-10）**：Q1 接受非原子的方案 B（不新增端點；失敗可見、重貼收斂），runbook P6「走既有的批次寫入端點」一句以本 design 為準。Q2 採本 design 的預設值（性別「其他」、強度 3.00、顏色自動配），預覽須標明為預設值。Q3 維持現行截斷規則（已知代價：`歐陽 娜娜` 截為 `歐陽`，預覽可見、可取消勾選）。Q4 不記住開關狀態。Q2、Q3 為使用者未指定的判斷，已向使用者說明，若使用者改判再修 artifact。

- **Q1（需 coordinator 裁決，影響範圍最大）雲端寫入是否接受非原子**：本 design 採方案 B（既有逐筆 PUT，失敗可見、重貼收斂），與 runbook P6「雲端模式走既有的批次寫入端點」的字面不同——既有批次端點只能新增、不能改出場狀態，用它只能做到方案 C 的「半原子」。若要整份原子，需改採方案 A（新端點），範圍見 D7 表。
- **Q2（需 coordinator 裁決）新名字的預設值**：性別「其他」、強度 3.00（初中階）、顏色自動配。替代選項：強度 1.00（新手，偏保守）或沿用表單預設性別「男」（不建議）。改值只需改 `roll-call.ts` 的兩個常數與對應測試、spec Scenario 的期望值，文案以參數帶入不必改。
- **Q3（可延後）N7 截斷規則**：目前以「第一個空白前的片段含漢字且至少 2 個字」判定。若使用者的群組常見「姓 名」中間加空白或複姓，可改為「一律不截、相近者交給需要確認」，代價是 `王小明 晚到` 變成新名字。
- **Q4（可延後）多次點名的累積**：球聚中途有人陸續到時，主持人重貼更新後的接龍即可（點名是宣告式）。若希望「只新增、不設暫停」，可關閉開關；是否要記住開關狀態，留待使用回饋。

## apply 偏離紀錄

- **D4 與 delta spec 矛盾的裁定**：design D4 寫「相近者的成員沒有被任何姓名完全相符」才列需要確認；delta spec 本文寫「新名字與名單某人只差在 NFKC、大小寫或空白時，該新名字預設不勾選」，沒有排除已相符者。勾選規則依 delta、需要確認規則依 D4，並已把兩者寫回 delta 本文（verify 後修正）：新名字與任一成員寬鬆鍵相同即預設不勾選並帶 `similarTo`，避免接龍同時寫 `Amy`、`amy` 時產生重複參賽者；「需要確認」清單仍只列尚未被完全相符的成員。
- **D6 的 `stable`**：實作為「點名前出場中、點名後仍出場者」，含需要確認而狀態不變的出場中者（design 括號字面較窄）。依 delta spec 主定義，也使恢復出場者與 `addPlayer`（P5 取全部出場中者最小值）的基準一致；已以 regression guard 固定。
- **相近項目合併**：同名的多位成員遇到寫法相近的名字時，`uncertain` 的 similar 項依 name＋pasted 合併成一筆（避免重複顯示與重複 React key）。
- **確認鈕與 `noChanges` 說明分開判定**：使用者手動取消全部勾選且關閉暫停開關時，確認鈕停用但不顯示「名單已與接龍一致」。
- **預覽後名單變動**：確認時以最新的 `players` 計算休息次數基準（比「預覽當下」字面更合理）。
- **已知限制（接受，列入後續候選）**：
  - 一行「數字＋空白」開頭的說明（如 `8 人報名`）會使整份清單進入編號模式，真正到場者被列為未採用。符合 delta 字面，建議另案要求至少 2 個編號行。
  - 寬鬆鍵不處理尾綴符號（`～`、`★`、`.`）、引號與不可見字元、國旗；此類寫法會被當成新名字，原成員被列為未到並預設暫停。
  - `+N` 位數無上限；頓號不是 X4 分隔符；圈號只支援 ①～⑳。
  - 對話框：預覽／返回後焦點落到容器、錯誤訊息未以 `aria-describedby` 關聯文字框且改文字後不清除、關閉動畫期間內容閃回輸入畫面。
  - 雲端模式名單未就緒時按確認，對話框關閉並清除文字。
  - E2E 三檔未實跑前，同步點與 locator 的穩健度屬推測。
  - 補充（Final 審查）：
    - 雲端某筆 PUT 回 409 時名單 store 會整份重載；若新名字的 PUT 尚在途、晚於重載的 GET 才生效，畫面會缺少該人，重貼時可能以新 id 再新增一次（既有 store 行為，點名一次送多筆使機率較高）。重貼收斂「不會重複新增」不是絕對保證。
    - 「8 人報名」類開頭說明的後果：接龍有編號時會產生預設勾選的假名字（如「人報名」）；無編號清單時，所有出場中成員還會被列為未到並預設暫停。
    - 名單有 `Bob`×2 與 `bob`、接龍寫 `Bob` 時，`bob` 被列為未到並預設暫停（符合 delta 字面）；接龍內彼此相近的新名字（`amy`、`AMY`）在空名單時皆預設勾選，spec 未涵蓋。皆列入後續候選。
    - 頁面雲端測試的夾具分不出「狀態變更前後」的基準（本機 it 分得出來）。
