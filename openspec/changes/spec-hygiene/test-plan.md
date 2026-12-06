# Test Plan: spec-hygiene

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> **本 change 沒有程式碼變更，TDD 不適用**（design「Decision D6」）：不新增、不修改任何 it／test，**不改任何既有測試檔**。下表 Test name 欄列的是 delta Scenario 所引用的**既有** it／test 名稱（逐字照主 spec，改名的只有 Scenario 標題，it／test 名稱不變），一律標 **regression guard（不重跑）**——本 change 不改它們的受測程式碼，也不改測試檔本身；E2E 依 design D7 以「程式碼樹與 F3 gate 相同」取代重跑。
> 本 change 真正的驗收是下方各「指令驗收」表，由 leader 在 tasks §2 執行並記錄。**SHALL NOT 以 mutation 方式製造或宣稱紅燈。**

## site-navbar

### Requirement: navbar 帳號入口於各寬度可見且預留固定寬度（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 帳號入口載入前後導航連結位置不變（既有 `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts`，不改檔） | 帳號入口：session 回應前後導航連結位置不變（只改括註） | 不變；測試以 `header > div > nav ~ *` 的第一個元素取帳號入口，與新括註「緊接在 `<nav>` 之後」一致 | regression guard（不重跑，design D7） | e2e |
| 載入中或未啟用時渲染隱形佔位元素且不含互動元素、佔位元素、登入連結與登出按鈕共用同一組版面 class、登入連結與登出按鈕不在任何斷點隱藏、啟用且未登入時顯示指向 /login 的登入連結、已登入時顯示登出按鈕且 title 含使用者名稱、點擊登出後呼叫 signOut 並重新取得 session（既有 `nextjs-pickball/components/layout/AccountEntry.test.tsx`，不改檔） | 其餘 6 個 unit Scenario（原文照抄） | 不變 | regression guard（不重跑） | unit |
| 未登入時 navbar 顯示登入入口並可前往登入頁、窄螢幕下 navbar 登入入口可前往登入頁（既有 `tests/e2e/specs/auth-session.spec.ts`）；各寬度下帳號入口與五個導航連結皆完整落在視口內且不溢出（既有 `navbar-account-entry.spec.ts`）——皆不改檔 | 其餘 3 個 e2e Scenario（原文照抄） | 不變 | regression guard（不重跑，design D7） | e2e |

指令驗收（tasks 2.1）：

| 檢查 | 方法 | 期望 |
|---|---|---|
| 只改一個括註 | 以 python 從主 spec 取出該 Requirement 整段，與 delta 的 MODIFIED 區塊逐行比對 | 恰 1 行不同，且只差括註字句 |

## backend-database

### Requirement: 對戰分配機參賽者資料表由 migration 建立（RENAMED 暫名 → REMOVED → ADDED 原名）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| matchmaker_players 的 user_id 必須參照既有使用者（既有 `hono-pickball/test/d1-schema.test.ts`，不改檔） | matchmaker_players 的 user_id 必須參照既有使用者（原「user_id 必須參照既有使用者」，只改標題） | 不變 | regression guard（不重跑）：Scenario 改名不影響 it | integration |
| matchmaker_players 可由 migration 建立並寫入讀回、同一使用者的參賽者 id 不可重複，不同使用者可使用相同 id、刪除使用者時其 matchmaker_players 一併刪除（既有 `d1-schema.test.ts`，不改檔） | matchmaker_players 可寫入並讀回、參賽者 id 只在同一使用者內唯一、刪除使用者時連帶刪除其參賽者（原文照抄） | 不變 | regression guard（不重跑） | integration |

指令驗收（tasks 2.1、2.4）：

| 檢查 | 方法 | 期望 |
|---|---|---|
| ADDED 與原 block 只差一個標題 | 以 python 取出主 spec 原 block，與 delta 的 ADDED 區塊逐行比對 | 恰 1 行不同（`#### Scenario:` 標題） |
| 封存後無重複 | `/tmp` APFS 複本 archive 後跑 python 計數法 | `backend-database`：無重複 |
| 封存後位置與內容 | 複本中 `git diff -- openspec/specs/backend-database/spec.md` | 只有該 Requirement 由第 4 條移到檔尾、一個 Scenario 標題 |

## player-roster

### Requirement: 參賽者的新增、編輯與刪除（RENAMED 暫名 → REMOVED → ADDED 原名）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| removePlayer 移除指定 id 並保持其餘順序（既有 `nextjs-pickball/lib/matchmaker/roster.test.ts`，不改檔） | 刪除參賽者後其餘參賽者順序不變（原「刪除參賽者」，只改標題） | 不變 | regression guard（不重跑）：Scenario 改名不影響 it | unit |
| addPlayer 回傳新陣列且不修改原陣列，id 與 createdAt 取自注入值、updatePlayer 只改指定欄位，其餘欄位與他人不受影響、updatePlayer 遇到不存在的 id 時不新增也不改動、rating 寫入前 round 至兩位小數（既有 `roster.test.ts`，不改檔） | 新增參賽者、編輯既有參賽者、編輯不存在的 id、強度分數 round 至兩位小數（原文照抄） | 不變 | regression guard（不重跑） | unit |

指令驗收（tasks 2.1、2.4）：

| 檢查 | 方法 | 期望 |
|---|---|---|
| ADDED 與原 block 只差一個標題 | 以 python 取出主 spec 原 block，與 delta 的 ADDED 區塊逐行比對 | 恰 1 行不同（`#### Scenario:` 標題），原 block 結尾的 `---` 不在 ADDED 內 |
| 封存後無重複 | `/tmp` APFS 複本 archive 後跑 root `CLAUDE.md` 的 python 計數法 | `player-roster`：無重複 |
| 封存後位置與內容 | 複本中 `git diff -- openspec/specs/player-roster/spec.md` | 只有該 Requirement 由第 2 條移到檔尾、一個 Scenario 標題、移除一條 `---` |

## i18n

### Requirement: 各頁 metadata 依語系產生（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依語系回傳 namespace 的 metaTitle 與 metaDescription、namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入（既有 `nextjs-pickball/i18n/page-metadata.test.ts`，不改檔） | helper 依語系取標題與描述（原文照抄） | 不變 | regression guard（不重跑） | unit |
| 各頁 generateMetadata 在中文語系回傳原有的標題與描述、各頁 generateMetadata 在英文語系回傳英文標題與描述、公開內容頁的 generateMetadata 不設定 robots（既有 `nextjs-pickball/app/[locale]/metadata.test.ts`，不改檔） | 各頁 generateMetadata 依語系回傳（原文照抄） | 不變 | regression guard（不重跑） | unit |
| 英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文（既有 `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，不改檔） | 英文各頁的文件標題（原文照抄） | 不變 | regression guard（不重跑，design D7） | e2e |

指令驗收（tasks 2.1、2.3）：

| 檢查 | 方法 | 期望 |
|---|---|---|
| 只加「例如」 | 以 python 比對主 spec 原 block 與 delta 的 MODIFIED 區塊 | 恰 1 行不同，差異為「（`login`」→「（例如 `login`」 |
| 本文字數 | `DO_NOT_TRACK=1 openspec show spec-hygiene --json --deltas-only` | 本文 500 字（≤ 500） |

## 全 change 指令驗收（tasks §2）

| 檢查 | 指令 | 期望 |
|---|---|---|
| strict validate | `DO_NOT_TRACK=1 openspec validate spec-hygiene --strict`；另跑不帶 `--strict` | 0 ERROR，恰 1 個 WARNING：`backend-database` ADDED「對戰分配機參賽者資料表由 migration 建立」Requirement text is very long（design D4 記錄在案的例外；strict 下回報 `has issues`、exit 1）；不帶 `--strict` 為 `Change 'spec-hygiene' is valid` |
| 字數 | `DO_NOT_TRACK=1 openspec show spec-hygiene --json --deltas-only` | `site-navbar` MODIFIED 1,525（與主 spec 原文相同，原本即 > 500、已計入基線 WARNING）；`backend-database` ADDED 826（與主 spec 原文逐字相同；原本即 > 500、已計入基線 WARNING）；`player-roster` ADDED 359；`i18n` MODIFIED 500 |
| 改動範圍 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff main --stat` | 只含 `openspec/changes/spec-hygiene/` |
| 程式碼樹與 F3 gate 相同 | `git -C /Users/m2_24gb/Desktop/project/nextjs-pickball diff ed24983b HEAD -- nextjs-pickball hono-pickball packages` | 無輸出 |
| 封存預演 | `/tmp` APFS 複本 `openspec archive spec-hygiene -y` 後跑 python 計數法與 `openspec validate --specs --strict` | archive 成功（Totals: + 2, ~ 2, - 2, → 2）；四份主 spec 皆無重複；0 ERROR、WARNING 164 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例為繁體中文 it／test 名稱，皆沿用主 spec 既有名稱）
