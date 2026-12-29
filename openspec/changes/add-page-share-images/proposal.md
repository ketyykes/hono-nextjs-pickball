# Proposal: add-page-share-images

## Why

把連結貼到 LINE 或 Facebook 時，最顯眼的是預覽圖。2026-12-29 檢查正式站：每一頁的標題與描述都是自己的，預覽圖卻是同一張，6 種球友類型的結果頁也一樣。球友把「我是大火快炒型」傳到群組，看起來和首頁沒有兩樣。

測驗工具商（例如 [OOOPEN Lab](https://ooopenlab.cc/en/blog/post/how-to-set-up-ogimage)）都建議每種測驗結果各有自己的圖。各家引用的點擊率提升百分比，沒有一個能追溯到公開的研究，因此不引用，也不預估效果。

## What Changes

- 工具總覽列出的每一頁、工具總覽本身與 6 種球友類型，中英各一張預覽圖，共 60 張；圖上是該頁的名稱與一句說明。
- 球友類型的圖各用不同底色，並寫明是「你是哪一型球友？」的結果。
- 首頁、即時看板、登入等頁沿用全站的圖；對戰分配的子頁沿用對戰分配的圖。
- 由既有的腳本產生並 commit；文案改了而圖沒有重做時，單元測試會失敗。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：在執行期產生圖片；依分享者的成績或名字產生圖；直式的限時動態圖片；更換全站的預覽圖。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：ADDED「各頁自己的分享預覽圖」；MODIFIED「兩個語系的公開頁開放搜尋索引並宣告語系對應」「分享預覽圖與網站資訊由 layout 統一提供」「對戰分配五頁各有依語系的頁面標題」「各頁 metadata 依語系產生」
- `daily-quiz`：MODIFIED「每日挑戰頁面」（可帶 `openGraph`）
- `score-call-drill`：MODIFIED「報分練習頁」（同上）
- `player-type-quiz`：MODIFIED「球友類型頁開放搜尋並各有標題與描述」（同上）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`i18n/share-images.ts`、`i18n/share-images.generated.json`、`public/share/*.jpg`（60 張，共約 3 MB）
- **重新產生**：`app/site-fonts/{noto-sans-tc-site.woff2,site-fonts.css}`（納入同批新頁面的用字，內容產生方式不變）
- **修改**：`i18n/{seo,page-metadata}.ts`、`scripts/build-share-images.mjs`、`CLAUDE.md`
- **測試**：新增 `i18n/share-images.test.ts`；更新 `i18n/page-metadata.test.ts`、`app/[locale]/{layout.metadata,metadata}.test.ts`、`tests/e2e/i18n/seo.spec.ts`，以及 8 個頁面測試（`tournament`、`quiz/score-call`、`quiz/daily`、`quiz/type`、`quiz/type/[slug]`、`signup-post`、`rotation`、`cheatsheet` 的 `page.test.tsx`，移除「不含 openGraph」的斷言）
- **不動**：後端、核心套件、`package.json`、全站的兩張預覽圖
