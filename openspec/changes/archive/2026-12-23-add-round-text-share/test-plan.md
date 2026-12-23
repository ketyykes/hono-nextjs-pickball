# Test Plan: add-round-text-share

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗；模組不存在時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。**既有**：本 change 不改其內容，只確認仍為綠燈，不宣稱紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]` 的路徑要加引號）。

測試資料與替身：
- `round-text.test.ts`：檔內 `makePlayer(id, overrides)`、`makeMatch(courtNumber, teamAIds, teamBIds, overrides)`、`makeRound(overrides)`；姓名預設等於 `P-<id>`。介面文字用檔內固定的替身，例如 `title: (n, format) => "T" + n + " " + format`、`court: (n, a, b) => "C" + n + " " + a + " v " + b`、有比分時再接 ` 11-7`、`resting: (names) => "R " + names`、`link: (url) => "L " + url`、分隔符 `+` 與 `,`、替代姓名 `GONE`，不依賴翻譯。
- `round-text-labels.test.ts`：以 `createTranslator` 取 `matchmakerExport` 翻譯，寫法同 `export-scene-text.test.ts`；期望全文以字面量寫定（design「輸出範例」的兩段）。
- 元件測試：期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`，英文用 `setTestLocale("en")`。`scene` 用檔內最小物件（`courts: []`）。
- 系統分享與剪貼簿：寫法同 `LiveShareSection.share.test.tsx`。`Object.defineProperty(navigator, "share", { configurable: true, value: share })`，`afterEach` 以 `Reflect.deleteProperty` 刪除並 `vi.restoreAllMocks()`；`userEvent.setup()` 會換掉 clipboard，監看要在它之後建立。happy-dom 沒有 `share`，不設定就是不支援。
- `page.round-text.test.tsx`：`useSession`、`next/navigation`、`useRoundStore` 的替身寫法同 `page.new-session.test.tsx`；`useRoundStore` 固定回傳一輪雙打（1 個場地、1 人休息），名單寫入 `localStorage`。

## visual-export

### Requirement: 本輪對戰的分享文字內容

檔案：`nextjs-pickball/lib/matchmaker/round-text.test.ts`（前 7 列）、`nextjs-pickball/components/matchmaker/round-text-labels.test.ts`（後 2 列）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 雙打逐場一行列出場地與兩隊姓名，其後為休息名單與網址 | 雙打的完整內容 | 2 個場次、2 人休息；全文 `toBe` 寫定的 6 行，休息名單依 `restingPlayerIds` 順序 | 真紅燈（模組不存在）：主要路徑 | unit |
| 單打每隊只列一人，沒有人休息時不輸出休息行 | 單打且無人休息 | 全文 `toBe` 寫定內容，標題替身收到 `singles`；沒有 `R ` 開頭的行 | 真紅燈：同上 | unit |
| 已完成場次附比分，計分中與未開打的場次不附 | 已完成場次附比分 | `completed`（11、7）、`scoring`、`pending` 三場；只有第一行含 `11-7` | 真紅燈：同上 | unit |
| 場上球員已離開名單時以替代文字呈現，休息名單則略過 | 球員已離開名單 | 場次行為 `P-a+GONE v P-c+P-d`；休息行只有仍在名單的人；另斷言休息者全部離開時沒有休息行 | 真紅燈：缺人會讓雙打變三人 | unit |
| 姓名內的換行與連續空白合併為一個空白 | 姓名含換行 | 場上姓名 `王\n小明`、休息者 `A \t B`；輸出 `王 小明`、`A B`，行數與正常姓名相同 | 真紅燈：換行會破壞格式 | unit |
| 八個場地的雙打仍為一場一行，不以空格對齊 | 八個場地的雙打 | `C` 開頭的行恰 8 行；32 個姓名（`P-01`～`P-32`，等長以免互為子字串）各出現一次；不符合 `/ {2,}/` | 真紅燈：格式在最長內容下仍固定 | unit |
| 文字不含強度與休息次數，也不修改輸入 | 不外洩其他欄位也不修改輸入 | 強度 7.654、休息次數 987；文字不含 `7.654`、`987`、`male`；呼叫前以 `structuredClone` 留底，呼叫後 `toEqual` | 真紅燈：同上 | unit |
| 中文分享文字的完整內容 | 中文與英文的實際文字 | 全文 `toBe` design 的中文範例 | 真紅燈（模組與翻譯 key 不存在） | unit |
| 英文分享文字的完整內容不含中日韓字元 | 中文與英文的實際文字 | 全文 `toBe` design 的英文範例；不符合 `CJK_PATTERN` | 真紅燈：同上 | unit |

### Requirement: 本輪對戰文字的分享與結果

檔案：`nextjs-pickball/components/matchmaker/ExportActions.share.test.tsx`（前 5 列）、`nextjs-pickball/app/[locale]/matchmaker/page.round-text.test.tsx`（6、7 列）、`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`（8、9 列）、`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`（第 10 列）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 點擊當下以本輪文字開啟系統分享，進行中停用，取消後不顯示結果 | 開啟系統分享與取消 | 由測試控制何時結束的分享替身；`fireEvent.click` 後不等待即斷言參數為 `[[{ text }]]`、按鈕 `aria-disabled` 為 `true` 且不是 `disabled`，再按一次仍只有 1 次呼叫；以 `AbortError` 結束後按鈕可用、狀態區為空、`writeText` 未呼叫；第二次以成功結束，狀態區仍為空 | 真紅燈（找不到按鈕）：iPhone 的手勢限制 | unit |
| 不支援系統分享時複製本輪文字並告知已複製 | 不支援系統分享時複製 | `writeText` 參數為 `[[text]]`；狀態區等於 `shareCopied` | 真紅燈：同上 | unit |
| 分享與複製皆失敗時建議改用匯出 JPG | 分享與複製皆失敗 | 狀態區等於 `shareFailed`，按鈕可用 | 真紅燈：同上 | unit |
| 本輪文字改變後不再顯示先前的複製結果 | 回合內容改變後不顯示先前結果 | 複製成功後以新文字 `rerender`，狀態區為空；再按一次則複製新文字並顯示已複製 | 真紅燈：避免誤以為新的一輪已複製 | unit |
| 再次複製時先清空先前的結果 | （審查補充，見 design） | 複製成功後再按一次，等待期間狀態區為空，完成後再顯示 | regression guard | unit |
| 英文語系的分享按鈕與結果訊息為英文 | 英文語系的按鈕與結果 | 按鈕、已複製、失敗三者等於 `en.json` 的值，容器文字不符合 `CJK_PATTERN` | 真紅燈：同上 | unit |
| 對戰頁把目前回合與對戰分配網址交給系統分享 | 對戰頁送出目前回合與該語系網址 | 分享替身收到的文字第 2 行含 4 位場上球員、第 3 行含休息者，末行以 `` `${SITE_ORIGIN}/matchmaker` `` 結尾 | 真紅燈（按鈕停用）：守住頁面接線 | integration |
| 英文對戰頁分享的文字附英文頁網址 | 對戰頁送出目前回合與該語系網址 | 首行以 `en.matchmakerExport.scene.appName` 開頭，末行以 `` `${SITE_ORIGIN}/en/matchmaker` `` 結尾 | 真紅燈：同上 | integration |
| 分享對戰文字把目前回合交給系統分享且不修改本機資料 | 瀏覽器中分享且不修改資料 | 見「E2E 內容」第 1 項 | E2E 驗收 | e2e |
| 沒有系統分享時複製對戰文字並顯示已複製 | 瀏覽器中改為複製 | 見「E2E 內容」第 2 項 | E2E 驗收 | e2e |
| 英文語系分享的對戰文字為英文且附英文頁網址 | 英文語系在瀏覽器中的分享文字 | 見「E2E 內容」第 5 項 | E2E 驗收 | e2e |

### Requirement: 對戰頁的匯出入口與可用狀態

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 沒有回合時分享對戰文字停用並沿用既有說明，有回合時可點擊（`ExportActions.share.test.tsx`） | 尚無目前回合時入口停用並說明原因；目前回合存在時入口可用 | `scene`、`roundText` 皆為 `null`：按鈕 `disabled`，顯示 `noRound`，沒有 `role="status"`；兩者皆有值：三顆皆可用，`noRound` 消失，`role="status"` 存在且為空 | 真紅燈（找不到按鈕） | unit |
| 尚無目前回合時匯出 JPG 與列印 PDF 皆為 disabled 並顯示繁體中文說明（`ExportActions.test.tsx`） | 尚無目前回合時入口停用並說明原因 | 不變 | 既有 | unit |
| 目前回合存在時匯出 JPG 與列印 PDF 皆可點擊（同上） | 目前回合存在時入口可用 | 不變 | 既有 | unit |
| 對戰頁提供匯出 JPG 與列印 PDF 兩個入口（`visual-export.spec.ts`） | 匯出入口可於對戰頁找到 | 不變；第三個入口由「分享對戰文字把目前回合交給系統分享且不修改本機資料」驗收 | 既有 | e2e |

### Requirement: 匯出為純前端唯讀操作

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 組裝匯出內容不修改輸入的回合與名單（`export-scene.test.ts`） | 組裝匯出內容不修改輸入 | 不變 | 既有 | unit |
| 匯出 JPG 後目前回合與本機資料保持不變（`visual-export.spec.ts`） | 匯出後回合與本機資料不變 | 不變 | 既有 | e2e |
| 匯出過程不發出任何網路請求（同上） | 匯出不發出網路請求 | 見「E2E 內容」第 3 項 | 補強既有 test | e2e |

### Requirement: 匯出入口的可用性與無障礙

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 匯出入口具備可存取名稱且可由鍵盤操作（`visual-export.spec.ts`） | 匯出入口具備可存取名稱且可由鍵盤操作 | 見「E2E 內容」第 4 項 | 補強既有 test | e2e |
| 匯出進行中時匯出 JPG 入口暫時停用避免重複觸發（`ExportActions.test.tsx`） | 匯出進行中時入口暫時停用 | 不變 | 既有 | unit |

## E2E 內容

`stubShare(page)`：以 `addInitScript` 把 `Navigator.prototype.share` 換成把參數存到 `window` 變數並立即成功的函式，須在開啟頁面前呼叫；`readShareCalls(page)` 取回陣列。第 1～4 項在 `visual-export.spec.ts`，文案取自 `messages/zh-TW.json`；新增的 test 沿用檔內 `trackConsoleIssues`，它已過濾 `isBrowserNoise`。

1. 分享：`stubShare` 後以 `gotoMatchmakerWithRound(page, 3)` 產生單打 1 場、1 人休息。等按鈕可用後記下 `snapshotLocalStorage`，按「分享對戰文字」，以 `expect.poll` 等到 1 次呼叫。期望文字由 `localStorage` 的 `matchmaker:round:v1` 取兩隊與休息者的 id，配合種入的姓名與 `createTranslator` 逐行組出，末行為 `` `${SITE_ORIGIN}/matchmaker` ``；參數 `toEqual` `{ text: <期望文字> }`。之後快照不變、沒有 console 問題。
2. 複製：`addInitScript` 刪除 `Navigator.prototype.share`，並以 `Object.defineProperty(navigator, "clipboard", …)` 換成記錄內容的替身。按下後替身收到 1 筆以 `` `${SITE_ORIGIN}/matchmaker` `` 結尾的文字；`main` 內的 `role="status"` 等於 `shareCopied`。
3. 補強「匯出過程不發出任何網路請求」：開頭 `stubShare`；按「列印 PDF」之後再按「分享對戰文字」，等到替身收到 1 次呼叫，再進入原本的等待與斷言。
4. 補強鍵盤操作：原本兩顆之後，繼續以 `tabUntilFocused` 走到「分享對戰文字」，斷言取得焦點與非空名稱。
5. 英文（`matchmaker-data.spec.ts`）：`seedRoster` 後以相同替身開啟 `/en/matchmaker`、產生一輪並按 `en.matchmakerExport.shareText`。收到的文字首行等於 `tScene("title", { round: 1, format: "singles" })`，不符合 `CJK_PATTERN`，末行以 `` `${SITE_ORIGIN}/en/matchmaker` `` 結尾。既有的溢出 test 加一行斷言該按鈕可見。

數量：`specs/` 2 個 × 5 個瀏覽器＋`i18n/` 1 個＝`--list` 多 11，檔案數不變。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
