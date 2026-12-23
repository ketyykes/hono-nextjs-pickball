# Proposal: add-serve-rotation-demo

## Why

指南自己寫著「雙打發球輪轉是許多新手最困惑的部分」（`guide.serve.p3`），但只用一段文字解釋：四個人怎麼站、什麼時候換人發、為什麼從 0-0-2 開始，讀者要自己在腦中推。這個 change 在那段文字後面放一個可以按的小球場：選這一球誰贏，立刻看到下一球誰站哪裡、誰發、怎麼報分，以及一句原因。

| 依據 | 內容 | 限定 |
|---|---|---|
| [Kognise《pickleball》](https://kognise.dev/writing/pickleball) | 作者專為雙打輪換寫一篇，理由是「Nobody managed to cohesively explain this」 | 單一作者的說法 |
| [Sam Rose《Load Balancing》](https://samwho.dev/load-balancing/) | 用可操作的小動畫解釋規則；[Hacker News 1,143 分](https://hn.algolia.com/api/v1/search?tags=story&restrictSearchableAttributes=url&query=samwho.dev) | 投票數，不是流量 |
| [Nicky Case《Parable of the Polygons》](https://ncase.me/polygons/) | 讀者先動手再看文字；[作者自述](https://gist.github.com/ncase/0bb51b768176d9c809e5)超過 300 萬次遊玩 | 自述，未說明統計方式 |

以上是其他主題的案例，不代表本站會有相同效果。

## What Changes

- **指南發球段落新增「雙打發球輪轉互動」**：放在雙打輪轉的文字之後、單打文字之前。俯視球場上有 A1、A2、B1、B2 四個人，標出發球員、接發球員與發球要落入的發球區；上方是下一球的報分與一句原因。
- 操作只有四個按鈕：「A 隊贏這球」「B 隊贏這球」「上一步」「重來」。
- 計分、換發、復原都直接用計分板的核心 reducer，左右場用 `resolveServeSide`，不另寫規則。

不做：小考或測驗、落地得分制、單打切換、捲動敘事、拖曳球員；不改 `guide.serve.p3` 的文字。

### 與評審建議不同之處

| 評審建議 | 本 change | 原因 |
|---|---|---|
| 新的小 namespace | 放在既有的 `home.rotation` | `home` 已經是首頁 client 元件的翻譯範圍，不必改登記表與它的守門測試 |
| 直接呼叫 `applyRallyResult` | 用 `scoreboardReducer` 的 `RALLY_WON`、`UNDO`、`RESET` | 四個按鈕剛好對應，也自動處理一局結束 |
| 列印時保留初始圖、只藏按鈕 | 整塊不印 | 列印時圖可能停在任意局面；前一段文字已完整說明；也不必改 `fix-guide-print-styles` 的標記與數量斷言 |
| 把 `CourtDiagram` 的座標抽成共用常數 | 不抽 | 互動圖的比例不同（上下縮短，375 寬才能連同按鈕一起看見），沒有可共用的數字 |
| 段尾連到計分板與報分練習 | 不加 | 結語已有計分板入口（`add-next-step-and-live-share-entry`）；報分練習由 `add-score-call-drill` 自己加入口 |

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「雙打發球輪轉互動」；MODIFIED「首頁的英文語系呈現」（中文首頁逐字不變的例外加入本互動區）

**與其他未封存 change 的關係**：

- 「首頁的英文語系呈現」以 `add-next-step-and-live-share-entry` 的 delta 為現文；其他未封存 change 都沒有改這條。排在後面的 `add-score-call-drill` 會再改同一條，以本 change 的 delta 為底，因此本 change 若改這條的文字，要同步更新它。現文 499 字元，為了不超過 500，縮短了主規格中文文案的舉例，要求不變。
- 沿用 `fix-doubles-serve-side` 的 `resolveServeSide`、`tests/helpers/play-rallies.ts` 與球場圖的左右方向。
- `fix-guide-print-styles` 斷言首頁的卡片與列印標記數量；本元件不用 `Card`，也不加 `guide-*` 標記，只用既有的 `data-print="hide"`。
- 未合併的 `change/site-editorial-redesign` 分支會改同一批指南元件，日後合併需人工處理。

## Impact

- **產品程式碼**（`nextjs-pickball/` 下）：新增 `lib/guide/serve-rotation.ts`、`components/guide/ServeRotationDemo.tsx`；修改 `components/guide/ServeSection.tsx`、`messages/{zh-TW,en}.json`（各 16 個 key）、`i18n/client-namespaces.ts`（只改一行註解）、`CLAUDE.md`
- **測試**：新增 `lib/guide/serve-rotation.test.ts`、`components/guide/ServeRotationDemo.test.tsx`、`components/guide/ServeSection.rotation.test.tsx`、`tests/helpers/court-tracker.ts`、`tests/e2e/specs/serve-rotation.spec.ts`；修改 `lib/scoreboard/rules.test.ts`（只把站位追蹤器搬到 helper）與首頁中文快照
- 首頁多載入核心計分 reducer 與本元件，以 esbuild 量得約 7.0 KB、gzip 後 2.7 KB（不含首頁原本就有的 React、next-intl 與按鈕元件）；實際增量在驗收時記錄
- 沒有新相依、資料庫變更或 **BREAKING** 變更；後端與核心套件不改
