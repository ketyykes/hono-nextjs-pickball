# Test Plan: i18n-scoreboard

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest／Playwright 的 it／test 名稱（繁體中文，與 delta spec 的「驗收」一致）。
> **E2E 只寫、只做 `playwright test --list` 載入檢查，不執行**；執行集中在合併前由 coordinator 跑的全瀏覽器 gate，標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
> 真紅燈只來自單元測試。若某列在實作前執行就綠燈，誠實改標 regression guard，不得改斷言偽造紅燈。
> 英文單元測試一律 `setTestLocale("en")`、期望值從 `@/messages/en.json` 取（不在測試裡另抄英文字面量），並斷言容器 `textContent` 與相關 accessible name 不含 `/\p{Script=Han}/u`。

單檔指令（`--run` 前不可加 `--`）：
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- E2E 載入檢查：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>`

## i18n

### Requirement: client 元件只收到所需的 namespace

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| scoreboard 範圍恰為 sync、scoreboard 與 recording，其他範圍不含這兩個 namespace（新檔 `i18n/client-namespaces-scoreboard.test.ts`） | 計分板範圍含計分板與錄影的翻譯；登記的範圍 | `CLIENT_NAMESPACES.scoreboard` `toEqual(["sync", "scoreboard", "recording"])`；走訪 `scoreboard` 以外的每個範圍（不寫死範圍數，日後新增的範圍自動納入），皆不含 `"scoreboard"`、`"recording"` → 實作前為 `["sync"]` 即紅 | golden path：provider 漏登記時單元測試唯一的防線 | unit |
| client namespace 登記表列出的 namespace 都存在於翻譯檔（既有，不改檔） | 登記表的 namespace 都存在 | 登記表加 `recording` 後，兩個翻譯檔都有頂層 `recording` → 若登記表先改、翻譯檔未加即紅（在同一任務內處理，不另計循環）：**regression guard** | regression guard | unit |
| matchmaker 範圍恰為 sync 與 errors，其他範圍不含 errors（既有，不改檔） | errors 只登記在對戰分配範圍；登記的範圍 | `scoreboard` 仍不含 `errors` → 全程綠：**regression guard** | regression guard | unit |
| 只保留指定的 namespace，未列出的不會出現在結果；未指定任何 namespace 時回傳空物件（既有兩條，不改檔） | pickMessages 只保留指定的 namespace | 不受影響 → 全程綠：**regression guard** | regression guard | unit |
| 計分板與錄影的翻譯只序列化進計分板頁 | 計分板與錄影的翻譯只進入計分板頁 | `request.get` 取 `/en`、`/en/matchmaker`、`/en/scoreboard`：前兩者 HTML 不含 `en.scoreboard.resetDialog.description` 與 `en.recording.leave.title`，`/en/scoreboard` 兩者皆含 | E2E 驗收（合併前 gate）：巢狀 provider 漏列只有 SSR 看得到 | e2e |
| 頁面 HTML 不含其他路由的翻譯文案（既有，不改檔） | 頁面 HTML 不含其他路由的翻譯 | 不受影響 | E2E 驗收（合併前 gate） | e2e |
| 首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案（既有，不改檔） | 首頁不含登入頁與同步提示的翻譯 | 不受影響 | E2E 驗收（合併前 gate） | e2e |
| errors 翻譯只序列化進對戰分配區段的頁面（既有，不改檔） | errors 翻譯只進入對戰分配區段的頁面 | 不受影響 | E2E 驗收（合併前 gate） | e2e |

## scoreboard

### Requirement: 計分板英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕 | 英文面板與發球指示 | `en`、雙打、我方發球、我方 3 分、`label` 傳 `en.scoreboard.teams.us`：名稱行含「Us」與「Play to 11」；按鈕文字「Won rally +」；按鈕 accessible name 以「Rally to Us」開頭且含「3 points」；分數 `aria-label` 為「Us: 3 points」；無中日韓字元 → 實作前為中文即紅；同時刪除 `TeamPanel.tsx` 允許項目使守門轉紅 | golden path | unit |
| 英文語系的隊伍面板分數為 1 分時使用單數 | 英文面板與發球指示 | `en`、我方 1 分：分數 `aria-label` 為「Us: 1 point」、按鈕 accessible name 含「1 point」而非「1 points」 → 實作前為中文即紅（tasks 4.1 紅燈紀錄；為補 plural 單數分支新增） | TDD 紅燈 | unit |
| 中文語系的隊伍面板與變更前逐字相同 | 中文語系維持原文 | 預設語系、`label="我方"`、我方 0 分：名稱行含「 · 11 分制」；按鈕文字「贏這球 +」、accessible name「我方贏這一球，當前 0 分」；分數 `aria-label`「我方目前 0 分」 → 實作前即綠：**regression guard** | regression guard：搬字串時鎖住中文 | unit |
| 英文語系的發球指示顯示發球員編號與英文場邊 | 英文面板與發球指示 | `en`：`servingTeamScore=3, serverNumber=2, showServerNumber=true` → 「Server #2 · Left court」；`servingTeamScore=4, showServerNumber=false` → 「Right court」 → 實作前紅 | golden path；鎖住 `#` 為字面字元 | unit |
| 中文語系的發球指示與變更前逐字相同 | 中文語系維持原文 | 同上兩組輸入 → 「Server #2 · 左場」「右場」 → 實作前即綠：**regression guard** | regression guard | unit |
| 英文語系的設定列控制項與綁定模式標示為英文 | 英文設定列 | `en`：獨立模式 accessible name「Match format」「Serving first」「Target score」「Enter focus mode」，開啟比賽形式下拉含「Doubles」「Singles」、先發下拉含「Serve: Us」「Serve: Them」；綁定模式（`matchId` 有值、`courtNumber=2`、`targetScore=15`）顯示「Court 2」「Round: play to 15」「Back to matches」；無中日韓字元 → 實作前紅 | golden path | unit |
| 中文語系的設定列與變更前逐字相同 | 中文語系維持原文 | 預設語系綁定模式顯示「場地 2」「本輪 15 分制」「返回對戰」；獨立模式 accessible name「比賽形式」「先發球方」「目標分數」「進入專注模式」 → 實作前即綠：**regression guard** | regression guard | unit |
| 英文語系的 Side Out 與換發球員提示為英文 | 英文 Side Out 與換發球員提示 | `en`、以可變的 store 替身 rerender：發球權由我方換到對方且分數不變 → 出現「Side Out · Their serve」；雙打同隊 `serverNumber` 1→2 且分數不變 → 出現「Switch to server #2」；兩隊面板標籤為「Us」「Them」；專注模式退出鈕 accessible name 為「Exit focus mode」 → 實作前紅 | golden path：Toast 由狀態差異推導，只有渲染能測 | unit |
| 中文語系的 Side Out 與換發球員提示與變更前逐字相同 | 中文語系維持原文 | 預設語系、同一可變 store 替身：發球權由我方換到對方且分數不變 → 出現「Side Out · 換對方發球」；雙打同隊 `serverNumber` 1→2 → 出現「換發球員 #2」；專注模式退出鈕 accessible name「退出專注模式」 → 實作前即綠：**regression guard** | regression guard：既有單元測試未斷言這三段中文 | unit |
| 英文語系的動作列與重置確認對話框為英文 | 英文動作列與對話框 | `en`：accessible name「Undo last point」「Reset match」「Open recording」；按 Reset 後 alertdialog 標題「Reset the match?」、說明為 `en.scoreboard.resetDialog.description`、按鈕「Cancel」「Reset」；無中日韓字元 → 實作前紅 | golden path | unit |
| 中文語系的動作列與重置確認對話框與變更前逐字相同 | 中文語系維持原文 | 預設語系：accessible name「撤銷上一分」「重置比賽」「開啟錄影」、可見文字「Undo」「重置」「錄影」；對話框「確定要重置比賽？」「目前的分數與發球紀錄將會清空，比賽回到 0-0 起手。」「取消」「確定重置」 → 實作前即綠：**regression guard** | regression guard | unit |
| 英文語系的比賽結束對話框顯示英文勝方與動作 | 英文動作列與對話框 | `en`、我方獲勝：獨立模式標題含「We win」、按鈕「Play again」「Close」；綁定模式為「Back to matches」與「Close」；對方獲勝標題含「They win」；未錄影時無中日韓字元 → 實作前紅 | golden path | unit |
| 中文語系的比賽結束對話框勝方文字與變更前逐字相同 | 中文語系維持原文 | 預設語系、對方獲勝：標題含「對方獲勝」 → 實作前即綠：**regression guard** | regression guard：既有測試只斷言我方獲勝 | unit |
| 英文語系的綁定失效說明與兩個出口為英文 | 英文綁定失效說明與轉向提示 | `en`：標題與說明等於 `en.scoreboard.bindingNotice.{title,description}`，連結「Back to matches」「Use standalone scoreboard」；無中日韓字元 → 實作前紅 | golden path | unit |
| 中文語系的綁定失效說明與變更前逐字相同 | 中文語系維持原文 | 預設語系：「這場比賽目前無法計分」、完整說明句、「回到對戰頁」「改用獨立計分板」 → 實作前即綠：**regression guard** | regression guard | unit |
| 英文語系的轉向提示與關閉按鈕為英文 | 英文綁定失效說明與轉向提示 | `en`、`visible`：提示文字等於 `en.scoreboard.orientationHint.message`；關閉鈕 accessible name「Dismiss hint」 → 實作前紅 | golden path | unit |
| 中文語系的轉向提示關閉按鈕與變更前逐字相同 | 中文語系維持原文 | 預設語系、`visible`：關閉鈕 accessible name「關閉提示」 → 實作前即綠：**regression guard** | regression guard：既有單元測試未斷言此 accessible name | unit |
| 提示橫幅以轉向符號取代燈泡 emoji 等既有 it（`OrientationHint.test.tsx`、`GameOverDialog.test.tsx`、`Scoreboard.test.tsx`，既有，不改檔） | 中文語系維持原文 | 預設語系中文查詢照舊通過 → 全程綠：**regression guard** | regression guard | unit |
| 計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目 | 計分板的允許項目只剩逐檔永久項目 | 清單無 `removeIn === "i18n-scoreboard"`；無項目涵蓋 `nextjs-pickball/components/scoreboard/`；涵蓋 `nextjs-pickball/lib/scoreboard/` 的項目恰為 `storage.ts`、`match-slots.ts`、`missing-player.ts`，皆不以 `/` 結尾、`removeIn` 皆 `null` → 於 §6 撰寫時前面各任務已逐檔刪完，執行即綠：**regression guard**（固定收窄結果） | regression guard：防止日後改回目錄項目 | unit |
| 原始碼中寫死的漢字都在允許清單內（既有，不改檔） | 計分板的允許項目只剩逐檔永久項目 | 每個翻譯任務的 RED 刪掉該檔的逐檔項目 → 此 it 轉紅並列出該檔的行號；GREEN 搬完字串轉綠。是各任務真紅燈的一部分 | 每檔一次真紅燈 | unit |
| 允許清單的每一項都還涵蓋含漢字的原始碼（既有，不改檔） | 計分板的允許項目只剩逐檔永久項目 | §2 收窄後 14 個逐檔項目各自仍有漢字 → 綠；若盤點錯列沒有漢字的檔即紅：**regression guard** | 核對盤點 | unit |
| 英文計分板的面板、設定列與對話框為英文且不含中日韓字元 | 英文計分板頁不含中日韓字元 | `/en/scoreboard`：點「Rally to Us」一次，`body` 內 `header` 以外的可見文字與所有 `button` 的 accessible name 不含中日韓字元（計分板頁沒有 `main` landmark）；按 Reset 後 alertdialog 同樣檢查；「Won rally +」可見 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 計分板英文介面的版面

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文計分板與專注模式在四種 viewport 皆零捲動且核心按鈕完整可見 | 英文計分板多 viewport 零捲動 | 390x844、844x390、768x1024、1024x600 各開 `/en/scoreboard`：`scrollHeight <= clientHeight + 1`；`/^Rally to Us/`、`/^Rally to Them/`、「Undo last point」「Reset match」四顆按鈕 boundingBox 完整在 viewport 內；按「Enter focus mode」後再量一次，量完按「Exit focus mode」 | E2E 驗收（合併前 gate）：英文溢出只有實際版面量得到 | e2e |
| 英文計分板在 390x664 面板內容保留邊界餘量 | 英文面板內容保留邊界餘量 | `setViewportSize(390, 664)`：兩個面板內名稱行頂部、贏球鈕底部距面板上下緣 ≥ 4px | E2E 驗收（合併前 gate） | e2e |
| 英文綁定模式含雙打球員姓名色塊時多 viewport 零捲動 | 英文綁定模式含球員姓名色塊時零捲動 | `addInitScript` 寫入雙打計分板槽（一隊含佔位值「已離開名單」）；四種 viewport 開 `/en/scoreboard?match=<id>`：零捲動、四顆按鈕完整可見、名稱行含 `en.scoreboard.missingPlayer` | E2E 驗收（合併前 gate） | e2e |
| 英文綁定失效畫面多 viewport 零捲動 | 英文綁定失效畫面零捲動 | 390x844、844x390 以不存在的 matchId 開啟：零捲動；「Back to matches」「Use standalone scoreboard」完整在 viewport 內 | E2E 驗收（合併前 gate） | e2e |
| 面板內容不得貼齊邊界：底部餘量須保留安全值等既有 RWD test（`scoreboard.spec.ts`、`scoreboard-binding.spec.ts`，既有，不改檔） | 英文計分板多 viewport 零捲動 | 中文網址照舊通過 | E2E 驗收（合併前 gate）：regression guard | e2e |
| 剝除註解後的原始碼不存在任何寬度斷點字級 class（sm:text- / md:text- / lg:text- / xl:text- / 2xl:text-）（`TeamPanel.contract.test.ts`，既有，不改檔） | 英文計分板多 viewport 零捲動 | `TeamPanel.tsx` 改動後仍無 `sm|md|lg|xl:text-` → 全程綠：**regression guard** | regression guard：D11 的備案不得走寬度斷點 | unit |

### Requirement: 已離開名單的球員依語系顯示

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 綁定 seed 中查無此人的球員名稱會被辨識為已離開名單的佔位值 | 綁定 seed 的佔位名稱可被辨識 | 以 `buildMatchSlotSeed` 建立雙打 seed（`p2` 不在名單）：`isMissingPlayerName(seed.teamPlayers.us[1].name)` 為 `true`，`isMissingPlayerName("陳小美")` 為 `false` → 實作前 `@/lib/scoreboard/missing-player` 不存在即紅 | golden path：鎖住兩個 capability 的字面量一致 | unit |
| 已離開名單的球員依語系顯示佔位文字 | 佔位名稱依語系顯示 | `teamPlayers.us = [陳小美, 佔位值]`：`en` 下色塊文字為「陳小美」與「Left the roster」、第二個色塊 `title` 為「Left the roster」；預設語系下為「已離開名單」 → 實作前英文仍顯示「已離開名單」即紅 | golden path | unit |
| 名單中找不到該球員時球員顯示資訊以替代文字呈現且不拋錯（`scoreboard-binding.test.ts`，既有，不改檔） | 綁定 seed 的佔位名稱可被辨識 | 儲存值仍為「已離開名單」 → 全程綠：**regression guard** | regression guard：零遷移 | unit |

## scoreboard-recording

### Requirement: 錄影介面英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每種不支援錄影的原因都對應 recording namespace 的 key | 不支援原因對應翻譯 key | `RECORDING_SUPPORT_MESSAGE_KEYS` `toEqual({ "insecure-context": "insecureContext", "unsupported-browser": "unsupportedBrowser" })`，每個值都是 `zhTW.recording.support` 與 `en.recording.support` 的 key → 實作前匯入失敗即紅 | golden path | unit |
| 錄影的字幕與支援偵測模組只以型別匯入翻譯檔且不匯入 next-intl | 不支援原因對應翻譯 key | AST 走訪 `captions.ts`、`support.ts` 的 import／export-from：無 `next-intl` 開頭的模組；對 `messages/` 的匯入皆 `import type` → 實作前兩檔無此類匯入即綠：**regression guard**（防止之後走捷徑） | regression guard | unit |
| 非安全連線時判定為不支援並說明需改用 HTTPS 等既有 it（`support.test.ts`，只改 import） | 中文錄影介面維持原文 | `RECORDING_SUPPORT_MESSAGES` 改由 `tests/zh-text/recording-support.ts` 提供，值讀自 zh-TW.json，斷言字面量不變 → 改 import 後綠：**regression guard** | regression guard：中文值逐字 | unit |
| 英文語系的不支援說明與相機錯誤為英文 | 英文懸浮框的支援說明與相機錯誤 | `en`：`phase: "unsupported", support: "insecure-context"` → 顯示 `en.recording.support.insecureContext`、region 名稱「Recording」、無「Start recording」；`phase: "error", errorKind: "permission-denied"` → 顯示 `en.recording.cameraError.permissionDenied` 與「Retry」；無中日韓字元 → 實作前紅；同時刪除 `RecordingPanel.tsx` 允許項目 | golden path | unit |
| 英文語系的錄影中計時、提示與存檔畫面為英文 | 英文錄影中與存檔畫面 | `en`：錄影中 `warned: true` → 計時符合 `/^Recording \d{2}:\d{2} \/ \d{2}:\d{2}$/`、顯示 `en.recording.panel.limitWarning`、「Stop recording」、「Collapse recording window」；存檔畫面（`stopReason: "interrupted"`、`durationMs: 123000`、`sizeBytes: 12400000`）→ 「Length 02:03 · about 12 MB」、`en.recording.stopReason.interrupted`、「Save video」「Download captions (SRT)」「Discard video」；按 Discard video 後確認框「Discard this video?」；預覽中 1080p 降級顯示 `Camera doesn't support 1080p; using 1280×720`；無中日韓字元 → 實作前紅 | golden path：帶參數的 key 都要實際渲染一次（替身 `onError` 擋缺參數） | unit |
| 中文語系的停止原因、相機錯誤與懸浮框提示與變更前逐字相同 | 中文錄影介面維持原文 | 預設語系：存檔畫面 `stopReason: "limit"` →「已達錄影時間上限，已自動停止」；`phase: "error"` 的 `permission-denied`／`not-found`／`unknown` 依序為「無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試」「找不到可用的相機」「無法開啟相機，請重試」，按鈕「重試」；預覽中 Wake Lock 不可用 →「無法保持螢幕常亮，請暫時關閉手機的自動鎖定」；可收合時 accessible name「收合錄影視窗」、收合後「展開錄影視窗」；`videoSaved: true` →「影片已存檔」 → 實作前即綠：**regression guard** | regression guard：既有單元測試未斷言這些中文 | unit |
| 不支援錄影時懸浮框說明原因且不提供開始錄影等既有 it（`RecordingPanel.test.tsx`，既有，不改檔） | 中文錄影介面維持原文 | 預設語系中文斷言照舊 → 全程綠：**regression guard** | regression guard | unit |
| 英文語系錄影中與已停止的離開確認各為完整英文句子 | 英文離開確認框 | `en`、`open`：`recording: true` 說明等於 `en.recording.leave.descriptionRecording`、`false` 等於 `descriptionStopped`；標題「Recording not saved」；按鈕「Stay on this page」「Leave anyway」 → 實作前紅；同時刪除 `LeaveConfirmDialog.tsx` 允許項目 | golden path | unit |
| 中文語系的離開確認說明與變更前逐字相同 | 中文錄影介面維持原文 | 預設語系：`recording: true` 說明為「離開後錄影會停止。影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」、`false` 為「影片會暫時保留，回到計分板就能存檔；重新整理或關閉分頁則會遺失。」；標題「錄影尚未存檔」、按鈕「留在此頁」「仍要離開」 → 實作前即綠：**regression guard** | regression guard：拆成兩句後鎖住中文逐字 | unit |
| 英文語系錄影中的比賽結束對話框顯示英文錄影提示 | 英文比賽結束對話框的錄影提示 | `en`、`recording` 為真：顯示 `en.recording.gameOver.stillRecording` 與「Stop recording and save」；無中日韓字元 → 實作前紅 | golden path | unit |
| 英文語系下錄影中確認離開後導向帶 /en 前綴的頁面（既有，改選取器） | 英文錄影離開確認導向帶語系前綴的頁面 | 選取器改用 en.json 值後：選「Leave anyway」→ `pathname === "/en/matchmaker"` | E2E 驗收（合併前 gate） | e2e |
| 錄影中點站內連結會先確認，選擇留在此頁則繼續錄影等既有 test（`scoreboard-recording.spec.ts`，既有，不改檔） | 中文錄影介面維持原文 | 中文網址照舊通過 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 英文字幕檔

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 字幕描述回傳 recording.caption 的 key 與語言中立的參數 | 字幕描述為翻譯 key 與參數 | 雙打、對方發球、7:5、#2 → `toEqual([{ key: "score", params: { us: 7, them: 5 } }, { key: "servingDoubles", params: { team: "them", serverNumber: 2, side: "left" } }])`；單打我方 4:3 → 第二項 `{ key: "servingSingles", params: { team: "us", side: "right" } }`；我方 11:9 結束 → 第二項 `{ key: "finished", params: { winner: "us" } }`；`winner` 為 `null` 時依比分推得；每個 key 都在 `zhTW.recording.caption` 與 `en.recording.caption` → 實作前回傳字串即紅 | golden path | unit |
| 雙打字幕顯示比分、發球方、發球員編號與發球位置等 3 條既有 it（`captions.test.ts`，只改 import） | 字幕描述為翻譯 key 與參數 | `describeScoreCaption` 改由 `tests/zh-text/captions.ts` 提供（以 zh-TW.json 渲染描述），斷言「我方 7 : 5 對方\n對方發球 #2 · 左場」等字面量不變 → 改 import 後綠：**regression guard**（證明中文字幕逐字不變） | regression guard | unit |
| 英文語系開始錄影時字幕為英文 | 英文語系開始錄影時字幕為英文 | `en`、單打、我方發球、3:2：start → 記一分 → stop：SRT 第 1 則文字為「Us 3 : 2 Them\nOur serve · Left court」，全檔無中日韓字元 → 實作前為中文即紅 | golden path | unit |
| 錄影途中切換語系時字幕維持開始錄影時的語系 | 錄影途中切換語系字幕維持開始時的語系 | `en` 時 start；`setTestLocale("zh-TW")` 後 rerender 新比分；stop：每則字幕都無中日韓字元、第 2 則為新比分的英文 → 實作前全為中文即紅（若實作沒有鎖定翻譯函式，第 2 則會變中文而紅） | edge case：D2 的核心承諾 | unit |
| 中途開始錄影時第一則字幕為開始當下的比分等既有 it（`useRecordingSession.test.tsx`，只改 import） | 字幕描述為翻譯 key 與參數 | 預設語系下 SRT 與 `session.start` 參數仍等於中文字串 → 改 import 後綠：**regression guard** | regression guard | unit |
| 英文錄影停止後下載的字幕檔為英文 | 英文錄影下載的字幕檔為英文 | `recording` project：`/en/scoreboard` 開始錄影、點「Rally to Us」、停止、下載 SRT：內容含「Us 1 : 0 Them」且無中日韓字元 | E2E 驗收（合併前 gate） | e2e |

### Requirement: 錄影懸浮框英文版面不溢出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文錄影懸浮框在直向與橫向皆完整可見、不遮住贏球鈕且文字不溢出 | 英文懸浮框在直向與橫向皆不溢出 | 1280×720、390×844 × {一般、專注} × {720p、1080p}：按「Open recording」後懸浮框完整在視窗內、與 `/^Rally to Us/`、`/^Rally to Them/` 不相交、最外層 `z-index` < 50；懸浮框內每個 `p`、`button`、`[role=combobox]` 的 `scrollWidth <= clientWidth + 1` | E2E 驗收（合併前 gate）：直向精簡版面只能量實際版面 | e2e |
| 開啟錄影後懸浮框預設不遮住兩顆贏這球按鈕（既有，不改檔） | 英文懸浮框在直向與橫向皆不溢出 | 中文網址照舊通過 | E2E 驗收（合併前 gate） | e2e |

---

## 指令驗收（tasks §8，非 RED）

| 檢查 | 預期 |
|---|---|
| `pnpm --dir <repo> -r exec tsc --noEmit` | exit 0 |
| `pnpm --dir <repo>/nextjs-pickball lint` | 0 errors，warning ≤ tasks 1.1 基線 |
| `pnpm --dir <repo> test`（雙鎖） | 三個 workspace 全綠；前端檔數＝tasks 1.1 基線＋15（新增：`client-namespaces-scoreboard`、`TeamPanel.en`、`ServeIndicator.en`、`ScoreboardSetup.en`、`Scoreboard.en`、`ActionBar.en`、`GameOverDialog.en`、`MatchBindingNotice.en`、`OrientationHint.en`、`RecordingPanel.en`、`LeaveConfirmDialog.en`、`useRecordingSession.en`、`message-keys`、`missing-player`、`hardcoded-han-scoreboard`）；後端、核心檔數不變 |
| `rm -rf nextjs-pickball/.next && pnpm build`（雙鎖） | 前端路由表 `/[locale]/scoreboard` 兩語系仍為 ●；後端 `wrangler deploy --dry-run` 成功 |
| `playwright test --list tests/e2e/i18n/scoreboard.spec.ts` | 列出 6 條（`i18n` project） |
| `playwright test --list tests/e2e/recording/i18n-scoreboard-recording.spec.ts tests/e2e/recording/i18n-leave.spec.ts` | 列出 3 條（`recording` project） |
| `git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'` | 既有測試檔只有 design「既有測試檔變動清單」的 4 個檔 |
| 中文來源機械核對（tasks 2.2，design D12 第 1 層） | `zh-TW.json` 的 `scoreboard`（meta 兩鍵除外）與 `recording` 每個值，以 ICU 參數與 `select` 分支切開後含漢字的片段，全部逐字出現在 `git show main:<盤點表來源檔>` 中 |
| 範圍登記閱讀（tasks 8.4） | `i18n/client-namespaces.ts` 恰為 `shell`、`login`、`matchmaker`、`scoreboard` 四個範圍，成員與 delta「登記的範圍」Scenario 一致；`app/site-document.tsx` 傳 `shell`、`app/[locale]/scoreboard/page.tsx` 傳 `scoreboard`（若他棒已先合併，含其範圍） |
| `git diff main --stat -- pnpm-lock.yaml '**/package.json'` | 無變動 |
| `git diff main --stat -- hono-pickball packages` | 無變動 |
| `git diff main --stat -- nextjs-pickball/lib/matchmaker` | 只有 `scoreboard-binding.ts`（佔位常數改為匯入） |
| `DO_NOT_TRACK=1 openspec validate i18n-scoreboard --strict` | 通過 |

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案慣例以繁體中文 it 名稱描述行為，與 delta spec「驗收」逐字一致）
