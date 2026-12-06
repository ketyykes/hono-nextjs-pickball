# Design: ui-small-fixes

## Context

來源：root `followup-runbook-f1-f4.md`「F2 `ui-small-fixes`」。三項彼此獨立，都是使用者看得到的修正。以下現況皆以 `main@f1e7a45c`（分支起點）為準。

| 項目 | 現況 | 位置 |
|---|---|---|
| 對話框關閉鈕 | `DialogContent` 右上角關閉鈕的 sr-only 文字寫死 `Close`，中文介面的螢幕報讀也念 Close；同檔 `DialogFooter` 的 `showCloseButton` 按鈕也寫死 `Close`（全站目前沒有使用者，見 Decision D1） | `nextjs-pickball/components/ui/dialog.tsx:76`、`:114` |
| `/tour` 320 寬 | 五個有圖的 stage 中三個（CourtSize、PlayerGrowth、TwoBounce）在 `max-md` 用寬 360px、兩個（Kitchen、Closing）用 334／336px 的圖（MaterialsSpectrum 為卡片、無圖），320 寬時整個置中欄被撐到 360px 寬，標題與圖被 stage 的 `overflow-hidden` 左右裁切；右下角固定的「跳過」按鈕與 stage 底部內容重疊（量測見下節） | `nextjs-pickball/components/tour/TourSkipButton.tsx`、`nextjs-pickball/components/tour/stages/*.tsx` |
| 對戰分配頁面標題 | `app/[locale]/matchmaker/` 下 `layout.tsx` 與五頁都沒有 `metadata`／`generateMetadata`，五頁兩語系都沿用 `[locale]/layout.tsx` 的全站標題；其中 `page.tsx`（對戰頁）、`players/page.tsx`、`stats/page.tsx` 是 client component，Next 規定 `generateMetadata` 只能由 server component 匯出 | `nextjs-pickball/app/[locale]/matchmaker/**` |

### 對話框的使用者與翻譯範圍

- `components/ui/dialog.tsx`（`"use client"`，shadcn 元件）只被兩個 client 模組匯入：`app/[locale]/matchmaker/players/page.tsx`（新增／編輯參賽者兩個 Dialog，屬 `CLIENT_NAMESPACES.matchmaker` 範圍）與 `components/scoreboard/GameOverDialog.tsx`（屬 `CLIENT_NAMESPACES.scoreboard` 範圍）。`alert-dialog.tsx` 沒有右上角關閉鈕，不受影響。全站沒有 server component 直接渲染 Dialog。
- 巢狀 `NextIntlClientProvider` 的 `messages` 是**整包取代**上層：`shell` 範圍的 namespace 到不了 matchmaker 與 scoreboard 頁，所以對話框用的 namespace 必須登記在這兩個範圍。
- 翻譯檔沒有可重用的通用 key：唯一的「關閉」是 `scoreboard.gameOver.close`，屬計分板範圍，參賽者頁拿不到；`scoreboard.orientationHint.dismiss`「關閉提示」、`recording.panel.closeCamera`「關閉相機」語意不同。
- 單元測試替身（`tests/setup.ts` 全域 mock `next-intl`，以真實翻譯檔渲染、provider 為透明外框）不檢查範圍登記：**漏登記只有 `i18n` project 的 E2E 會看到 `MISSING_MESSAGE`**。

### 320 寬量測（propose 時實測，未 commit 的截圖在 `/tmp/f2-measure/`）

環境：分支 `change/ui-small-fixes`（＝`main@f1e7a45c`），雙鎖下起 `pnpm dev`（:3005，未起後端），Playwright Chromium 1.60.0，`reducedMotion: "reduce"`、`document.fonts.ready` 後逐一把 stage 捲進視窗，量 `getBoundingClientRect()`。座標為 `[左, 上, 右, 下]`（px）。320×568 時 `<main>` 為 `[0, 56, 320, 568]`；「跳過」按鈕中文 `[219, 508, 296, 544]`、英文 `[217, 508, 296, 544]`；左側進度條 `[24, 168, 28, 400]`。

| stage | 語系 | 問題元件與外框 | 原因 |
|---|---|---|---|
| court-size | 中 | `h2`「比網球更小，但同樣激烈」`[-16, 90, 336, 138]`，首尾字被裁；圖 `[-20, 178, 340, 358]` | 圖容器 `max-md:w-[360px]` 把置中欄撐到 360px，`h2` 以 360px 換行、左右各超出 16～20px，被 `TourStage` 的 `overflow-hidden` 切掉 |
| court-size | 中 | 計數列 `[72, 418, 248, 534]` 與跳過按鈕 `[219, 508, 296, 544]` 相交 | 內容總高（標題 48＋間距 40＋圖 200＋間距 40＋計數列 116）在 512px 高的 stage 置中後，底部落進按鈕區 |
| court-size | 英 | `h2` `[-20, 66, 340, 162]`（逗號被裁）；計數列 `[44, 442, 276, 558]` 與按鈕相交，第二行 `PICKLEBALL COURT 81 m²` 被按鈕蓋住 | 同上，英文標題兩行使內容更高 |
| player-growth | 英 | `h2` `[-20, 100, 340, 196]`；年份列 `[5, 476, 315, 524]` 與按鈕相交 | 同上 |
| two-bounce | 中／英 | `h2` 中 `[-16, 164, 336, 212]`、英 `[-20, 140, 340, 236]`；圖 `[-20, …, 340, …]` | 圖 `max-md:w-[360px]` |
| kitchen-violation | 中／英 | 說明 `p` `[-7, 436, 327, 496]`（英 `[-7, 440, 327, 540]`，且與按鈕相交）；圖 `[-7, …, 327, …]` | 圖 `max-md:w-[334px]` |
| materials-spectrum | 英 | stage `scrollHeight` 532 > `clientHeight` 512：置中後上方標題頂端被 navbar 下緣切到、下方 Kevlar 卡片被切且與按鈕重疊 | 三張卡片 `max-md:h-[120px]`＋`gap-6`＋三行標題超過 512px |
| closing | 中／英 | 圖 `[-8, …, 328, …]`；英文 `h2` `[-8, 345, 328, 441]` | 圖 `max-md:w-[336px]` |

- 375×667 中文的對照值（tasks 4.3 用來確認 375px 不變）：跳過按鈕 `[274, 607, 351, 643]`、court-size 圖 `[8, 228, 368, 408]`、two-bounce 圖 `[8, 310, 368, 510]`。
- 375×667、768×1024、1280×800 兩語系皆無水平捲動、無左右裁切；唯一例外是英文 375×667 court-size 計數列 `[71, 492, 304, 608]` 與按鈕 `[272, 607, 351, 643]` 的外框重疊 1px（行框下緣，畫面上字形未相交），本 change 依「375px 以上不變」不處理（Open Questions）。
- 進度條（4px 寬裝飾）在 320 與 375 都與圖的外框相交，屬既有設計，不在範圍內。
- runbook 所寫「Hero CTA 超出視窗底部」：`/tour` 在 320×568 沒有任何按鈕超出視窗底部，最後一個 stage 的「回到完整指南」在可視範圍內。首頁 `/` 的 Hero CTA「進入完整體驗 →」在 320×568 位於 `[93, 586, 227, 622]`（英文 `[90, 778, 230, 814]`），在首屏之下；但 Hero 是 `min-h-screen` 的一般捲動區塊、沒有裁切，捲動即可抵達，且英文 375×667 同樣在首屏之下（732）。本 change 判定首頁不屬溢出、不處理（Open Questions），並把「CTA 在視窗內」落實為 `/tour` 最後一個 stage 的「回到完整指南」完整可見。

### 原型驗證（不改 repo，以 `page.addStyleTag` 注入等效 CSS）

把 Decision D6 的 class 換成等效 CSS（`@media (width < 375px)`）注入後重量：320×568 兩語系六個 stage 皆無水平捲動、無左右超出、無與跳過按鈕相交，每個 stage 的 `scrollHeight` 等於 `clientHeight`（512）；360×640 亦同。截圖顯示中文標題兩行（court-size 第二行只剩「烈」一字，故 D6 加 `text-balance`）、英文標題兩到三行，皆完整未裁切；材質卡片三張完整。原型 CSS 在 `/tmp/f2-measure/proto.css`（未 commit）。

## Goals

- 對話框兩處關閉按鈕依語系顯示與報讀（中文「關閉」、英文 `Close`），兩個用到對話框的範圍不出現 `MISSING_MESSAGE`。
- `/tour`、`/en/tour` 在 320×568 不裁切、不與跳過按鈕重疊；375px 以上版面逐像素不變（以「只新增 `max-[375px]:` token」結構性保證）。
- 對戰分配五頁依語系有自己的 `<title>`，兩語系仍為靜態產出（●）。
- 中文可見文字除五個新頁面標題與「關閉」外逐字不變。

## Non-Goals

- 對戰分配五頁的 `meta description`：本 change 只加標題，description 照舊沿用全站預設（新增描述是另一批中文文案，未經授權）。
- 首頁 Hero CTA 的首屏位置（見 Context）。
- 進度條與圖外框的重疊、英文 375 寬計數列的 1px 行框重疊。
- 重寫 shadcn `dialog.tsx` 的結構：只改兩處文字來源，不改 props、data-slot 與 class。
- 把 `setRequestLocale` 改為 next-intl 新的 root params 寫法（Context7 查證見下），維持專案既有寫法。

## Decisions

### Decision D1：新增 `ui` namespace，`dialog.tsx` 以 `useTranslations("ui.dialog")` 取 `close`

**Choice**：翻譯檔新增頂層 `ui`（對應 `components/ui/`），值為 `{ "dialog": { "close": "關閉" } }`／`{ "dialog": { "close": "Close" } }`；`DialogContent` 與 `DialogFooter` 各自 `const t = useTranslations("ui.dialog")`，把兩處 `Close` 換成 `t("close")`。`DialogFooter` 的 `showCloseButton` 雖然目前沒有使用者，同檔同一個寫死字串一併改掉，避免日後有人打開它時又在中文介面出現英文。

**Rationale**：shadcn 元件被不同範圍共用，文案必須放在與任何頁面無關的 namespace；`ui` 名稱與目錄一致、日後其他 shadcn 元件的共用文案（若有）也放這裡。兩個函式元件各自呼叫 hook 是 React 規則的要求（hook 不能跨元件共用）。

**Alternatives considered**：
- 重用 `scoreboard.gameOver.close`：參賽者頁的範圍沒有 `scoreboard`，登記進去會把整個計分板 namespace 送到對戰分配五頁。
- 由呼叫端以 prop 傳入關閉文字（`closeLabel`）：沒傳時仍需預設值，預設值不是寫死英文就是寫死中文，問題原樣保留；也改變 shadcn 元件的 API。
- 放進 `sync`（matchmaker 與 scoreboard 範圍都有）：語意錯置，日後維護者找不到。
- 只登記在 `shell`：巢狀 provider 整包取代上層，matchmaker 與 scoreboard 頁拿不到。

### Decision D2：`ui` 只登記在 `matchmaker` 與 `scoreboard` 範圍，排在各範圍最後

**Choice**：`CLIENT_NAMESPACES.matchmaker` 末尾加 `"ui"`、`CLIENT_NAMESPACES.scoreboard` 改為 `["sync", "scoreboard", "recording", "ui"]`；其他範圍不加。`nextjs-pickball/CLAUDE.md` 多語系節同步範圍清單，並加一句「用到 `components/ui/dialog` 的範圍 MUST 含 `ui`」。

**Rationale**：主 spec「client 元件只收到所需的 namespace」要求範圍只列用到的 namespace；目前只有這兩個範圍有對話框。`ui` 只有一個短字串，放在末尾讓既有順序與 diff 最小。

**Alternatives considered**：
- 登記到全部範圍以防日後新增對話框時漏列：違反「只收到所需」，且單元測試抓不到漏列的風險改以 CLAUDE.md 規則與 `dialog-close.spec.ts` 守住（Risks）。

### Decision D3：既有 `GameOverDialog` 測試改以「頁尾範圍」定位，不是移除排除條件

**Choice**：`GameOverDialog.en.test.tsx` 的 `getFooterCloseButtons` 從「排除 `data-slot="dialog-close"`」改為「只在 `[data-slot="dialog-footer"]` 內找」；`GameOverDialog.test.tsx` 三處 `within(dialog).getByRole("button", { name: "關閉" })` 同樣改在頁尾範圍內找。兩個 E2E（`scoreboard-binding.spec.ts:574`、`round-sync.spec.ts:198`）的 `page.getByRole("button", { name: "關閉" })` 改為 `page.getByRole("dialog").locator('[data-slot="dialog-footer"]').getByRole("button", { name: "關閉" })`。斷言內容、test／it 名稱不變。

**Rationale**：runbook 寫「L4 測試的排除條件可移除」，前提不成立——修正後右上角關閉鈕在英文仍叫 `Close`，與頁尾關閉鈕同名；**中文也從此同名**（都叫「關閉」）。不處理的後果：中文單元測試的 `getByRole` 因找到兩個元素而丟錯；兩個中文 E2E 觸發 Playwright strict mode（`name` 預設是子字串比對，兩顆都命中）。頁尾範圍是 shadcn 元件自帶的語系中立掛鉤（`data-slot`），比「排除叉叉鈕」更直接表達「測頁尾那顆」。

**Alternatives considered**：
- 照 runbook 移除排除條件、改斷言「名稱為 Close 的按鈕有兩個」：英文能過，但中文 `getByRole` 與點擊仍需區分頁尾，兩檔寫法會不一致。
- 依索引取第 0 顆：依賴 DOM 順序，脆弱。
- 右上角關閉鈕改叫「關閉對話框」／`Close dialog`：Playwright 子字串比對下仍與「關閉」／`Close` 互相命中，且偏離 runbook 指定的文案。

### Decision D4：client page 的 `generateMetadata` 放在區段 layout

**Choice**：
- `/matchmaker`：在既有 `app/[locale]/matchmaker/layout.tsx` 匯出 `generateMetadata`，回傳 `pageMetadata(locale, "matchStage")`。
- `/matchmaker/players`、`/matchmaker/stats`：新增 `app/[locale]/matchmaker/players/layout.tsx`、`app/[locale]/matchmaker/stats/layout.tsx`，各自匯出 `generateMetadata`（`"players"`、`"matchmakerStats"`）與一個只回傳 `children` 的 async layout（接 `params`、呼叫 `setRequestLocale(locale)`，遵守「每個 server page／layout 都要呼叫」）。
- `/matchmaker/history`、`/matchmaker/data`：既有 server page 直接匯出 `generateMetadata`（`"matchmakerHistory"`、`"matchmakerData"`），寫法與 `tour`、`quiz` 相同。
- `i18n/page-metadata.ts` 的 `PageNamespace` 加入上述五個 namespace。

**Rationale**：Next 的 metadata 由根到葉合併、最深的 `title` 勝出：`/matchmaker` 只有 layout 的標題；其餘四頁由各自的 layout 或 page 覆蓋。新增的 layout 不輸出任何 DOM，不影響 `MatchmakerTabs` 與版面。對戰頁與統計頁的既有單元測試（`page.test.tsx`、`page.errors.test.tsx`、`stats/page.test.tsx`）都以同步 client 元件渲染 `./page`，維持不動（參賽者頁沒有 page 層單元測試）。

**Alternatives considered**：
- 照 Next 文件建議把三個 client page 改成 server page＋另一個 client 檔：要搬移 300 多行的對戰頁並改三個既有測試檔的匯入與渲染方式，超出本 change 的大小。
- 只在 `matchmaker/layout.tsx` 放一個共用標題：五頁同名，達不到「各頁自己的標題」。
- route group：不需要改網址結構，徒增目錄層。

### Decision D5：標題 key 用各頁 namespace 的 `metaTitle`，字面值取該頁 `h1`

**Choice**：在 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 五個 namespace 各加 `metaTitle`（放在該 namespace 第一個 key，與既有頁一致）。中文為「`<該頁 h1>` | 匹克球指南」，英文為「`<h1 的 Title Case>` | Pickleball Guide」（見「新增中英文案對照」）。

**Rationale**：專案慣例是 `<title>` 一律用 `metaTitle`、經 `pageMetadata(locale, namespace)` 取值。五頁的 `h1` 就是使用者看到的頁名；`/matchmaker` 的 `h1`「對戰分配」同時是 navbar 名稱。英文 `<title>` 沿用既有頁的 Title Case（`health` 的 `h1` 為 `API connection status`、`metaTitle` 為 `API Connection Status`；`notFound` 為 `Page not found`／`Page Not Found`）。這五個 namespace 都在 `CLIENT_NAMESPACES.matchmaker`，`metaTitle` 會隨之序列化進五頁 HTML——每個約 30 字元，且本來就以 `<title>` 出現在同一份 HTML，與 `quiz` 範圍的取捨相同。

**Alternatives considered**：
- 新增 server 專用 namespace（例如 `matchmakerMeta.play`）：違反「`metaTitle` 在該頁 namespace」與 `pageMetadata` 的介面，省下的位元組可忽略。
- 用分頁標籤（`matchmakerNav.tabs` 的「對戰」「參賽者」「歷史」…）當頁名：與頁面 `h1` 不一致；分頁標籤是區段內的短名。

### Decision D6：320 寬只加 `max-[375px]:` class；與 `max-md:` 衝突的屬性加 important

**Choice**：只新增以 `max-[375px]:` 開頭的 token，既有 token 一個都不刪改。逐檔如下（「!」為 Tailwind v4 的 important 後綴）：

| 檔案（行號以 `f1e7a45c` 為準） | 元素 | 新增 token |
|---|---|---|
| `components/tour/TourSkipButton.tsx:22` | 跳過按鈕 | `max-[375px]:right-3 max-[375px]:bottom-3` |
| `stages/CourtSizeStage.tsx:39`、`PlayerGrowthStage.tsx:67`、`TwoBounceStage.tsx:26`、`KitchenViolationStage.tsx:149`、`ClosingStage.tsx:136` | stage 外層置中容器 | `max-[375px]:px-4 max-[375px]:pb-14` |
| `CourtSizeStage.tsx:40`、`PlayerGrowthStage.tsx:68`、`TwoBounceStage.tsx:27`、`KitchenViolationStage.tsx:150`、`ClosingStage.tsx:137` | 置中欄（`gap-10`／`gap-12`／`gap-8`） | `max-[375px]:gap-6` |
| 六個 stage 的 `h2`（`CourtSizeStage.tsx:41`、`PlayerGrowthStage.tsx:69`、`TwoBounceStage.tsx:28`、`KitchenViolationStage.tsx:151`、`MaterialsSpectrumStage.tsx:67`、`ClosingStage.tsx:273`） | 標題 | `max-[375px]:text-[1.75rem] max-[375px]:text-balance` |
| `CourtSizeStage.tsx:47`、`PlayerGrowthStage.tsx:77`、`TwoBounceStage.tsx:34` | 圖（`max-md` 360×200） | `max-[375px]:h-[160px]! max-[375px]:w-[288px]!` |
| `KitchenViolationStage.tsx:160` | 圖（`max-md` 334×196） | `max-[375px]:h-[169px]! max-[375px]:w-[288px]!` |
| `ClosingStage.tsx:141` | 圖（`max-md` 336×190） | `max-[375px]:h-[163px]! max-[375px]:w-[288px]!` |
| `MaterialsSpectrumStage.tsx:66` | stage 外層（本身即置中欄，`px-8`、`max-md:gap-6`） | `max-[375px]:gap-4! max-[375px]:px-4 max-[375px]:pb-14` |
| `MaterialsSpectrumStage.tsx:73` | 卡片格線（`max-md:gap-3`） | `max-[375px]:gap-2!` |
| `MaterialsSpectrumStage.tsx:40` | 卡片（`max-md:h-[120px] max-md:p-4`） | `max-[375px]:h-auto! max-[375px]:p-3!` |

- 數值來由：圖寬 288 = 320 − 左右各 16（`px-4`）；高依原 `max-md` 寬高比縮放（360:200、334:196、336:190）。`pb-14`（56px）＝按鈕高 36＋下緣 12（`bottom-3`）＋8 間隙，讓置中內容避開按鈕區；標題 1.75rem（28px）讓英文最長的一段 `Smaller than tennis,` 不被拆字；中文 11 字標題（28×11＝308px）在 288px 內必然換成兩行，原型截圖為「比網球更小，但同樣激」＋單字「烈」的孤字，因此另加 `text-balance`（`text-wrap: balance`，只平均各行字數、不增加行數與高度）讓斷行接近 6／5 字。`text-balance` 未在原型注入，由 tasks 4.3 量測確認不增高度。
- **為何要 important**：propose 時以本機 `tailwindcss` 4.3.0 的 `compile().build()` 實測，`max-[375px]:w-[288px]` 會排在 `max-md:w-[360px]` **之前**輸出，320 寬時被 `max-md` 蓋過（px 與 rem 單位不同時不依數值排序）。同屬性已有 `max-md:` 的 token（圖的寬高、材質欄的 `gap`、格線 `gap`、卡片 `h` 與 `p`）加 `!` 後輸出 `!important`，順序無關；與無變體的基本 token（`px-8`、`gap-10`、`bottom-6`、`text-[clamp(...)]`）衝突者，變體一律在基本 token 之後，不需要 `!`。
- **375px 以上不變的保證**：每個新增 token 都在 `@media (width < 375px)` 內；既有 token 不動，所以 ≥ 375px 的計算樣式與變更前相同。以 tasks 指令驗收（`git diff` 逐 token 比對：刪除的 token 數為 0、新增 token 全部以 `max-[375px]:` 開頭）與既有 375px E2E 守住。
- `max-[375px]:` 是專案既有寫法（`SiteNavbar.tsx`、`navItemStyles.ts` 已用於「小於 375px」）。

**Alternatives considered**：
- 直接改 `max-md:` 的數值：會改到 375～767px 的版面，違反 Goals。
- `max-[23.4375rem]:`（與 `max-md` 同為 rem，實測會正確排在其後、不需 `!`）：與 navbar 既有的 `max-[375px]:` 寫法不一致，且 rem 斷點會隨使用者字級變動。
- 在 `globals.css` 的 `@theme` 新增 `--breakpoint-xs`：為一處用途新增全域斷點，且仍有排序問題要驗。
- 小螢幕把跳過按鈕移到上方或隱藏：上方與標題相撞；隱藏會拿掉功能。

### Decision D7：320 寬 E2E 以「含直接文字的元素」通掃，不新增 `data-*` 掛鉤

**Choice**：新增共用 helper `nextjs-pickball/tests/e2e/helpers/tour-narrow-layout.ts`，匯出一個函式（建議名 `expectTourFitsNarrowViewport(page, { skipName, backToGuideName })`）：逐一把六個 stage 捲進視窗，檢查 ① 頁面與 `<main>` 的 `scrollWidth ≤ clientWidth`；② stage `scrollHeight ≤ clientHeight`；③ stage 內每個「有非空直接文字節點、不在 `<svg>` 內」的元素與每個最外層 `<svg>`，外框左右在 0～視窗寬、上下在 `<main>` 可視範圍內（容差 1px）；④ 上述外框都不與跳過按鈕外框相交；⑤ 最後一個 stage 的「回到完整指南」按鈕完整落在 `<main>` 可視範圍內。量測穩定性規定：(a) 捲動一律以 `main.scrollTo({ top: stage.offsetTop, behavior: "instant" })`，並先以 `expect.poll` 斷言 stage 外框上緣與 `<main>` 上緣相差 ≤ 1px 才量測（scroll-snap 在各引擎可能差幾 px，不對齊就量會誤判上下緣）；(b) ③④ 的元素先排除 `!element.checkVisibility()` 與寬或高為 0 者（`display:none` 的外框為 `[0,0,0,0]`，會被誤判超出 `<main>`）；(c) 上下緣的基準是 stage 自身外框（stage 即 `overflow-hidden` 的裁切框，對齊後等同 `<main>` 可視範圍）。中文 test 放 `tests/e2e/specs/tour.spec.ts`（五個瀏覽器 project），英文 test 放 `tests/e2e/i18n/tour.spec.ts`；按鈕名稱取自 `messages/*.json` 的 `tour.skip`、`tour.backToGuide`。視窗 320×568、`reducedMotion: "reduce"`、`document.fonts.ready` 後等 hydration（比照 `i18n/tour.spec.ts` 的 `waitForTourHydrated`），不使用 `waitForTimeout`。

**Rationale**：通掃不需要知道每個 stage 的結構，也不綁會翻譯的文字；左側進度條與跳過按鈕不在 stage 內，自然排除。中文放 `specs/` 是專案慣例（五個瀏覽器 project 以中文頁為主），也讓 WebKit／Firefox 的字寬差異在 gate 被看到。

**Alternatives considered**：
- 每個 stage 加 `data-tour-text` 等掛鉤：改產品 DOM 只為了測試。
- 只量標題與按鈕：會漏掉這次實測最嚴重的計數列與材質卡片。
- 兩語系都放 `i18n` project：中文頁的跨瀏覽器字寬差異看不到。

### Decision D8：`metadata.spec.ts` 加五頁後 test 上限 120 → 240 秒

**Choice**：`PAGE_CASES` 補五頁（英文期望值取 `en.<namespace>.metaTitle`、`enDescription: undefined`、中文期望值寫死為新定稿），導覽次數由 10 增為 20；`test.setTimeout(120_000)` 改為 `240_000`，並以 delta MODIFIED 同步 `dev-workflow`「E2E 測試的等待上限須涵蓋實際負載」寫明的秒數。檔頭註解「中文期望值寫死為變更前的字面值」補一句「對戰分配五頁為本 change 新增的標題，寫死為定稿值」。test 名稱不變（主 spec 以名稱引用）。

**Rationale**：F1 在整組 i18n project 下實測 10 次導覽 42.4 秒（F1 各棒紀錄）；導覽加倍、且對戰分配頁的冷編譯較重，維持 120 秒只剩約 35 秒餘裕。依比例放寬與 F1 的處理原則一致，只在該 test 層級處理。

**Alternatives considered**：
- 維持 120 秒：餘裕不足，gate 失敗會整輪重來。
- 把五頁拆成第二個 test：主 spec 現有 Scenario 以單一 test 名稱驗收 `PAGE_CASES`，拆開要另起名稱並改兩份 spec；且 runbook 指定補進 `PAGE_CASES`。

### Decision D9：TDD 分層——哪些有真紅燈

| 項目 | 層級 | 紅燈來源 |
|---|---|---|
| `dialog.test.tsx`「中文語系的對話框關閉鈕名稱為關閉」 | unit，**真紅燈** | 現況兩顆都叫 `Close`，名稱為「關閉」的按鈕為 0 個 |
| `dialog.test.tsx`「英文語系的對話框關閉鈕名稱為 Close」 | unit，**regression guard** | 現況就是 `Close`，加入即綠；誠實標註 |
| `client-namespaces.test.ts`、`client-namespaces-scoreboard.test.ts` 期望值加 `ui` | unit，**真紅燈** | 現有陣列沒有 `ui` |
| `metadata.test.ts`「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」 | unit，**真紅燈** | 模組一律在新 it 內以變數路徑動態載入（`const load = (path: string) => import(/* @vite-ignore */ path)`），不可寫檔頂靜態匯入或字串字面值的 `await import("./…")`——後兩者在模組不存在時由 Vite 轉譯階段整檔失敗（`Tests no tests`），既有三個 it 會一起消失；propose 階段已實測變數路徑寫法讓失敗只落在該 it（`Cannot find module`），存在的模組照常載入。失敗落在該 it：兩個 layout 檔不存在→`Cannot find module`、`history`／`data` 尚無匯出→`generateMetadata` 為 `undefined`；既有三個 it 照常綠 |
| `layout.metadata.test.ts` 的 `PAGE_GENERATORS` 補五頁 | unit，**regression guard** | 在 GREEN 之後才加，加入即綠 |
| `GameOverDialog` 兩檔改以頁尾定位 | unit，**regression guard** | 改動前後都綠（先於 dialog 實作 commit） |
| 320 寬兩條、`dialog-close.spec.ts` 兩條、`metadata.spec.ts` 補五頁、兩個 strict mode 修正 | **E2E 驗收（合併前 gate）** | 實作期間不跑 E2E；`/tour` 版面屬純樣式（TDD 例外層：純呈現型元件），不寫單元 class token 測試 |

不得以改斷言、暫時拿掉 key 等方式偽造紅燈。

GREEN 後（verify 第 1 輪 S1）改回檔頭靜態匯入，讓 tsc 涵蓋路徑與匯出名稱。

## 新增中英文案對照

| key | zh-TW | en | 中文來源（逐字） |
|---|---|---|---|
| `ui.dialog.close` | 關閉 | Close | runbook 指定；與既有 `scoreboard.gameOver.close`「關閉」／`Close` 同字 |
| `matchStage.metaTitle` | 對戰分配 \| 匹克球指南 | Matchmaker \| Pickleball Guide | `matchStage.page.title`「對戰分配」（`/matchmaker` 的 `h1`）＝ `navbar.links.matchmaker` |
| `players.metaTitle` | 參賽者名單 \| 匹克球指南 | Player Roster \| Pickleball Guide | `players.page.title`「參賽者名單」（`h1`） |
| `matchmakerHistory.metaTitle` | 對戰歷史 \| 匹克球指南 | Match History \| Pickleball Guide | `matchmakerHistory.page.title`「對戰歷史」（`h1`） |
| `matchmakerStats.metaTitle` | 球員統計 \| 匹克球指南 | Player Stats \| Pickleball Guide | `matchmakerStats.page.title`「球員統計」（`LocalStatsContent`、`RemoteStatsContent` 的 `h1`） |
| `matchmakerData.metaTitle` | 資料匯入匯出 \| 匹克球指南 | Data Import & Export \| Pickleball Guide | `matchmakerData.page.title`「資料匯入匯出」（`h1`） |

（表內 `\|` 為表格跳脫，實際值為半形 `|`，前後各一個半形空白，與既有 `metaTitle` 相同。）

英文依術語表：「匹克球指南＝Pickleball Guide」「對戰分配＝Matchmaker」（navbar）、「參賽者名單＝Player Roster」（頁面標題）、「對戰歷史＝Match history」（頁面標題）；文件標題沿用既有頁的 Title Case。

### 新增翻譯用語

合併時由 coordinator 追加到 `docs/i18n-runbook-l1-l9.md` 術語表（新開「F2 追加」小節）：

| 中文 | 英文 | 備註 |
|---|---|---|
| 關閉（對話框關閉鈕） | Close | 對話框右上角與頁尾的關閉按鈕（F2） |
| 球員統計 | Player stats（頁面 `h1`）／Player Stats（文件標題） | 統計頁標題；分頁名稱仍為 Stats（F2） |
| 資料匯入匯出 | Data import & export（`h1`）／Data Import & Export（文件標題） | 資料頁標題；分頁名稱仍為 Data（F2） |
| 頁面文件標題（`metaTitle`） | Title Case＋` \| Pickleball Guide` | 既有頁慣例明文化：`h1` 用 sentence case 時文件標題仍用 Title Case，例如 Match history／Match History（F2） |

## 既有測試檔變動清單

| 檔案 | 改動 | 理由 |
|---|---|---|
| `nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx` | 第 38、48、60 行的「關閉」按鈕查詢改在 `[data-slot="dialog-footer"]` 範圍內（可抽檔內 helper）；it 名稱與斷言不變 | D3：中文右上角關閉鈕也叫「關閉」後，`getByRole` 會找到兩個元素而丟錯 |
| `nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx` | `getFooterCloseButtons` 改為頁尾範圍查詢；第 10～11 行註解改寫為「右上角關閉鈕與頁尾關閉鈕在兩個語系都同名，以頁尾範圍定位」；斷言數量（各 1）與 it 名稱不變 | D3：**不改也不會壞**（英文右上角本來就叫 `Close`，既有排除寫法照樣成立）；改的理由是與中文測試檔用同一種定位方式，並落實 runbook「L4 測試的排除條件可移除」——排除條件換成更直接的頁尾範圍 |
| `nextjs-pickball/i18n/client-namespaces.test.ts` | `matchmaker` 期望陣列末尾加 `"ui"`；it 名稱不變 | D2；CLAUDE.md 規定此 it 名稱不寫數量、不再改名 |
| `nextjs-pickball/i18n/client-namespaces-scoreboard.test.ts` | 期望改為 `["sync", "scoreboard", "recording", "ui"]`；it 名稱改為「scoreboard 範圍恰為 sync、scoreboard、recording 與 ui，其他範圍不含 scoreboard 與 recording」（另兩條 `not.toContain` 不變） | D2；舊名稱寫死「恰為三個」會與內容不符，delta MODIFIED 同步驗收名稱 |
| `nextjs-pickball/app/[locale]/metadata.test.ts` | 新增 it「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」與獨立的五頁案例陣列（匯入 `./matchmaker/layout`、`./matchmaker/players/layout`、`./matchmaker/history/page`、`./matchmaker/stats/layout`、`./matchmaker/data/page` 的 `generateMetadata`）；既有三個 it 與 `PAGE_CASES` 不動 | 既有 it 名稱「回傳原有的標題」不適用新標題，另立 it |
| `nextjs-pickball/app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 補五筆 | 主 spec「各頁不覆蓋 Open Graph」要求「每個匯出 generateMetadata 的頁面」 |
| `nextjs-pickball/tests/e2e/i18n/metadata.spec.ts` | `PAGE_CASES` 補五頁；`test.setTimeout(240_000)`；檔頭註解補一句 | D8 |
| `nextjs-pickball/tests/e2e/i18n/tour.spec.ts` | 新增 test「320px 寬時英文互動體驗不裁切且不與跳過按鈕重疊」；檔頭註解的涵蓋範圍補「320px」；既有 test 不動 | D7 |
| `nextjs-pickball/tests/e2e/specs/tour.spec.ts` | 新增 test「320px 寬時互動體驗不裁切且不與跳過按鈕重疊」；檔頭「6 條 case」改為 7 條並列出新項；既有 test 不動 | D7 |
| `nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts` | 第 574 行點「關閉」改為在結束對話框頁尾範圍內定位 | D3：避免 strict mode violation |
| `nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts` | 第 198 行同上 | D3 |

新增檔：`nextjs-pickball/components/ui/dialog.test.tsx`、`nextjs-pickball/tests/e2e/i18n/dialog-close.spec.ts`、`nextjs-pickball/tests/e2e/helpers/tour-narrow-layout.ts`。

### 盤點過、不需改的既有測試

- `messages/messages.test.ts`（key 集合、ICU、無中日韓、登記表 namespace 存在）：新 key 兩語系同步即綠。
- `i18n/page-metadata.test.ts`：只測 `scoreboard`、`login`，不受 `PageNamespace` 擴充影響。
- `app/[locale]/matchmaker/page.test.tsx`、`page.errors.test.tsx`、`stats/page.test.tsx`、`history/page.en.test.tsx`、`data/page.en.test.tsx`：只渲染 page 預設匯出，不受新 layout 或新匯出影響。
- `i18n/hardcodedHan.test.ts`、`hardcoded-han-final.test.ts`：`dialog.tsx` 與新 layout 不含漢字，允許清單不動。
- `tests/e2e/i18n/matchmaker-play.spec.ts` 的參賽者頁對話框 test：以 `expectNoCjk` 檢查英文對話框，右上角在英文仍為 `Close`，照綠。
- 其他以 `name: "關閉…"`／`"Close…"` 定位的 E2E（`關閉相機`、`Close camera` 等）：與「關閉」／`Close` 的子字串方向相反（目標名稱較長），不會多命中右上角關閉鈕；propose 時以 grep 確認單元與 E2E 測試中查詢「關閉」或 `Close` 按鈕的只有上表四檔。

## Context7 查證（propose 時）

- next-intl（`/amannn/next-intl`，伺服器回傳現行文件；專案為 4.16.3）：`generateMetadata` 內以 `const { locale } = await params; const t = await getTranslations({ locale, namespace })` 取值，是「讓 metadata 也能靜態產出」的寫法；`setRequestLocale` 須在每個要靜態產出的 page 與 layout 呼叫、且早於任何 next-intl API。現行文件把 `setRequestLocale`／`requestLocale` 標為 legacy（改推 `next/root-params`），本 change 沿用專案既有寫法（Non-Goals）。`pageMetadata` 已是 `getTranslations({ locale, namespace })`，不需改。
- Tailwind CSS（`/tailwindlabs/tailwindcss.com`）：v4 的 `max-*` 變體輸出 `@media (width < X)`（`max-md` 為 `width < 48rem`），任意值 `max-[375px]` 為 `width < 375px`。排序行為以本機 4.3.0 實測（D6）。
- Next.js（本機 `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`，16.2.9）：metadata 可由 `layout.js` 與 `page.js` 匯出；`metadata`／`generateMetadata` 只支援 Server Component；需要 client 功能時文件建議 page 保持 server、client 邏輯另檔（D4 取捨）。
- apply §1 再以 Context7 查一次 `getTranslations`／`generateMetadata` 現行 API，結論不同時停下回報。

## Risks / Trade-offs

- [Risk] 日後在 `matchmaker`、`scoreboard` 以外的範圍使用 Dialog 時漏登記 `ui`，英文與中文頁都顯示 key 路徑 → Mitigation：`nextjs-pickball/CLAUDE.md` 明文規定；`dialog-close.spec.ts` 守住現有兩個範圍；漏登記時 console 會出現 `MISSING_MESSAGE`。
- [Risk] 重新執行 `shadcn add dialog` 會覆寫 `dialog.tsx`，關閉鈕退回寫死 `Close` → Mitigation：`dialog.test.tsx` 中文 it 會轉紅；`dialog.tsx` 開頭加一行註解說明文字取自 `ui.dialog`。
- [Risk] 320 寬 E2E 在 Firefox／WebKit 的字寬與 Chromium 不同，材質 stage 的垂直餘裕最小（原型下英文內容幾乎填滿 456px 可用高）→ Mitigation：tasks 4.3 的版面量測同時用 Chromium、Firefox、WebKit 三個引擎量中英兩語系；任何引擎不過就在 `max-[375px]:` 範圍內微調數值並記錄，不得動 375px 以上的 token。
- [Risk] 圖縮小到 288px 寬後，SVG 內 `fontSize` 16 的文字實際約 7.7px，較難閱讀 → 取捨：320 寬是少數裝置，完整可見優先於字級；375px 以上不變。
- [Risk] `metaTitle` 隨 matchmaker 範圍序列化進五頁 HTML → 取捨：每頁約 150 位元組，且與 `<title>` 重複，可忽略（D5）。
- [Risk] 本 change 在主 repo（非 linked worktree）進行，Stop hook 對主 worktree 的 tsc 失敗會擋下。三個 RED 都不產生型別錯誤（3.1 以變數路徑 `import(/* @vite-ignore */ path)` 動態載入，回傳 `Promise<any>`、不經型別解析；2.2 只匯入既有的 `dialog.tsx`、2.4 只改期望陣列），RED commit 的 tsc 維持 exit 0——Implementer 不可把 tsc 綠燈誤當成 RED 寫錯 → Mitigation：仍要求同一個 Implementer 在同一回合內接著完成 GREEN，leader 不在 RED 與 GREEN 之間結束回合。
- [Risk] `metadata.spec.ts` 導覽加倍後仍可能逼近上限 → Mitigation：D8 放寬到 240 秒；gate 記錄實際秒數。

## Migration Plan

無資料或部署遷移。合併後照常由使用者決定何時 push；部署順序規則不變（本 change 不動後端）。回滾即 revert 本分支的合併 commit。

## Open Questions

- （propose 判定，coordinator 可改判）runbook「Hero CTA 超出視窗底部」以 `/tour` 最後一個 stage 的「回到完整指南」完整可見落實；首頁 Hero CTA 在 320×568 位於首屏之下但未裁切、可捲動抵達，且英文 375×667 同樣在首屏之下，本 change 不處理。
- （propose 判定）英文 375×667 court-size 計數列與跳過按鈕的行框重疊 1px（字形未相交），依「375px 以上版面不變」不處理；若 coordinator 要處理，需另開 change 並放寬 Goals。
- （F4 候選）主 spec i18n「各頁 metadata 依語系產生」本文以括號列出有 metadata 的頁面（`login`、`scoreboard`、`tour`、`quiz`、`health`）、其 Scenario「英文各頁的文件標題」列 5 頁；本 change 依「優先 ADDED」不 MODIFIED 該 Requirement，改以 ADDED「對戰分配五頁各有依語系的頁面標題」補充，兩條 Scenario 共用 `metadata.spec.ts` 同一個 test 名稱。封存後該列舉不再是完整清單，建議由 coordinator 列入 F4 `spec-hygiene` 候選（把括號改為「例如」或補列對戰分配五頁）。
- （apply §1.2 對齊與查證，2026-12-06，leader）結論：與 design 全部相符，修法與 delta 不需調整。
  ① `git log f1e7a45c..main` 無新 commit（`main` 仍為 `f1e7a45c`）。
  ② 行號與原文逐列相符：`dialog.tsx:76`（sr-only `Close`）、`:114`（`<Button variant="outline">Close</Button>`）；`TourSkipButton.tsx:22`；六個 stage 檔 D6 表所列行號（外層容器、置中欄、`h2`、圖、材質欄／格線／卡片）皆為表中元素；`GameOverDialog.test.tsx` 第 38、48、60 行；`scoreboard-binding.spec.ts:574`；`round-sync.spec.ts:198`。
  ③ grep：以名稱「關閉」／`Close` 查詢按鈕者恰為 design 所列四檔（兩個 GameOverDialog 單元測試、兩個 E2E）；`@/components/ui/dialog` 匯入者仍只有 `app/[locale]/matchmaker/players/page.tsx` 與 `components/scoreboard/GameOverDialog.tsx`。
  ④ Context7（`/amannn/next-intl`，伺服器回傳現行文件，未索引 4.16.3）：`generateMetadata` 內 `const { locale } = await params; getTranslations({ locale, namespace })` 為支援 metadata 靜態產出的寫法；`setRequestLocale` 須在每個要靜態產出的 page 與 layout 呼叫、且早於任何 next-intl API。本機 `generate-metadata.md`（next 16.2.9）：metadata 可由 `layout.js` 與 `page.js` 匯出，`metadata`／`generateMetadata` 只支援 Server Component。
  ⑤ 本機 tailwindcss 4.3.0 `compile().build()`（`/tmp/f2-apply/tw-order.mjs`）：輸出順序為 `px-8` → `max-[375px]:h-[160px]!`（`height: 160px !important`）→ `max-[375px]:w-[288px]` → `max-[375px]:px-4` → `max-md:h-[200px]` → `max-md:w-[360px]`；即 `max-[375px]:w-[288px]` 排在 `max-md:w-[360px]` 之前、加 `!` 輸出 `!important`、變體 `px-4` 在基本 `px-8` 之後，與 D6 相同。
- （apply 完成時，leader，供 coordinator／verify 裁定）Final Code Review（opus）PASS、無必修；留兩項「合併前建議處理」，leader 未自行處理，因其一與本 design D9 的文字衝突、另一僅為註解：
  ① `app/[locale]/metadata.test.ts` 新 it 的變數路徑動態載入（`import(/* @vite-ignore */ path)`）是 RED 階段的隔離手段；GREEN 後五個模組皆存在，改回檔頭靜態匯入可讓 tsc 抓到路徑或匯出名稱錯誤。但 D9 明文「模組一律在新 it 內以變數路徑動態載入」，改動需 coordinator 同意並同步 D9。（verify 第 1 輪 S1 已處理，`ed8a48e7`）
  ② `tests/e2e/helpers/tour-narrow-layout.ts` 第 35～37 行註解「讓一次性的量測腳本也能重用同一份邏輯」指向不在 repo 的腳本，建議刪除該句（保留「自成一體才能交給 evaluate 序列化」的理由）；`inspectNarrowStage`、`Rect`、`NarrowStageArgs` 的 `export` 在 repo 內無其他使用者，可一併拿掉。（verify 第 1 輪 S2 已處理，`62c87a4b`）
- （apply 4.3 量測附記）design「320 寬量測」記錄的 375×667 court-size 圖 `[8, 228, 368, 408]`，apply 以 `[class*="max-md:w-[360px]"]` 量到 `[8, 228, 368, 428]`；以三引擎 × 兩語系逐元素比對 HEAD 與 `main` 版 `components/tour` 結果完全相同，判定為 propose 時量測對象不同，非版面變動。
- （apply 6.4 附記）第一次 `next build` 因 Turbopack 下載 `next/font/google`（Noto Sans TC）失敗（`next/font/google queries have exactly one entry`），清 `.next` 重跑即成功；與本 change 無關，若 6.7 preview 前 build 再遇到，重跑即可。
- （apply 6.5 附記）`dev-workflow` MODIFIED Requirement 本文 496 字（Final review 以另一算法得 497），距 500 上限僅 3～4 字；之後修改該 Requirement 需留意。

## Verify 處置紀錄

### 第 1 輪（0／0／3）

- S1（SUGGESTION）`metadata.test.ts` 新 it 以變數路徑動態載入並 `as` 硬轉，tsc 抓不到路徑／匯出名稱錯誤（Final review 亦提出）→ **已修正**（`ed8a48e7`）：改檔頭靜態匯入，`MATCHMAKER_PAGE_CASES` 改放 `generate`，D9 補記；it 名稱與斷言不變，4／4 綠，mutation 轉紅。
- S2（SUGGESTION）`tests/e2e/helpers/tour-narrow-layout.ts` 註解提到 repo 外的一次性腳本、`Rect`／`NarrowStageArgs`／`inspectNarrowStage` 無外部使用者卻 export（Final review 亦提出）→ **已修正**（`62c87a4b`）：刪該句、拿掉三個 export；`--list` 41 條不變。
- S3（SUGGESTION）design Context 與 proposal 的 stage 數描述有誤（實為三個 360px、兩個 334／336px，材質 stage 無圖）→ **已修正**：兩處改寫。

### 第 2 輪（0／0／1）

- S1（SUGGESTION）test-plan 第 40 行與 tasks 4.1 紀錄仍描述第 1 輪修正前的狀態（動態載入、`inspectNarrowStage` export）→ **已修正**：兩處行尾補括號註記，不改寫歷史紀錄。

### 第 3 輪（0／0／2）

- S1（SUGGESTION）proposal Changes 把承載 `generateMetadata` 的 client page 數寫成兩個，實為三個（對戰頁、參賽者頁、統計頁）→ **已修正**：改寫該句。
- S2（SUGGESTION）Open Questions「apply 完成時，leader」一條的①②仍為待裁定語氣，未註明已於第 1 輪處理 → **已修正**：兩項行尾補括號註記，不改寫原文。

### 第 4 輪（0／0／1）

- S1（SUGGESTION）tasks 3.1 仍寫「不可靜態匯入」，與第 1 輪 S1 修正後的現況相反 → **已修正**：3.1 紀錄行尾補括號註記，不改寫原文。
- （範圍外附記）`nextjs-pickball/CLAUDE.md` 對戰分配一節「兩個 page 都是 client component」實為三個，是本 change 之前留下的舊描述、不在 task 5.1 範圍，列為 F3 候選。
