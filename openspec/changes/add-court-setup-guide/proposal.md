# Proposal: add-court-setup-guide

## Why

很多人在羽球場打匹克球。兩種場地大小相同，但羽球的前發球線離網 1.98 公尺，匹克球的廚房線要 2.13 公尺，直接沿用會讓廚房變小。首頁只寫了尺寸，沒有說怎麼把場地弄出來。

第 12 輪研究（2026-12-24）看的是每頁只解決一件事的長青網站：[Omni Calculator](https://ahrefs.com/blog/the-free-tools-seo-strategy/) 有數千個單一用途頁面，Ahrefs 估計美國自然流量約每月 230 萬。這是計算機網站的第三方估計，不代表匹克球有同樣需求；查不到「匹克球場 貼線」的搜尋量，因此不預估流量。[Pickleball England](https://www.pickleballengland.org/court-positioning/) 也說明羽球場可以打，但廚房不夠寬。中文搜尋一次，只找到寫尺寸的文章，沒有找到逐步教學。

## What Changes

- 新增 `/court-setup`「怎麼貼出一個匹克球場」：用羽球場改（5 步，附半場示意圖）、在空地從頭貼（5 步，含用對角線確認直角）、球網高度、四周空間與收拾。
- 首頁「場地與球網」段落加一個入口，列印時不顯示。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：網球場的畫法、永久畫線與油漆、膠帶或球網的品牌推薦、輸入場地大小計算可放幾面、列印版面。

## Capabilities

### New Capabilities

- `court-setup-guide`：場地貼線教學頁的內容與入口

### Modified Capabilities

- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（加入本頁）
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」（中文首頁允許的差異加上本頁入口）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`app/[locale]/court-setup/page.tsx`、`components/court-setup/BadmintonCourtDiagram.tsx`、`data/court-setup.ts`
- **修改**：`components/guide/CourtSection.tsx`、`i18n/{seo,page-metadata}.ts`、`messages/{zh-TW,en}.json`（`courtSetup` 45 個 key）、`CLAUDE.md`
- **測試**：新增 1 個單元測試檔；`canonical`、`layout.metadata`、`sitemap` 與 `no-cjk` 的清單各加一筆；首頁中文快照更新
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
