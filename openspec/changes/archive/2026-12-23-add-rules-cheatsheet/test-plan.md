# Test Plan: add-rules-cheatsheet

> 路徑皆在 `nextjs-pickball/` 下。10 個新 it：9 個真紅燈、1 個 regression guard；E2E 1 個檔、2 個 test，加上 `no-cjk` 一條，由合併前 gate 驗收。

## rules-cheatsheet

### Requirement: 規則速查表的內容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 速查表的關鍵規則敘述正確 | 關鍵規則敘述 | 兩語系逐 key 含下表片段 | 教錯比沒有更糟 | unit |
| 速查表依序列出七個區塊，並各連回指南的對應段落 | 七個區塊與連結 | 兩語系各渲染一次：`main`、`h1` 各 1；`h2` 文字陣列、連結 `href` 陣列寫死比對；每個連結名稱含同序 `h2`；逐區塊比對 `li` 文字；`dt`、`dd` 等於 `shotTerms`；連結位於 `data-print="hide"` 內；七個 `section` 在兩欄容器內；`data/guide/tocItems` 的 id 包含每個錨點 | 錨點錯了連結就沒用 | component |
| 英文速查表不含中日韓字元 | 英文版 | `main` 的 `textContent` 與所有 `aria-label` 不符合 `CJK_PATTERN` | 術語資料中英欄位不同 | component |
| 速查表的標題、描述與主要網址依語系產生且開放索引 | 標題與主要網址 | 標題與網址寫死比對；沒有 `robots`、`openGraph` | 頁面要能被搜尋到 | unit |

`messages/cheatsheet-rules.test.ts` 的片段（檔案：同名）：

| key | zh-TW | en |
|---|---|---|
| `serveVolley` | 球不落地、由下往上、不高於腰部、不高於手腕 | Volley serve、upward、no higher than your waist、no higher than your wrist |
| `serveDrop` | 自然落下、彈地後再打、沒有揮拍方向、腰部與手腕的限制、站位與落點規定相同 | after it bounces、don't apply |
| `scoringPoint` | 只有發球方能得分、11 分、領先 2 分 | Only the serving side scores、11、win by 2 |
| `scoringDoubles` | 0-0-2 | 0-0-2 |
| `scoringRally` | 選用 | optional |
| `bounceAfter` | 第四拍 | fourth shot |
| `kitchenMomentum` | 犯規、衝力、已經結束 | Fault、momentum、even if the rally is over |

### Requirement: 規則速查表的列印

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 按下後呼叫列印，成功時沒有提示 | 按下列印 | 注入的 `printer` 呼叫 1 次；`status` 文字為空 | 主要操作 | component |
| 沒有指定列印函式時使用瀏覽器的列印 | 使用瀏覽器的列印 | stub `window.print` 後按下，呼叫 1 次、`status` 為空（regression guard） | 正式頁面走的路徑 | component |
| 無法列印時提示改用瀏覽器選單，之後成功則清除 | 無法列印 | `printer` 為非函式的 `null`、拋例外的函式各一次，`status` 為提示；`rerender` 成功的 `printer` 後再按，`status` 為空 | App 內建瀏覽器常見 | component |
| 紙本頁首有本頁的正式站網址與 QR code | 紙本的網址與 QR code | 標題處含寫死的網址；`img` 名稱為 `qrLabel`；`path` 的 `d` 內 `M` 的數量與座標等於 `qrMatrix(網址)` 的深色格 | 印錯網址無法收回 | component |
| 速查表列印時固定兩欄、顯示網址與 QR code 並隱藏導覽列 | 列印規則 | 讀 `app/globals.css`：列印區塊外網址與 QR code `display: none`；區塊內 `display: block`、欄位 `columns: 2`、`body:has([data-print="cheatsheet"]) > header` 為 `display: none !important` | 元件標記與樣式要一致 | unit |

## pickleball-guide-page

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 首頁在球場段落之前提供速查表連結，列印時不顯示 | 首頁的速查表連結 | 兩語系：`a[href="/cheatsheet"]` 恰 1 個、文字寫死；在 Part 01 標題之後、`#court` 之前；`closest('[data-print="hide"]')` 存在 | 唯一入口 | component |

## E2E（`tests/e2e/i18n/cheatsheet.spec.ts`）

- 「中英文速查表以 A4 與 Letter 都印成一頁」：四份 `page.pdf({ format, margin: 1cm })`，以 `/\/Type\s*\/Page\b/g` 計算頁數皆為 1。先以首頁的 PDF 確認這個算法會大於 1，避免算不到而誤過
- 「從首頁進入速查表，手機寬度不溢出」：兩語系 × 320×640、375×667；點首頁入口後 `h1` 可見、文件 `scrollWidth` 不大於 `clientWidth`、網址與 QR code 不可見

## Coverage gaps

- 實體印表機、iOS 與 Android 的列印面板：自動化測不到，請使用者確認
- QR code 能否被手機掃描：preview 以 macOS 內建解碼確認一次
