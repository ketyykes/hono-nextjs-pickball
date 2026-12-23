# Test Plan: add-tournament-schedules

> 路徑皆在 `nextjs-pickball/` 下。9 個新 it 全為真紅燈；E2E 3 個新 test 加 `no-cjk` 1 條路由，由合併前 gate 驗收。

## tournament-schedules

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 循環賽每兩隊恰好交手一次，奇數隊時每隊輪空一次 | 每兩隊交手一次 | 3 至 8 隊：對戰集合等於全部組合、輪數、同輪不重複、輪空名單 | 排錯會有人沒對到 | unit |
| 單淘汰每隊一個起點，每場勝者恰好進入後面的一場 | 每隊一個起點、勝者都有去處 | 4 至 16 隊：編號、起點、引用關係 | 斷掉的晉級路徑最糟 | unit |
| 單淘汰由號碼小的隊伍輪空，1 號與 2 號決賽才會相遇 | 種子與輪空 | 輪空名單、第一輪號碼和、決賽兩側；5 隊與 8 隊寫死 | 強隊不該提早碰頭 | unit |
| 依賽制列出全部賽程表並可由頁首前往 | 賽制與表的清單 | 標題、錨點、19 張收合、首末標題寫死 | 主要結構 | component |
| 寫出每一輪的對戰、輪空與晉級來源 | 一張表的內容 | 5 隊兩種賽制逐字比對、16 隊首輪標題 | 內容可讀 | component |
| 英文賽程表不含中日韓字元 | 英文版 | `CJK_PATTERN` | 漏翻 | component |
| 賽程表的標題、描述與主要網址依語系產生且開放索引 | 標題與主要網址 | metadata 物件 | 搜尋收錄 | component |
| 賽程表列印時顯示手寫欄位並讓各輪並排 | 列印規則 | 讀 `globals.css` | happy-dom 不計算 media query | unit |
| 輪轉表頁尾提供前往比賽賽程表的連結 | 頁尾的賽程表連結 | 連結數、網址、位於 `data-print="hide"` 內 | 入口 | component |

## E2E（`tests/e2e/i18n/tournament.spec.ts`）

- 「8 隊循環賽與 16 隊單淘汰各印成一頁」
- 「兩種賽制各展開一張時分成兩頁」
- 「單淘汰在寬螢幕各輪並排、手機由上往下排且不溢出」
- `no-cjk.spec.ts` 加 `/en/tournament`；`page-structure.spec.ts` 依網站地圖自動納入新頁

## 既有守門（不新增測試）

`messages` 的 key 與 ICU 一致性、寫死漢字、emoji、網站地圖、canonical：登記後自動涵蓋。

## Coverage gaps

- Safari 與 Firefox 的列印分頁：無法自動化，請使用者確認
