# Test Plan: add-session-recap-image

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗；模組不存在時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。**regression guard**：加入即綠，照實標註，不偽造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；英文用 `setTestLocale("en")`。`recap-text.test.ts` 以 `createTranslator` 取翻譯，寫法同 `export-scene-text.test.ts`。
- **五場範例**（`session-recap.test.ts`、`recap-scene.test.ts` 各自以檔內小函式建立，同一天、每場晚一分鐘，強度填 3.14 以便檢查沒有外洩）：

  | 場 | 第一隊 | 第二隊 | 比分 |
  |---|---|---|---|
  | 1 | a、b | c、d | 11:9 |
  | 2 | a、b | c、d | 11:4 |
  | 3 | a、c | b、d | 11:7 |
  | 4 | a、b | c、e | 13:11 |
  | 5 | a、d | b、c | 6:11 |

  期望值（以 design D1、D2 的程式碼實跑所得，寫死在測試內）：場次 5、人數 5、總得分 94；最接近的一場為第 4 場；最長連勝 4，只有 a；出場最多 5 場，a、b、c；最常搭檔 3 次，a 與 b。
- `recap-scene.test.ts` 的文字物件用檔內固定值（例如 `hiddenPlayer: (number) => "P" + number`），量測函式用「字數 × 字級」，不依賴字型。左右緣由 `align` 與 `x` 推算。
- 元件測試以 `vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderRecapPng: vi.fn() }))` 與 `vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }))` 取代繪製與下載；`saveVideo` 用真的。`URL.createObjectURL` 以 `vi.spyOn` 依序回傳 `blob:recap-1`、`blob:recap-2`，`revokeObjectURL` 同樣監看。
- 用到上述 mock 的四個元件測試檔（`SessionRecapDialog*.test.tsx`、`*HistoryView.recap.test.tsx`）：`beforeEach` 設定 `vi.mocked(renderRecapPng).mockReturnValue(new Promise(() => {}))`，需要產圖結果的測試再自行覆寫；否則 mock 回傳 `undefined`，開啟視窗時 `.then` 會丟 `TypeError`。`afterEach` 執行 `vi.resetAllMocks()` 與 `vi.restoreAllMocks()`：vitest 4 的 `restoreAllMocks` 只還原 `vi.spyOn`，不清除 `vi.fn()` 的呼叫紀錄與回傳設定，少了前者，「未呼叫」「呼叫 1 次」「第二次以 `true` 呼叫」會數到前一個 it。
- 系統分享：以 `Object.defineProperty(navigator, "share", { configurable: true, value: share })` 設定，`canShare` 相同，`afterEach` 以 `Reflect.deleteProperty` 刪除。happy-dom 沒有這兩者，不設定就是不支援。

## session-recap

### Requirement: 戰報統計只取自傳入的紀錄

檔案：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 統計總場次、上場人數與總得分，且結果與傳入順序無關 | 總計與傳入順序無關 | 五場範例正序與倒序的結果 `toEqual`；三個總計與 `latestPlayedAt` 等於期望值 | 真紅燈：模組不存在 | unit |
| 同一人當天改名時採最後一場的姓名，結果不含強度分數 | 改名後採最後的姓名且不含強度 | a 在第 5 場改名後，各項目都是新姓名、人數仍為 5；`JSON.stringify` 結果不含 `rating` 與 `3.14` | 真紅燈：同上 | unit |

### Requirement: 最接近的一場取分差最小者

檔案：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 最接近的一場取分差最小者，同分差取總分較高者，再相同取較晚者 | 依分差、總分、時間選出 | 四組資料：11:3 與 11:9 → 11:9；11:9 與 13:11 → 13:11；兩場 11:9 但球員不同 → 較晚者的球員；0:0 與 11:3 → 11:3。另斷言 10:10 優先於 11:10，只有 0:0 時為 `null` | 真紅燈：同上 | unit |

### Requirement: 連勝、出場與搭檔列出所有並列者

檔案：`nextjs-pickball/lib/matchmaker/session-recap.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 最長連勝以平手與落敗中斷，未滿 5 場的球員不列入 | 連勝門檻與中斷 | 甲為勝、勝、平、勝、敗，乙另有 4 場全勝：`{ count: 2, holders: [[甲]] }`；移除甲的第一場後為 `null` | 真紅燈：同上 | unit |
| 出場最多與最常搭檔列出所有並列者，最高只有 1 次時不列 | 出場與搭檔的並列 | 五場範例、單獨一場雙打、相同兩人的兩場單打（其中一場左右對調），逐一比對兩個欄位 | 真紅燈：同上 | unit |

### Requirement: 圖片內容與版面由純函式決定

檔案：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依序排出站名、標題、日期、總計與各項目，頁尾為網址 | 完整戰報的內容順序 | 五場範例的 `texts.map(text)` 等於寫死的 25 個字串；尺寸 1080 × 1520；`rects[0]` 涵蓋整張圖 | 真紅燈：模組不存在 | unit |
| 只有一場時標示為本場比分，沒有結果的項目不佔版面 | 只有一場 | 只取第 1 場：`closestMatch` 收到場次 1；文字共 16 個，不含另外三個標題；尺寸 1080 × 1080 | 真紅燈：同上 | unit |
| 過長姓名截斷加刪節號，文字不超出畫布也不互相重疊 | 過長姓名 | 姓名為 40 字，其中一人每個字都是代理對（`"𠮷".repeat(40)`）：姓名皆以「…」結尾且沒有落單的代理字元；每段文字左右緣在 0～1080；`y` 相同或屬於同一張卡的左側文字右緣小於右側文字左緣 | 真紅燈：同上 | unit |
| 較短姓名用不到的寬度讓給另一人 | 一短一長的姓名 | 假量測下放得下 13 個字：`Al+Christopher` 與左右對調都不截斷；`Al+Christophe…`；兩人都長時各 6 個字 | 真紅燈：平分寬度，得到 `Al+Chris…` | unit |
| 並列超過兩人時只寫並列數量 | 多人並列 | 以手寫的 `SessionRecap` 傳入三種統計：兩人並列寫出兩個姓名；三人並列只有 `tiedPlayers(3)`；兩組並列只有 `tiedPairs(2)` | 真紅燈：同上 | unit |

### Requirement: 隱藏姓名時圖片不含任何原姓名

檔案：`nextjs-pickball/lib/matchmaker/recap-scene.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 隱藏姓名時同一人編號相同且文字不含任何原姓名 | 以編號取代姓名 | 五場範例：最接近的一場依序為 P1、P2、P3、P4，連勝為 P1，搭檔為 P1 與 P2；所有文字都不含五人的原姓名 | 真紅燈：同上 | unit |

### Requirement: 分享前可預覽並選擇隱藏姓名

檔案：`nextjs-pickball/components/matchmaker/SessionRecapDialog.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 開啟後產生預覽並提示圖片包含球員姓名 | 開啟視窗 | 以手動完成的 Promise 模擬產圖：完成前 `role="status"` 為 `drawing` 且按鈕 `disabled`；完成後同一節點改為 `ready`， `img` 的 `src` 為 `blob:recap-1`、替代文字等於翻譯；勾選欄的 `aria-describedby` 指向 `namesNotice` | 真紅燈：模組不存在 | integration |
| 勾選隱藏姓名後收起舊圖並重新產圖，完成前不能分享 | 切換隱藏姓名 | 勾選後 `img` 立即消失、按鈕 `disabled`、`blob:recap-1` 已釋放；`renderRecapPng` 第二次以 `true` 呼叫；完成後顯示 `blob:recap-2` 與 `hiddenNotice` | 真紅燈：同上 | integration |
| 重新產圖期間保留圖片高度，隱藏姓名的文字也有 44px 觸控高度 | 重新產圖期間的版面 | 預覽框 `aspectRatio` 為 `1080 / 1080`，切換後仍在且不變、含 `shrink-0`；標籤含 `max-md:min-h-11` | 真紅燈：沒有預覽框 | integration |
| 一直沒有完成時，到時間上限即繼續（`lib/wait-at-most.test.ts`） | 字型沒有回應 | 假計時器：4999ms 尚未繼續，5000ms 繼續 | 真紅燈：模組不存在 | unit |
| 提早完成時立即繼續且不留下計時器（`lib/wait-at-most.test.ts`） | 字型沒有回應 | 完成後 `vi.getTimerCount()` 為 0 | 真紅燈：同上 | unit |
| 較晚完成的舊圖不會取代隱藏姓名的圖 | 舊圖較晚完成 | 第二張先完成、第一張後完成：預覽不變，`createObjectURL` 只呼叫 1 次；按下按鈕後下載的檔案內容為第二張的 Blob 內容 | 真紅燈：同上 | integration |
| 產圖失敗時顯示說明且不能分享 | 產圖失敗 | `role="alert"` 為 `failed` 文案，狀態列為空，按鈕 `disabled` | 真紅燈：同上 | integration |
| 關閉後釋放預覽圖，重新開啟時恢復顯示姓名 | 關閉後重新開啟 | 關閉後 `revokeObjectURL` 以最後的網址呼叫；重新開啟後勾選欄未勾選，`renderRecapPng` 以 `false` 呼叫 | 真紅燈：同上 | integration |

### Requirement: 以系統分享或下載取得圖片

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 檔名日期採裝置時區（`session-recap.test.ts`） | 檔名日期 | `recapFileName(new Date(2026, 11, 3, 7).toISOString())` 為 `pickleball-recap-20261203.png`；在台灣時區執行時，誤用 UTC 日期會得到前一天 | 真紅燈：模組不存在 | unit |
| 支援分享檔案時在點擊當下開啟系統分享，取消時不下載（`SessionRecapDialog.test.tsx`） | 系統分享 | 以 `fireEvent.click` 點擊，**不等待**即斷言 `share` 已呼叫 1 次，`files[0]` 的檔名與 `image/png` 正確，按鈕 `aria-disabled`；以 `AbortError` 拒絕後 `downloadBlob` 未呼叫、按鈕恢復可用 | 真紅燈：模組不存在 | integration |
| 分享期間按鈕以 aria-disabled 停用，再點一次不會重複開啟系統分享（`SessionRecapDialog.test.tsx`） | 分享進行中再按一次 | `share` 只呼叫 1 次、沒有下載；`aria-disabled` 為 `true` 且不是 `disabled`；淡化只用底色，沒有 `opacity-` | 真紅燈：按鈕為 `disabled` | integration |
| 不支援分享檔案時下載圖片（`SessionRecapDialog.test.tsx`） | 下載 | `downloadBlob` 以該檔案與檔名呼叫 1 次；`canShare` 回傳 `false` 時結果相同且 `share` 未呼叫 | 真紅燈：同上 | integration |

「分享以取消以外的原因失敗時改為下載」由既有 `lib/scoreboard/recording/save-video.test.ts` 的「無法分享或分享失敗時改為下載」守住（同一個 `saveVideo`），不另外新增測試。

E2E：`nextjs-pickball/tests/e2e/specs/session-recap.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 支援分享檔案時把戰報圖片交給系統分享 | 系統分享 | 見「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 戰報只在瀏覽器內產生

檔案：`nextjs-pickball/tests/e2e/specs/session-recap.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 今日戰報可預覽、隱藏姓名並下載 PNG，過程不寫入也不送出資料 | 製作過程不留下資料 | 見「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 戰報依語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文戰報文字依翻譯檔組成（`recap-text.test.ts`） | 中文圖片文字 | `closestMatch(1)`「本場比分」、`closestMatch(5)`「最接近的一場」、`wins(4)`「4 連勝」、`tiedPlayers(3)`「3 人並列」、`hiddenPlayer(2)`「球員 2」；日期含「2026年12月23日」；`siteUrl` 等於 `new URL(SITE_ORIGIN).host` | 真紅燈：模組不存在 | unit |
| 英文戰報文字不含中日韓字元（`recap-text.test.ts`） | 英文圖片文字 | `closestMatch(1)` 為 `Match score`、`closestMatch(5)` 為 `Closest match`；日期為 `Wednesday, December 23, 2026`；所有字串值與各函式的結果都不命中 `CJK_PATTERN` | 真紅燈：同上 | unit |
| 英文語系的戰報視窗文字皆為英文（`SessionRecapDialog.en.test.tsx`） | 英文視窗 | 顯示姓名與隱藏姓名兩種狀態下，視窗的 `textContent` 與 `img` 的 `alt`（`renderRecapPng` 覆寫為成功回傳 `Blob`）都不命中 `CJK_PATTERN` | 真紅燈：模組不存在 | integration |

E2E：`nextjs-pickball/tests/e2e/i18n/session-recap.spec.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文戰報圖片文字為英文且不超出畫布，手機寬度不溢出 | 英文版實際繪製 | 見「E2E 內容」 | E2E 驗收 | e2e |

## match-history

### Requirement: 歷史頁提供今日戰報入口

`HistoryView.recap.test.tsx` 以 `localStorage` 種入紀錄（寫法同 `HistoryView.test.tsx`）；`RemoteHistoryView.recap.test.tsx` 沿用 `RemoteHistoryView.test.tsx` 對 `useSession`、`useRemoteHistory` 的 mock。兩檔都 mock `recap-canvas`，並依檔頭設定預設回傳值（登入者的測試會開啟視窗）；`useSession`、`useRemoteHistory` 的回傳值也在 `beforeEach` 設定，因為 `resetAllMocks` 會清掉。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 今日有紀錄時在篩選器之後提供製作今日戰報，其他區間不提供（`HistoryView.recap.test.tsx`） | 訪客的今日紀錄 | 以 `compareDocumentPosition` 確認順序為 radiogroup → 按鈕 → 第一張卡片；切到「更早」後沒有按鈕但有卡片，切回後按鈕再次出現 | 真紅燈：找不到按鈕 | integration |
| 今日沒有紀錄時不提供製作今日戰報（`HistoryView.recap.test.tsx`） | 今日沒有紀錄 | `empty-history-range` 存在，沒有按鈕 | regression guard：加入即綠 | integration |
| 雲端今日紀錄載入完成後提供製作今日戰報，載入中與其他區間不提供（`RemoteHistoryView.recap.test.tsx`） | 登入者的雲端紀錄 | `loading` 時沒有按鈕；`synced` 兩筆時有按鈕，按下後 `renderRecapPng` 的第一個參數 `matchCount` 為 2；切到「本週」後按鈕消失、卡片仍在 | 真紅燈：找不到按鈕 | integration |

---

## E2E 內容

共通：文案匯入 `messages/*.json`；以 `addInitScript` 種入 `matchmaker:history:v1`（`{ version: 1, entries }`），`playedAt` 為執行當下；收集 `pageerror` 與 console 的 error／warning，先以 `isBrowserNoise` 排除，結束時必須為空；不用 `waitForTimeout`。

`specs/session-recap.spec.ts`（五個瀏覽器）：

1. 「今日戰報可預覽、隱藏姓名並下載 PNG，過程不寫入也不送出資料」：種入五場範例。`addInitScript` 把 `navigator.canShare` 與 `navigator.share` 設為 `undefined`，各瀏覽器一律走下載。等按鈕可見後記下 `localStorage` 全部內容並開始收集請求；開啟視窗，等預覽圖 `naturalWidth` 為 1080；勾選隱藏姓名，等 `src` 改變；按下按鈕取得 download。斷言：檔名符合 `/^pickleball-recap-\d{8}\.png$/`；檔頭為 PNG，IHDR 的寬高為 1080 × 1520（第 16～23 位元組）；以 `createImageBitmap` 取樣左上角為 `rgb(15, 23, 42)`；`localStorage` 內容相同；收集到的請求排除路徑以 `/__nextjs` 開頭者後，全部為 GET 且路徑不含 `/api/matchmaker/`。
2. 「支援分享檔案時把戰報圖片交給系統分享」：`canShare` 固定回傳 `true`，`share` 把 `files[0]` 的名稱、類型、大小存到 `window` 並 resolve。按下按鈕後，類型為 `image/png`、大小大於 0、只呼叫 1 次；`page.on("download")` 沒有觸發。

`i18n/session-recap.spec.ts`（375 × 667）：沿用 `matchmaker-data.spec.ts` 包裝 `fillText` 的做法，多記錄 `canvas.width`；種入五場範例，a、b 的姓名改為 `Alexandria Montgomery-Fitzgerald`、`Bartholomew Featherstonehaugh`。開啟 `/en/matchmaker/history` 的戰報視窗並等預覽圖出現。斷言：記錄不為空；每段文字不命中 `CJK_PATTERN`，左右緣在 0～1080；含 `Session Recap` 與以「…」結尾的姓名；`document.documentElement` 與視窗的 `scrollWidth <= clientWidth`；按鈕與「隱藏姓名」文字的高度 ≥ 44。另以 `testInfo.attach` 附上預覽截圖供目視。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文名稱為準）
