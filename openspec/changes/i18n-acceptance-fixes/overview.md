# Overview: i18n-acceptance-fixes

## Scope

修正 S1 全站驗收審出的十一處英文文案（coordinator 第 2 輪再追加 A13～A16 四項）（只改英文、中文一字不動），並把一條超過 500 字的主 spec Requirement 縮短，讓 strict validate 的 warning 回到本批開始前的數量。

**Size**: medium — tasks 17 項（leader 與 Implementer 13 項、coordinator 4 項；§4 為第 2 輪追加），落在 9～20 區間；但只動靜態文案，沒有程式邏輯、相依或架構變更。
**Frontend involved**: yes — 改的是 `/en` 各頁看得到的文字；版面與互動不變，只畫文字對照，不畫 UI 狀態圖。
**DB schema touched**: no — 只有靜態翻譯檔。
**Data migration**: no — 無既有資料需要轉換。
**Cross-component flow**: no — 沒有非同步或多服務流程。

---

## What Changes

- 指南：兩個段落標題改 sentence case；`serve.p1`、`scoring.tip`、`brands.title`、`twMarket.p1` 對齊中文原意
- 互動體驗：碳纖維拍的價位描述標示 `in Taiwan`
- 測驗：`score-04` 解說補上「開局輸一球即換邊」
- 對戰分配：「名單頁」統一叫 the Players page，按鈕改 `Go to Players`；附加匯入規則補上「或已在雲端」
- 錯誤訊息：備份檔損毀的說明改為過去式與因果句
- coordinator 第 2 輪追加（A13～A16）：結論標題改 sentence case；玻纖拍價位標示 `in Taiwan`；品牌段標題與迪卡儂括註改字；另兩則匯入錯誤訊息改為因果句
- 主 spec：刪除一段重複括註，本文 510 → 496 字
- 新增 `messages/en-acceptance.test.ts`（5 個 it）守住以上修正

Before / after 對照（節錄）：

```
=== Before ===
guide.twMarket.title  Where to Buy in Taiwan: Taiwan Market Prices (NT$)
guide.scoring.tip     ... though some events (...) may not.
tour.carbonDesc       Responsive, great control, mid-to-high price
matchStage            ... on the roster page ...      [Go to roster]
errors.invalidJson    It may be damaged ..., and no data was imported.
spec warnings         165

=== After ===
guide.twMarket.title  Where to buy in Taiwan: Taiwan market prices (NT$)
guide.scoring.tip     ... though it is not allowed in some events (...).
tour.carbonDesc       Responsive, great control, mid-to-high price in Taiwan
matchStage            ... on the Players page ...     [Go to Players]
errors.invalidJson    It may have been damaged ..., so no data was imported.
spec warnings         164
```

---

## Architecture

文案的來源與取用路徑（本 change 只改左側兩個資料檔的值，取用方式不變）：

```
messages/en.json ──────► next-intl t()/t.rich() ──► /en, /en/tour,
  guide / tour /                                    /en/matchmaker,
  matchStage /                                      /en/matchmaker/data
  matchmakerData /
  errors
data/quiz/questions.en.ts ──► quiz page (server) ──► /en/quiz

messages/en-acceptance.test.ts ──reads──► en.json, questions.en.ts
openspec delta ──archive──► specs/i18n (ADDED), specs/pickleball-guide-page
```

