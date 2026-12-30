# Design: save-large-recordings

## Context

### 根因（2026-12-30 實測）

以一個小型 `WKWebView` 程式載入正式站，錄影後把片段加大到 194 MB，再按「存影片」：

- 分享 37 毫秒後以 `AbortError: Abort due to error while reading files.` 拒絕，分享選單沒有出現，畫面完全不變。影片資料仍完好。
- 二分搜尋的門檻是 104,857,600 bytes（100 MiB），多 1 byte 就失敗，與片段數量無關。整檔的 `arrayBuffer()`、`FileReader`、`stream()`、`fetch(blob:)` 也都失敗；切成每段 50 MB 讀則成功。
- 門檻與 WebKit `NetworkResourceLoader.cpp` 的 `maximumDeferredMessagesSize = 100 * MB` 相同。這段由 2026-08-18 的 commit `cc7a6821b7cc` 加入。
- WebKit 26.4 可以讀 194 MB；27.2 與 27.3 不行。iPhone 上的 Chrome 用同一套引擎。

`save-video.ts` 把所有 `AbortError` 當成使用者取消，而取消後畫面沒有任何提示，所以看起來像沒反應。

### 其他實測

| 項目 | 結果 |
|---|---|
| `<a download>` 194、355、545 MB，一般與私密瀏覽 | 都完整存下，網頁 process 約 19 MB |
| 立即釋放 object URL，並模擬詢問「要下載嗎」停留 5 秒 | 仍完整 |
| 分享失敗後（使用者手勢已用掉）才下載 | 可以下載 |
| 分享 355 MB（檔案在磁碟上，不受 100 MiB 限制） | 網頁 process 最高 1,051 MB，約為檔案的三倍 |
| 網路 process 重啟後（影片資料遺失） | 以原本的 Blob 重組的檔案大小為 0；分享與下載都「成功」，得到 0 byte 的空檔。既有的 `MessageChannel` 也失效 |

## Goals

- iPhone 錄多長都存得下來。
- 按「存影片」之後一定有回饋，而且說的是實情。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：先試分享，讀不到才下載

依錯誤訊息是否含「reading files」分辨讀取失敗與使用者取消。WebKit 的這個字串寫死在原始碼、不隨語系變動；萬一改了，仍會顯示「還沒存檔」與「下載影片」，不會回到沒反應。

- 一律以 100 MiB 為界改下載：iOS 26 目前可以直接分享到「照片」，會變差，不採用。
- 按下後先試讀再決定：試讀與分享讀的是同一份資料，多讀一次沒有好處，不採用。

### D2：超過 300 MB 直接下載

分享時網頁 process 會用掉約三倍的記憶體，iPhone 分頁的上限約 1.5 GB，超過會整頁重新載入，影片就沒了。300 MB 約為 900 MB，留有餘裕。

### D3：檔案大小為 0 就是資料遺失

按下存檔時才以影片 Blob 組成檔案。資料已被瀏覽器清掉時，組出來的檔案是空的，而分享與下載空檔都會成功，所以先看大小，為 0 就直接說明，不分享也不下載。

- 原本打算下載後讀 1 byte 確認。實測空檔讀得到（0 byte），擋不住，不採用。
- 判斷放在元件的點擊處理內同步完成，不放在 `saveVideo` 的非同步結果裡。Safari 的 `MessageChannel` 經過網路 process，它重啟後既有的通道全部失效（實測），React 的排程器正是用它，之後只有點擊當下的更新會重畫；放在非同步結果裡，畫面就會停在沒有反應。

### D4：「下載影片」按過「存影片」才出現

平常只有一顆存檔按鈕，不必先解釋兩者差別。按下的當下就出現，不等分享結束，分享選單一直沒有回應時才有路可走。不支援分享的瀏覽器（多數桌機）「存影片」本來就是下載，不需要第二顆。

### D5：不先寫入磁碟再分享

把影片寫進瀏覽器的私有磁碟空間（OPFS）後，新版 Safari 就能分享超過 100 MiB 的檔案（實測 194、355 MB 成功）。但私密瀏覽不能用，還要處理寫入失敗、殘留檔案與三倍記憶體，超出這次修正的範圍。下載已能存下影片，需要時另開 change。

### D6：存檔畫面的版面

- 「存影片」與「下載影片」並排，「完成」與「放棄影片」並排；放不下時換行。
- 關閉鈕與錄影長度同一列，不再自成一列。

手機橫放時懸浮框的底緣固定，內容變多會往上長到導覽列底下。改版前在 740×330 存檔後，「存影片」就已有一部分被蓋住。

## 文案

| key | 中文 | English |
|---|---|---|
| `recording.result.downloadVideo` | 下載影片 | Download video |
| `recording.result.notSaved` | 還沒存檔。再按一次「存影片」，或改按「下載影片」。 | Not saved yet. Tap “Save video” again, or use “Download video” instead. |
| `recording.result.downloaded` | 已開始下載。iPhone 到「檔案」打開影片，按分享可存到「照片」。存好再按「完成」。 | Download started. On iPhone, open it in Files and tap Share to add it to Photos. Tap “Done” once saved. |
| `recording.result.lost` | 瀏覽器已清掉這段影片，無法存檔。下次停止錄影後請先存檔，再切換 App。 | The browser has cleared this video, so it can't be saved. Next time, save it before switching apps. |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 下載影片 | Download video |

## Risks

- [Risk] 沒有 iPhone 實機可測，結論來自 macOS 上同版本的 WebKit → 上線後由使用者的朋友依下方清單確認。
- [Risk] iPhone 若擋下分享失敗後的自動下載 → 「下載影片」同時出現，可在點擊當下重新下載。
- [Risk] 私密瀏覽時影片整段放在記憶體，切到其他 App 時較可能被清掉 → 本次只做到據實說明；要避免得改變存放方式，另開 change。
- 「停止後存檔」的「本文過長」WARNING 來自照抄既有段落，本次新增的行為已拆成獨立的 Requirement，不再另外處理。
- [Risk] 按「完成」後影片就會清除，若使用者在詢問下載時按了取消 → 文案要求存好再按「完成」，且按鈕都還在，可以重新下載。

## iPhone 確認清單（使用者的朋友執行，不阻擋合併）

- 錄超過 4 分鐘，停止後按「存影片」：是否出現下載詢問，下載後能否在「檔案」App 播放
- 在「檔案」打開影片，按分享選「儲存影片」：是否出現在「照片」
- 錄 10 秒，按「存影片」：是否照舊出現分享選單
- 出現分享選單時取消：是否顯示「還沒存檔」與「下載影片」
- 停止錄影後切到其他 App 幾分鐘再回來存檔：能否存下，或顯示影片已被清掉

## Open Questions

（無）
