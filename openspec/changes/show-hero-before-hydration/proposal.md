# Proposal: show-hero-before-hydration

## Why

首頁首屏的標章、標題、副標、統計與 CTA 在伺服器輸出的 HTML 內就帶著 `opacity:0`（既有建置產物 `/` 與 `/en` 各 5 處），要等動畫程式載入並 hydrate 後才顯示。網路慢的訪客會先看到沒有文字的深色畫面，JavaScript 載入失敗時則一直看不到。首頁是搜尋與分享的主要落點，影響最大。

另外，系統開啟「減少動態效果」的訪客目前看不到首頁的 13 個指南段落：整頁載入後內容一直停在透明，捲動到該處也不會出現（2026-12-23 於正式站以 Chromium、Firefox、WebKit 確認）。同一設定下，首屏與章節分隔仍會位移，浮球與向下箭頭仍無限循環，計分板的換發提示也仍會滑動。

來源：本站稽核第 10、11 項（`~/pickball-e2e-resume/research/round-1.json`，本 change 的 `scope`、`risks`、`factCheck`）；指南段落的缺陷是撰寫提案與審查時查出，納入理由見 design D2。改善幅度沒有實測資料，本 change 以前後對照記錄 LCP，不預先宣稱數字。

## What Changes

- **首屏不再從透明開始**：`Hero` 的五個進場項目只保留 20px 的短距位移與依序帶出，不改變透明度。伺服器輸出的 HTML 本身就可見。
- **首屏與章節分隔尊重減少動態**：兩者以 CSS 的 `motion-reduce:` 變體固定在終點狀態，第一次繪製就生效，不必等 hydration。`PartDivider` 在一般情況下的捲入淡入不變。
- **指南段落在減少動態時看得到**：`Section` 以同樣的 `motion-reduce:` 變體固定在終點狀態，修正整頁載入後一直透明的缺陷。一般情況下的捲入淡入與既有測試不變。
- **裝飾動畫尊重減少動態**：`globals.css` 既有的減少動態區塊加入規則，浮球與向下箭頭停止動畫；計分板換發提示改為只淡入淡出，並保留水平置中。
- **調整 E2E 的等待條件**：`tests/e2e/i18n/guide.spec.ts` 原本以 `h1` 的 `opacity` 為 1 判斷已 hydrate，改後會提早成立，換成等進場位移播完（`transform` 為 `none`）。
- 沒有新增或修改任何使用者可見文案，不新增相依，沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tour-experience`：MODIFIED「Hero 入場動畫直接顯示全部內容」（進場不改變透明度、減少動態時不位移）。
- `pickleball-guide-page`：ADDED「章節分隔捲入淡入並在減少動態時直接顯示」；MODIFIED「keyframes 與對應 utility 寫在 nextjs-pickball/app/globals.css」（減少動態時停止裝飾動畫）；MODIFIED「section 捲入視窗時以 motion whileInView 淡入」（減少動態的降級由 `useReducedMotion` 判定改為 CSS 覆寫，第一次繪製就生效）。
- `scoreboard`：MODIFIED「視覺回饋 Toast」（減少動態時只淡入淡出並維持置中）。

## Impact

- **產品程式碼**（皆在 `nextjs-pickball/`）：`components/guide/Hero.tsx`、`components/guide/PartDivider.tsx`、`components/guide/shared/Section.tsx`（只加兩個 class 並更正註解）、`app/globals.css`。
- **測試**：新增 `components/guide/Hero.test.tsx`、`components/guide/PartDivider.test.tsx`、`app/globals.reduced-motion.test.ts`、`tests/e2e/specs/home-motion.spec.ts`；修改 `components/guide/shared/Section.test.tsx`（只新增一個 it）、`tests/e2e/specs/scoreboard.spec.ts`（只新增一個 test）、`tests/e2e/i18n/guide.spec.ts`（只改等待條件）。
- **文件**：`nextjs-pickball/CLAUDE.md` 加一條減少動態的寫法。
- **不影響**：後端、核心套件、資料庫、翻譯檔、部署設定。
- **已知限制**：
  - 未啟用減少動態時，13 個指南段落（`Section`）與三個章節分隔在伺服器輸出中仍從透明開始，JavaScript 載入失敗就看不到，本 change 不處理。
  - 未合併的 `change/site-editorial-redesign` 分支也改了 `Hero.tsx`、`PartDivider.tsx`、`Section.tsx`、`Section.test.tsx` 與 `globals.css`，日後合併會衝突。
