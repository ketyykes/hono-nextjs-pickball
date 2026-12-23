# Proposal: add-recording-score-overlay

## Why

計分板錄影（`scoreboard-recording`，2026-11-29 上線）錄的是鏡頭原始畫面，比分只以 SRT 字幕檔另外輸出；要讓影片帶比分，使用者得把影片與字幕匯入剪輯軟體再輸出一次。使用者的朋友（Android 手機）希望錄完的影片本身就看得到比分，可以直接分享。

2026-12-09 以拋棄式 spike 實測：「鏡頭畫面＋比分條畫進 canvas，再以 `captureStream` 交給 `MediaRecorder`」在 Chromium（假攝影機）與 Playwright WebKit（模擬攝影機）都錄得出含比分的 mp4（H.264＋AAC），合成用的 `<video>`／canvas 不掛進 DOM 也能運作。先前因相容性不明而列為 Non-Goal 的「比分燒進影片」因此可以做。

## What Changes

- 錄影懸浮框新增「影片顯示比分」開關（`role="switch"`）：**預設關閉**、記住上次選擇（localStorage），錄影中不可切換。關閉時行為與現況完全相同（錄鏡頭原始串流）。
- 開啟時，預覽與錄下的影片都改為「鏡頭畫面＋比分條」的合成畫面（所見即所錄）；聲音仍來自相機的音軌。
- 比分條為**單列、置中於畫面上方**：`我方 ●● 7 : 5 對方`，左右對稱、比分恆在畫面正中央。
  - 發球方以黃點標記並把分數顯示為黃色；雙打發球得分制一顆點為一發、兩顆為二發，單打與落地得分制一律一顆
  - 兩側都預留黃點與兩位數分數的位置，換發或分數進位時比分條不跳動
  - 左右各一條隊伍色底線
  - 比賽結束時不顯示黃點，獲勝方改標「勝」
  - 綁定對戰場次（有球員姓名）時隊名改顯示球員姓名，我方靠右、對方靠左對齊，過長以「…」截斷；獨立計分板為「我方／對方」
  - 文字語系在開始錄影時鎖定（與 SRT 字幕一致）
- 瀏覽器無法合成（沒有 `canvas.captureStream`，或建立合成器失敗）時，開關停用並說明，錄影照常以原始畫面進行。
- 720p 與 1080p 都可搭配比分條；碼率、時間上限、SRT 字幕、存檔、離開保護皆不變。
- 計分板版面與計分操作不變（維持「計分板為主＋懸浮預覽框」）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard-recording`：新增「影片顯示比分」開關與偏好儲存、比分條的內容與版面規則、合成畫面的預覽與錄製、無法合成時的退回；修改「相機預覽懸浮框」中預覽 `<video>` 的串流來源敘述（開啟比分時為合成串流）。

## Impact

- **只改前端 `nextjs-pickball/`**；`hono-pickball/**`、`packages/pickball-core/**` 零修改；無新相依、無資料庫 migration、`ScoreboardState` 與雲端同步資料不變。
- 新增檔案（`nextjs-pickball/lib/scoreboard/recording/`）：
  - `score-overlay.ts`（比分條內容與版面的純函式）、`score-overlay.test.ts`
  - `overlay-storage.ts`（開關偏好讀寫）、`overlay-storage.test.ts`
  - `overlay-frame.ts`（畫布尺寸、縮放與重畫節奏的純函式）、`overlay-frame.test.ts`
  - `overlay-compositor.ts`（canvas 合成，**新的 TDD 例外層**，以 `recording` project 的 E2E 驗收）
- 修改檔案：
  - `nextjs-pickball/lib/scoreboard/storage-keys.ts`（新 key `scoreboard:recording-overlay:v1`）
  - `nextjs-pickball/lib/scoreboard/recording/session-store.ts`、`browser-deps.ts`
  - `nextjs-pickball/hooks/useRecordingSession.ts`（不新增 hook，`pickleball-guide-page` 的 hook 歸屬清單不變）
  - `nextjs-pickball/components/scoreboard/recording/RecordingPanel.tsx`
  - `nextjs-pickball/messages/zh-TW.json`、`en.json`（`recording.overlay` 新 key）
  - `nextjs-pickball/CLAUDE.md`（錄影段落、目錄約定、TDD 例外清單）
  - `docs/i18n-runbook-l1-l9.md`「術語表」（追加新用語，合併時）
- 測試：上述模組的單元測試；`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`、`i18n-scoreboard-recording.spec.ts` 新增 test（既有 test 的名稱與斷言不改）。
- 新的 localStorage key 只存介面偏好，不納入資料匯出入與雲端同步。
- 開關預設關閉，既有使用者不受影響；回滾為 revert merge commit，殘留的偏好 key 無害。

## 已知限制

- **iPhone Safari 尚未真機驗證**（spike 只涵蓋 Chromium 與 macOS 的 Playwright WebKit）。開關預設關閉即為退路；iPhone 真機檢查列在 tasks 的真機清單，不阻擋合併。
- 合成畫面每格重畫，比原始錄法耗電、易發熱；長時間錄影（20 分鐘）的實際表現待真機確認。
- 320 寬的手機上開關會換行，懸浮框多 32px，部分狀態會多遮住贏球鈕；不支援合成的瀏覽器多一行說明，360 寬英文專注模式也可能碰到贏球鈕。兩者都可拖曳或收合懸浮框。
- 從對戰分配的場次進入時，比分條會顯示球員姓名並燒進影片，分享前須自行留意（SRT 字幕不含姓名）；介面沒有另外提示。
- 比分一旦燒進影片就無法移除；需要乾淨畫面的使用者應維持開關關閉並使用 SRT。
