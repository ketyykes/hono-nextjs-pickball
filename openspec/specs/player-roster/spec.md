## Purpose

定義「匹克球對戰分配機」參賽者名單（`/matchmaker/players`）的完整規格：資料模型、新增／編輯／刪除、出場狀態切換、雙色漸層與文字對比、空白初始狀態、重置流程與 LocalStorage 持久化。

本 capability 是 `prd.md` 所述分配機的地基 —— 分配演算法、對戰畫面、評分更新、歷史紀錄與匯入匯出都以參賽者名單為前置條件。資料模型已預留 `restCount` 與 `gamesPlayed` 兩個累計欄位（本 capability 只初始化不累加），使後續階段不需對 `matchmaker:roster:v1` 做破壞性遷移。

與 `/scoreboard`（單場 side-out 計分板）是兩個不同的東西：兩者的 LocalStorage 資料互不干涉，本 capability 的重置範圍以列舉的 key 清單實作，不影響 `scoreboard:current:v1`。

## Requirements

### Requirement: 參賽者資料模型

系統 SHALL 以 zod schema 定義參賽者，欄位與規格對應 `prd.md` 4.1：

| 欄位 | 型別 | 規格 |
|---|---|---|
| `id` | string | 由呼叫端提供的唯一識別碼 |
| `name` | string | 不可為空白（trim 後長度 > 0） |
| `gender` | `"male" \| "female" \| "other"` | 對應男／女／其他不指定 |
| `colorFrom` | string | Hex 色碼，`#RRGGBB` |
| `colorTo` | string | Hex 色碼，`#RRGGBB` |
| `rating` | number | 1.00～8.00，寫入前 round 至兩位小數 |
| `restCount` | number | 非負整數，`.default(0)` |
| `gamesPlayed` | number | 非負整數，`.default(0)` |
| `isActive` | boolean | `true` 為出場中，`false` 為暫停出場 |
| `createdAt` | string | ISO 8601，由呼叫端提供 |

`restCount` 與 `gamesPlayed` MUST 存在於 schema 並初始化為 0，但本 capability SHALL NOT 寫入其累加邏輯 —— **兩者的累加皆屬於 `round-lifecycle`**：`restCount` 於「產生新一輪」時對上一輪休息名單的成員累加（`prd.md` 5.3 的「本輪結束」即產生新一輪的那一刻），`gamesPlayed` 於「比分送出並完成該場」時對該場出賽者累加。分配演算法與評分計算皆為純函式，MUST NOT 修改任何 `Player` 物件——`match-allocation` 的「候選排序與出場名單決策」已明訂「本 capability SHALL NOT 修改任何 `Player` 物件，包含 `restCount` 的累加」，本條先前寫的「累加分別屬於分配演算法與評分更新」與該規格互相矛盾，於此更正。先納入欄位是為了避免後續階段對 `matchmaker:roster:v1` 做破壞性遷移（見 design Decision 2）。

`rating` 超出 1.00～8.00 或 Hex 色碼格式不合法時 MUST 驗證失敗，SHALL NOT 靜默夾值或改寫。

`createdAt` MUST 驗證為 ISO 8601 格式，SHALL NOT 接受任意字串 —— 此欄位會隨持久化資料回讀並經同一 schema 驗證，不驗格式等於讓損壞或被竄改的時間戳靜默通過。

外層容器 `RosterSchema` 的 `version` MUST 為字面量 `1`，SHALL NOT 使用開放的 `z.number()` —— 開放型別會讓未來的 v2 結構通過外層驗證，再於逐筆驗證時整批落空，使用者看到的是「名單莫名少了很多人」而非明確的版本不符（見 design Decision 9）。

`name` 的 `.trim()` 是**刻意的正規化**，不受上述「SHALL NOT 靜默改寫」約束 —— 該約束的主詞僅限 `rating` 與 Hex 色碼。

實作位於 `nextjs-pickball/lib/matchmaker/types.ts`。

#### Scenario: 合法參賽者通過驗證

- **WHEN** 以完整合法欄位呼叫 `PlayerSchema.safeParse`
- **THEN** `success` 為 `true`，且 `restCount` 與 `gamesPlayed` 在未提供時補為 0
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「合法欄位通過驗證，restCount 與 gamesPlayed 未提供時補 0」

#### Scenario: 強度分數超出範圍

- **WHEN** `rating` 為 `0.99` 或 `8.01`
- **THEN** 驗證失敗
- **AND** 邊界值 `1` 與 `8` 本身 MUST 通過（範圍為 inclusive）
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「rating 超出 1.00～8.00 時驗證失敗」

#### Scenario: 建立時間非 ISO 8601

- **WHEN** `createdAt` 為 `"not-a-date"`
- **THEN** 驗證失敗；`"2026-08-15T00:00:00.000Z"` 則通過
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「createdAt 非 ISO 8601 時驗證失敗」

#### Scenario: 外層版本號不符

- **WHEN** `RosterSchema.safeParse` 收到 `version: 2`
- **THEN** 驗證失敗；`version: 1` 則通過
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「RosterSchema 的 version 僅接受 1」

#### Scenario: 名稱僅有空白

- **WHEN** `name` 為 `"   "`
- **THEN** 驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「name 僅含空白時驗證失敗」

#### Scenario: Hex 色碼格式不合法

- **WHEN** `colorFrom` 為 `"0E6B63"`（缺 `#`）或 `"#GGG"`
- **THEN** 驗證失敗
- **驗收**：`nextjs-pickball/lib/matchmaker/types.test.ts`，it 名稱「Hex 色碼格式不合法時驗證失敗」

---

### Requirement: 出場狀態切換

參賽者 SHALL 可在「出場中」與「暫停出場」之間切換。暫停出場者在後續的分配演算法中不得被納入候選池，也不得因該輪休息而增加 `restCount`（`prd.md` 4.1.2）。

切換為暫停出場時 `restCount` MUST 不變。恢復出場時 `restCount` MUST 設為 `@pickball/core/matchmaker/rest-baseline` 的 `restCountOnJoin` 結果：本人目前值與其他出場中參賽者 `restCount` 最小值兩者取大（只升不降）；沒有其他出場中參賽者時保持本人的值。候選池的排除行為屬於分配演算法，本 capability SHALL NOT 實作。

實作位於 `nextjs-pickball/lib/matchmaker/roster.ts`；本機與雲端名單 store 皆委派此函式，雲端模式以切換後的整筆參賽者送出 PUT。

#### Scenario: 切換為暫停出場

- **GIVEN** 一位 `isActive` 為 `true` 的參賽者
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** 該筆 `isActive` 變為 `false`，`restCount` 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「togglePlayerActive 切換 isActive 且不影響 restCount」

#### Scenario: 恢復出場

- **GIVEN** 一位 `isActive` 為 `false` 的參賽者
- **WHEN** 再次呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** 該筆 `isActive` 回到 `true`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「togglePlayerActive 可來回切換」

#### Scenario: 恢復出場時休息次數提升到其他出場中參賽者的最小值

- **GIVEN** 名單 p1（暫停出場，`restCount` 1）、p2（出場中，4）、p3（出場中，6）、p4（暫停出場，0）
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** p1 的 `isActive` 為 `true`、`restCount` 為 `4`；p2～p4 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「togglePlayerActive 恢復出場時休息次數提升到其他出場中參賽者的最小值」

#### Scenario: 恢復出場時本人休息次數較高則保留

- **GIVEN** 名單 p1（暫停出場，`restCount` 5）、p2（出場中，2）
- **WHEN** 呼叫 `togglePlayerActive(roster, "p1")`
- **THEN** p1 的 `isActive` 為 `true`、`restCount` 仍為 `5`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「togglePlayerActive 恢復出場時本人休息次數較高則保留」

#### Scenario: 雲端模式恢復出場以提升後的休息次數寫入

- **GIVEN** 雲端模式，名單已載入 p1（暫停出場，`restCount` 0，version 3）、p2（出場中，3）、p3（出場中，5）
- **WHEN** 呼叫 `togglePlayerActive("p1")`
- **THEN** 畫面上 p1 立即為出場中、`restCount` 為 `3`；送出一次 `PUT /api/matchmaker/players/p1`，body 的 `data.restCount` 為 `3`、`data.isActive` 為 `true`、`version` 為 `3`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.rest-baseline.test.tsx`，it 名稱「雲端模式恢復出場以提升後的休息次數送出 PUT」

#### Scenario: E2E 恢復出場的參賽者休息次數取出場中參賽者的最小值

- **GIVEN** 訪客，`matchmaker:roster:v1` 預置 A（出場中，`restCount` 3）、B（出場中，5）、C（暫停出場，0）、D（出場中，4）
- **WHEN** 在名單頁對 C 按「恢復出場」
- **THEN** C 顯示為出場中；`matchmaker:roster:v1` 中 C 的 `restCount` 為 `3`，A、B、D 不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/new-session.spec.ts`，test 名稱「恢復出場的參賽者休息次數取出場中參賽者的最小值」

---

### Requirement: 雙色漸層與文字對比

參賽者 SHALL 可自訂雙色 Hex 漸層，系統在名單頁與後續的對戰舞台使用相同漸層。

前景文字色 MUST 依**漸層兩個端點**決定，SHALL NOT 只依平均亮度 —— 一深一淺的漸層（如 `#0E1A1A` → `#E8F5F0`）其平均落在中間，選深色或淺色都會有一端不可讀。

系統 SHALL 分別計算兩端點色對深色前景與淺色前景的 WCAG 對比度，取「兩端最小對比較高」者：

```
foreground = argmax( min( contrast(colorFrom, fg), contrast(colorTo, fg) ) )   fg ∈ { 深色, 淺色 }
```

即使兩者的最小對比皆低於 4.5:1，系統仍 SHALL 取較高者並允許使用者使用該配色，SHALL NOT 阻擋或強制改色 —— `prd.md` 12.5 已要求色彩不得作為唯一資訊來源。

實作位於 `nextjs-pickball/lib/matchmaker/colors.ts`。

#### Scenario: 深色漸層選淺色文字

- **WHEN** 漸層為 `#0E6B63` → `#134E4A`
- **THEN** `pickTextColor` 回傳淺色前景
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「深色漸層回傳淺色前景」

#### Scenario: 淺色漸層選深色文字

- **WHEN** 漸層為 `#E8F5F0` → `#A7F3D0`
- **THEN** `pickTextColor` 回傳深色前景
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「淺色漸層回傳深色前景」

#### Scenario: 一深一淺的漸層取兩端皆可讀者

- **WHEN** 漸層為 `#0E1A1A` → `#E8F5F0`
- **THEN** 回傳的前景色，其與兩端點的對比度**最小值**，不低於另一候選前景色的對應最小值
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「一深一淺漸層取兩端最小對比較高的前景色」

系統 SHALL 於使用者未指定顏色時自動配色。預設調色盤 MUST **至少涵蓋 16 組**互異漸層 —— `prd.md` 12.1 的使用規模為 8～40 人，而 4.1.1 明訂漸層的目的是「讓使用者快速辨識球場位置」。若調色盤過小（例如僅 6 組），名單頁上多數參賽者會撞色，功能雖滿足「相鄰不重複」的字面要求，卻達不到其存在目的。

超出調色盤長度後 SHALL 循環取用，SHALL NOT 因此拋錯或回傳空值；40 人規模下的循環撞色由姓名與其他非顏色標示輔助辨識（`prd.md` 12.5：色彩不得作為唯一資訊來源）。

自動配色的**選色規則** MUST 為「掃描名單中已佔用的調色盤 index，取最小未使用者」（實作為 `roster.ts` 的 `nextAutoGradient`），SHALL NOT 依名單長度取用（`defaultGradient(roster.length)`）—— 刪除是本 capability 明列的功能，一旦發生刪除，名單長度就與「已佔用的最大 index + 1」脫鉤，依長度取色會與既有成員撞色。所有 index 皆已佔用時（人數超過調色盤組數）才退回上述的循環取用。

新增表單的顏色**預覽**與 `addPlayer` 實際套用的顏色 MUST 取自同一個函式，SHALL NOT 各自計算 —— 兩處的計算方式一旦分歧，名單發生過刪除後使用者看到的預覽色會與實際拿到的不同。

`colorFrom` 與 `colorTo` MUST **同時提供**才視為使用者指定配色；只提供其中一端時該端 SHALL 被忽略，整組改走自動配色 —— 半組顏色無法構成漸層，而以預設值補另一端等於產生一組使用者從未選擇的配色。

**「互異」MUST 指視覺上可區分，而非僅是字串不相等。** 序列化比對（`colorFrom|colorTo` 不同即判為互異）會放行兩組色相幾乎重合的漸層——那在名單頁上看起來是同一個顏色，滿足了字面要求卻達不到辨識目的。因此調色盤 MUST 同時滿足：

- 任兩組的 `colorFrom` **色相角度差 ≥ 13 度**（環狀距離，取 `min(d, 360-d)`）
- 任兩組 **不得共用相同的 `colorTo`**

**門檻為何是 13 度而非更高**：既有 6 組中 teal（174.84°）與 emerald（161.38°）的色相差為 **13.46 度**，是既有調色盤的實際下限。門檻若訂在 13.46 度以上，就等於要求改動既有色——而改動既有色會讓**既有使用者的既有參賽者換色**，代價遠高於這一對的辨識度損失。13 度是「不迫使既有色變動」前提下能訂的最嚴門檻。

日後若要提高此門檻，必須連帶處理既有 6 組的重新配色與使用者資料遷移，屬破壞性變更。

**已知的門檻侷限（供未來調整參考，非目前的缺陷）**：此判準只用**色相單一維度**校準，但人眼辨識是多維度的（色相＋飽和度＋明度）。目前調色盤中最薄的一對是 red `#DC2626`（H 0.0°, S 72.2%, L 50.6%）與 rose `#E11D48`（H 346.8°, S 77.2%, L 49.8%）——色相差 13.16°、剛好合規，但兩者的飽和度與明度幾乎相同，**區分完全依賴那 13 度色相差**。

對照之下，作為門檻校準基準的 teal／emerald 除了 13.46° 色相差，明度還相差 6.7 個百分點可作輔助線索。也就是說 red／rose 的實際可辨識裕度比校準基準還薄。

若未來要提升辨識度，正確的方向不是單純調高色相門檻（那會迫使既有色變動），而是**加入明度或飽和度的輔助判準**——例如要求色相差接近門檻的配對必須在明度上有一定差距。

#### Scenario: 未指定顏色時自動配色

- **WHEN** 新增參賽者未提供 `colorFrom`／`colorTo`
- **THEN** `defaultGradient` 依序提供可辨識的預設漸層，相鄰新增的參賽者不會拿到相同配色
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「defaultGradient 依序提供不重複的預設漸層」

#### Scenario: 調色盤規模與循環

- **WHEN** 連續取用 `defaultGradient(0)` 至 `defaultGradient(15)`
- **THEN** 16 組結果**兩兩互異**
- **AND** `defaultGradient(16)` 等於 `defaultGradient(0)`（循環取用），負數 index 亦回傳合法漸層而非拋錯
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「defaultGradient 提供 16 組互異漸層並循環取用」

#### Scenario: 調色盤在視覺上可區分

- **WHEN** 計算 16 組漸層兩兩之間的差異
- **THEN** 任兩組的 `colorFrom` 色相角度差（環狀距離）MUST ≥ 13 度
- **AND** 任兩組 MUST NOT 共用相同的 `colorTo`
- **驗收**：`nextjs-pickball/lib/matchmaker/colors.test.ts`，it 名稱「調色盤任兩組色相差至少 13 度且不共用 colorTo」

#### Scenario: 刪除後新增不與剩餘成員撞色

- **GIVEN** 名單依序新增三位參賽者，分別取得調色盤 index 0、1、2
- **WHEN** 刪除中間那位（index 1）後再新增一位
- **THEN** 新成員取得 index 1（最小未使用值），SHALL NOT 與剩餘兩位的任一配色相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「刪除中間成員後新增，配色不與剩餘成員撞色」

#### Scenario: 只提供漸層的單一端點

- **WHEN** 新增時只提供 `colorFrom` 而未提供 `colorTo`（或反之）
- **THEN** 已提供的那一端被忽略，整組顏色改由自動配色決定
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「只提供 colorFrom／colorTo 其中一端時，該端會被忽略並整組走自動配色」

---

### Requirement: 空白初始狀態

首次開啟時參賽者名單 MUST 為空白。系統 SHALL NOT 自動帶入任何假姓名、假分數或假資料。

空白狀態 SHALL 提供新增第一位參賽者的操作入口。

本 capability 為全新，`matchmaker:roster:v1` 不存在既有資料，因此 SHALL NOT 實作任何「舊版種子資料一次性清除」的遷移程式碼（`prd.md` 4.1.4 該句對本 capability 無適用對象）。

#### Scenario: 首次開啟為空名單

- **GIVEN** LocalStorage 中不存在 `matchmaker:roster:v1`
- **WHEN** 開啟 `/matchmaker/players`
- **THEN** 名單為空，畫面顯示空白狀態與新增入口，不出現任何參賽者資料
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「首次開啟顯示空白狀態與新增入口」

#### Scenario: store 初始狀態為空

- **WHEN** 在無持久化資料的情況下初始化 `useRosterStore`
- **THEN** `players` 為空陣列
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「無持久化資料時初始 players 為空陣列」

---

### Requirement: 重置名單與二次確認

參賽者頁 SHALL 提供「重置名單」操作，按下後 MUST 顯示明確確認提示，載明資料無法復原。

使用者確認後，系統 SHALL 清除本機所有屬於重置範圍的資料並回到空白初始狀態；使用者取消時 SHALL NOT 改變任何資料。

重置範圍 MUST 以**列舉的 key 清單**實作，SHALL NOT 使用 `matchmaker:` 前綴掃描 —— 前綴掃描會誤刪未來加入且不該被重置的使用者偏好，而列舉清單強制在新增資料域時主動決定它是否屬於重置範圍（見 design Decision 6）。前綴掃描在本次變更後另有一個更硬的理由不可用：重置範圍已跨出 `matchmaker:` 前綴（見下）。

目前的清單為四個 key：`matchmaker:roster:v1`（參賽者名單）、`matchmaker:round:v1`（目前回合）、`matchmaker:history:v1`（歷史賽果）與 `scoreboard:matches:v1`（對戰場次的計分板分槽），對應 `prd.md` 4.1.5 與第 10 節要求清除的「全部參賽者、目前回合與歷史賽果」。回合與歷史屬於重置範圍是產品明文決策，SHALL NOT 只清名單而讓上一場活動的回合與賽果殘留 —— 使用者按下重置的語意是「重新開始一場活動」，殘留的回合會在下一次產生對戰時被當成上一輪納入重複比對基準，而那些人可能已經不在名單裡。

`scoreboard:matches:v1` 於本次變更納入清單：該 key 的每個條目都以某個對戰場次的 id 為索引，回合被清掉後那些條目即成孤兒——使用者從舊分頁或書籤回到 `/scoreboard?match=<舊 id>` 會看到一個仍可計分、但分數永遠回填不到任何地方的計分板，且孤兒條目會無界累積在 LocalStorage 中（見 `round-lifecycle` capability 的「重排本輪或重置名單時清除對應計分板進度」Requirement）。

四個 key 的名稱 MUST 取自同一個來源模組，SHALL NOT 在本檔重複寫死字串 —— key 名稱多一處來源就多一處漏改，而漏改的失敗模式是**沉默的**：重置看起來成功了，殘留的資料要到下一輪產生對戰時才顯現。`scoreboard:matches:v1` 的字面值 MUST 取自 `nextjs-pickball/lib/scoreboard/` 的分槽 key 具名匯出（`match-slots.ts` 的 `MATCH_SLOTS_KEY`，見本 change 的 `scoreboard` delta），由 matchmaker 側的 key 清單模組 import 後併入，SHALL NOT 在 matchmaker 側再寫一次字串——同一個 key 出現兩份字面值時，改版（`:v2`）只會改到其中一份。

`scoreboard:current:v1` **不**在重置範圍內：獨立計分板的進度與分配機的活動無關，一併清掉會讓使用者正在進行的個人比賽無故歸零。重置範圍涵蓋分槽 key 而不涵蓋獨立槽，正是「一場一槽」與「全站唯一一場」兩種語意的分界所在。

**登入時（雲端模式，`user-data-sync`「前端依 session 選擇儲存模式」）**：確認後系統 MUST 呼叫 `POST /api/matchmaker/reset`
（後端在單一 batch 內刪除雲端的名單、回合、分槽與歷史，見 `round-lifecycle`「回合與送出比分的雲端 API」），
**成功後**才清空畫面上的名單。登入時 SHALL NOT 清除任何本機 key（`RESET_KEYS` 的四個 key 皆不動）——雲端模式的名單、回合、分槽與歷史皆不讀寫本機，
本機資料是訪客時期的資料，清掉會讓之後的「匯入本機資料」無資料可匯。B6 的過渡函式 `resetLocalMatchProgress()` 已於 B8 刪除。呼叫失敗時（`requestJson` 結果為 `failed`、`rejected` 或 `conflict` 皆同；重置不可逆，SHALL NOT 自動重試）名單 MUST 保持不變並回報 `rejected`（顯示「雲端拒絕儲存，請重新整理頁面」）；結果為 `unauthorized` 時改為呼叫 `onUnauthorized`。

實作位於 `nextjs-pickball/lib/matchmaker/storage.ts`、`nextjs-pickball/lib/matchmaker/storage-keys.ts` 與 `nextjs-pickball/components/matchmaker/ResetRosterDialog.tsx`。雲端分支位於 `nextjs-pickball/hooks/useRemoteRosterStore.ts`。

#### Scenario: 確認重置後名單清空

- **GIVEN** 名單中已有數位參賽者
- **WHEN** 按下「重置名單」並於確認提示中確認
- **THEN** 名單回到空白狀態，且 `matchmaker:roster:v1` 已從 LocalStorage 移除
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「確認重置後名單清空且持久化資料被移除」

#### Scenario: 取消重置不動任何資料

- **GIVEN** 名單中已有數位參賽者
- **WHEN** 按下「重置名單」後於確認提示中取消
- **THEN** 名單內容與重置前完全相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「取消重置後名單維持不變」

#### Scenario: 重置只清除列舉範圍內的 key

- **GIVEN** LocalStorage 同時存在 `matchmaker:roster:v1`、`matchmaker:round:v1`、`matchmaker:history:v1`、`scoreboard:matches:v1` 與 `scoreboard:current:v1`
- **WHEN** 呼叫 `resetMatchmakerData()`
- **THEN** 三個 `matchmaker:` key 與 `scoreboard:matches:v1` 皆被移除
- **AND** `scoreboard:current:v1` **不受影響**
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「重置只移除列舉的四個 key，不影響獨立計分板資料」

#### Scenario: resetLocalMatchProgress 只清除本次活動的進度

> B8 起本 Scenario 改為守住「過渡函式已刪除」：OpenSpec 的 MODIFIED 不可丟棄主 spec 既有 Scenario，故沿用原標題、改寫內容（design「apply §1 查證紀錄」）。
> 「本次活動的進度」在 B8 起已全部位於雲端，由後端 reset batch 清除（見「登入時重置名單」），前端不再清除任何本機 key。

- **GIVEN** B8 起登入時的重置不再清除任何本機 key
- **WHEN** 在 `nextjs-pickball/` 搜尋 `resetLocalMatchProgress`
- **THEN** 沒有任何結果；本機重置只剩 `resetMatchmakerData()` 一個入口（見「重置只清除列舉範圍內的 key」）
- **驗收**：指令 `rg resetLocalMatchProgress nextjs-pickball` 無輸出（tasks 6.2）；本機 key 皆保留由 `nextjs-pickball/hooks/useRemoteRosterStore.test.tsx` 的「resetRoster 成功後清空名單且不清除任何本機資料」驗證

#### Scenario: 登入時重置名單

- **GIVEN** 雲端模式，名單已載入 3 位，`POST /api/matchmaker/reset` 回 204
- **WHEN** 呼叫 `resetRoster()`
- **THEN** 該 POST 被呼叫一次；名單變為空、`syncStatus` 為 `synced`；本機 `RESET_KEYS` 的四個 key 與 `scoreboard:current:v1` 皆保留
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「resetRoster 成功後清空名單且不清除任何本機資料」

#### Scenario: 登入時重置名單前停止所有待送與重試中的變更

- **GIVEN** 雲端模式，p1 的 v0 PUT 回 503 正在等待退避重試
- **WHEN** 呼叫 `resetRoster()`，`POST /api/matchmaker/reset` 回 204，之後推進時間超過退避表全長
- **THEN** reset 送出後不再有任何對 `/api/matchmaker/players/p1` 的 PUT（否則重試的 v0 PUT 會在雲端重置後讓 p1「復活」）；名單為空
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「resetRoster 送出前停止所有參賽者的待送與重試中變更」

#### Scenario: 登入時重置失敗不動名單

- **GIVEN** 雲端模式，名單已載入 3 位，`POST /api/matchmaker/reset` 回 500
- **WHEN** 呼叫 `resetRoster()`
- **THEN** 名單仍為 3 位、`syncStatus` 為 `rejected`；本機任何 key 皆未被移除
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「resetRoster 失敗時名單不變並回報 rejected」

#### Scenario: 登入時重置名單清空雲端並保留本機訪客名單

- **GIVEN** 以測試帳號登入，雲端名單有 2 位；瀏覽器的本機 `matchmaker:roster:v1` 有一份訪客名單
- **WHEN** 在參賽者頁按「重置名單」並確認，之後重新整理
- **THEN** 參賽者頁為空白狀態；本機 `matchmaker:roster:v1` 內容與重置前相同
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「登入時重置名單清空雲端名單並保留本機訪客名單」

#### Scenario: 登入時重置名單後對戰頁沒有回合

- **GIVEN** 以測試帳號登入，已產生一輪並完成一場
- **WHEN** 在參賽者頁確認重置名單後開啟 `/matchmaker`
- **THEN** 對戰頁沒有任何場地卡；`GET /api/matchmaker/round` 回 `{ data: null, version: 0 }`、`GET /api/matchmaker/slots` 回空清單
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時重置名單後雲端回合與分槽一併清除」

### Requirement: LocalStorage 持久化與逐筆降級

系統 SHALL 將名單保存於 LocalStorage key `matchmaker:roster:v1`，並在重新整理後還原。

`hasLocalStorage()` 的 SSR／私密模式防護 MUST 比照 `nextjs-pickball/lib/scoreboard/storage.ts` 既有模式；LocalStorage 不可用或寫入超出配額時 SHALL NOT 拋出例外中斷操作。

損壞資料的處理 MUST 採**逐筆降級**，SHALL NOT 比照 scoreboard 整份清除 —— 計分板的資料是一場比賽，清掉重開即可；名單是使用者逐筆手建的數十筆資料，因單筆不合法而清空整團人，損失不成比例（見 design Decision 3）：

- 外層 JSON 解析失敗，或外層容器結構不合法 → 清除 key，回空名單（無筆可救）。
- 外層合法但個別 `player` 驗證失敗 → **保留合法者、丟棄不合法者**，回傳丟棄筆數，並將清理後的名單寫回，使損壞不再累積。

丟棄筆數大於 0 時，UI SHALL 提示使用者有資料損毀被略過，SHALL NOT 靜默處理。

重置後 SHALL NOT 把空名單寫回，否則剛移除的 key 會立即復活。此「跳過寫入」的意圖 MUST 保存在 **reducer state** 中，SHALL NOT 以一次性的 ref 旗標實作 —— React automatic batching 會把同一個 handler 內連續呼叫的 `resetRoster()` 與 `addPlayer()` 合併為單次 render，一次性旗標被重置設下後不會被後續 action 復位，該次寫入因此被整批跳過：記憶體中有新參賽者、LocalStorage 卻是空的，使用者此刻重新整理即**靜默遺失資料**。折進 state 後，批次內的多個 action 會依序 reduce，最後一個 action 的決定自然覆蓋前面的，不需另外處理批次合併。

**儲存模式**：本 Requirement 規範**本機模式**（訪客、auth 停用、session 載入中）的名單持久化。雲端模式下名單改由「登入時名單以雲端為準」Requirement 規範，
使用者在雲端模式下的操作 SHALL NOT 改變 `matchmaker:roster:v1` 的內容（該 key 保留訪客時期的名單）；本機實作在雲端模式下仍會掛載，依既有逐筆降級規則讀取並回寫該 key（不含使用者在雲端模式下的任何變更）。本機實作位於 `useRosterStore.ts` 內的 `useLocalRosterStore`，程式碼與本 change 前的 `useRosterStore` 相同。

實作位於 `nextjs-pickball/lib/matchmaker/storage.ts` 與 `nextjs-pickball/hooks/useRosterStore.ts`。

#### Scenario: 重整後還原名單

- **GIVEN** 已新增數位參賽者
- **WHEN** 重新整理頁面
- **THEN** 名單內容與重整前相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「重整後名單仍在」

#### Scenario: JSON 解析失敗時清除並回空名單

- **GIVEN** `matchmaker:roster:v1` 的內容為 `"{ 不是合法 JSON"`
- **WHEN** 呼叫 `readRoster()`
- **THEN** 回傳空名單，且該 key 已被移除
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「JSON 解析失敗時清除 key 並回空名單」

#### Scenario: 單筆損壞時保留其餘參賽者

- **GIVEN** 持久化資料含 3 筆參賽者，其中 1 筆的 `rating` 為 `99`（超出範圍）
- **WHEN** 呼叫 `readRoster()`
- **THEN** 回傳另外 2 筆合法參賽者，`droppedCount` 為 1，且**不清除**整份資料
- **AND** 回寫後再次讀取時，MUST 同時斷言 `players` 的**筆數與內容**仍為那 2 筆，SHALL NOT 只斷言 `droppedCount` 為 0 —— 「回寫正確」與「回寫時把名單整個寫丟」兩種情況的 `droppedCount` 皆為 0（後者是空陣列沒東西可壞），該訊號無法區分兩者，只驗它會讓「整份名單靜默消失」的 regression 溜過測試
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「單筆不合法時保留其餘 2 筆並回報 droppedCount 為 1」

#### Scenario: 外層結構不合法時整份清除

- **GIVEN** `matchmaker:roster:v1` 的內容為合法 JSON 但非預期結構（如 `[1, 2, 3]`）
- **WHEN** 呼叫 `readRoster()`
- **THEN** 回傳空名單，且該 key 已被移除
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「外層結構不合法時清除 key 並回空名單」

#### Scenario: 版本號不符時整份清除

- **GIVEN** `matchmaker:roster:v1` 的內容為 `{ version: 2, players: [三筆合法參賽者] }`
- **WHEN** 呼叫 `readRoster()`
- **THEN** 回傳空名單、`droppedCount` 為 0，且該 key 已被移除
- **AND** SHALL NOT 走逐筆降級路徑 —— 版本不符屬**結構層級**損壞，即使每一筆 `player` 都合法也不得保留（見 design Decision 9）
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「version 不符時整份清除，不走逐筆降級」

#### Scenario: LocalStorage 不可用時不拋出例外

- **GIVEN** `window.localStorage` 存取會拋出例外
- **WHEN** 呼叫 `readRoster()` 與 `writeRoster()`
- **THEN** 兩者皆不拋出，`readRoster()` 回空名單
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「localStorage 不可用時不拋出例外」

#### Scenario: 名單變更後自動寫回

- **GIVEN** 已初始化的 `useRosterStore`
- **WHEN** 透過 store 新增一位參賽者
- **THEN** `matchmaker:roster:v1` 的內容包含該筆參賽者
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「新增參賽者後自動寫回 localStorage」

#### Scenario: 同批次內重置後緊接新增仍正確持久化

- **GIVEN** 名單中已有參賽者且已寫入 LocalStorage
- **WHEN** 於同一個 handler 內連續呼叫 `resetRoster()` 與 `addPlayer()`（React 會合併為單次 render）
- **THEN** 記憶體中的名單含該新參賽者，**且** `matchmaker:roster:v1` 的內容同樣含該筆
- **AND** SHALL NOT 出現「state 有資料但 LocalStorage 為空」的狀態
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「同一批次內 resetRoster 後緊接 addPlayer 仍正確持久化」

#### Scenario: 雲端模式不寫入本機名單

- **GIVEN** mock `useSession` 為已登入，雲端 GET 回空清單
- **WHEN** 透過 `useRosterStore()` 新增一位參賽者
- **THEN** `localStorage.getItem("matchmaker:roster:v1")` 為 `null`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「雲端模式下變更名單不寫入 matchmaker:roster:v1」

### Requirement: 快速帶入強度分數

新增與編輯參賽者的表單 SHALL 提供三顆快速帶入按鈕，級別與分數如下表。分數沿用 `prd.md` 4.1.3；級別名稱 SHALL 與首頁「實力分級參考（自評用）」（`pickleball-guide-page`「Part 03 技術與實力進階內容」）同分數的分類名稱一致——主持人點「實力分級表」連結（見「新增參賽者時提示參考實力分級表」）對照時，同一個分數不得在兩處叫不同名字。`prd.md` 為已歸檔的歷史紀錄，其 4.1.3 的舊名稱「中階／高階」不再適用，以本 Requirement 為準：

| 級別 | 分數 |
|---|---:|
| 新手 | 1.00 |
| 初中階 | 3.00 |
| 半職業 | 5.00 |

按鈕的可及名稱 MUST 同時包含級別名稱與該級別的分數（例如「初中階 3.00」），SHALL NOT 只顯示級別名稱 —— 主持人替一位不熟的球友估分時，需要看到級別實際換算成幾分才能判斷要不要改；只寫「初中階」等於要求使用者記住 `prd.md` 的對照表。

點擊任一按鈕後，系統 SHALL 將該級別分數以**小數點後兩位**的格式填入強度分數欄位（`3` MUST 顯示為 `3.00`）—— 該欄位的內容是使用者接下來要繼續編輯的文字，格式必須與「參賽者資料模型」對 `rating` 的兩位小數定義一致，否則使用者會誤以為快速分數與手填分數是兩種不同的東西。連續點擊不同級別時，後點者 MUST 覆蓋前一次填入的值。

快速帶入 MUST 只是輸入捷徑，SHALL NOT 取代或限縮手動輸入：填入後使用者 SHALL 仍可將欄位改為 1.00～8.00 範圍內、小數點後兩位的任意值，該值 MUST 沿用「參賽者資料模型」既有的 `rating` 驗證規則（超出範圍時驗證失敗，SHALL NOT 靜默夾值）。三個級別 SHALL NOT 構成可選分數的封閉清單。

快速帶入按鈕 MUST 宣告為 `type="button"`，SHALL NOT 觸發表單送出 —— HTML 表單內的按鈕預設型別是 `submit`，一旦漏標，使用者點下「初中階 3.00」會直接送出一張尚未填妥姓名的表單並看到驗證錯誤，快速帶入反而成為障礙。

三組級別與分數 MUST 定義為**單一常數**並由其渲染出全部按鈕（實作為 `PlayerForm.tsx` 的 `RATING_PRESETS`），SHALL NOT 在 JSX 內逐顆寫死 —— 逐顆寫死會讓「調整某級別的分數」變成三處各改一次，且按鈕標籤與實際填入值可能各自漂移（標籤寫「初中階 3.00」卻填入 `3.5` 不會有任何機制擋下）。

實作位於 `nextjs-pickball/components/matchmaker/PlayerForm.tsx`。

#### Scenario: 三個級別的快速帶入按鈕齊備

- **WHEN** 開啟新增參賽者表單
- **THEN** 強度分數欄位旁出現三顆按鈕，可及名稱分別為「新手 1.00」、「初中階 3.00」、「半職業 5.00」
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕」

#### Scenario: 點擊快速帶入按鈕填入該級別分數

- **WHEN** 點擊「初中階 3.00」
- **THEN** 強度分數欄位的值為 `"3.00"`
- **AND** 接著點擊「半職業 5.00」後為 `"5.00"`、點擊「新手 1.00」後為 `"1.00"`，後點擊者覆蓋前一次的值
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「點擊快速帶入按鈕後強度分數欄位填入該級別的兩位小數分數」

#### Scenario: 快速帶入後仍可手動輸入任意合法分數

- **GIVEN** 已點擊「新手 1.00」使欄位為 `"1.00"`
- **WHEN** 將欄位改為 `4.25` 並送出表單
- **THEN** 送出的 `rating` 為 `4.25`，SHALL NOT 被改回 `1.00`，也 SHALL NOT 被限制為三個級別之一
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入後仍可手動改為 1.00～8.00 範圍內的兩位小數分數並送出」

#### Scenario: 快速帶入按鈕不觸發表單送出

- **GIVEN** 姓名欄位仍為空白
- **WHEN** 點擊「半職業 5.00」
- **THEN** 表單未被送出（送出處理常式未被呼叫）
- **AND** 畫面 SHALL NOT 出現任何驗證錯誤訊息
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入按鈕不會觸發表單送出」

#### Scenario: 快速帶入後手動改為超出範圍的分數時驗證失敗

- **GIVEN** 已填入姓名，並點擊「半職業 5.00」使欄位為 `"5.00"`
- **WHEN** 將欄位改為 `8.01` 並送出表單
- **THEN** 表單未被送出（送出處理常式未被呼叫），且畫面出現錯誤提示區塊
- **AND** 強度分數欄位的值仍為 `"8.01"`，SHALL NOT 被夾回 `8.00`，也 SHALL NOT 被改回 `5.00`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入後手動改為超出範圍的分數時驗證失敗且不夾值」

#### Scenario: 編輯模式同樣提供快速帶入按鈕

- **WHEN** 以強度為 `4.37` 的既有參賽者開啟編輯參賽者表單
- **THEN** 強度分數欄位預填為 `"4.37"`，旁邊同樣出現可及名稱為「新手 1.00」、「初中階 3.00」、「半職業 5.00」的三顆按鈕
- **AND** 點擊「初中階 3.00」後欄位的值為 `"3.00"`，覆蓋原本的 `"4.37"`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「編輯模式同樣提供三顆快速帶入按鈕並可覆蓋既有分數」

#### Scenario: 於名單頁以快速分數新增參賽者

- **GIVEN** 於 `/matchmaker/players` 開啟新增參賽者 Dialog 並填入姓名
- **WHEN** 點擊「初中階 3.00」後送出
- **THEN** 名單卡片顯示該參賽者的強度為 `3.00`
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「以快速分數新增的參賽者，卡片顯示對應強度」

#### Scenario: 快速帶入的級別名稱與實力分級表一致

- **WHEN** 開啟新增參賽者表單，讀取三顆快速帶入按鈕的可及名稱
- **THEN** 每顆按鈕的級別名稱，等於 `nextjs-pickball/data/guide/skillLevels.ts` 中級別與該按鈕分數相同（`1.00` 對 `1.0`、`3.00` 對 `3.0`、`5.00` 對 `5.0`）那一級的分類名稱
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」

### Requirement: 登入時名單以雲端為準

`useRosterStore()` SHALL 為選擇器（`user-data-sync`「前端依 session 選擇儲存模式」）：`resolveStorageMode(useSession())` 為 `"remote"` 時回傳
`hooks/useRemoteRosterStore.ts` 的結果，為 `"local"` 時回傳本機實作 `useLocalRosterStore`，為 `"pending"` 時回傳等待中結果（空名單、`syncStatus` 為 `"pending"`——session 無法確認時為 `"unavailable"`——、操作不生效，見 `user-data-sync`「資料來源確定前的等待中畫面」與「session 無法確認時的阻擋畫面與本機備援」）。回傳物件 MUST 保留既有的 `players`、`droppedCount`、`addPlayer`、`updatePlayer`、
`removePlayer`、`togglePlayerActive`、`resetRoster`（簽章不變），另加 `syncStatus`（型別為 `DataStatus`；本機模式在本機名單讀入前為 `"pending"`、讀入後恆為 `"local"`）、`applyRemotePlayers` 與 `reloadRemotePlayers`（本機模式皆為不做任何事的函式）。
呼叫端（含 `useRoundStore` 經 `updatePlayer` port 寫入的休息次數）不需要知道目前模式；送出比分的評分在雲端模式改由後端寫入，前端以 `applyRemotePlayers` 接收（見下方第 9 點）。

雲端實作 `useRemoteRosterStore({ enabled, onUnauthorized })` MUST 依 `user-data-sync`「多筆使用者資料的逐筆版本化契約」：

1. `enabled` 由 false 變 true 時 `GET /api/matchmaker/players`（`loading`）；成功後以回應取代名單、記下每位參賽者的 `version`（`synced`），SHALL NOT 立即寫回。
   `droppedCount` 在雲端模式恆為 0（後端寫入前已以 `PlayerSchema` 驗證）。
2. `addPlayer` 比照本機實作在呼叫端注入 `crypto.randomUUID()` 與目前時間，以既有純函式 `addPlayer` 產生參賽者後樂觀加入，並以 `version: 0` PUT。
3. `updatePlayer`、`togglePlayerActive` 以既有純函式計算變更後的參賽者並樂觀更新，以該參賽者目前的 `version` PUT；成功後採用回應的 `version`。
4. `removePlayer` 樂觀移除並送出 `DELETE`。
5. 同一參賽者的連續變更只保留最新一份（每位參賽者一個最新優先佇列；刪除也進同一個佇列，後到者勝）。
6. 任一請求回 409 → 停止所有佇列、重新 GET、以雲端名單取代、`conflict`；回 401 → 呼叫 `onUnauthorized` 並停止送出。
7. 載入失敗時為 `load-failed`，此時所有變更操作 MUST 不送出請求、不改變名單。
8. `resetRoster` 見「重置名單與二次確認」的登入分支。
9. `applyRemotePlayers(items)` MUST 以 `items` 中每筆的 `data` 與 `version` 取代名單中同 id 的參賽者，SHALL NOT 送出任何請求（資料已由後端寫入）。
   若其中任一 id 有尚未送出或在途的變更，MUST 視同衝突：停止所有佇列、重新 GET、以雲端名單取代並回報 `conflict`——
   否則待送的 PUT 會帶著舊 version 得到 409，或覆蓋後端剛寫入的評分。
10. `reloadRemotePlayers()` MUST 停止所有佇列、重新 GET 並以雲端名單取代；狀態轉為 `synced`（呼叫端已自行回報衝突），失敗時為 `load-failed`。

使用 `useRosterStore` 的頁面（`app/matchmaker/page.tsx`、`app/matchmaker/players/page.tsx`、`app/matchmaker/stats/page.tsx`）在 `isContentBlocked(syncStatus)`（`pending`、`unavailable`、`loading` 或 `load-failed`）時
MUST 以 `SyncStatusNotice` 取代頁面主要內容（此時沒有可信的名單可供產生對戰或統計），其餘非 `local` 狀態照常顯示並疊加 `SyncStatusNotice`，
頁面主要內容的根元素 MUST 帶 `data-sync-status`；`local` 時 SHALL NOT 渲染任何同步元素或屬性。

名單 API 的請求 MUST 經 `nextjs-pickball/lib/sync/roster-api.ts` 的薄包裝（`fetchRemotePlayers`、`putRemotePlayer`、`deleteRemotePlayer`、`importRemotePlayers`、`resetRemoteMatchmaker`），
包裝只負責方法、路徑、body 與回應 schema，一律經 `requestJson`。

#### Scenario: 名單 API 包裝的請求形狀

- **WHEN** 分別呼叫五個包裝函式
- **THEN** `requestJson` 依序收到 `GET /api/matchmaker/players`、`PUT /api/matchmaker/players/<id>`（body `{ data, version }`）、`DELETE /api/matchmaker/players/<id>`、
  `POST /api/matchmaker/players/import`（body `{ players }`）、`POST /api/matchmaker/reset`，且各自帶對應的回應 schema
- **驗收**：`nextjs-pickball/lib/sync/roster-api.test.ts`，it 名稱「名單 API 包裝以正確的方法、路徑與 body 呼叫 requestJson」

#### Scenario: 選擇器在已登入時改用雲端名單

- **GIVEN** mock `useSession` 為已登入，GET 回兩位參賽者
- **WHEN** `useRosterStore()` mount
- **THEN** `players` 為那兩位、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「已登入時改用雲端名單並回傳 syncStatus」

#### Scenario: 訪客或 session 載入中時走本機

- **GIVEN** mock `useSession` 分別為 `loading`（不帶上次登入提示 `signedInHint`） 與 `ready`／`authEnabled: false`
- **WHEN** `useRosterStore()` mount 並新增一位參賽者
- **THEN** `syncStatus` 為 `local`；`matchmaker:roster:v1` 含該參賽者；沒有任何對 `/api/matchmaker/*` 的請求
- **驗收**：`nextjs-pickball/hooks/useRosterStore.test.tsx`，it 名稱「session 載入中或訪客時走本機且 syncStatus 為 local」

#### Scenario: 雲端名單載入後不立即寫回

- **GIVEN** `enabled: true`，GET 回兩位參賽者（version 皆為 3）
- **WHEN** hook mount 並等待載入完成
- **THEN** `players` 為那兩位、狀態依序經過 `loading` 到 `synced`；沒有任何 PUT 或 DELETE
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「啟用後 GET 成功即載入名單並回報 synced，且不立即寫回」

#### Scenario: 新增參賽者以 version 0 建立

- **WHEN** 呼叫 `addPlayer({ name: "新球員", ... })`
- **THEN** 名單立即多一位；送出 `PUT /api/matchmaker/players/<新 id>`，body 的 `data.id` 等於該 id、`version` 為 0
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「addPlayer 以注入的 id 送出 version 0 的 PUT」

#### Scenario: 編輯與切換出場以目前版本儲存

- **GIVEN** 參賽者 p1 的 version 為 3
- **WHEN** `updatePlayer("p1", { name: "改名" })`，PUT 回 `version: 4` 後再 `togglePlayerActive("p1")`
- **THEN** 兩次 PUT 的 `version` 依序為 3、4，畫面即時反映變更
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「updatePlayer 與 togglePlayerActive 以該參賽者目前 version 送出 PUT，成功後沿用回應的 version」

#### Scenario: 刪除參賽者

- **WHEN** `removePlayer("p1")`
- **THEN** p1 立即自名單移除；送出 `DELETE /api/matchmaker/players/p1`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「removePlayer 送出 DELETE 並立即自畫面移除」

#### Scenario: 同一參賽者連續變更只送最新

- **GIVEN** p1 的第一次 PUT 尚未完成
- **WHEN** 連續兩次 `updatePlayer("p1", …)`，接著讓第一次 PUT 回 ok
- **THEN** PUT 總共兩次，第二次的 `data` 為最後一次變更後的參賽者
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「同一參賽者連續變更時只送最新一份」

#### Scenario: 任一筆衝突時整份重新載入

- **GIVEN** 名單有 p1、p2
- **WHEN** p1 的 PUT 回 409，重新 GET 回 p1（雲端版本）與 p3
- **THEN** `players` 為雲端的 p1 與 p3、`syncStatus` 為 `conflict`；p2 的待送變更不再送出
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「任一 PUT 回 409 時停止所有儲存、重新載入名單並回報 conflict」

#### Scenario: 載入失敗時不送出變更

- **GIVEN** GET 回 500
- **WHEN** 呼叫 `addPlayer`、`updatePlayer`、`removePlayer`
- **THEN** `syncStatus` 為 `load-failed`；名單不變；沒有任何 PUT 或 DELETE
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「GET 失敗時回報 load-failed 且變更操作不送出請求」

#### Scenario: 401 交回 session 處理

- **WHEN** 分別在 GET 與 PUT 收到 401
- **THEN** `onUnauthorized` 各被呼叫一次，之後不再送出請求
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「GET 或寫入回 401 時呼叫 onUnauthorized」

#### Scenario: 停用時不發請求

- **WHEN** 以 `enabled: false` mount 並呼叫各操作
- **THEN** fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「enabled 為 false 時不發出任何請求」

#### Scenario: 登入後新增的參賽者由雲端還原

- **GIVEN** 以測試帳號的 storage state 開啟 `/matchmaker/players`，雲端資料已清空
- **WHEN** 新增兩位參賽者、等到 `[data-sync-status="synced"]`、重新整理
- **THEN** 兩位仍在；本機 `matchmaker:roster:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「登入後新增的參賽者在重新整理後由雲端還原且不寫入本機」

#### Scenario: 另一個裝置看到相同名單

- **GIVEN** context A 已新增兩位參賽者並同步完成
- **WHEN** 以同一 storage state 開 context B 進入參賽者頁
- **THEN** B 看到相同兩位
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「另一個瀏覽器 context 看到相同名單」

#### Scenario: 另一裝置先編輯同一位參賽者

- **GIVEN** A 與 B 都已載入含 p1 的名單
- **WHEN** A 把 p1 改名並同步完成，之後 B 也把 p1 改成另一個名字
- **THEN** B 顯示「資料已在其他裝置更新，已重新載入最新資料」，p1 的名字為 A 改的那個
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「另一裝置先編輯同一位參賽者時顯示衝突提示並載入最新名單」

#### Scenario: 刪除後重新整理不再出現

- **WHEN** 刪除一位參賽者、等到同步完成、重新整理
- **THEN** 該參賽者不在名單中
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「刪除參賽者後重新整理不再出現」

#### Scenario: 送出比分的評分寫回雲端名單

- **GIVEN** 雲端名單有四位參賽者
- **WHEN** 在對戰頁產生對戰、輸入比分並送出，等到同步完成後重新整理參賽者頁
- **THEN** 勝方兩位的強度分數高於送出前、敗方兩位低於送出前（評分由後端在送出比分的 batch 內寫入，前端不逐人 PUT）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「登入時送出比分後評分寫入雲端名單」

#### Scenario: applyRemotePlayers 只取代畫面上的參賽者且不送出請求

- **GIVEN** `enabled: true`，名單有 p1（version 2）與 p2，沒有待送變更
- **WHEN** `applyRemotePlayers([{ data: <p1 的 rating 為 4.2>, version: 3 }])`，之後 `updatePlayer("p1", { name: "改名" })`
- **THEN** `applyRemotePlayers` 後沒有任何請求、p1 的 rating 為 4.2；之後的 PUT 帶 `version: 3`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「applyRemotePlayers 以回應取代參賽者與 version 且不送出請求」

#### Scenario: applyRemotePlayers 遇到待送變更時整份重新載入

- **GIVEN** p1 的 PUT 在途
- **WHEN** `applyRemotePlayers([{ data: <p1>, version: 3 }])`，重新 GET 回雲端名單
- **THEN** 在途與待送的變更不再送出；`players` 為重新載入的名單、`syncStatus` 為 `conflict`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「applyRemotePlayers 遇到該參賽者有待送或在途變更時視同衝突並整份重新載入」

#### Scenario: reloadRemotePlayers 重新載入雲端名單

- **WHEN** 呼叫 `reloadRemotePlayers()`，GET 回另一份名單
- **THEN** `players` 為該名單、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteRosterStore.test.tsx`，it 名稱「reloadRemotePlayers 停止佇列並以雲端名單取代」

#### Scenario: 雲端名單載入失敗

- **GIVEN** 以 `page.route` 讓 `GET /api/matchmaker/players` 回 500
- **WHEN** 開啟 `/matchmaker/players`
- **THEN** 顯示「無法載入雲端資料，請重新整理頁面」，新增參賽者的表單不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「雲端名單載入失敗時參賽者頁顯示錯誤提示」

### Requirement: 參賽者雲端 API

`hono-pickball/src/routes/matchmaker.ts` SHALL 以 `/api/matchmaker` sub-app 提供下列端點（`user-data-sync`「多筆使用者資料的逐筆版本化契約」的第一個實作），
`data` 一律以核心套件的 `PlayerSchema` 驗證，唯批次匯入的每一筆改以 `PlayerWriteSchema` 驗證（見下方「寫入雲端的參賽者 id」）：

| 方法與路徑 | 行為 |
|---|---|
| `GET /api/matchmaker/players` | `200 { items }`，依 `sort_order` |
| `PUT /api/matchmaker/players/:id` | 建立（`version: 0`）或依版本更新；path id ≠ `data.id` → 400 |
| `DELETE /api/matchmaker/players/:id` | `204`，冪等 |
| `POST /api/matchmaker/players/import` | `{ players }` 整份附加（D1 `batch()`）；任一 id 已存在 → 409 且不寫入；body 超過 `PLAYER_IMPORT_BODY_LIMIT_BYTES`（1,000,000 位元組）或超過 `MAX_PLAYERS_PER_IMPORT`（500）位 → `413 PAYLOAD_TOO_LARGE` 且不寫入 |
| `POST /api/matchmaker/reset` | `204`，以 `batch()` 刪除本人的對戰分配機資料（本 change：`matchmaker_players`） |

資料存取 SHALL 位於 `hono-pickball/src/matchmaker/players-repository.ts`。所有查詢 MUST 以 `user_id = c.var.user.id` 為條件。

**批次匯入的上限**（`user-data-sync`「批次寫入端點的筆數與 body 上限」）：body 上限 middleware 掛在 validator 之前；筆數檢查在 schema 通過之後、讀取 `sort_order` 與 `db.batch()` 之前。
恰 500 位 MUST 照常匯入。body 上限 1,000,000 位元組小於 D1 單一列上限 2,000,000 位元組，因此通過上限的請求中任一位參賽者的 `data` 都不會超過 D1 的列大小。
D1 的「每次 Worker 呼叫的 query 數」把一次 `db.batch()` 計為一個 query（Context7 查證，見 design），逐筆一條陳述式的匯入不受 Free 方案 50 個 query 的限制；500 位的上限用於約束單次 batch 的執行時間與 Worker CPU，並涵蓋球聚名單的實際規模。

**寫入雲端的參賽者 id**：`@pickball/core/api/players` SHALL 匯出 `PlayerWriteSchema = PlayerSchema.extend({ id: z.string().min(1) })`；`PlayerImportRequestSchema` 的每一筆與 `user-data-sync` 的 `LocalImportRequestSchema.players` MUST 以它驗證，
`id` 為空字串時 MUST 回 `400 INVALID_BODY` 且不寫入。`PUT /api/matchmaker/players/:id` 不需另行收緊：path 的 `:id` 不可能為空字串（`/api/matchmaker/players/` 不符合該路由），而 `data.id` MUST 等於 path id。
**`PlayerSchema` 本身 SHALL NOT 改變**：它同時用於訪客本機名單的逐筆降級（「LocalStorage 持久化與逐筆降級」）、本機 JSON 還原（`BackupSchema`）與雲端回應的解析；
收緊它會讓訪客既有的 id 為空字串的參賽者在下次讀取時被捨棄並回寫清除，因此只在寫入雲端的邊界收緊。

#### Scenario: auth 停用時所有端點回 404

- **GIVEN** env 不含 `ENVIRONMENT` 也不含 `DB`
- **WHEN** 分別呼叫上表五個端點（合法 body）
- **THEN** 皆回 404
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「auth 停用且無 DB binding 時所有 /api/matchmaker 端點皆回 404」

#### Scenario: 未登入時所有端點回 401

- **WHEN** 不帶 cookie 分別呼叫上表五個端點
- **THEN** 皆回 401 與 `{ "error": "UNAUTHORIZED" }`
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「未登入呼叫所有 /api/matchmaker 端點皆回 401」

#### Scenario: 他人的參賽者不可見也不可改

- **GIVEN** A 有參賽者 p1（version 1）
- **WHEN** B 呼叫 GET、以 `version: 1` PUT p1、DELETE p1
- **THEN** B 的 GET 不含 p1；B 的 PUT 回 409（B 沒有 p1）；B 的 DELETE 回 204；之後 A 的 GET 仍有 p1 且 version 為 1
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「B 看不到 A 的參賽者，且以相同 id 的 PUT 與 DELETE 不影響 A」

#### Scenario: 他人的匯入與重置不影響本人

- **GIVEN** A 有兩位參賽者
- **WHEN** B 以與 A 相同的 id 匯入兩位參賽者，再呼叫重置
- **THEN** B 的匯入成功（id 只在使用者內唯一）；B 重置後 A 的 GET 仍為原本兩位
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「B 的匯入與重置不影響 A 的名單」

#### Scenario: 尚無參賽者時回空清單

- **WHEN** 已登入、從未寫入時 GET
- **THEN** 200，`{ "items": [] }`
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「尚無參賽者時 GET 回空的 items」

#### Scenario: 建立參賽者並依建立順序列出

- **WHEN** 依序以 `version: 0` PUT p2、p1
- **THEN** 兩者皆回 `version: 1`；GET 的順序為 p2、p1
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「以 version 0 建立參賽者並依建立順序列出」

#### Scenario: 依版本更新參賽者

- **GIVEN** p1 的 version 為 1
- **WHEN** 以 `version: 1` PUT 改名後的 p1
- **THEN** 回 `version: 2`；GET 取回新名字，且順序不變
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「以目前 version 更新參賽者並遞增 version」

#### Scenario: 參賽者版本不符

- **GIVEN** p1 的 version 為 2
- **WHEN** 分別以 `version: 1`、`version: 3` PUT
- **THEN** 皆回 409 `{ "error": "VERSION_CONFLICT" }`；GET 仍為 version 2 的資料
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「參賽者 version 不符時回 409 且資料不變」

#### Scenario: 參賽者已存在時以 version 0 寫入

- **GIVEN** p1 已存在
- **WHEN** 以 `version: 0` PUT p1
- **THEN** 回 409；資料不變
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「參賽者已存在時以 version 0 寫入回 409」

#### Scenario: 不合法的參賽者寫入

- **WHEN** 以 path `p1`、`data.id` 為 `p2` PUT；以 `rating` 為 99 的資料 PUT；以 `Content-Type: text/plain` PUT
- **THEN** 皆回 400 `{ "error": "INVALID_BODY" }`，且沒有任何資料被建立
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「path id 與 data.id 不一致或資料不合 PlayerSchema 時回 400」

#### Scenario: 刪除冪等

- **GIVEN** p1 存在
- **WHEN** 連續兩次 DELETE p1
- **THEN** 兩次皆回 204；GET 不含 p1
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「刪除參賽者回 204 且重複刪除仍回 204」

#### Scenario: 匯入附加在既有名單之後

- **GIVEN** 已有 p1
- **WHEN** POST import `[p2, p3]`
- **THEN** 200，回應 `items` 為 p2、p3 且 version 皆為 1；GET 順序為 p1、p2、p3
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入的參賽者附加在既有名單之後並各自為 version 1」

#### Scenario: 匯入整份原子性

- **GIVEN** 已有 p1
- **WHEN** POST import `[p4, p1, p5]`
- **THEN** 回 409；GET 只有 p1（p4、p5 皆未寫入）
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入時任一 id 已存在則整份不寫入並回 409」

#### Scenario: 不合法的匯入請求

- **WHEN** POST import `{ players: [] }` 與含兩筆相同 id 的清單
- **THEN** 皆回 400 `{ "error": "INVALID_BODY" }`，沒有任何資料被寫入
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入清單為空或含重複 id 時回 400」

#### Scenario: 重置刪除本人全部參賽者

- **GIVEN** 本人有三位參賽者
- **WHEN** POST reset
- **THEN** 回 204；GET 為空清單
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「重置刪除本人全部參賽者並回 204」

#### Scenario: 名單匯入超過 500 位時回 413 且不寫入

- **WHEN** 分別以不同使用者匯入恰 500 位與 501 位參賽者
- **THEN** 前者回 200 且 GET 有 500 位；後者回 `413 { "error": "PAYLOAD_TOO_LARGE" }`，GET 為空清單
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入恰 500 位參賽者成功，501 位時回 413 PAYLOAD_TOO_LARGE 且不寫入」

#### Scenario: 名單匯入的 body 超過上限時回 413 且不寫入

- **WHEN** 匯入一位 `name` 長度使 body 超過 1,000,000 位元組的參賽者
- **THEN** 回 `413 { "error": "PAYLOAD_TOO_LARGE" }`；GET 為空清單
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入請求 body 超過上限時回 413 PAYLOAD_TOO_LARGE 且不寫入」

#### Scenario: 名單匯入的參賽者 id 為空字串時回 400

- **WHEN** 匯入 `[p1, { ...p2, id: "" }]`
- **THEN** 回 `400 { "error": "INVALID_BODY" }`；GET 為空清單
- **驗收**：`hono-pickball/test/matchmaker-players.test.ts`，it 名稱「匯入含 id 為空字串的參賽者時回 400 且不寫入」

#### Scenario: 寫入雲端的參賽者 schema 只在邊界收緊 id

- **WHEN** 以 `PlayerSchema`、`PlayerWriteSchema`、`PlayerImportRequestSchema`、`LocalImportRequestSchema` 分別解析含 `id: ""` 的參賽者（其餘欄位合法），並以 `PlayerWriteSchema` 解析 `id: "p1"` 的同一筆
- **THEN** `PlayerSchema` 通過；`PlayerWriteSchema`、`PlayerImportRequestSchema`、`LocalImportRequestSchema` 皆失敗；`id: "p1"` 時 `PlayerWriteSchema` 通過且輸出與 `PlayerSchema` 相同
- **驗收**：`packages/pickball-core/test/api/players.test.ts`，it 名稱「PlayerWriteSchema 拒絕空字串 id 而 PlayerSchema 照舊接受」

#### Scenario: 訪客本機名單照舊保留 id 為空字串的參賽者

- **GIVEN** 本機 `matchmaker:roster:v1` 含一位 `id` 為 `""` 與一位 `id` 為 `"p2"` 的合法參賽者
- **WHEN** 呼叫 `readRoster()`
- **THEN** 回傳兩位、`droppedCount` 為 0，且 key 的內容未被回寫改變
- **驗收**：`nextjs-pickball/lib/matchmaker/storage.test.ts`，it 名稱「id 為空字串的參賽者照常讀回且不被捨棄」

### Requirement: 新增參賽者時提示參考實力分級表

新增參賽者表單（`PlayerForm` 的 `mode` 為 `"add"`）SHALL 在強度分數欄的快速帶入按鈕下方顯示一行提示，文案固定為：

「第一次不知道填多少？可參考實力分級表估個起點，之後會依比賽勝負自動調整」

其中「實力分級表」SHALL 為連到 `/#levels`（首頁 `pickleball-guide-page` 的實力分級段落）的連結，並 SHALL 以新分頁開啟（`target="_blank"`，`rel` 含 `noopener`）—— 表單位於 Dialog 內，在原分頁跳轉會使填到一半的姓名、顏色與分數全部遺失。連結的可及名稱 SHALL 包含「實力分級表」，並 SHALL 以視覺隱藏文字告知會另開分頁。

編輯參賽者表單（`mode` 為 `"edit"`）SHALL NOT 顯示此提示 —— 既有參賽者的分數已由比賽結果校正，再引導主持人對照分級表重填，會覆蓋掉系統累積的相對排序。

提示文案 SHALL NOT 宣稱強度分數等同實力分級表的級別或任何外部等級制度（如 DUPR）：`match-rating` 規定強度分數只保證群體內的相對排序與差距、上層 UI SHALL NOT 將其標示為對外通用的技術等級，因此本提示只能把分級表定位為「估初始值的參考」。

實作位於 `nextjs-pickball/components/matchmaker/PlayerForm.tsx`。

#### Scenario: 新增模式顯示提示與另開分頁的分級表連結

- **WHEN** 開啟新增參賽者表單
- **THEN** 畫面顯示文案「第一次不知道填多少？可參考實力分級表估個起點，之後會依比賽勝負自動調整」
- **AND** 存在可及名稱包含「實力分級表」的連結，其 `href` 為 `/#levels`、`target` 為 `_blank`、`rel` 含 `noopener`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「新增模式在強度分數下方提示參考實力分級表並另開分頁」

#### Scenario: 編輯模式不顯示分級表提示

- **WHEN** 以既有參賽者開啟編輯參賽者表單
- **THEN** 畫面不含「實力分級表」連結，也不含「第一次不知道填多少？」文案
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「編輯模式不顯示實力分級表提示」

#### Scenario: 由名單頁點連結於新分頁抵達首頁實力分級段落

- **GIVEN** 於 `/matchmaker/players` 開啟新增參賽者 Dialog 並已填入姓名
- **WHEN** 點擊「實力分級表」連結
- **THEN** 開啟新分頁，網址路徑為 `/`、hash 為 `#levels`，且新分頁中可見標題「實力分級參考（自評用）」
- **AND** 原分頁的 Dialog 仍開啟，姓名欄位保留原輸入值
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「新增參賽者時點實力分級表連結，於新分頁開啟首頁分級段落且表單保留」

### Requirement: 參賽者頁依語系呈現

參賽者頁（`nextjs-pickball/app/[locale]/matchmaker/players/page.tsx`）的下列文字 SHALL 取自翻譯檔（`players`、`matchmakerLabels`）：
- 頁面標題、參賽者人數、新增按鈕、資料損毀提示。
- 新增與編輯 Dialog 的標題與說明。
- `EmptyRoster`、`PlayerList`、`PlayerCard`、`ResetRosterDialog` 的文字與可及名稱。

`/en` 顯示英文，`/` 與變更前逐字相同。英文的參賽者人數與損毀筆數 MUST 以 ICU plural 處理單複數。刪除確認以 `{name}` 參數帶入姓名，SHALL NOT 以字串相加拼句。

#### Scenario: 英文語系下參賽者卡片

- **GIVEN** 測試語系為 `en`；一位暫停出場、性別為 `female`、強度 3.25 的參賽者
- **WHEN** 渲染 `PlayerCard`
- **THEN** 性別為 `matchmakerLabels.gender.female` 的英文值，強度字樣為英文且數字為 `3.25`；暫停出場標示、恢復出場、編輯、刪除按鈕皆為 `en.json` 的值；卡片文字除姓名外不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerCard.en.test.tsx`，it 名稱「英文語系下參賽者卡片的性別、強度與操作按鈕為英文」

#### Scenario: 英文語系下刪除確認對話框

- **GIVEN** 測試語系為 `en`；名單有一位名為 `Alex` 的參賽者
- **WHEN** 渲染 `PlayerList` 並點擊該參賽者的刪除按鈕
- **THEN** 對話框標題、以 `{ name: "Alex" }` 渲染的確認說明、取消與確定刪除按鈕皆為 `en.json` 的值，不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`，it 名稱「英文語系下刪除確認對話框為英文並帶入參賽者姓名」

#### Scenario: 英文參賽者頁

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 1 位英文姓名的參賽者
- **WHEN** 開啟 `/en/matchmaker/players`，再依序開啟新增參賽者 Dialog 與重置名單確認對話框
- **THEN** 頁面標題、以 `count` 為 1 渲染的人數（單數形）、新增按鈕、Dialog 標題與說明、重置對話框皆為 `en.json` 的值；頁面 `main` 與兩個對話框的文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁的標題、人數、新增與重置對話框為英文」（E2E 驗收，合併前 gate）

#### Scenario: 英文空名單

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單為空
- **WHEN** 開啟 `/en/matchmaker/players`
- **THEN** 空白狀態的標題、說明與新增第一位參賽者按鈕為 `en.json` 的值，以 `count` 為 0 渲染的人數為英文
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁的空名單狀態為英文」（E2E 驗收，合併前 gate）

#### Scenario: 英文參賽者頁在窄螢幕不溢出

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 2 位英文姓名的參賽者
- **WHEN** 以 320px 與 375px 寬開啟 `/en/matchmaker/players`，並開啟新增參賽者 Dialog
- **THEN** 兩種寬度下頁面都沒有水平捲動，也就是 `document.documentElement.scrollWidth` 不大於 `clientWidth`；參賽者卡片的按鈕與三顆快速帶入按鈕都沒有文字溢出
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出」（E2E 驗收，合併前 gate）

### Requirement: 參賽者表單依語系呈現

`PlayerForm` 的欄位標籤、placeholder、性別選項、驗證錯誤訊息、取消與送出按鈕，以及新增模式的分級表提示 SHALL 取自翻譯檔。分級表提示 MUST 以 `t.rich` 把連結與視覺隱藏的「另開分頁」嵌在同一則訊息內，SHALL NOT 拆成多段字串拼接。連結的 `href`、`target`、`rel` 與 `/en` 前綴行為不變。英文提示同樣 SHALL NOT 宣稱強度分數等同實力分級或任何外部等級制度。

#### Scenario: 英文語系下表單欄位與按鈕

- **GIVEN** 測試語系為 `en`
- **WHEN** 以新增模式渲染 `PlayerForm`，並展開性別選單
- **THEN** 姓名、性別、兩個漸層色、強度分數的標籤與可及名稱，姓名 placeholder，三個性別選項，取消與送出按鈕，皆為 `en.json` 的值；以編輯模式渲染時送出按鈕為「儲存變更」的英文值
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下表單欄位、性別選項與送出按鈕為英文」

#### Scenario: 英文語系下驗證錯誤訊息

- **GIVEN** 測試語系為 `en`
- **WHEN** 姓名留空送出；再填姓名、把強度改為 `9` 送出；再把強度改為非數字送出
- **THEN** 依序顯示 `players.form` 中姓名、強度範圍、強度非數字三則錯誤的英文值，不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下驗證錯誤訊息為英文」

#### Scenario: 英文語系下分級表提示與連結

- **GIVEN** 測試語系為 `en`
- **WHEN** 以新增模式渲染 `PlayerForm`
- **THEN** 提示段落的文字不含中日韓字元；其中有一個連結，可及名稱以 `en.json` 的分級表連結文字開頭並含「另開分頁」的英文值，`href` 為 `/#levels`、`target` 為 `_blank`、`rel` 含 `noopener`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下新增模式的分級表提示與連結為英文且另開分頁」

#### Scenario: 中文表單與提示逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的表單測試
- **THEN** 提示文案、連結可及名稱「實力分級表（另開分頁）」與快速帶入按鈕文字與變更前逐字相同
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「新增模式在強度分數下方提示參考實力分級表並另開分頁」「編輯模式不顯示實力分級表提示」「表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕」

#### Scenario: 英文參賽者頁的分級表連結帶語系前綴

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/matchmaker/players`，以 `en.json` 的值找到新增參賽者按鈕與 Dialog
- **THEN** Dialog 內可及名稱含分級表連結英文值的連結，`href` 符合 `^/en/?#levels$`，`target` 為 `_blank`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文語系的實力分級表連結帶 /en 前綴」（E2E 驗收，合併前 gate）

### Requirement: 英文快速帶入名稱與英文實力分級表一致

英文語系下，三顆快速帶入按鈕 SHALL 顯示「<英文級別名稱> <兩位小數分數>」，分數仍為 1.00、3.00、5.00。英文級別名稱 MUST 等於 `nextjs-pickball/data/guide/skillLevels.en.ts` 中同分數（`level` 為 `1.0`、`3.0`、`5.0`）那筆的 `name`。理由同「快速帶入強度分數」：主持人對照英文分級表時，同一分數不得有兩個名字。中文按鈕文字與變更前逐字相同，仍與 `skillLevels.ts` 綁定。

#### Scenario: 英文快速帶入名稱與英文分級表同分數的名稱一致

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `PlayerForm`，以 `/^(.*) (\d\.\d{2})$/` 拆解三顆快速帶入按鈕的文字
- **THEN** 三顆的分數依序為 `1.00`、`3.00`、`5.00`；每顆的名稱等於 `skillLevelsEn` 中 `level` 為該分數一位小數者的 `name`；文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下快速帶入的級別名稱與英文實力分級表同分數的分類名稱一致」

#### Scenario: 中文快速帶入名稱仍與中文分級表一致

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的快速帶入對照測試
- **THEN** 三顆按鈕的名稱與 `skillLevels` 同分數的 `name` 相同
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」

### Requirement: 參賽者的新增、編輯與刪除

系統 SHALL 提供純函式 `addPlayer`、`updatePlayer`、`removePlayer` 操作名單，且 MUST 為不可變操作 —— 回傳新的名單物件，SHALL NOT 就地修改傳入的陣列。

`id` 與 `createdAt` MUST 由呼叫端注入，SHALL NOT 於函式內部呼叫 `crypto.randomUUID()` 或 `new Date()` —— 內部產生會使回傳值每次不同，測試只能寬鬆斷言而失去驗證力（見 design Decision 4）。

新增時若未提供顏色，系統 SHALL 自動配色。刪除單一參賽者 MUST 經使用者確認（`prd.md` 第 10 節）。

實作位於 `nextjs-pickball/lib/matchmaker/roster.ts`。

#### Scenario: 新增參賽者

- **GIVEN** 一份空名單
- **WHEN** 呼叫 `addPlayer(roster, input, { id: "p1", now: "2026-08-15T00:00:00.000Z" })`
- **THEN** 回傳含一筆參賽者的**新**陣列，其 `id` 與 `createdAt` 為注入值，`restCount`／`gamesPlayed` 為 0，`isActive` 為 `true`，且原陣列未被修改
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「addPlayer 回傳新陣列且不修改原陣列，id 與 createdAt 取自注入值」

#### Scenario: 編輯既有參賽者

- **GIVEN** 名單中存在 `id` 為 `"p1"` 的參賽者
- **WHEN** 呼叫 `updatePlayer(roster, "p1", { rating: 4.5 })`
- **THEN** 該筆的 `rating` 變為 `4.5`，其餘欄位與其他參賽者不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「updatePlayer 只改指定欄位，其餘欄位與他人不受影響」

#### Scenario: 編輯不存在的 id

- **WHEN** 對不存在的 `id` 呼叫 `updatePlayer`
- **THEN** 回傳的名單與原名單內容相等，SHALL NOT 新增任何參賽者
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「updatePlayer 遇到不存在的 id 時不新增也不改動」

#### Scenario: 刪除參賽者後其餘參賽者順序不變

- **GIVEN** 名單中有三位參賽者
- **WHEN** 呼叫 `removePlayer(roster, "p2")`
- **THEN** 回傳僅含另外兩位的新陣列，順序不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「removePlayer 移除指定 id 並保持其餘順序」

#### Scenario: 強度分數 round 至兩位小數

- **WHEN** 以 `rating: 3.456` 新增或編輯
- **THEN** 儲存值為 `3.46`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.test.ts`，it 名稱「rating 寫入前 round 至兩位小數」

### Requirement: 新增參賽者時休息次數取出場中參賽者的最小值

`addPlayer` SHALL 把新參賽者的 `restCount` 設為新增前名單中出場中（`isActive` 為 `true`）參賽者 `restCount` 的最小值，由 `@pickball/core/matchmaker/rest-baseline` 的 `restCountOnJoin` 計算；名單沒有出場中參賽者時為 `0`。這是新增時的初始值，不屬於「參賽者資料模型」所稱的累加，schema 的 `.default(0)` 不變；`gamesPlayed` 仍從 `0` 起算。CSV 匯入（`applyRosterImport`，本機與雲端皆逐列經 `addPlayer`）同樣適用。不經 `addPlayer` 的 JSON 備份還原、`POST /api/import` 與 `POST /api/import/append` SHALL 保留資料中的原值。

#### Scenario: 新增參賽者時休息次數取出場中參賽者的最小值

- **GIVEN** 名單 p1（出場中，`restCount` 4）、p2（出場中，6）、p3（暫停出場，1）
- **WHEN** 呼叫 `addPlayer(roster, input, { id: "p4", now })`
- **THEN** p4 的 `restCount` 為 `4`、`gamesPlayed` 為 `0`、`isActive` 為 `true`；p1～p3 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「addPlayer 的休息次數取出場中參賽者休息次數的最小值」

#### Scenario: 名單只有暫停出場者時新增參賽者的休息次數為 0

- **GIVEN** 名單只有 p1（暫停出場，`restCount` 5）
- **WHEN** 呼叫 `addPlayer` 新增 p2
- **THEN** p2 的 `restCount` 為 `0`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「名單只有暫停出場者時 addPlayer 的休息次數為 0」

#### Scenario: CSV 匯入的新參賽者休息次數取出場中參賽者的最小值

- **GIVEN** 名單 p1（出場中，`restCount` 3）、p2（出場中，7）；一份含兩列的合法名單 CSV
- **WHEN** 以 `applyRosterImport(roster, parsed, { ids: ["n1", "n2"], now })` 匯入
- **THEN** n1、n2 的 `restCount` 皆為 `3`；p1、p2 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/roster.rest-baseline.test.ts`，it 名稱「CSV 匯入的新參賽者休息次數取出場中參賽者的最小值」

### Requirement: 接龍文字的解析

`nextjs-pickball/lib/matchmaker/roll-call.ts` 的 `parseRollCall(text)` SHALL 為純函式，回傳姓名（含行號與同行者數）、重複的名字、空號數與未採用的行；未採用的原因與失敗訊息 MUST 為 `players` namespace 的翻譯 key（`MessageDescriptor`）。

任一行帶編號時只取編號行，否則逐行取。編號格式、附註剝除、截斷與「不是名字」的判定 MUST 依 design D2 的規則表（名字最後的數字例外，依「接龍姓名最後的數字」），且 MUST NOT 比對任何中文關鍵字。`+N` 只計入同行者數，SHALL NOT 產生姓名。去除重複後的姓名超過 `MAX_PLAYERS_PER_IMPORT`（500）個時 MUST 回傳失敗。

#### Scenario: 編號接龍取出姓名並略過標題、說明與空號

- **GIVEN** 文字（`\n` 為換行）`#接龍 週六匹克球\n12/14（六）19:00-21:00\n地點：大安運動中心\n例：王小明\n\n1. 王小明\n2. 李大華\n3. Amy\n4.\n5. `
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `王小明`（第 6 行）、`李大華`、`Amy`；空號 2；第 1～4 行為未採用，原因皆為 `rollCall.reasonUnnumbered`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S1：LINE 接龍取出編號姓名，略過標題、說明、例句與空號」

#### Scenario: 各種編號格式皆可辨識

- **GIVEN** 十一行，編號依序為 `1、`、`2)`、`(3) `、`（４）`、`５．`、`6 `、`7️⃣`、`⑧ `、`9.`、`🔟 `、`11。`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 十一行皆取出姓名，沒有未採用的行
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S2：辨識半形全形數字、頓號、括號、數字後空白、圈號與 keycap 編號」

#### Scenario: 附註剝除且 +N 記為未具名的同行者

- **GIVEN** `1. 王小明+1\n2. 李大華 ＋2\n3. Amy(晚到)\n4. 陳一（19:30到）\n5. 林二 @小林\n6. 張三🎾🔥\n7. @Bob\n8. 黃四 晚到\n9. +1`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `王小明`（同行者 1）、`李大華`（2）、`Amy`、`陳一`、`林二`、`張三`、`Bob`、`黃四`；第 9 行為空號；同行者合計 4；沒有任何姓名含 `+`、括號、`@` 或表情符號
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S3：剝除括號附註、@ 提及與表情符號，+N 記為未具名的同行者」

#### Scenario: 姓名內的空白依是否含漢字處理

- **GIVEN** `1. Amy Chen\n2. bob\n3. Carol Lee (late)\n4. 王 小明\n5. 歐陽 娜娜`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `Amy Chen`、`bob`、`Carol Lee`、`王 小明`、`歐陽`（第一個空白前的片段含漢字且至少兩個字才截斷）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S4：英文姓名保留空白，含漢字的姓名依第一個空白截斷規則處理」

#### Scenario: 沒有編號時逐行解析

- **GIVEN** `週六打球名單\n王小明\n李大華\n\n- Amy\n費用：150\n@Bob`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名依序為 `週六打球名單`、`王小明`、`李大華`、`Amy`、`Bob`；第 6 行為未採用，原因為 `rollCall.reasonNotName`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S5：沒有編號行時逐行解析並略過不像姓名的行」

#### Scenario: 重複的名字只計一次

- **GIVEN** `1. 王小明\n2. 李大華\n3. 王小明\n4. 王小明 +1`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `王小明`（第 1 行，同行者 1）、`李大華`；重複為第 3、4 行的 `王小明`；同行者合計 1
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S6：重複的名字只保留第一次，重複行的同行者仍計入」

#### Scenario: 不像姓名的編號行列為未採用

- **GIVEN** `1. 王小明\n2. 19:00 前到場\n3. 請準時！\n4. 🎾🎾\n5. 這是一段很長很長很長很長很長很長的說明文字\n6. #補位\n7. ~~~`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名只有 `王小明`；第 2、3、5、6、7 行為未採用，原因為 `rollCall.reasonNotName`（參數 `max` 為 20）；第 4 行為空號
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S7：不像姓名的編號行列為未採用，只有表情符號的編號行為空號」

#### Scenario: 全形空白與換行符號不影響解析

- **GIVEN** 以 `\r\n` 分行的 `1.　王小明　`（含全形空白）與 `2. 李大華  `，結尾另有一個空行
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `王小明`（第 1 行）、`李大華`（第 2 行），沒有未採用的行
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S8：全形空白、行尾空白與 CRLF 不影響解析」

#### Scenario: 英文接龍以同一套規則解析

- **GIVEN** `Saturday pickleball sign-up\nTime: 7-9 pm\n1. Amy\n2. Bob +1\n3.`
- **WHEN** 呼叫 `parseRollCall`
- **THEN** 姓名為 `Amy`、`Bob`（同行者 1）；空號 1；第 1、2 行為未採用（`rollCall.reasonUnnumbered`）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S9：英文接龍以同一套規則解析」

#### Scenario: 姓名超過上限時拒絕

- **GIVEN** 以程式產生 500 個與 501 個互不相同、不含數字的姓名，各自組成編號接龍
- **WHEN** 分別呼叫 `parseRollCall`
- **THEN** 500 個時成功且有 500 個姓名；501 個時失敗，原因為 `{ key: "rollCall.tooManyNames", params: { max: 500 } }`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S10：姓名恰為 500 個時照常解析，501 個時回傳超過上限」

#### Scenario: 空白或只有標題的文字沒有任何姓名

- **WHEN** 分別以 `""`、`"   \n\n"`、`#接龍\n地點：大安` 呼叫 `parseRollCall`
- **THEN** 三者皆成功且沒有任何姓名；第三則的兩行為未採用（`rollCall.reasonNotName`）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「樣本 S11：空白或只有標題的文字沒有任何姓名」

#### Scenario: 解析結果的翻譯 key 在兩個翻譯檔皆存在

- **WHEN** 收集 S1、S7、S10 結果中的所有翻譯 key
- **THEN** 每個 key 都存在於 `messages/zh-TW.json` 與 `messages/en.json` 的 `players` namespace
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「解析結果的翻譯 key 在兩個翻譯檔的 players namespace 皆存在」

### Requirement: 接龍姓名與名單的比對

`previewRollCall(roster, parsed)` SHALL 為純函式，把姓名分為：到場（標記原為暫停者「恢復出場」）、未列在接龍上的出場中參賽者、名單上沒有的新名字、需要確認。

比對 MUST 與既有姓名規則一致：`trim` 後完全相同才算同一人，大小寫、全形半形與中間空白不同即為不同人。名單上同名多人時 SHALL NOT 自動判定；新名字與名單某人只差在 NFKC、大小寫或空白時，該新名字預設不勾選；名單上那位若未被任何姓名完全相符，列入需要確認（已完全相符者仍為到場，不列入需要確認）。列入需要確認者 MUST NOT 列為到場或未到。已暫停且未列在接龍上者不列入任何一類。

#### Scenario: 完全相符者列為到場

- **GIVEN** 名單 p1 `王小明`（出場中）、p2 `李大華`（暫停出場）、p3 `Amy`（出場中）等八位（design D4 的比對夾具）；接龍 `1. 王小明\n2. 李大華 +1\n3. 張三\n4. bob\n5. 新人甲\n6. Amy`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 到場依接龍順序為 p1（不恢復）、p2（恢復出場、同行者 1）、p3（不恢復）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「完全相符者列為到場，原為暫停者標記恢復出場」

#### Scenario: 未列在接龍上的出場中參賽者

- **GIVEN** 同上夾具：p4 `陳一`（出場中）、p5 `林二`（暫停出場）皆未列在接龍上
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 未到只有 p4；p5 不在任何一類
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「未列在接龍上的出場中參賽者列為未到，已暫停者不列入」

#### Scenario: 名單上沒有的名字列為新名字

- **GIVEN** 同上夾具
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 新名字依序為 `bob`（相近於 `Bob`、預設不勾選）、`新人甲`（無相近者、預設勾選）
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單上沒有的名字列為新名字並預設勾選」

#### Scenario: 名單上同名多人時不自動判定

- **GIVEN** 同上夾具：p6 `張三`（出場中）、p7 `張三`（暫停出場），接龍有 `張三`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認含 `{ kind: "sameName", name: "張三", count: 2 }`；p6、p7 不在到場與未到
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單上同名多人時列入需要確認且不列為到場或未到」

#### Scenario: 寫法相近時不自動判定

- **GIVEN** 同上夾具：p8 `Bob`（出場中），接龍有 `bob`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認含 `{ kind: "similar", name: "Bob", pasted: "bob" }`；p8 不在未到；新名字 `bob` 預設不勾選
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「只是寫法相近時列入需要確認，新名字預設不勾選」

#### Scenario: 接龍同時有完全相符與寫法相近的名字時，相近的新名字不勾選

- **GIVEN** 名單有 `Amy`（出場中），接龍有 `1. Amy`、`2. amy`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** `Amy` 為到場、不在需要確認；新名字 `amy` 預設不勾選並帶 `similarTo`（`Amy`），不會新增重複的參賽者
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「接龍同時有完全相符與寫法相近的名字時，相近的新名字預設不勾選」

#### Scenario: 同名的多位成員遇到寫法相近的名字時只列一筆需要確認

- **GIVEN** 名單有兩位 `Bob`（出場中），接龍有 `1. bob`
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 需要確認只含一筆 `{ kind: "similar", name: "Bob", pasted: "bob" }`，不出現內容相同的重複項
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「同名的多位成員遇到寫法相近的名字時，需要確認只列一筆」

#### Scenario: 預覽帶出同行者、空號、重複與未採用的行

- **GIVEN** 解析結果有同行者合計 3、空號 1、重複 1 筆、未採用 2 行
- **WHEN** 呼叫 `previewRollCall`
- **THEN** 預覽的同行者合計、空號、重複與未採用的行與解析結果相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「預覽帶出同行者總數、空號、重複與未採用的行」

---

### Requirement: 點名寫入的變更與休息次數基準

`rollCallChanges(roster, preview, { pauseAbsent, addNames })` SHALL 回傳 `updates`（依名單順序）與 `additions`：到場且原為暫停者 `{ isActive: true, restCount }`；`pauseAbsent` 為真時未到者 `{ isActive: false }`（`restCount` 不變）；`addNames` 中的新名字為 `{ name, gender: "other", rating: 3 }`，不帶顏色。

一次點名視為同時發生：恢復出場的 `restCount` MUST 為 `restCountOnJoin(持續出場者, id, 本人值)`，持續出場者為點名前出場中、點名後仍出場者。新名字由呼叫端在套用 `updates` 之後經 `addPlayer` 依序新增。結果 MUST NOT 依接龍順序而不同。設為暫停者若正在本輪出賽，沿用既有暫停出場規則，SHALL NOT 另訂規則。

#### Scenario: 恢復出場以持續出場者的最小值為基準

- **GIVEN** A（出場中，`restCount` 4）、B（出場中，6）、C（出場中，2）、D（暫停，1）、E（暫停，9）；接龍 `1. A\n2. B\n3. D\n4. E\n5. N`
- **WHEN** 以 `pauseAbsent: true`、`addNames: ["N"]` 呼叫
- **THEN** `updates` 為 C `{ isActive: false }`、D `{ isActive: true, restCount: 4 }`、E `{ isActive: true, restCount: 9 }`；`additions` 為 N
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「恢復出場的休息次數以點名前後皆出場者的最小值為基準」

#### Scenario: 名字順序不影響結果

- **GIVEN** 同上名單，接龍改為 `1. N\n2. E\n3. D\n4. B\n5. A`
- **WHEN** 以相同選項呼叫
- **THEN** 回傳值與上一個 Scenario 完全相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名字順序不同時點名的變更完全相同」

#### Scenario: 沒有持續出場者時保留本人的休息次數

- **GIVEN** A（出場中，3）、D（暫停，1）、E（暫停，5）；接龍 `1. D\n2. E`
- **WHEN** 以 `pauseAbsent: true` 呼叫
- **THEN** A 設為暫停；D 的 `restCount` 為 1、E 為 5
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「沒有點名前後皆出場者時恢復出場保留本人的休息次數」

#### Scenario: 關閉未到者設為暫停

- **GIVEN** 第一個 Scenario 的名單與接龍
- **WHEN** 以 `pauseAbsent: false` 呼叫
- **THEN** 沒有 C 的變更；C 仍出場而計入持續出場者，D 的 `restCount` 為 2、E 為 9
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「關閉未到者設為暫停時不產生暫停的變更」

#### Scenario: 只新增勾選的新名字

- **GIVEN** 新名字 `新人甲`、`新人乙`
- **WHEN** 以 `addNames: ["新人乙"]` 呼叫
- **THEN** `additions` 恰為 `[{ name: "新人乙", gender: "other", rating: 3 }]`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「只新增勾選的新名字並帶預設性別與強度」

#### Scenario: 重貼同一段文字沒有任何變更

- **GIVEN** 第一個 Scenario 的變更已以 `updatePlayer`、`addPlayer` 套用到名單
- **WHEN** 以同一段接龍再次預覽並以新名字全選呼叫
- **THEN** `updates` 與 `additions` 皆為空
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「套用變更後以同一段文字再點名沒有任何變更」

#### Scenario: 名單已與接龍一致時沒有變更

- **GIVEN** 名單全員出場中且恰為接龍上的名字
- **WHEN** 呼叫 `rollCallChanges`
- **THEN** `updates` 與 `additions` 皆為空
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名單與接龍一致時變更為空」

---

### Requirement: 參賽者頁的接龍點名入口與預覽

參賽者頁 SHALL 在「新增參賽者」與「重置名單」之間提供「貼上接龍點名」，空名單時亦同。對話框 `RollCallDialog` 先貼文字，按「預覽」後顯示：到場、未到（附「將他們設為暫停出場」開關，預設開啟）、新名字（逐一勾選，附預設值說明）、需要確認、同行者、重複、空號與未採用的行。

只有按「確認點名」才 MUST 以預覽當下的結果呼叫 `onApply(changes)`；頁面依序以 `updatePlayer`、`addPlayer` 套用。取消、關閉或返回修改 SHALL NOT 改變名單。沒有變更時確認鈕 MUST 停用並說明；找不到名字或超過上限時 MUST 以 `role="alert"` 顯示且不進入預覽。

#### Scenario: 預覽列出各區

- **GIVEN** 比對夾具與含空號、重複、未採用行的接龍
- **WHEN** 貼上並按「預覽」
- **THEN** 依序出現到場、未到、新名字、需要確認各區與其名字；同行者、空號、重複與未採用的行各有說明；新名字區顯示預設值說明
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「貼上接龍後預覽列出到場、未到、新名字、需要確認、同行者與未採用的行」

#### Scenario: 確認點名依勾選與開關套用

- **GIVEN** 已預覽，取消勾選一個新名字並關閉「將他們設為暫停出場」
- **WHEN** 按「確認點名」
- **THEN** `onApply` 被呼叫一次，參數等於以同樣選項呼叫 `rollCallChanges` 的結果；對話框關閉
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「確認點名依勾選與開關把變更交給 onApply」

#### Scenario: 取消不改變名單

- **WHEN** 預覽後分別按「取消」、關閉對話框、按「返回修改」
- **THEN** `onApply` 皆未被呼叫；返回修改後文字框保留原文字
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「取消、關閉或返回修改都不呼叫 onApply」

#### Scenario: 沒有變更時確認鈕停用

- **GIVEN** 名單已與接龍一致
- **WHEN** 預覽
- **THEN** 「確認點名」停用，並顯示 `rollCall.noChanges`
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「沒有任何變更時確認點名停用並顯示說明」

#### Scenario: 找不到名字或超過上限

- **WHEN** 分別貼上只有標題的文字與 501 個姓名後按「預覽」
- **THEN** 前者以 `role="alert"` 顯示 `rollCall.noNames`、後者顯示 `rollCall.tooManyNames`；皆停留在文字框
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.test.tsx`，it 名稱「找不到名字或超過上限時顯示訊息且不進入預覽」

#### Scenario: 本機模式點名後名單與 LocalStorage 更新

- **GIVEN** 訪客；`matchmaker:roster:v1` 有 A（出場中，4）、B（出場中，6）、C（出場中，2）、D（暫停，1）
- **WHEN** 在參賽者頁以 `1. A\n2. B\n3. D\n4. 新人` 點名並確認
- **THEN** C 暫停出場、D 恢復出場且 `restCount` 4；`新人` 為出場中、性別 `other`、強度 3、`restCount` 4；LocalStorage 與畫面一致
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「本機模式點名後名單與 LocalStorage 依預覽更新，新參賽者的休息次數取點名後出場中者的最小值」

#### Scenario: 空名單時點名建立名單

- **GIVEN** 訪客、名單為空
- **WHEN** 以 `1. 甲\n2. 乙` 點名並確認
- **THEN** 名單為 `甲`、`乙`，`restCount` 皆為 0，兩人配色不同
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「名單為空時仍可點名並新增所有名字」

#### Scenario: E2E 預覽後確認才更新名單

- **GIVEN** 訪客，名單預置四位
- **WHEN** 貼上接龍、預覽後取消；再貼一次、取消勾選一個新名字後確認
- **THEN** 取消後 `matchmaker:roster:v1` 逐字不變；確認後卡片與儲存內容符合預覽，未勾選的名字未新增
- **驗收**：`nextjs-pickball/tests/e2e/specs/roll-call.spec.ts`，test 名稱「貼上接龍點名：預覽後確認才更新名單，取消則不變」

---

### Requirement: 雲端模式的接龍點名

雲端模式 SHALL NOT 新增端點：點名的每筆變更經名單 store 既有的 `updatePlayer`、`addPlayer`，以每筆一個佇列送出 `PUT /api/matchmaker/players/:id`（新名字為 `version: 0`），SHALL NOT 使用 `POST /api/matchmaker/players/import`。畫面 MUST 樂觀更新；失敗依「多筆使用者資料的逐筆版本化契約」呈現：失敗自動重試、409 時重新載入整份名單並回報 `conflict`、其餘拒絕回報 `rejected`。未生效的變更由使用者重貼同一段文字補上；已生效者不再產生變更，新名字不會重複新增。

#### Scenario: 雲端模式點名逐筆送出

- **GIVEN** 已登入，雲端名單 A（出場中，3，version 1）、B（暫停，1，version 2）、C（出場中，5，version 4）
- **WHEN** 以 `1. A\n2. B\n3. 新人` 點名並確認
- **THEN** 恰送出三個 PUT：B（`version` 2，`isActive` true，`restCount` 3）、C（`version` 4，`isActive` false）、新人（`version` 0，`restCount` 3）；沒有呼叫 `/players/import`；全部回應後 `syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「雲端模式點名以逐筆 PUT 送出狀態變更與新增」

#### Scenario: 雲端模式點名遇到衝突

- **GIVEN** 同上，C 的 PUT 回 409，之後的 GET 回雲端最新名單
- **WHEN** 點名並確認
- **THEN** 名單以 GET 結果取代，`data-sync-status` 為 `conflict`
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.roll-call.test.tsx`，it 名稱「雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突」

#### Scenario: E2E 登入時點名寫入雲端

- **GIVEN** 以測試帳號登入，雲端名單有三位
- **WHEN** 貼上接龍並確認，等待 `synced` 後重新整理
- **THEN** 名單與確認前的預覽一致；本機 `matchmaker:roster:v1` 未改變
- **驗收**：`nextjs-pickball/tests/e2e/user-data/roll-call-sync.spec.ts`，test 名稱「登入時貼上接龍點名後雲端名單依比對結果更新」

---

### Requirement: 接龍點名依語系呈現

「貼上接龍點名」入口、對話框、預覽各區、預設值說明與訊息 MUST 取自 `players.rollCall` 翻譯；英文語系下 SHALL NOT 出現中日韓字元（使用者貼上的名字除外）。解析與比對規則不依語系改變。

#### Scenario: 英文語系的點名對話框

- **GIVEN** `setTestLocale("en")`，名單與接龍皆為英文名字
- **WHEN** 開啟對話框、貼上並預覽
- **THEN** 標題、按鈕、各區標題、預設值說明與未採用原因皆為 `en.json` 的值
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.en.test.tsx`，it 名稱「英文語系下點名對話框與預覽為英文」

#### Scenario: E2E 英文語系點名

- **GIVEN** 訪客，名單預置英文名字
- **WHEN** 在 `/en/matchmaker/players` 點名並確認
- **THEN** 對話框文字取自 `en.json`、不含中日韓字元；確認後名單更新
- **驗收**：`nextjs-pickball/tests/e2e/i18n/roll-call.spec.ts`，test 名稱「英文語系的接龍點名對話框、預覽與結果為英文」

### Requirement: 參賽者對話框在矮視窗可完整操作

新增、編輯與刪除參賽者的對話框 MUST 完整位於視窗內：高度上限為視窗可視高度減 2rem，內容超過時在框內捲動，使送出、取消與關閉都捲得到、點得到。此上限與捲動 SHALL 由共用的 `DialogContent` 與 `AlertDialogContent` 提供；已自訂高度上限的對話框（貼上接龍、分享看板）MUST 維持自己的上限與固定標題。

右上角關閉鈕的可點擊範圍 MUST 至少 44×44px，圖示的大小與位置 SHALL NOT 改變。送出後驗證失敗時，焦點 MUST 移到表單最上方的錯誤訊息，使它捲入可視範圍；表單欄位、驗證規則與送出流程不變。

#### Scenario: 高度上限與框內捲動

- **WHEN** 渲染開啟中的 `DialogContent` 與 `AlertDialogContent`
- **THEN** 兩者都帶 `max-h-[calc(100dvh-2rem)]` 與 `overflow-y-auto`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「對話框與確認框都有視窗高度上限並可在框內捲動」

#### Scenario: 已自訂高度的對話框不受影響

- **WHEN** 以 `className="flex max-h-[90dvh] flex-col"` 渲染 `DialogContent`
- **THEN** 內容帶 `max-h-[90dvh]` 與 `flex`，不帶 `max-h-[calc(100dvh-2rem)]` 與 `grid`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「自訂高度上限的對話框維持自己的設定」

#### Scenario: 關閉鈕的點擊範圍

- **WHEN** 渲染開啟中的 `DialogContent`
- **THEN** 右上角關閉鈕以偽元素向四邊各外擴 14px（`after:absolute after:-inset-3.5`），加上 16px 圖示共 44px；圖示仍為 `size-4`、位置仍為 `top-4 right-4`
- **驗收**：`nextjs-pickball/components/ui/dialog.layout.test.tsx`，it 名稱「對話框關閉鈕的點擊範圍至少 44px」

#### Scenario: 驗證失敗時看得到錯誤訊息

- **WHEN** 新增參賽者表單空白送出兩次
- **THEN** 每次送出後焦點都在 `role="alert"` 的錯誤訊息，`onSubmit` 沒有被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「送出後驗證失敗時焦點移到錯誤訊息，再次送出亦同」

#### Scenario: E2E 手機橫放時新增參賽者

- **GIVEN** viewport 分別為 667×375 與 844×390，名單為空
- **WHEN** 開啟新增參賽者對話框，先空白送出，再填姓名、選性別「女」、選強度後點送出
- **THEN** 對話框的 bounding box 完整位於視窗內；空白送出後錯誤訊息完整在可視範圍內；性別選項點得到；送出後該參賽者出現在名單，焦點在頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「手機橫放時可捲動新增參賽者對話框並送出」（E2E 驗收，合併前 gate）

#### Scenario: E2E 點關閉圖示旁邊也能關閉

- **GIVEN** viewport 375×553，新增參賽者對話框已開啟
- **WHEN** 點關閉圖示中心向左、向下各 16px 的位置（圖示範圍外、點擊範圍內）
- **THEN** 對話框關閉，焦點回到頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「直向小螢幕的對話框疊在導覽列之上且關閉鈕容易點中」（E2E 驗收，合併前 gate）

### Requirement: 參賽者對話框關閉後還原焦點

新增、編輯與刪除參賽者的對話框關閉後（送出、取消、關閉鈕或 Esc），鍵盤焦點 MUST 回到開啟它的按鈕；該按鈕已不在畫面上時（確認刪除該列，或由空名單入口新增成功）MUST 移到名單標題，SHALL NOT 落到 `body`。

開啟者 MUST 取自點擊事件的按鈕，SHALL NOT 依賴開啟當下的 `document.activeElement`：部分瀏覽器以指標點擊時不讓按鈕取得焦點。還原焦點 SHALL NOT 捲動頁面。名單標題以 `tabIndex={-1}` 接收焦點，不進入 Tab 順序。

#### Scenario: 還原規則

- **WHEN** 對話框關閉時，開啟的按鈕仍在文件中；另測按鈕已移除；另測按鈕與替代元素都不存在
- **THEN** 依序為焦點在該按鈕、焦點在替代元素、不丟出錯誤；三者都取消事件的預設行為，且取得焦點時不捲動
- **驗收**：`nextjs-pickball/lib/dialogFocus.test.ts`，it 名稱「開啟的按鈕還在時焦點回到它且不捲動頁面」「開啟的按鈕已移除時焦點移到替代元素」「沒有可還原的元素時只取消預設行為」

#### Scenario: 取消新增

- **GIVEN** 名單有參賽者
- **WHEN** 由頁首開啟新增對話框後按 Esc
- **THEN** 焦點在頁首的「新增參賽者」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「取消新增參賽者後焦點回到頁首的新增按鈕」

#### Scenario: 由空名單入口新增

- **GIVEN** 名單為空
- **WHEN** 由「新增第一位參賽者」開啟後取消；再次開啟並新增成功
- **THEN** 取消後焦點在該入口；新增成功後該入口消失，焦點在名單標題
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「由空名單入口取消時焦點回到入口，新增成功後移到名單標題」

#### Scenario: 編輯後

- **GIVEN** 名單有兩位參賽者
- **WHEN** 開啟第二位的編輯對話框並儲存
- **THEN** 焦點在第二位那一列的「編輯」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「編輯參賽者後焦點回到該列的編輯按鈕」

#### Scenario: 刪除後

- **GIVEN** 名單只有一位參賽者
- **WHEN** 開啟刪除確認後取消；再次開啟並確認刪除
- **THEN** 取消後焦點在該列的「刪除」；確認後名單為空，焦點在名單標題
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「取消刪除後焦點回到刪除按鈕，確認刪除後移到名單標題」

#### Scenario: 點擊未讓按鈕取得焦點

- **GIVEN** 開啟對話框的點擊沒有讓按鈕取得焦點（開啟當下焦點在 `body`）
- **WHEN** 關閉對話框
- **THEN** 焦點仍回到該按鈕
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.focus.test.tsx`，it 名稱「點擊未讓按鈕取得焦點時仍能還原」

#### Scenario: E2E 刪除名單最後一位

- **GIVEN** viewport 375×667，名單有 12 位參賽者
- **WHEN** 捲到底刪除最後一位並確認
- **THEN** 焦點在名單標題，頁面仍停在下方（`scrollY` 大於 0）
- **驗收**：`nextjs-pickball/tests/e2e/specs/dialog-small-viewport.spec.ts`，test 名稱「刪除名單最後一位後焦點在名單標題且頁面不跳到頂端」（E2E 驗收，合併前 gate）

### Requirement: 對戰頁的接龍點名入口

對戰頁的空白球場狀態沒有可出場參賽者時 SHALL 提供「貼上接龍點名」，與參賽者頁使用同一個 `RollCallDialog`；解析、比對、預覽與確認規則不變。兩頁 MUST 以同一個函式 `applyRollCallChanges` 套用變更：先依序套用全部 `updates`，再依序新增 `additions`（見「點名寫入的變更與休息次數基準」）。

確認後名單有可出場參賽者時，空白狀態 MUST 在同一頁切換為「建立第一輪」。系統 SHALL NOT 自動產生回合，也 SHALL NOT 預填任何名字。取消或關閉 SHALL NOT 改變名單。

#### Scenario: 套用順序

- **WHEN** 以兩筆 `updates` 與兩筆 `additions` 呼叫 `applyRollCallChanges`
- **THEN** 依序呼叫 `updatePlayer` 兩次、`addPlayer` 兩次，參數與傳入的相同
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.apply.test.ts`，it 名稱「先依序套用狀態變更，再依序新增參賽者」

#### Scenario: 空名單時在對戰頁點名並建立第一輪

- **GIVEN** 訪客、名單為空、尚無回合
- **WHEN** 在對戰頁以 `1. 甲\n2. 乙\n3. 丙` 點名並確認，再按「建立第一輪」
- **THEN** 確認後 LocalStorage 的名單依序為甲、乙、丙，仍沒有回合；按下後才產生回合，回合中的參賽者都在名單內
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「名單為空時在對戰頁點名後可直接建立第一輪」

#### Scenario: 全員暫停時在對戰頁點名

- **GIVEN** 訪客，名單為 D（暫停，`restCount` 3）、E（暫停，5）
- **WHEN** 在對戰頁以 `1. D\n2. 新人` 點名並確認
- **THEN** D 恢復出場且 `restCount` 為 3；E 仍為暫停；新人為出場中且 `restCount` 為 3
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「全員暫停時在對戰頁點名會先恢復出場再新增」

#### Scenario: 取消點名

- **GIVEN** 訪客、名單為空
- **WHEN** 在對戰頁貼上接龍並預覽後取消
- **THEN** 名單仍為空，畫面維持「貼上接龍點名」與「加入參賽者」
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「在對戰頁取消點名時名單與空白狀態不變」

#### Scenario: E2E 訪客在手機上貼名單並排出第一輪

- **GIVEN** 訪客、無本機資料，viewport 為 390x844
- **WHEN** 在 `/matchmaker` 貼上四個名字並確認，以鍵盤 Enter 啟動取得焦點的「建立第一輪」，再重新整理
- **THEN** 全程網址不變；空白狀態的兩個入口與「建立第一輪」高度皆不小於 44px，頁面無水平捲動；重新整理後名單與回合不變，沒有 console 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage-roll-call.spec.ts`，test 名稱「訪客在對戰頁貼上接龍後不換頁就能建立第一輪」

#### Scenario: E2E 英文語系在對戰頁點名

- **GIVEN** 訪客、無本機資料，viewport 寬度為 320
- **WHEN** 在 `/en/matchmaker` 貼上英文名字並確認
- **THEN** 入口、對話框與確認後的空白狀態皆為英文，不含中日韓字元，頁面無水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/match-stage-roll-call.spec.ts`，test 名稱「英文對戰頁的接龍點名為英文且窄螢幕不溢出」

### Requirement: 對戰頁點名後的焦點

在對戰頁確認點名、名單因此出現可出場參賽者時，鍵盤焦點 MUST 移到「建立第一輪」：原入口按鈕已從畫面移除，不處理會讓焦點落到文件開頭。點名因雲端名單正在重新載入而未套用時，待名單載入後出現可出場參賽者，焦點 MAY 移到「建立第一輪」，但使用者已把焦點移到其他控制項時 SHALL NOT 移動。沒有確認過點名的名單變動 SHALL NOT 移動焦點。

#### Scenario: 確認點名後焦點移到建立第一輪

- **GIVEN** 空名單的空白球場
- **WHEN** 貼上接龍並確認，等對話框的關閉流程結束
- **THEN** 焦點在「建立第一輪」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「確認點名後焦點移到建立第一輪」

#### Scenario: 其他原因造成的名單變動

- **GIVEN** 空名單的空白球場，焦點在頁面上另一個輸入框
- **WHEN** 名單由父層改為有可出場參賽者
- **THEN** 畫面切換為「建立第一輪」，焦點仍在原輸入框
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「不是點名造成的名單變動不移動焦點」

#### Scenario: 焦點在文件本身時的名單變動

- **GIVEN** 焦點不在任何控制項上，也沒有確認過點名
- **WHEN** 名單由父層改為有可出場參賽者，或開啟頁面時就有可出場參賽者
- **THEN** 顯示「建立第一輪」，焦點仍在文件本身
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「焦點在文件本身時，不是點名造成的名單變動也不移動焦點」

#### Scenario: 點名未套用且焦點已在其他控制項

- **GIVEN** 空名單的空白球場；已確認點名但名單沒有改變，使用者把焦點移到頁面上另一個輸入框
- **WHEN** 名單之後由父層改為有可出場參賽者
- **THEN** 畫面切換為「建立第一輪」，焦點仍在原輸入框
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「點名未套用且焦點已移到其他控制項時不移動焦點」

### Requirement: 雲端模式在對戰頁點名後立刻建立回合

雲端模式在對戰頁點名 SHALL 沿用「雲端模式的接龍點名」的逐筆 `PUT`，SHALL NOT 新增端點。名單與回合各有自己的送出佇列，回合 MAY 先於名單送達；確認後立刻建立第一輪時，回合中的每位參賽者 MUST 都在送出的名單內，全部送達並重新載入後，名單與回合 MUST 與重新載入前一致。

#### Scenario: 回合先於名單送達

- **GIVEN** 已登入、雲端名單為空；名單的 `PUT` 在回合 `PUT` 完成前都不回應
- **WHEN** 在對戰頁點名三位並立刻按「建立第一輪」，之後名單的 `PUT` 才成功，再重新載入頁面
- **THEN** 回合 `PUT` 帶的參賽者 id 都屬於送出的名單；重新載入後三位的名字與回合和之前相同
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.roll-call.test.tsx`，it 名稱「雲端模式點名後立刻建立第一輪，回合先送達時重新載入仍一致」

#### Scenario: E2E 登入時點名後立刻建立第一輪

- **GIVEN** 以測試帳號登入、雲端資料已清空
- **WHEN** 在 `/matchmaker` 點名四位、立刻建立第一輪，等名單與回合的寫入都成功後重新整理
- **THEN** 雲端名單為這四位；雲端回合中的參賽者 id 都在名單內；畫面顯示同一輪
- **驗收**：`nextjs-pickball/tests/e2e/user-data/match-stage-roll-call-sync.spec.ts`，test 名稱「登入時在對戰頁點名並立刻建立第一輪，重新整理後名單與回合一致」

### Requirement: 接龍點名對話框的開團文入口

接龍點名對話框在貼上文字的步驟 SHALL 提供前往開團文產生器的連結，預覽步驟 SHALL NOT 顯示。

#### Scenario: 還沒有接龍文字

- **WHEN** 以兩個語系開啟對話框，貼上文字後按預覽
- **THEN** 貼上步驟有指向 `/signup-post` 的連結，預覽步驟沒有
- **驗收**：`nextjs-pickball/components/matchmaker/RollCallDialog.signup-post.test.tsx`，it 名稱「貼上文字的步驟提供開團文連結，預覽時不顯示」

### Requirement: 接龍姓名最後的數字

`parseRollCall` 取出的名字最後若有一或兩位數字（半形或全形），且緊接在字母或漢字之後，SHALL 視為姓名的一部分並原樣保留。判定 MUST 以剝除附註並依空白截斷後的文字進行；此時數字在其他位置、超過兩位或前面有空白者，SHALL 維持不像姓名的判定。編號與逐行兩種模式 MUST 使用同一條規則。

#### Scenario: 名字最後的一或兩位數字視為姓名

- **GIVEN** 編號接龍依序為 `Amy2`、`小明02`、`小華２`、`Bob3 +1`、`Amy Chen2`、`7號`、`小明2號`、`費用200`、`時間7-9`、`Amy 3.5`、`0912345678`、`Amy 2`、`小強2（晚到）`、`小美3 晚到`、`@Bob2`，以及沒有編號的 `Amy2` 與 `費用200` 兩行
- **WHEN** 分別呼叫 `parseRollCall`
- **THEN** 編號接龍的姓名為前五個（`Bob3` 的同行者 1）與 `小強2`、`小美3`、`Bob2`，其餘七行未採用，原因為 `rollCall.reasonNotName`；沒有編號時姓名只有 `Amy2`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「名字最後緊接的一或兩位數字視為姓名，其他含數字的行仍略過」

#### Scenario: 名字帶數字的參賽者不再誤列為未到

- **GIVEN** 名單有出場中的 `Amy` 與 `Amy2`，接龍為 `1. Amy2` 與 `2. 小明2`
- **WHEN** 解析後呼叫 `previewRollCall`
- **THEN** 到場為 `Amy2`，未到為 `Amy`，新名字為 `小明2` 且預設勾選，沒有需要確認的項目
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名字最後帶數字的參賽者列為到場，不與沒有數字的同名者混淆」

### Requirement: 訪客名單可能被瀏覽器清掉的提示

參賽者頁在本機模式且名單至少有一位參賽者時，若瀏覽器會刪除一段時間沒有操作的網站資料，SHALL 在名單上方顯示提示，說明資料只存在這個瀏覽器、超過 7 天沒有點按或輸入可能被清掉，並提供前往資料頁匯出備份的連結；`/api/session` 回報可登入時，SHALL 在其後另提供前往登入頁的連結，但在 App 內建的瀏覽器 MUST NOT 提供（改到手機瀏覽器登入後看不到這份名單）。連結高度 MUST 至少 44px；登入連結出現時 MUST NOT 移動備份連結。

會刪除的瀏覽器 SHALL 判定為：iPhone、iPad、iPod 上的任何瀏覽器（含以電腦版網站顯示的 iPad），以及 macOS 的 Safari。由主畫面以網頁 App 開啟時 MUST 視為不會刪除。雲端模式、本機備援、名單為空、資料等待中與其他瀏覽器 MUST NOT 顯示。

#### Scenario: 判定會刪除閒置資料的瀏覽器

- **WHEN** 分別以 iPhone 的 Safari、Chrome 與 LINE、iPad、以電腦版網站顯示的 iPad、macOS 的 Safari、Chrome 與 Firefox、Android 的 Chrome、Windows 的 Edge 判定，並以主畫面網頁 App 再判定一次
- **THEN** 前五者與 macOS 的 Safari 為會刪除，其餘為不會；由主畫面開啟時一律為不會
- **驗收**：`nextjs-pickball/lib/idle-storage-deletion.test.ts`，it 名稱「只有 iPhone、iPad 與 macOS 的 Safari 會刪除閒置資料」、「由主畫面開啟時不會刪除」

#### Scenario: 訪客看到提示

- **GIVEN** iPhone 的 Safari；訪客的本機名單有一位參賽者
- **WHEN** 分別以 `zh-TW` 與 `en` 渲染參賽者頁
- **THEN** 顯示該語系的說明，並依序有前往 `/matchmaker/data` 與 `/login?from=/matchmaker/players` 的連結（登入後回到本頁）；以電腦版網站顯示的 iPad 同樣顯示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「訪客在 iPhone 上看到資料可能被清掉的提示」、「以電腦版網站顯示的 iPad 也看到提示」

#### Scenario: 只提供匯出備份的情況

- **WHEN** 環境沒有開放登入、登入狀態仍在讀取，或以 LINE 內建的瀏覽器開啟
- **THEN** 顯示說明與匯出備份的連結，沒有前往 `/login` 的連結
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「不能登入或登入後找不到名單的環境只提供匯出備份」

#### Scenario: 不需要提示的情況

- **WHEN** 名單為空、資料等待中、已登入、處於本機備援、由主畫面以網頁 App 開啟，或瀏覽器為 Android 的 Chrome
- **THEN** 不顯示提示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示」

#### Scenario: 窄螢幕的提示

- **WHEN** 以 iPhone 的 User-Agent、320 寬開啟有一位參賽者的 `/matchmaker/players` 與 `/en/matchmaker/players`
- **THEN** 提示與兩個連結可見、沒有水平捲動，兩個連結在同一列且高度至少 44px，點擊備份連結到達該語系的資料頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/idle-storage-notice.spec.ts`，test 名稱「窄螢幕的提示不溢出，備份連結可到達資料頁」（E2E 驗收，合併前 gate）

### Requirement: 由主畫面開啟而名單為空時的說明

在 iPhone 與 iPad 上由主畫面以網頁 App 開啟時，資料與瀏覽器分開保存。參賽者頁在確認為訪客、名單為空且屬於這種情況時，SHALL 在空白狀態上方說明資料分開保存、之前在瀏覽器建的名單要匯出備份再匯入，並提供前往資料頁匯入備份的連結；`/api/session` 回報可登入時，SHALL 在其後另提供前往登入頁的連結。連結高度 MUST 至少 44px。

是否由主畫面開啟 SHALL 以 `navigator.standalone` 或 `(display-mode: standalone)` 任一成立判定，MUST NOT 只看後者（本站沒有 manifest，WebKit 的 `display-mode` 會固定為 `browser`）；閒置資料提示 SHALL 使用同一份判定。

以一般瀏覽器開啟、macOS、Android（主畫面與瀏覽器共用資料）、名單不為空、登入狀態尚未確認、雲端模式與本機備援 MUST NOT 顯示。

#### Scenario: 判定資料是否與瀏覽器分開

- **WHEN** 分別以 iPhone、iPad、macOS 的 Safari、Android 的 Chrome 與 Windows 的 Edge，由主畫面與由瀏覽器開啟時判定
- **THEN** 只有 iPhone 與 iPad 由主畫面開啟時為分開保存
- **驗收**：`nextjs-pickball/lib/idle-storage-deletion.test.ts`，it 名稱「iPhone 與 iPad 由主畫面開啟時資料分開保存」

#### Scenario: 名單為空時看到說明

- **GIVEN** iPhone 由主畫面開啟，`navigator.standalone` 為 true、`display-mode` 為 `browser`；訪客的本機名單為空
- **WHEN** 分別以 `zh-TW` 與 `en` 渲染參賽者頁
- **THEN** 顯示該語系的說明，並依序有前往 `/matchmaker/data` 與 `/login?from=/matchmaker/players` 的連結；沒有開放登入時只有前者
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx`，it 名稱「由主畫面開啟且名單為空時說明原名單在瀏覽器裡」

#### Scenario: 沒有 manifest 的主畫面 App 不顯示閒置資料提示

- **WHEN** iPhone 由主畫面開啟（只有 `navigator.standalone` 為 true），名單有一位參賽者
- **THEN** 不顯示「超過 7 天可能被清掉」的提示
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.idle-notice.test.tsx`，it 名稱「名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示」

#### Scenario: 不需要說明的情況

- **WHEN** 名單不為空、以瀏覽器開啟、Android、登入狀態讀取中、資料等待中、處於本機備援或已登入
- **THEN** 不顯示說明
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/players/page.home-screen-notice.test.tsx`，it 名稱「名單不為空、以瀏覽器開啟、Android、登入狀態未確認、本機備援或已登入時不顯示」

#### Scenario: 窄螢幕的說明

- **WHEN** 以 iPhone 的 User-Agent、320 寬、主畫面模式開啟 `/matchmaker/players` 與 `/en/matchmaker/players`
- **THEN** 說明與兩個連結可見、沒有水平捲動，連結高度至少 44px，點擊匯入連結到達該語系的資料頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/home-screen-roster-notice.spec.ts`，test 名稱「由主畫面開啟的說明不溢出，匯入連結可到達資料頁」（E2E 驗收，合併前 gate）

### Requirement: 刪除前建議改為暫停

刪除參賽者的確認視窗 SHALL 說明：這一輪還有該員未打完的比賽時，刪除後那一場會送不出比分。該員為出場狀態時 SHALL 另外建議改為暫停，並提供與參賽者卡片同名的「設為暫停」按鈕；按下後 MUST 只切換出場狀態並關閉視窗，SHALL NOT 刪除。該員已暫停時 SHALL NOT 顯示這項建議與按鈕。說明 MUST 屬於視窗的無障礙描述。

#### Scenario: 改為暫停

- **WHEN** 對出場中的參賽者按「刪除」，在確認視窗按「設為暫停」；再對已暫停的參賽者按「刪除」
- **THEN** 前者視窗的描述含兩句說明，按下後切換該員的出場狀態一次、沒有刪除、視窗關閉；後者只有未打完場次的說明，沒有「設為暫停」按鈕；視窗開著時該員已在別處改為暫停，按下「設為暫停」不會變成恢復出場
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`，it 名稱「刪除確認提醒未打完的場次，並可改為暫停而不刪除」
