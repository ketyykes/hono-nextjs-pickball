# Proposal: add-ball-questions

## Why

2026-12-29 搜尋台灣新手的裝備問題，結果大多在講[室內球和室外球的差別](https://paddlelab.tw/pickleball-indoor-vs-outdoor-ball/)；本站只在指南的一句提示裡提到。另外，塑膠球打一打就裂是常見的狀況，常見爭議頁沒有寫怎麼算。沒有流量數字，因此不預估效果。

## What Changes

- 新手常見問題加一題「室內球和室外球差在哪？」。
- 常見爭議加一條「打到一半發現球裂了？」（規則 10.G）。
- 常見問題的描述、說明、入口與預覽圖不再寫題數，之後增減題目不必跟著改。
- 重做站上中文字型，補上近期新文案用到而未收錄的 18 個字，這些字才不必另外下載套件的分片。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：推薦品牌；手肘、膝蓋等受傷問題（屬醫療建議）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `faq-page`：MODIFIED「新手常見問題頁的內容」（15 題）
- `rule-disputes`：MODIFIED「常見爭議頁的內容」（13 條）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`data/{faq,rulings}.ts`、`messages/{zh-TW,en}.json`、`i18n/share-images.generated.json`、`public/share/faq-{zh-TW,en}.jpg`、`app/site-fonts/{noto-sans-tc-site.woff2,site-fonts.css}`、`CLAUDE.md`
- **測試**：更新 `app/[locale]/faq/page.test.tsx`、`app/[locale]/rulings/page.test.tsx`、首頁快照（入口文字）
- **不動**：頁面元件、後端、核心套件
