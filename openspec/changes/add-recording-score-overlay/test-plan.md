# Test Plan: add-recording-score-overlay

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> Test name 欄為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫完後在 shell 執行必定失敗，失敗原因須為行為不存在或行為差異（含骨架回傳空值造成的斷言失敗、空的 action 造成的「未被呼叫」；不是語法或 tsc 型別錯誤），記下失敗的 it 與 failed／passed 數再 commit。
> **regression guard**：加入即綠，照實寫。**SHALL NOT 以改斷言、暫時改實作再改回等 mutation 方式製造或宣稱紅燈**。
> **E2E 驗收（合併前 gate）**：實作期間任何角色都不跑 `playwright test`（`--list` 除外）。
> 每個 RED commit 都必須 `pnpm -r exec tsc --noEmit` exit 0（design D10 的骨架寫法）。
> 版面測試的假量測：`(text, sizePx) => Array.from(text).length * sizePx * 0.6`。
> 假合成器：`{ stream: 另一個 FakeStream, setContent: vi.fn(), setSizeLocked: vi.fn(), dispose: vi.fn() }`，每次 `createCompositor` 回傳新的一個並記錄收到的相機串流。

單檔指令（`--run` 前不可加 `--`）：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`

## scoreboard-recording

### Requirement: 影片顯示比分開關與偏好

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 未存過或存了無效值時影片顯示比分預設為關閉 | 未存過或存了無效值時影片顯示比分預設為關閉 | 無 key → `readOverlayEnabled()` 為 `false`；key 為 `"yes"` → `false` | regression guard：骨架回傳 `false` 即綠，照實標註；守住預設值 | unit |
| 寫入的影片顯示比分選擇會在下次讀取時取回 | 寫入的影片顯示比分選擇會在下次讀取時取回 | `writeOverlayEnabled(true)` → 讀回 `true`、localStorage 值 `"on"`；`writeOverlayEnabled(false)` → `false`、`"off"` | **真紅燈**：骨架不寫入、恆回 `false`；golden path | unit |
| 預覽時可切換影片顯示比分 | 預覽時可切換影片顯示比分 | `phase: "preview"`、`overlayEnabled: false`、`overlayAvailable: true` → `getByRole("switch", { name: "影片顯示比分" })` 存在、`aria-checked="false"`、未停用；點擊後 `setOverlayEnabled` 以 `true` 被呼叫 1 次 | **真紅燈**：開關尚未渲染 | unit |
| 錄影中影片顯示比分開關停用 | 錄影中影片顯示比分開關停用 | `phase: "recording"`、`overlayEnabled: true` → 開關 `aria-checked="true"` 且 `disabled` | **真紅燈**：開關尚未渲染 | unit |
| 預覽中切換影片顯示比分會寫入偏好且不重新開啟相機 | 預覽中切換影片顯示比分會寫入偏好且不重新開啟相機 | 偏好 `false`、`openPanel` 後 `setOverlayEnabled(true)` → `writeOverlayEnabled` 收到 `true`、`createCompositor` 1 次、`outputStream` 為合成器串流；`setOverlayEnabled(false)` → `writeOverlayEnabled` 收到 `false`、該合成器 `dispose` 1 次、`outputStream` `toBe` `stream`；`getUserMedia` 共 1 次 | **真紅燈**：空的 action，`writeOverlayEnabled` 0 次 | unit |
| 錄影中不接受影片顯示比分切換 | 錄影中不接受影片顯示比分切換 | 偏好 `false`、開始錄影後 `setOverlayEnabled(true)` → `overlayEnabled` 仍 `false`、`writeOverlayEnabled` 0 次、`createCompositor` 0 次 | regression guard：空的 action 下即綠，照實標註；GREEN 後守住錄影中的保護 | unit |
| 影片顯示比分的選擇在重新整理後沿用 | 影片顯示比分的選擇在重新整理後沿用 | 開啟開關 → `reload()` → 再開啟懸浮框 → 開關 `aria-checked="true"` | E2E 驗收：真實 localStorage 與 `browser-deps.ts` 的接線只有瀏覽器驗得到 | e2e |
| 窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕 | 窄螢幕開啟錄影後比分開關與畫質同列且不遮住贏球鈕 | 專注模式，360×660＋720p、360×740＋1080p 兩組（1080p 多一行檔案大小提示，測試環境又必有螢幕常亮失敗提示，360×660 在沒有本開關時就已相交）；不關閉「建議橫向」提示列：開啟懸浮框 → 開關 bounding box 的垂直中心落在畫質 `radiogroup` 的上下緣之間；懸浮框在視窗內、與兩顆贏球鈕不相交 | E2E 驗收：開關一換行，懸浮框就高 32px 而遮住贏球鈕（C 組 Stage 2 量測發現），既有 test 只測 390 寬，抓不到 | e2e |

### Requirement: 比分條的內容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數 | 獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數 | 雙打、`sideOut`、`playing`、7:5、我方發球、`serverNumber` 2、`teamPlayers` `null` → `us` 為 `{ label: "我方", score: 7, marker: "serve2", highlighted: true }`、`them` 為 `{ label: "對方", score: 5, marker: "none", highlighted: false }`、`winnerText` 為傳入的勝字 | **真紅燈**：骨架回傳空內容；golden path | unit |
| 只有雙打發球得分制以兩顆點表示第二發 | 只有雙打發球得分制以兩顆點表示第二發 | 對方發球的三個狀態（雙打 `sideOut` 編號 1／雙打 `rally` 編號 2／單打編號 2）→ `them.marker` 皆 `"serve1"`、`us.marker` 皆 `"none"` | **真紅燈**；落地得分制與單打不得出現兩顆點 | unit |
| 比賽結束時只標記獲勝方 | 比賽結束時只標記獲勝方 | `finished`、9:11、`winner: "them"` → `them` 為 `winner`＋醒目、`us` 為 `none`＋不醒目；`finished`、11:9、`winner: null` → `us.marker` 為 `"winner"` | **真紅燈**；結束畫面不得殘留發球點 | unit |
| 綁定場次的比分條顯示球員姓名 | 綁定場次的比分條顯示球員姓名 | `teamPlayers` 我方「小明」「阿華」、對方佔位值＋「胖虎」，`pair` 以「／」相連、`missingPlayer` 為「已離開名單」→ `us.label` 「小明／阿華」、`them.label` 「已離開名單／胖虎」；單打各一人 → 「小明」「胖虎」 | **真紅燈**；佔位值不得原樣進入影片 | unit |

### Requirement: 比分條的版面

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 比分的冒號在畫面正中央且兩隊左右對稱 | 比分的冒號在畫面正中央且兩隊左右對稱 | 1280×720 → `rects[0]` 高 50、`y` 20、`x + width / 2` 為 640；冒號 `align: "center"`、`x` 640；我方分數 `align: "right"`、`x < 640`，對方 `align: "left"`、`x > 640`，`640 - us.x === them.x - 640`；我方分數色 `#facc15`、對方 `#ffffff`；`circles` 2 個、色 `#facc15`、`cx` 皆小於我方分數槽左緣；`rects[1].color` `#10b981`、`rects[2].color` `#f43f5e`；`overlayBarBox` 回傳 `{ top: 20, height: 50, centerX: 640 }` | **真紅燈**：骨架回傳空清單；版面的根基 | unit |
| 換發球、分數進位或比賽結束時比分條不跳動 | 換發球、分數進位或比賽結束時比分條不跳動 | 同隊名的三組內容 → 三個 scene 的 `rects[0]`、兩隊分數的 `x`、兩隊隊名的 `x` `toEqual` | **真紅燈**；使用者明確要求不跳動 | unit |
| 隊名過長時截斷且比分條不超過寬度上限 | 隊名過長時截斷且比分條不超過寬度上限 | 30 字隊名：1280×720 → 我方隊名文字以「…」結尾、字數少於 31、`rects[0].width <= 896`、`x >= 0`、`x + width <= 1280`；720×1280 → `width <= 648`、矩形在 0～720 內；短隊名「我方」→ 文字不變 | **真紅燈**；邊界（長姓名、直向） | unit |
| 比分條大小依畫面短邊縮放 | 比分條大小依畫面短邊縮放 | 1920×1080、1280×720、720×1280 → `rects[0].height` 依序 76、50、50；`y` 依序 30、20、20 | **真紅燈**；1080p 與直向 | unit |
| 比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點 | 比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點 | 我方 `winner`、`winnerText` 「勝」→ `circles` 長度 0；`texts` 含 `{ text: "勝", color: "#facc15" }` 且其 `x` 小於我方分數槽左緣 | **真紅燈**；結束狀態的呈現 | unit |

### Requirement: 影片顯示比分的合成與錄製

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 影片顯示比分關閉時預覽與錄影都使用相機串流 | 影片顯示比分關閉時預覽與錄影都使用相機串流 | 偏好 `false` → `openPanel` 後 `overlayEnabled` `false`、`outputStream` `toBe` `stream`、`createCompositor` 0 次；`start` 後 `createRecorder` 第一個參數 `toBe` 相機串流 | **真紅燈**：骨架的 `outputStream` 恆為 `null`；守住「關閉即現況」 | unit |
| 影片顯示比分開啟時以合成串流預覽與錄影並帶入最新比分 | 影片顯示比分開啟時以合成串流預覽與錄影並帶入最新比分 | 偏好 `true`、先 `setOverlayContent(甲)` → `openPanel` 後 `createCompositor` 以相機串流呼叫 1 次、合成器 `setContent` 收到甲、`outputStream` `toBe` 合成器串流；`start` 後 `createRecorder` 第一個參數 `toBe` 合成器串流、`setSizeLocked` 收到 `true`；`setOverlayContent(乙)` → `setContent` 最後一次收到乙 | **真紅燈**：`createCompositor` 0 次；功能的 golden path | unit |
| 以合成串流錄影時相機影像軌結束仍會中斷錄影 | 以合成串流錄影時相機影像軌結束仍會中斷錄影 | 偏好 `true`、錄影中（先確認 `createRecorder` 收到合成器串流）→ 相機影像軌 `emit("ended")`、錄影器發 `stop` → `phase` `"result"`、`result.stopReason` `"interrupted"` | **真紅燈**：錄影器收到的不是合成器串流；防止監聽掛錯串流 | unit |
| 停止錄影、關閉相機或切換畫質時釋放合成器 | 停止錄影、關閉相機或切換畫質時釋放合成器 | 偏好 `true`：① 錄影後 `stop("manual")`，錄影器發 `stop` 事件前 `dispose` 0 次、之後 1 次；② 預覽中 `closeCamera()` → `dispose` 1 次；③ 預覽中 `setQuality("1080p")` → 舊合成器 `dispose` 1 次、`createCompositor` 共 2 次且第二次收到新的相機串流 | **真紅燈**：`createCompositor` 0 次；資源釋放與最後一段資料不遺失 | unit |
| 影片顯示比分開啟時計分狀態改變會更新比分條 | 影片顯示比分開啟時計分狀態改變會更新比分條 | 真實 store＋假 deps（偏好 `true`）、`openPanel` 後以 0:0 的狀態 render → 假合成器 `setContent` 收到 `us.score` 0、`us.label` 「我方」、`them.label` 「對方」；rerender 為 1:0 → 最後一次收到 `us.score` 1；rerender 為有球員姓名的綁定場次 → 隊名依 `recording.overlay.pair` 的順序組成，缺人時用 `scoreboard.missingPlayer` | **真紅燈**：hook 尚未呼叫 `setOverlayContent` | unit |
| 影片顯示比分關閉時不產生比分條內容 | 影片顯示比分關閉時不產生比分條內容 | 偏好 `false`、`openPanel` 後 rerender 不同比分 → 對 store 的 `setOverlayContent` spy 0 次 | regression guard：加入即綠，照實標註；GREEN 後守住關閉時零成本 | unit |
| 預覽影像接上輸出串流 | 預覽影像接上輸出串流 | `phase: "preview"`、`stream` 與 `outputStream` 為兩個不同物件 → 懸浮框內 `video` 的 `srcObject` `toBe` `outputStream`；`stream` 不變、只換 `outputStream` 後 rerender → `srcObject` 改為新的輸出串流 | **真紅燈**：現況接的是 `stream` | unit |
| 開啟影片顯示比分後預覽出現置中的比分條 | 開啟影片顯示比分後預覽出現置中的比分條 | 1280×720：開啟開關 → 預覽 `videoWidth > 0`；取畫格比較 `overlayBarBox` 內 `(centerX, top + 3)` 與 `(centerX, top + height * 2)` 的綠色通道，後者減前者大於 40；關閉開關後差值小於 40 | E2E 驗收：例外層（合成器）唯一的驗收 | e2e |
| 開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生 | 開啟影片顯示比分錄影後下載的影片含比分條且字幕照常產生 | 開啟開關、開始錄影、「我方贏這一球」、停止 → 下載影片大小 > 0；把檔案內容送回頁面以 `<video>` 載入（`loadeddata`）後取畫格，同上兩點差值大於 40；SRT 檔名與影片相同（副檔名除外）且內容含翻譯檔的比分字幕文字 | E2E 驗收：證明比分真的進了錄下的檔案 | e2e |

### Requirement: 合成畫格的尺寸與重畫節奏

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸 | 預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸 | `resolveCanvasSize(false, 1280×720, 720×1280)` → 720×1280；`(true, …)` → 1280×720；`(false, 1280×720, 0×0)` → 1280×720；`(true, null, 720×1280)` → 720×1280；`(true, null, 0×0)` → `null` | **真紅燈**：骨架回傳 0×0；旋轉時錄影不損壞的根基 | unit |
| 鏡頭影像與畫布比例不同時等比例縮放置中 | 鏡頭影像與畫布比例不同時等比例縮放置中 | `fitContain(1280×720, 1280×720)` → `{ x: 0, y: 0, width: 1280, height: 720 }`；`(720×1280, 1280×720)` → `{ x: 438, y: 0, width: 405, height: 720 }`；`(0×0, …)` → `null` | **真紅燈**：骨架恆回 `null`，前兩組失敗 | unit |
| 重畫以每秒 30 格為上限 | 重畫以每秒 30 格為上限 | `isOverlayFrameDue(任意, null)` → `true`；上次 1000：1008.3、1016.7、1025 → `false`；1033.3 → `true` | **真紅燈**：骨架恆回 `false`；高更新率螢幕的耗電 | unit |

### Requirement: 無法合成時退回原始畫面

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 不支援合成或建立合成器失敗時以相機串流錄影 | 不支援合成或建立合成器失敗時以相機串流錄影 | 偏好 `true`：① `canComposite` 回 `false` → `openPanel` 後 `phase` `"preview"`、`overlayAvailable` `false`、`createCompositor` 0 次、`outputStream` `toBe` `stream`；② `createCompositor` 丟例外 → 同樣 `"preview"`、`overlayAvailable` `false`、`outputStream` `toBe` `stream`；兩者 `start` 後 `phase` `"recording"`、`createRecorder` 收到相機串流、`writeOverlayEnabled` 0 次 | **真紅燈**：骨架 `overlayAvailable` 恆為 `true`、`outputStream` 為 `null` | unit |
| 無法合成時開關停用並說明將錄製原始畫面 | 無法合成時開關停用並說明將錄製原始畫面 | `phase: "preview"`、`overlayEnabled: true`、`overlayAvailable: false` → 開關 `disabled`、`aria-checked="false"`；畫面有翻譯檔 `recording.overlay.unavailable` 的文字；開關的 accessible description 為同一段文字 | **真紅燈**：開關與說明尚未渲染 | unit |

### Requirement: 影片顯示比分的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的比分條以 Us 與 Them 為隊名 | 英文語系的比分條以 Us 與 Them 為隊名 | `setTestLocale("en")`、偏好 `true`、`openPanel` 後以 `finished`、我方獲勝的狀態 render → 假合成器 `setContent` 收到 `us.label` 「Us」、`them.label` 「Them」、`winnerText` 「WIN」、`us.marker` `"winner"` | **真紅燈**：hook 尚未產生內容 | unit |
| 錄影途中切換語系時比分條維持開始錄影時的語系 | 錄影途中切換語系時比分條維持開始錄影時的語系 | 預覽中切換語系但計分狀態不變就 `start()` → `setSizeLocked` 之前最後一次 `setContent` 已是開始當下的語系；中文、偏好 `true`、`start()` 後 `setTestLocale("en")` 並 rerender 新比分 → `setContent` 最後一次收到的 `us.label` 仍為「我方」、`them.label` 為「對方」，且分數為新比分 | **真紅燈**：hook 尚未產生內容；與 SRT 一致的語系鎖定 | unit |
| 英文懸浮框的影片顯示比分開關與說明 | 英文懸浮框的影片顯示比分開關與說明 | `setTestLocale("en")`：預覽 → `getByRole("switch", { name: "Show score in video" })` 的文字為「Score」；`overlayAvailable: false` → 有 `en.json` `recording.overlay.unavailable` 的文字；懸浮框 `textContent` 不含中日韓字元 | **真紅燈**：開關尚未渲染 | unit |
| 英文語系開啟影片顯示比分後懸浮框不溢出 | 英文語系開啟影片顯示比分後懸浮框不溢出 | `/en/scoreboard`，1280×720、390×844、專注模式的 360×660：開啟懸浮框並開啟開關 → `aria-checked="true"`；開關與畫質 `radiogroup` 同列；懸浮框 bounding box 在視窗內、與兩顆贏球鈕不相交；懸浮框內各文字元素 `scrollWidth <= clientWidth` | E2E 驗收：英文字串較長，版面只有瀏覽器驗得到 | e2e |

### Requirement: 相機預覽懸浮框（MODIFIED）

只改本文一句（預覽 `<video>` 的 `srcObject` 改為輸出串流）；既有 8 個 Scenario 與其測試不變。新敘述的驗收為上方「預覽影像接上輸出串流」與 E2E「開啟影片顯示比分後預覽出現置中的比分條」。

## 指令驗收

| 項目 | 指令／方法 | 預期 |
|---|---|---|
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`；核心與後端 `typecheck` | 皆 exit 0 |
| lint | 前端 lint（雙鎖） | errors／warnings 與 1.1 相同 |
| 單元測試 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball test`（雙鎖） | 前端為 1.1 的 ＋3 檔／＋30 個 it；後端、核心與 1.1 相同 |
| 守門 | `lib/scoreboard/recording/network-free.test.ts`、`i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-final.test.ts`、`messages/messages.test.ts`、`hooks/hooksInventory.test.ts`、`app/emojiFree.test.ts` | 全綠，且允許清單未新增項目 |
| 範圍 | `git diff main --stat -- hono-pickball packages openspec/specs openspec/schemas pnpm-lock.yaml '**/package.json' nextjs-pickball/playwright.config.ts nextjs-pickball/i18n` | 無輸出 |
| MODIFIED 比對 | 以 python 取主 spec「相機預覽懸浮框」區塊與 delta 同名區塊逐行比較 | 行數相同，恰 1 行不同 |
| ADDED 長度與重複 | 各 ADDED Requirement 本文字數；標題與主 spec、delta 內比對 | 皆 ≤ 500；無逐字重複 |
| E2E 載入 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list` | 總數為 1.1 的 ＋5（皆在 `recording` project）、檔數不變 |
| build | 清 `.next` 後前端 build（雙鎖） | 成功，路由表的 ●／ƒ 與 `main` 相同 |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
