# 中英雙語系 L1～L9 執行手冊（runbook）

> **已歸檔（2026-12-06）**：L1～L9、R1、R2 與 S1 全部完成，2026-12-06 依「歸檔不刪除」慣例自 repo root 搬到 `docs/`。
> 本檔其餘內容為歷史紀錄；**唯一仍現行的是「術語表」一節**（root `CLAUDE.md`「新增使用者可見文案」第 5 點），可追加。
> 原「後續候選」的待辦已於 2026-12-06 移至 root `followup-runbook-f1-f4.md`（2026-12-07 全部完成，已歸檔為 `docs/followup-runbook-f1-f4.md`）。
> 推送（push）與正式站驗證留給使用者，步驟見「S1 全站雙語驗收」第 4 點。

> 給接手的 coordinator agent。目標：讓**整個專案**同時支援繁體中文（預設）與英文兩種語系，
> 以 openspec change 流程（schema `tdd-subagent-worktree`）分九棒序列完成。
>
> 本檔沿用 `docs/backend-scoring-runbook-b1-b9.md` 與 `docs/matchmaker-runbook-m10-m15.md` 的流程與教訓；
> 凡本檔各段落與「狀態快照」牴觸者，一律以「狀態快照」為準。
>
> **每完成一棒（合併、刪分支、或中斷）就把狀態寫回本檔並 commit**（使用者硬性要求；
> 跨 session 唯一的狀態來源就是本檔）。全部完成後依「歸檔不刪除」慣例搬到 `docs/` 並於頁首標註。

## 狀態快照（最後更新 2026-12-06，**全部完成（L1～L9、R1、R2、S1），已歸檔；待使用者 push**）

| 項目 | 值 |
|---|---|
| `main` HEAD | L1 封存（`f918806`）之後的本檔紀錄 commit；未 push |
| 已定案決策 | 見「使用者已定案（2026-12-04）」 |
| 待裁決 | 無：D1 經 S0 定案為 ②；D2～D4 使用者確認採建議值；D5～D7 由 coordinator 採建議值 |
| 開工 | 使用者 2026-12-04 指示「先做 S0 即可」；同日稍晚以 `/goal` 指示「完成這份手冊」＝**明示開工，L1～L9、S1 一路執行** |
| S0 spike | **完成（2026-12-04）**，結果見「S0 結果」；`spike/i18n-routing` 分支已刪除 |
| propose | Wave 1（L1）完成；Wave 2（L2、L3）propose 完成（`b9a79d2`，各兩輪審查）；Wave 3（L4～L9）propose 完成（各兩輪審查＋術語整合＋跨棒交叉檢查，見「Wave 3 交叉檢查與裁定」） |
| apply | L1 完成（`cecb1d8`／`f918806`）；L2 完成（合併 `487d4fb`、封存見各棒紀錄，2026-12-05，含 L1 的 OpenNext 迴歸修正，`main` 已無此迴歸）；L3 完成（合併 `99ddad7`、封存 `59d20f2`，2026-12-05）；L4 完成（合併 `3446e89`、封存 `eb7990d`，2026-12-05）；L5 完成（合併 `0473c9f`、封存 `9779fa0`，2026-12-05）；L6 完成（合併 `bf906d7d`、封存 `5bc659cc`，2026-12-05）；L7 完成（合併 `423e2979`、封存 `175cfb16`，2026-12-06）；L8 完成（合併 `fae43705`、封存 `730cda74`，2026-12-06）；**R1 內容勘誤**（使用者 2026-12-06 追加）完成（合併 `0d0b674d`、封存 `d64b5900`，2026-12-06）；L9 完成（合併 `f8da42de`、封存 `aac297d5`，2026-12-06）；**R2 英文文案驗收修正**（S1 審出，coordinator 開）完成（合併 `77162282`、封存 `79ec0adb`，2026-12-06）；**S1 完成**（見「S1 結果」） |
| `main` 品質基線 | 2026-12-06 R2 合併後實測，見「`main` 品質基線」 |
| push | 本批全程不 push（D3）；由使用者決定何時 push |
| 終點 | 使用者 2026-12-04 指示：**做到 push 前為止**；**S1 由 coordinator 代驗**（含英文文案審查），不等使用者瀏覽 `/en` |
| E2E 時機 | 使用者 2026-12-05 指示：**E2E 只在合併前跑一次全瀏覽器 gate**，實作期間不跑（原因：整個過程太慢）。細則見「verify 規則」3、4 與「標準流程」5a。L1 的 leader 當時已在執行，實作階段沿用舊規則；自 L1 的 coordinator 驗證階段起適用 |

## 使用者已定案（2026-12-04）

1. **網址分語系**：`/` 維持繁體中文、`/en/...` 為英文（next-intl 的 i18n routing）。不採 cookie 記語系
   （會讓全站由靜態變成每次請求都渲染，且英文版沒有獨立網址）。
2. **全站都翻譯**，包含指南、互動體驗、測驗題庫，以及**台灣市場價格這類在地內容**；
   在地內容的英文版 **MUST 明確標示是台灣的價格**（例如標題寫 Taiwan market prices、幣別寫 NT$），不得讓讀者誤以為是當地行情。
3. **`/opsx:verify` 回報的 critical、warning、suggestion 三種等級全部都要處理**，處理完才能封存；
   **重跑有上限，跑不乾淨就留下紀錄，不要無窮迴圈**（細則見「verify 規則」）。
4. 技術選型：**next-intl**（npm 現行 4.16.3，peer 支援 Next 16／React 19）。
   其他方案（Paraglide JS、react-i18next、Lingui、自寫字典）已於討論階段評估後排除。
5. **（2026-12-06 追加）中文內容勘誤另開 change R1**：翻譯期間發現的中文規則錯誤（受「中文逐字不變」約束而未修），
   使用者指示「開一個 change 處理」。R1 **明確授權修改中文內容**（中英同步），排在 L8 之後、L9 之前，
   讓開放英文入口前兩語系內容都正確。查證依據為 2026 USA Pickleball Official Rulebook（見 R1）。

## 開工前待裁決

> 每條附 coordinator 建議。裁決結果寫回本節（標註日期）。
>
> **裁決（2026-12-04）**：使用者確認 **D2、D3、D4 全部採下列建議值**
> （D2 不依瀏覽器語言自動導向；D3 全程不 push、`/en` 先 `noindex`、語系切換鈕放 L9；
> D4 CSV 匯出跟著語系、匯入同時接受中英標題）。D5～D7 由 coordinator 採建議值；D1 已由 S0 定案為 ②（見下）。

**D1. 語系路由用哪一種機制接上 workerd？**（由 S0 實證決定，不需使用者裁決）
**定案（2026-12-04，S0）：② `middleware.ts`**，維持 `@opennextjs/cloudflare` 1.19.11。① 未試：所有支援 `proxy.ts` 的 OpenNext 版本
（1.20.3～1.20.19）都要求 `next >= 16.3.3`（1.20.19 為 `>= 16.4.5`）與 `wrangler >= 4.125.0`（1.20.10 起 `>= 4.148.0`），
本專案是 Next 16.2.9、wrangler 4.99，等於先做一次框架升級，不屬本批範圍（已列入「後續候選」）。② 在 workerd 全部通過，未往下試 ③。
依序驗證，前一項在 `preview`（workerd）通過就採用、不再往下試：
- ① `proxy.ts`（Next 16 正規寫法）＋升級 `@opennextjs/cloudflare`（目前 1.19.11；`proxy.ts` 自 1.20.3 起為**實驗性支援**，npm 現行 1.20.19）。
- ② `middleware.ts`（Next 16 已標示棄用但仍可用、edge runtime，OpenNext 穩定支援，不必升級）。
- ③ 不用 middleware：`next.config.ts` 的 `rewrites`（`/:path*` → `/zh-TW/:path*`）＋ `redirects`（`/zh-TW/:path*` → `/:path*`），
  每個 layout／page 自行 `setRequestLocale`。

**D2. 要不要依瀏覽器語言自動導向？** 建議**不要**（`localeDetection: false`）：`/` 永遠是中文，英文只從 `/en` 或語系切換鈕進入。
理由：同一個連結每個人看到的內容一致；既有 E2E（Playwright 預設語言是 en-US）不必改任何設定就維持零迴歸；不需要語系 cookie。
代價：英文使用者第一次進站要自己按切換鈕。

**D3. 本批期間 push 策略。** 本 repo push 即自動部署正式站。建議**全程不 push**，L9 完成、S1 驗收後由使用者一次 push。
並加兩道保險，讓中途不得不 push（例如修正式站其他 bug）時也安全：`/en` 全部頁面在 L9 之前帶 `robots: noindex`；
**語系切換鈕放在最後一棒 L9**，在那之前 `/en` 只能手動輸入網址進入，一般使用者看不到翻到一半的英文版。

**D4. CSV 的標題列語言。** 名單 CSV（`lib/matchmaker/roster-csv.ts`，標題「名稱」「強度分數」等五欄）與歷史 CSV
（`lib/matchmaker/history-csv.ts`，11 欄）目前標題列是中文。建議：**匯出跟著目前語系；匯入同時接受中英兩套標題**，
這樣英文介面匯出的檔案在中文介面也能匯入，反之亦然。JSON 備份的 key 本來就是英文，不受影響。

**D5. `@pickball/core` 的中文錯誤訊息怎麼處理？** 建議**每個錯誤加上穩定的 `code`（必要時帶 `params`），既有中文 `message` 原樣保留**；
前端依 `code` 取當前語系文案，查不到 code 時退回 `message`。API 因此語言中立（`/` 與 `/en` 打的是同一支 API）。
保留 `message` 是為了讓 core 既有測試與 log 不必更動。

**D6. 英文文案由誰把關？** 建議：每棒由 opus reviewer 依「術語表」逐條審譯文，**不逐棒停下來等使用者**；
使用者在 S1 一次瀏覽 `/en` 全站，意見以後續小 change 修正。

**D7. 語系代碼。** 建議 next-intl 的 locale 為 `zh-TW`（預設、網址不帶前綴）與 `en`（前綴 `/en`）。
`<html lang>` 中文維持 **`zh-Hant`**（主 spec `pickleball-guide-page` 第 76 行有此錨點），英文為 `en`；由 locale → lang 對照表轉換。

## 現況盤點（2026-12-04 於 `main@4a20eab` 實測）

| 位置 | 非註解含中文的檔數／行數 | 說明 |
|---|---|---|
| `nextjs-pickball/components` | 76／460 | matchmaker 191、guide 131、scoreboard 120、tour 36、layout 15、auth 11、quiz 10 |
| `nextjs-pickball/data` | 11／235 | 指南資料、測驗題庫（`questions.ts` 302 行）、tour 資料 |
| `nextjs-pickball/lib` | 15／83 | CSV 標題、匯出圖文字、SRT 字幕、同步狀態、儲存錯誤訊息——**都不是 React 模組** |
| `nextjs-pickball/app` | 12／37 | 多為各頁 `metadata` |
| `nextjs-pickball/hooks` | 2／9 | `useRoundStore`、`useRemoteRoundStore` |
| `packages/pickball-core/src` | 9／64 | 錯誤訊息與 `labels.ts`，前後端共用 |
| `hono-pickball/src` | 3／4 | 全是內部錯誤與 log，**不需翻譯** |

其他會影響設計的事實：

- **測試大量錨定中文**：測試檔含中文約 4,400 行（前端 171 檔）；E2E 有 681 個中文選擇器。
- **除 `/health`（`force-dynamic`）與 `/scoreboard`（本來就是 ƒ）外，所有頁面都是靜態產出**；沒有任何 `middleware.ts`／`proxy.ts`。
- 107 個元件中 103 個是 client component。
- 直接 import `next/link` 的非測試檔 14 個、`next/navigation` 7 個；mock 這兩者的測試檔 5 個。
- 寫死路徑的跳轉：`components/scoreboard/Scoreboard.tsx:86`（`window.location.assign`）、
  `lib/auth/session-client.ts:136`（`callbackURL: "/"`）、`hooks/useLeaveConfirm.ts`（解析 anchor `href`）。
- `app/` 下與頁面同層的測試檔：`emojiFree.test.ts`、`globals.print.test.ts`、`not-found.test.tsx`、`health/page.test.ts`、
  `login/page.test.ts`、`matchmaker/page.test.tsx`、`matchmaker/stats/page.test.tsx`、`api/[[...route]]/route.test.ts`。
- 沒有 sitemap、robots、`metadataBase`。

## 整批完成判準

全部可機械驗證；任何一條不成立都不算完成。

1. **既有中文行為零迴歸**：`/` 下所有頁面的中文文案逐字不變；既有單元測試與 E2E 原樣通過，
   既有測試檔的 diff 僅限各 change `design.md` 逐檔列出並說明理由者（預期只有因頁面搬進 `app/[locale]/` 而移動路徑的檔）。
2. **英文版沒有殘留中文**：E2E 逐一開啟 `/en` 下每個路由，斷言可見文字不含中日韓字元
   （允許清單只有語系切換鈕上的「繁體中文」與使用者自己輸入的資料）。
3. **原始碼沒有寫死的使用者可見中文**：`hardcodedHan` 守門測試的允許清單只剩有正當理由的項目
   （中文版資料模組、core 保留的 `message`、後端內部錯誤）。
4. **中英 key 一致**：`messages/zh-TW.json` 與 `messages/en.json` 的 key 集合與 ICU 參數名稱完全相同。
5. **靜態產出不退化**：`next build` 的路由表中，除 `/health`、`/scoreboard`（基線即為 ƒ）與 404（L1 改用 `global-not-found`，`/_not-found` 由 ○ 變 ƒ；若退回 catch-all 則為 catch-all）外，每個頁面的兩個語系都是靜態產出（●）。
6. `DO_NOT_TRACK=1 openspec validate --all --strict` 無 ERROR，且 warning 項目不多於本批開始前；本批新增或修改的 capability 不引入新的重複標題（root `CLAUDE.md` 的 python 計數法）。
   （2026-12-05 L1 封存時實測：**本批開始前就有 22 份主 spec 在 strict 下因 warning 失敗**——超長 Requirement 與 Purpose 佔位文字——
   `backend-database`、`player-roster` 各有一組既有重複 Scenario 標題；原判準「全過、零重複」在基線即不成立，故改為上述「不惡化」寫法，既有問題列入「後續候選」。）
7. 每個 change 的 verify 各輪數字留有紀錄；最終回合沒有未解的 critical，未解的 warning／suggestion 皆已寫入處置紀錄與「後續候選」。

## 技術設計基線（跨 change 慣例）

> 這是 coordinator 的設計提案，L1 的 `design.md` 以 S0 的實證為準定案；定案後若與本節不同，回頭更新本節。
> **實作細節一律以 Context7 查 next-intl 現行版本文件為準，不憑記憶**（root 規則 `rules/context7.md`）。

**檔案配置**

```
nextjs-pickball/
├─ i18n/routing.ts       ← defineRouting：locales、defaultLocale、localePrefix: "as-needed"、localeDetection
├─ i18n/navigation.ts    ← createNavigation(routing)：Link、useRouter、usePathname、redirect、getPathname
├─ i18n/request.ts       ← getRequestConfig：依 locale 載入 messages
├─ messages/zh-TW.json   ← 型別來源（key 的唯一定義）；值 MUST 與現有字面量逐字相同
├─ messages/en.json
├─ middleware.ts        ← D1 定案；Next 16 每次 dev／build 會印棄用警告，屬預期
├─ tests/i18n-mock.ts   ← 測試用全域 mock（見「測試策略」）
└─ app/
   ├─ [locale]/…         ← 所有頁面與 layout 搬入；layout 內 generateStaticParams＋setRequestLocale
   ├─ [locale]/[...rest]/page.tsx ← 呼叫 notFound()＋generateMetadata 提供 404 標題（見 S0 結果 6）
   ├─ api/[[...route]]/  ← 留在原位，不經語系路由
   └─ globals.css、emojiFree.test.ts、globals.print.test.ts ← 留在原位
```

**規則**

- **中文文案逐字不變**（含全形標點與空白）。搬進 `messages/zh-TW.json` 時是搬移，不是改寫。
- **非 React 模組不得 import next-intl 的 hook**。`lib/**`、`hooks/**` 的純函式與 `@pickball/core` 改成回傳 key／code＋參數，
  由元件層翻譯；必要時由呼叫端把 `t` 當參數傳入。
- **L1 之後禁止直接 import `next/link` 與 `next/navigation` 的 `useRouter`／`usePathname`／`redirect`**，
  一律走 `@/i18n/navigation`；以 ESLint `no-restricted-imports` 擋（`notFound`、`useSearchParams` 等與語系無關者不在此限）。
- **長篇內容與 UI 字串分開放**：UI 字串與元件內的散文進 `messages/*.json`；`data/**` 的結構化內容
  （測驗題庫、指南資料表）採「每語系一個資料模組」，由 server component 依 locale 選好再以 props 傳給 client component，
  避免兩種語系的長文同時打進 client bundle。兩個語系的資料模組以結構一致性測試綁住（同樣的 id、筆數、答案索引）。
- **英文單複數用 ICU**（`{count, plural, one {# player} other {# players}}`），不得用字串相加拼句子。
- **日期與數字格式化**一律帶 locale（目前有 8 處 `toLocale*`／`Intl`）。
- **`/api/*`、`/_next/*` 與帶副檔名的靜態檔 MUST 被語系路由的 matcher 排除**，否則 better-auth 的登入回呼與 service binding 轉發會壞。
- **語系切換不影響資料**：兩個語系同 origin，LocalStorage 與雲端資料共用。但切換會重新掛載 `[locale]` 以下整棵樹，
  記憶體內的狀態（例如未存檔的錄影）會消失——語系切換 MUST 接上既有的離開保護（`useLeaveConfirm`）。

**測試策略**

- **既有元件測試不改檔**（S0 已驗證可行）：在 `tests/setup.ts` 以全域 `vi.mock("next-intl", importOriginal)` 讓
  `useTranslations`／`useLocale`／`useFormatter` 改由 `createTranslator`／`createFormatter` 搭配**真實的** `messages/zh-TW.json` 實作，
  `NextIntlClientProvider` 換成透明外框；另以全域 `vi.mock("@/i18n/navigation")` 把 `Link`／`usePathname`／`useRouter` 轉接回
  `next/link`／`next/navigation`，既有測試對 `next/navigation` 的 `vi.mock` 因此照樣生效。
  另提供 `setTestLocale("en")`（`afterEach` 自動還原）給英文測試用。
  ⚠️ **放 hook 實作的 `tests/i18n-mock.ts` 不得 import `"next-intl"`**：在被 mock 的模組的 factory 裡再載入它會循環等待，
  vitest 整批卡住、worker CPU 0%、沒有任何輸出（S0 實際踩到）。`createTranslator` 由 factory 從 `importOriginal()` 取得後傳入。
  不需要 next-intl 文件提到的 `server.deps.inline`。
- **真紅燈的來源**（每棒都有，不需偽造）：① 英文語系下的渲染／回傳值斷言（實作前必紅）；
  ② `hardcodedHan` 守門測試——先把本棒目錄從允許清單移除（紅）再搬字串（綠）；③ 中英 key 一致性測試。
- **既有中文測試直接綠燈者一律誠實標為 regression guard**（root `CLAUDE.md`「紅燈要是真的」）。
- **英文 E2E 放在獨立的 Playwright project `i18n`（只跑 chromium）**，比照既有的 `user-data`、`recording`，
  不讓測試數乘以五個瀏覽器。跨瀏覽器的版面風險由既有五個 project 的中文測試涵蓋；
  英文字串較長造成的溢出，在 L4～L6 各補少量 mobile 視窗的斷言。
- **實作期間不執行 E2E**（使用者 2026-12-05 指示）：E2E spec 照樣隨 task 撰寫並 commit，但 leader 與 subagent 不跑 playwright
  （只用 tsc 與 `playwright test --list` 確認可載入）；全部留到合併前由 coordinator 一次跑。
  因此以 E2E 驗收的 task 一律標「E2E 驗收（合併前 gate）」，**不得宣稱看過紅燈**；真紅燈只來自單元測試。
- **純呈現型元件不強制單元 TDD**（`nextjs-pickball/CLAUDE.md`）：以 `i18n` project 的 E2E＋`hardcodedHan` 驗收。

## Pipeline 總覽

```
main@4a20eab
  → S0 路由與測試策略 spike（throwaway 分支，不合併；非 change）
  ── Wave 1 ─────────────────────────────────────────────
  → L1 i18n-routing-foundation ──merge──> main
  ── Wave 2（L1 archive 後才 propose）──────────────────────
  → L2 i18n-site-shell ──merge──> main
  → L3 core-error-codes ──merge──> main
  ── Wave 3（L3 archive 後才 propose）──────────────────────
  → L4 i18n-scoreboard ──merge──> main
  → L5 i18n-matchmaker-play ──merge──> main
  → L6 i18n-matchmaker-data ──merge──> main
  → L7 i18n-guide-tour ──merge──> main
  → L8 i18n-quiz ──merge──> main
  → L9 i18n-launch ──merge──> main
  → S1 全站雙語驗收（coordinator 主導＋使用者審英文文案；非 change）
```

**為什麼分三波 propose**：L1 會首次引入 next-intl、`[locale]` 路由與測試用的全域 mock，實際寫法要 apply 過才確定；
L3 定下的錯誤碼形狀又決定 L4～L6 怎麼顯示錯誤。先把後面的 design／tasks 寫好，apply 時會整段重寫。

**全程嚴格序列，同一時間只存在一條 `change/*` 分支。**

硬相依：L2～L9 都需要 L1；L4～L6 需要 L3；L9 需要 L2～L8 全部完成（它清空 `hardcodedHan` 允許清單並開放入口）。
L2 與 L3 互不相依，順序可對調。

## S0 路由與測試策略 spike（非 change）

由 coordinator 派 **opus** agent 在 throwaway 分支 `spike/i18n-routing` 執行；**結果只寫回本檔，分支不合併、做完即刪**
（刪除後在 `main` 重跑 `pnpm install` 還原 `node_modules`）。開始前 coordinator 先實測並填入「`main` 品質基線」。

要回答的問題與證據：

1. **D1 路由機制**：依 ①→②→③ 順序，在 `pnpm --filter ./nextjs-pickball preview`（workerd）下以 curl 驗證：
   `/` 回 200 且為中文；`/en` 回 200；`/zh-TW/matchmaker` 轉址到 `/matchmaker`；`/en/<不存在>` 回 404；
   `/api/health` 原樣轉發到 Hono；`/icon.svg` 不經語系路由。採 ① 時另確認 OpenNext 升級後 `preview` 與既有行為無異。
2. **靜態產出**：`next build` 路由表中，兩個語系的頁面皆為靜態（`/health` 除外）。
3. **`createNextIntlPlugin` 與現有 `next.config.ts` 相容**：Turbopack `root`、`outputFileTracingRoot`、
   `transpilePackages`、`initOpenNextCloudflareForDev()` 並存時 `dev` 與 `build` 皆正常。
4. **既有測試不改檔的全域 mock 是否可行**：挑三個既有元件測試（建議 `SiteNavbar`、`not-found`、任一 matchmaker 元件），
   把對應元件改用 `useTranslations` 後，測試檔零修改仍綠；`@/i18n/navigation` 的 `Link` 在 happy-dom 下可渲染，
   且 5 個既有 `vi.mock("next/navigation")` 的測試仍有效。
5. **View Transition**：`Link` 的 `transitionTypes` 與 `router.push` 的 transition 在兩個語系下都還會觸發。
6. **既有 E2E 零修改**：路由搬進 `[locale]` 後，chromium 全套與 `user-data`（含登入）原樣通過。
7. **傳輸量**：記錄 `/` 與 `/scoreboard` 的 HTML 大小（gzip）前後差，作為 L1 決定是否依路由裁切 namespace 的依據。
8. **hreflang**：確認 next-intl 的 middleware 是否如文件所述自動帶 `Link` 回應標頭（`alternateLinks`）；
   若 D1 落在 ③，L9 需另以 `metadata.alternates` 處理並需要 `metadataBase`（屆時回報使用者決定正式站網址是否寫進 repo）。

交付：把 D1 的結論、採用的測試策略、每個意外發現寫進本檔「S0 結果」，更新「技術設計基線」，commit 後才開 L1 propose。

### S0 結果

> 2026-12-04 由 coordinator（Opus 5.5）在 `spike/i18n-routing` 分支直接執行（使用者當時已把 session 切到 Opus），
> 分支結果記錄於此後刪除。spike 改動規模：48 檔（其中 15 檔為純搬移），新增 `next-intl@^4.16.3`（lockfile +450 行）。

1. **D1 路由機制：② `middleware.ts` 在 workerd 全數通過**（`opennextjs-cloudflare build` 後 `preview --port 8790`，後端另起於 :8787）：

   | 請求 | 結果 |
   |---|---|
   | `/`、`/matchmaker`、`/quiz`、`/scoreboard?match=m1` | 200，`lang="zh-Hant"`，中文 |
   | `/en`、`/en/matchmaker`、`/en/scoreboard`、`/en/tour`、`/en/health` | 200，`lang="en"`，navbar 為英文 |
   | `/zh-TW`、`/zh-TW/matchmaker` | 307 轉到 `/`、`/matchmaker` |
   | `/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz` | 404，瀏覽器內顯示對應語系的 404 頁（見 6） |
   | `/api/health` | 200，原樣轉發到 Hono（service binding 正常） |
   | `/icon.svg` | 200，不經語系路由 |
   | `/` 帶 `Accept-Language: en-US` | 200 中文、不轉址（D2 生效） |
   | 回應標頭 | **沒有 `Set-Cookie`**；自動帶 `Link: …hreflang="zh-TW"…hreflang="en"…hreflang="x-default"`（hreflang 已由 middleware 提供，L9 只需補 `og:locale`） |

   瀏覽器實測：`/en` 點 navbar 的 Scoreboard、Matchmaker 後網址為 `/en/scoreboard`、`/en/matchmaker`，`lang` 維持 `en`。
2. **靜態產出維持**：路由表與基線一致——兩個語系的頁面皆為 ●（SSG），`/health`、`/scoreboard` 維持 ƒ（基線即如此），
   新增的 `[locale]/[...rest]` 為 ƒ。多一行 `ƒ Proxy (Middleware)`。
3. **`createNextIntlPlugin("./i18n/request.ts")` 與現有 `next.config.ts` 相容**：Turbopack `root`、`outputFileTracingRoot`、
   `transpilePackages`、`initOpenNextCloudflareForDev()` 並存，`dev`、`next build`、`opennextjs-cloudflare build` 皆正常。
4. **既有測試零修改可行**：`SiteNavbar`、`not-found` 改用 `useTranslations`，16 個 `next/link`／`next/navigation` 匯入改走
   `@/i18n/navigation` 後，前端單元 **138 檔／1258 測試全綠，與基線相同**；5 個 `vi.mock("next/navigation")` 的測試照樣有效。
   測試檔的 diff 只有 `not-found.test.tsx` 等 5 檔隨頁面搬進 `app/[locale]/`（內容 0 行變動）。做法與陷阱見「測試策略」。
5. **View Transition：無法以自動化判定，列為 L1 手動驗收項**。用 `startViewTransition` 攔截與 `::view-transition` 動畫偵測兩種探針，
   **在未改動的 `main` 上同樣量到 0 次**，探針本身不可靠，不能據此判定退化。已讀原始碼確認 next-intl 的 `Link` 以 `...rest`
   原樣轉傳 `transitionTypes` 給 `next/link`，`useRouter().push(href, options)` 也把 `locale` 以外的選項原樣轉傳。
6. **404 頁：瀏覽器內正確，但 SSR 的 HTML 有退化，L1 design 必須處理**。
   - 頁面搬進 `[locale]` 後需要 `[locale]/[...rest]/page.tsx`（呼叫 `notFound()`）才能讓未知路徑顯示語系化的 404。
   - **`not-found.tsx` 的 `metadata` 在這條路徑不生效**，標題會被 layout 蓋掉——既有 E2E `site-not-found.spec.ts:9` 因此失敗
     （期望「找不到頁面 | 匹克球指南」）。在 catch-all 加 `generateMetadata` 後，該 spec 2/2 通過。
   - **SSR 的 HTML 是錯誤外殼**（`<html id="__next_error__">`，沒有 `lang`、沒有 `<h1>`，`/en/...` 的 `<title>` 還是中文），
     要等 JS 載入後才顯示正確內容。`main` 停用 JS 時有完整的中文 404（`lang="zh-Hant"`、有 `<h1>`）。
     對使用者影響小（status 仍是 404、JS 載入後正確），但屬於行為退化。L1 propose 時查證 Next 16 的 `global-not-found`
     或其他寫法，並在 design 定案；若無解，記入 design 的取捨並告知使用者。
7. **傳輸量**：`/` 的 HTML gzip 20,851 → 21,663 B（+812），`/matchmaker` 3,596 → 4,371 B（+775）。
   增量來自 `NextIntlClientProvider` 預設把**全部** messages 序列化進每一頁；spike 只有約 20 個 key。
   **L1 design MUST 定義每個路由只傳該頁需要的 namespace**，否則九棒做完後每頁都會帶整份雙語文案。
8. **其他發現**
   - **路由搬移後必須 `rm -rf nextjs-pickball/.next`**：Turbopack 的開發快取記著舊的路由樹，dev server 會 panic
     （`Failed to write app endpoint /page … AppPageLoaderTree no longer exists`），瀏覽器表現為頁面無限重新整理，
     E2E 大量「waiting for navigation to finish」逾時。**L1 合併後，在 L1 之前與之後的分支間切換也要清一次。**
     派工單與 coordinator 驗證步驟都要寫入。
   - E2E（測試檔零修改）：chromium **173/173**（首輪 172＋404 一條，補 catch-all metadata 後該 spec 重跑 2/2 通過）、
     user-data **49/49**。firefox／webkit／mobile 未跑（S0 範圍只要求 chromium＋user-data）。
   - `tests/setup.ts` 加上 next-intl mock 後，單檔測試照常可跑；跑不起來時先懷疑循環 import，不是 vitest 設定問題。
   - Next 16 每次 dev／build 都會印「`middleware` file convention is deprecated」警告，屬 D1 ② 的預期代價。

**S0 對 L1 的影響**（L1 propose 時寫進 proposal／design）：
- 相依只新增 `next-intl`，**不升級** OpenNext、Next、wrangler。
- design 必須定案：404 的 SSR 外殼（6）、每個路由的 namespace 範圍（7）、`.next` 清除規則（8）、View Transition 的手動驗收方式（5）。
- `not-found.test.tsx` 的 `metadata.title` 斷言：404 標題改由 catch-all 的 `generateMetadata` 提供後，該斷言仍讀 `not-found.tsx` 的
  靜態 `metadata`——L1 決定保留（中文靜態值）或改寫測試，改寫時逐檔列入 design。

## 各 change 清單

> 「範圍」的檔案清單是 propose 的起點，不是界線；每棒 propose 時以盤點腳本重新量測並把「檔案 → 行數 → namespace」對照表放進 `design.md`。
> 各棒共同要求：既有測試檔零修改（例外逐檔列入 design）、`next build` 靜態產出不退化、`hardcodedHan` 允許清單只減不增。

### L1 i18n-routing-foundation

**目標**：語系路由與所有基礎建設到位；`/en` 可進入但內容幾乎仍是中文。
**範圍**：
- 新增相依 `next-intl`（採 D1 ① 時另升級 `@opennextjs/cloudflare`）；`i18n/{routing,navigation,request}.ts`；`proxy.ts` 或 `middleware.ts`。
- `app/` 下所有頁面與 layout 搬進 `app/[locale]/`（`app/api` 留在原位）；`[locale]/layout.tsx` 設 `<html lang>`（D7）、
  `NextIntlClientProvider`、`generateStaticParams`、`setRequestLocale`；不存在路徑的 404 兩個語系都要正確。
- 14 個 `next/link`、7 個 `next/navigation` 的 import 改走 `@/i18n/navigation`；加 ESLint `no-restricted-imports`。
- 寫死路徑的觸點改成帶語系：`lib/navActive.ts`、`hooks/useLeaveConfirm.ts`、`Scoreboard.tsx:86`、`session-client.ts` 的 `callbackURL`。
- 測試基礎建設：`tests/setup.ts` 全域 mock 與 `setTestLocale`；`messagesParity` 測試；`hardcodedHan` 守門測試
  （初始允許清單＝目前所有含中文的目錄）；`emojiFree.test.ts` 掃描範圍加入 `messages/*.json`；Playwright project `i18n`。
- `/en` 全部頁面 `robots: noindex`（D3）。
- 試點翻譯（證明整條管線通）：`not-found`、`/health`、root layout 的 `metadata`。

**會動到的 spec**：新 capability `i18n`；`site-not-found`、`pickleball-guide-page`（`lang` 情境與以測試檔路徑定位的錨點）、
`api-connectivity`（health 頁）、`dev-workflow`（lint 規則與測試基礎建設）。
**注意**：
- 頁面搬移會改變同層測試檔的路徑。propose 時 `grep -rn "nextjs-pickball/app/" openspec/specs` 找出所有以路徑定位的錨點，逐一以 delta 更新。
- `hooksInventory.test.ts` 直接讀主 spec；若新增 `hooks/use*.ts`，照 delta 同步 hooks 歸屬清單。
- 這一棒的相依變動 MUST 在 proposal 宣告；coordinator 驗證時 `pnpm-lock.yaml` 只能出現宣告過的變動。

**驗收重點**：S0 的 curl 矩陣在 `preview` 全過；既有 E2E 全套零修改全綠；`/en/health` 與 `/en/<不存在>` 顯示英文。

### L2 i18n-site-shell

**目標**：所有頁面共用的外殼變成雙語。
**範圍**：`components/layout/**`（navbar 連結文字）、`components/auth/**`、`components/sync/**`、登入頁、
`lib/sync/sync-status.ts`、`app/[locale]/**` 各頁的 `metadata` 全部改為依語系產生（`generateMetadata`）。
**會動到的 spec**：`site-navbar`、`auth`、`user-data-sync`、各頁 metadata 所屬的 capability。
**注意**：本棒定下「非 React 模組回傳 key＋參數」的實際寫法（`sync-status.ts` 是第一個案例），後面各棒照抄。
**不含**語系切換鈕（L9）。

### L3 core-error-codes

**目標**：`@pickball/core` 與 API 的錯誤語言中立（D5）。
**範圍**：`packages/pickball-core/src/matchmaker/{round,labels,rating,transfer-types,round-types,allocation}.ts`、
`src/api/{import,history,players}.ts`；後端把 `code` 帶進錯誤回應；前端新增 `errors` namespace 與依 code 取文案的單一入口，
既有顯示錯誤的元件改用它。
**會動到的 spec**：`pickball-core`，以及錯誤文案所屬的 `round-lifecycle`、`data-transfer`、`match-rating`、`user-data-sync` 等。
**注意**：
- 被搬入 core 的模組，其既有單元測試刻意留在 `nextjs-pickball/lib/{scoreboard,matchmaker}/*.test.ts`（root `CLAUDE.md`），不是漏搬，不要搬。
- propose 時先盤點哪些 `message` 真的會顯示給使用者（zod schema 內的開發者訊息未必需要 code）。
- 後端每個受影響端點的測試都要涵蓋回應帶 `code`；跑 `pnpm --filter ./hono-pickball typecheck`（Stop hook 查不到 `test/` 型別）。
- 同步更新 `packages/pickball-core/CLAUDE.md` 與 `hono-pickball/CLAUDE.md` 的錯誤慣例。

### L4 i18n-scoreboard

**範圍**：`components/scoreboard/**`、`lib/scoreboard/{match-slots,storage}.ts`、
`lib/scoreboard/recording/{captions,support}.ts`、`lib/matchmaker/scoreboard-binding.ts`、計分板頁。
**會動到的 spec**：`scoreboard`、`scoreboard-recording`。
**注意**：SRT 字幕文字以**開始錄影當下的語系**產生；英文字串較長，直向精簡版面與專注模式要補 mobile 視窗的不溢出斷言；
盤點隊名等預設文字是否被存進 LocalStorage／D1（存進去的字串事後無法翻譯，若有需在 design 定義處理方式）。

### L5 i18n-matchmaker-play

**範圍**：對戰頁與參賽者頁——`MatchStage`、`CourtCard`、`RoundControls`、`RoundTimerBanner`、`RestingPanel`、`ScoreEntry`、
`MatchmakerTabs`、`Empty*`、`PlayerForm`、`PlayerList`、`PlayerCard`、`ResetRosterDialog` 等；
`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`；`lib/matchmaker/{round-storage,storage,section-nav}.ts`。
**會動到的 spec**：`player-roster`、`round-lifecycle`、`match-allocation`、`match-stage`、`match-rating`。
**注意**：參賽者頁的「快速帶入」與 `data/guide/skillLevels.ts` 以測試綁在一起。`skillLevels` 的雙語資料模組在本棒建立，L7 沿用，
Wave 3 propose 時把這條歸屬寫進「跨 change 對齊提醒」。

### L6 i18n-matchmaker-data

**範圍**：歷史、統計、資料頁——`HistoryView`、`RemoteHistoryView`、`PlayerStatsTable`、各 `*Section`、`LocalImport*`、
`ClearLocalData*`、`ExportActions`、`PrintSheet`；`lib/matchmaker/{history-csv,roster-csv,remote-transfer,export-scene,scene-canvas,print-guard}.ts`。
**會動到的 spec**：`match-history`、`player-stats`、`data-transfer`、`visual-export`。
**注意**：CSV 依 D4；匯出圖（canvas）的文字跟著語系，英文字寬不同要重新確認版面；列印頁同理。
`scene-canvas.ts` 是 TDD 例外層，以 `visual-export.spec.ts` 驗收。

### L7 i18n-guide-tour

**範圍**：`components/guide/**`、`data/guide/**`、首頁；`components/tour/**`、`data/tour/**`、互動體驗頁。
**會動到的 spec**：`pickleball-guide-page`、`tour-experience`。
**注意**：**台灣市場價格（`data/guide/twMarketPrices.ts`）的英文版 MUST 標示為台灣價格、幣別 NT$**（使用者定案 2）；
品牌名稱保留原文；`shotTerms`、`skillLevels`、`tocItems`、`priceStars` 各有既有測試綁住，雙語模組要通過結構一致性測試。

### L8 i18n-quiz

**範圍**：`components/quiz/**`、測驗頁與 `QuizClient.tsx`、`data/quiz/questions.ts`。
**會動到的 spec**：`quiz`。
**注意**：題庫採每語系一個資料模組，由 server 端的 `page.tsx` 選好傳入；結構一致性測試比對題目 id、選項數與正解索引。
測驗既有的無障礙問題（換題後焦點遺失等）不在本批範圍。

### R1 guide-quiz-rules-corrections（2026-12-06 使用者追加）

**目標**：修正指南與測驗題庫中與 2026 USA Pickleball Official Rulebook 不符的內容，**中英文同步修改**（本 change 不受「中文逐字不變」約束）。
**查證**：`/tmp/content-fact-check.md`（coordinator 派 opus 查證，2026 規則書條號與來源 URL；propose 時整份收進 design，`/tmp` 不保證留存）。
**範圍（有規則書或官方來源明文依據者）**：
- 測驗：serve-05（發球失誤＝失去發球權，雙打第一發球員換隊友、第二發球員才換邊）、serve-01（三項揮拍限制只適用凌空發球；不用「肚臍」）、serve-02（只看擊球瞬間、至少一腳著地、延長線本身合法）、score-01（接球方贏 rally 的結果分單打／雙打 1 號／2 號）、score-04（1／2 號每次換邊後依站位決定、開局 0-0-2）、score-03（「我方／對方」改發球方／接球方）、foul-04（非發球員與接發球員可站場外）；正解索引與真假皆不變。
- 指南：`starter.tip` 室內／室外球孔洞寫反（亦與測驗 equip 題矛盾）；JOOLA 產地統一為「美國（源自德國桌球品牌）」；`scoring.p1` 同 score-01 錯法；`serve.p1` 三項限制用詞對齊規則原文；`serve.p2` 補「著地」；`serve.p3`「每場」改「每局」、「雙方互換」改「發球員與隊友互換」；`serve.tip` 落地發球彈跳次數不限；`scoring.tip` 拉力計分決勝分限制已於 2026 取消、14.A 為一般比賽可採用的暫行選項；`kitchen.p2` 動量犯規刪「甚至比賽已結束」。
**不在範圍（查無定論，列後續候選）**：「未唱報即發球屬犯規」（2026 規則書只明文「邊報邊發」犯規）；JOOLA「在台灣沒有正式代理」是否過時。
**注意**：改中文會使既有中文快照與以中文值比對的測試失效，必須在 design 逐檔列出授權修改的既有測試；`tests/zh-text/**` 讀自翻譯檔者自動跟著變。測驗題庫中英結構一致性測試不受影響（索引不變）。新增譯名（如 imaginary extension）補進術語表。
**會動到的 spec**：視 propose 時盤點（`quiz`、`pickleball-guide-page` 若有引用這些文字的 Scenario 才需 MODIFIED）。

### L9 i18n-launch

**目標**：開放入口並收尾。
**範圍**：navbar 的語系切換鈕（桌機與手機版面；保留目前路徑、query 與 hash；接上離開保護）；移除 `/en` 的 `noindex`；
hreflang 與 `og:locale`；`hardcodedHan` 允許清單收斂到最終狀態；`i18n` project 加上「`/en` 每個路由可見文字不含中日韓字元」的 E2E；
文件更新——root `CLAUDE.md`（結構圖、新增文案的流程）、`nextjs-pickball/CLAUDE.md`（目錄約定、測試架構）、
`README.md`「部署前手動檢查清單」（preview 步驟加上 `/en` 的檢查）。
**會動到的 spec**：`i18n`、`site-navbar`、`dev-workflow`。
**注意**：navbar 在 webkit 有既有的寬度競態（B 批次留下的候選），多一顆按鈕會改變版面，五個瀏覽器的 navbar 相關 E2E 全部要過。

### S1 全站雙語驗收（非 change，coordinator 主導）

1. 「整批完成判準」七條逐條實測並把輸出摘要寫回本檔。
2. `pnpm --filter ./nextjs-pickball preview`（workerd）下，兩個語系各走一遍：首頁、互動體驗、測驗、計分板（含錄影入口）、
   對戰分配四個分頁、登入、404；切換語系後資料仍在。
3. ~~請使用者瀏覽 `/en` 全站審英文文案~~ → **由 coordinator 代驗**（使用者 2026-12-04 指示）：以術語表逐頁審 `/en` 文案，意見記入本檔「後續候選」。
4. 使用者決定 push（**本批終點在此之前**；push 與正式站 curl 驗證留給使用者）。push 後另查 CF Dashboard 上 `nextjs-pickball` 的 deploy log 有「Populating Workers static assets...」（OpenNext 靜態資源快取，L2 起；沒填入時所有預產頁 404）。push 後以 curl 驗證正式站 `/`、`/en`、`/en/matchmaker` 回 200，`/api/health` 正常。
5. 本檔搬到 `docs/` 並於頁首標註歸檔；更新 root `CLAUDE.md` 結構圖中的 `docs/` 說明。

### S1 結果（2026-12-06，coordinator 代驗）

**整批完成判準**（main `77162282`／封存 `79ec0adb`）：
1. 中文零迴歸：以本批開始前 `54563c8` 與最新 main 的 APFS 複本各起 dev server，瀏覽器擷取 12 個中文頁可見文字逐行比對；差異只有切換鈕「English」、health 頁時間戳與延遲、測驗首題隨機（`useQuiz` 洗牌），以及 R1 授權的勘誤文字。既有單元測試與 E2E 全過（各棒 gate）；既有測試檔變動皆在各棒 design 清單內。**成立**
2. 英文無殘留中文：`tests/e2e/i18n/no-cjk.spec.ts` 13 個路由全過（L9、R2 gate）。**成立**
3. 寫死漢字：`i18n/hardcoded-han-final.test.ts` 釘住最終允許清單，全套單元測試綠。**成立**
4. 中英 key 一致：`messages/messages.test.ts`、`i18n/icu-arguments.test.ts` 綠。**成立**
5. 靜態產出：build 路由表除 `/[locale]/health`、`/[locale]/scoreboard`、`/_not-found`、`/api` 外皆 ●（兩語系）。**成立**
6. strict：本批開始前 0 ERROR／164 WARNING；R2 後 0 ERROR／164 WARNING（L9 後曾為 165：R1 使一條 Requirement 超過 500 字，R2 修正；`i18n` 的 Purpose 佔位為新 capability 必然，主 spec 不可直接改，L1 已記錄）；觸及 capability 零新增重複標題。**成立**
7. verify 各輪數字皆記於「各棒紀錄」，最終回合無 critical，未解項目已列後續候選。**成立**

**preview 走查**（`/tmp/s1/walk.cjs`）：兩語系各 12 頁（含計分板綁定失效頁、404、登入）× 1280／390 寬，48 次皆 200／404 正確、`lang` 正確、無水平溢出、無 console 錯誤；名單中→英、英→中切換後仍在；錄影（假攝影機）存檔畫面 390 寬「Download captions (SRT)」未截斷；`MatchBindingNotice` 兩顆按鈕在視口內（略超內距，目視可接受）。

**英文文案審查**：0／6／9，處置見「各棒紀錄」R2 與「後續候選」。

## verify 規則（使用者硬性要求）

每個 change **封存前**必須跑 `/opsx:verify`，並且：

1. **critical、warning、suggestion 三種等級每一條都要處理**，不接受只修 critical。處理方式只有兩種：
   - **修正**：照常走 TDD 與派工規則（Implementer → Stage 1 → Stage 2），不因為是「小建議」就直接改。
   - **不改，並寫明理由**：在該 change 的 `design.md` 新增（或續寫）`## Verify 處置紀錄`，逐條寫出原文摘要、等級、不改的理由。
     屬於本 change 範圍外的建議，同時記入本檔「後續候選」。
2. **修正後重跑 verify，最多四輪**（使用者 2026-12-04 指示：跑不乾淨就留紀錄，不要無窮迴圈）。
   每一輪的三個數字記進該棒紀錄（例：「verify 四輪：3／5／4 → 0／2／3 → 0／0／1 → 0／0／0」）。
   提前收斂（0／0／0，或剩下的每一條都已在處置紀錄內）就停。**第四輪後仍有未解項目時不再重跑**：
   - 剩下的 **warning、suggestion**：逐條寫進 `design.md` 的 `## Verify 處置紀錄`（原文摘要、等級、已試過的修法、為何未解），
     同時記入本檔「後續候選」，然後照常合併封存。
   - 剩下的 **critical**：同樣留紀錄，但**不合併**，停下來回報使用者裁定（critical 代表實作與 spec 不符）。
   - 同一條項目連續兩輪修了又原樣出現，視為修不掉，直接走上述留紀錄的路徑，不必等到第四輪。
3. **verify 在 `change/<id>` 分支上、合併之前跑，而且排在全瀏覽器 gate 之前**（使用者 2026-12-05 指示：E2E 只在合併前跑一次）。
   gate 一律在 verify 收斂後的**最新 HEAD** 上跑。gate 失敗時照派工規則修正，修正後在新的 HEAD 重跑**失敗的 project＋chromium 全套**；
   修正若改變了 spec 所述的行為才重跑 verify。
4. 順序固定：apply 完成（實作期間不跑 E2E）→ coordinator 獨立驗證（tsc、lint、單元、build；**不含 E2E**）→ verify → 修正並重跑（至乾淨或達四輪上限）
   → **最新 HEAD 全瀏覽器 gate（整棒唯一一次 E2E）**全綠 → `merge --no-ff` → archive。

## 風險

- **R1 語系路由在 workerd 上的行為**：`proxy.ts` 在 OpenNext 是實驗性支援。由 S0 處理，三個備案依序驗證。
- **R2 靜態產出退化為動態**：任何一個 layout／page 漏掉 `setRequestLocale`，或在 request config 讀 cookie／header，
  都會讓頁面變成每次請求渲染。每棒驗收都看 `next build` 路由表。
- **R3 既有測試相容性**：元件改用 `useTranslations` 後沒有 provider 就會丟錯。由 S0 驗證全域 mock；
  不可行時回報使用者，不要自行改寫上百個測試檔。
- **R4 以路徑定位的 spec 錨點**：頁面搬進 `[locale]` 會讓主 spec 內引用的測試檔路徑失效，L1 以 delta 更新。
- **R5 WebKit 單一 browser 超過 64 個 context 會卡住**：`webkit`／`mobile-safari` 目前各約 173 條、分三份跑。
  新增測試後每份若超過 64 條，改分四份。
- **R6 切換語系會清掉記憶體內狀態**：錄影中切換會遺失未存檔的影片，L9 MUST 接上離開保護並補 E2E。
- **R7 自動部署**：push 即部署正式站，由 D3 的三道措施處理。
- **R8 譯名漂移**：九棒由不同 agent 翻譯。「術語表」是唯一來源，每張派工單貼完整原文；Stage 1 Reviewer 逐條核對。
- **R9 持久化的 UI 文字**：存進 LocalStorage／D1 的預設文字無法事後翻譯。L4、L5 propose 時各盤點一次。
- **R10 Stop hook 會擋主 worktree 的 tsc 紅燈**：RED（import 尚不存在的模組）與對應 GREEN MUST 在同一個 subagent 任務內連續完成，
  不得停在 RED 狀態結束 session。
- **R12 E2E 問題延後到合併前才現形**（2026-12-05 起 E2E 只在合併前跑）：新寫的 E2E spec 與實作的落差要到 gate 才會發現，
  修正輪次集中在每棒最後。換來的是實作期間不再反覆起 dev server 跑瀏覽器。gate 第一次失敗不算異常，但仍不得自行判定為雜訊。
- **R11 OpenNext 升級的副作用**（僅 D1 ①）：升級後 `preview`、`build`、既有 E2E 全部重驗；CF Dashboard 的 build command 不需變更，
  但要確認 Workers Builds 仍解析得到 workspace 相依。

## 模型規定（使用者硬性要求，沿用 M10～M15、B1～B9）

- 每個 change 由**一個 opus leader**（`Agent` tool、`subagent_type: general-purpose`、`model: 'opus'`）執行。
- leader 派工依 `execution-plan.md` 的 Roles：Implementer `sonnet`、Spec Reviewer `sonnet`、
  Code-Quality／Final Reviewer `opus`，升級照 Escalation 規則。
- **每次 Agent 呼叫都必須明確帶 `model` 參數；任何情況不得使用 `fable` 做實作**（fable 只當 coordinator）。S0 的 spike 同樣派 opus。
- 後端測試可派 project subagent `hono-test-writer`，仍須明確帶 `model`。
- 備案（2026-11-08 教訓）：巢狀 leader 若連續兩次被 harness 提前交回，改由 coordinator 依 `execution-plan.md`
  直接派 Implementer／Reviewer，模型規定不變。**leader 執行中不要傳訊息給它。**

## 執行模式

- **不用 git worktree**（沿用 2026-09-03 使用者指示）。所有 apply 在主 repo 切 `change/<change-id>` 分支；
  各 change 的 `environment.md` 宣告主 repo 路徑，寫法照 `openspec/changes/archive/2026-11-29-add-scoreboard-recording/environment.md`。
  代價：leader 執行期間 coordinator 不得改動 repo 內任何檔案（含本檔）。
- **逐組制**：派工單位是 tasks.md 的 `§` 群組；組內逐 task 真紅燈 TDD、逐 task commit（`test:`、`feat:` 各一）；
  Stage 1／Stage 2 整組審；群組間序列。
- **重負載一律雙鎖**（E2E、全套 eslint、全套 vitest、build；單檔測試除外），順序固定：
  ```bash
  /tmp/lock-fast.sh nextjspickball "<說明>"
  python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令>
  /tmp/heavy-lock.sh release nextjspickball
  ```
  取鎖後仍要 `uptime` 確認 load < 20；不得在 `heavy.py` 內再包 `heavy.py`。
  `/tmp` 重開機會清空：2026-12-04 時 `/tmp/heavy-lock.sh` 存在、**`/tmp/lock-fast.sh` 不存在，開工前需重建**
  （與 `heavy-lock.sh` 同一把 mkdir 鎖 `/tmp/heavy-compute.lock`，改為每秒輪詢）。

## 每開一個新 change 的標準流程

**一次只開一個。前一個合併、封存並刪分支之後才開下一個。**

0. **propose**（每波開頭）：`/opsx:propose` 逐一產出該波的 change（八份 artifact），每份過兩輪審查，
   最後做跨 change 交叉檢查（檔案重疊矩陣、Requirement 重疊、矛盾、namespace 命名衝突），結果寫入本檔「跨 change 對齊提醒」，
   `DO_NOT_TRACK=1 openspec validate --strict` 全過後 commit 進 `main`。
   delta spec 以 **ADDED Requirement 為主**（「英文語系呈現」類情境），盡量不改既有中文 Requirement 的內文。
   **tasks 不得安排實作期間執行 E2E**：E2E spec 的撰寫照排進各組，執行集中到最後由 coordinator 跑的 gate；
   以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不標 RED／GREEN。
1. 開工前查殘留 process（兩個指令都要跑），只 kill 路徑含 `Desktop/project/nextjs-pickball` 的 PID，禁止 `pkill -f`：
   ```bash
   lsof -i :3005 -i :8787
   ps aux | grep -E "next-server|wrangler|workerd|playwright" | grep -v grep
   ```
2. 開分支：
   ```bash
   git status --porcelain      # 必須為空
   git switch -c change/<change-id> main
   ```
3. 用「Leader prompt 模板」啟動 opus leader。**派出後不結束回合、不改動 repo**；停擺偵測門檻 3 小時。
4. leader 回報完成後，**coordinator 獨立驗證**（不採信回報；重負載指令照「執行模式」雙鎖；**這一步不跑 E2E**，E2E 在 5a）：
   ```bash
   git branch --show-current         # change/<change-id>
   git status --porcelain            # 必須為空
   git diff main --stat -- pnpm-lock.yaml '**/package.json'   # 只能出現 proposal 宣告的相依變動
   git diff main --stat -- '*.test.ts' '*.test.tsx' 'nextjs-pickball/tests/**'   # 既有測試檔的變動 MUST 都列在 design.md
   pnpm -r exec tsc --noEmit         # exit 0
   pnpm --filter ./hono-pickball typecheck          # exit 0（含 test/ 型別）
   pnpm --filter ./packages/pickball-core typecheck # exit 0（含 test/ 型別）
   pnpm --filter ./nextjs-pickball lint             # 0 errors，warning 數不得多於基線
   pnpm test                         # 三個 workspace 全綠，檔數／測試數 ≥ 前一棒
   rm -rf nextjs-pickball/.next && pnpm build   # 並檢查前端路由表：除 /health、/scoreboard、404 外兩個語系皆為 ●
   DO_NOT_TRACK=1 openspec validate <change-id> --strict
   # preview（workerd）curl 矩陣：MUST 在最終 HEAD 跑（verify／gate 期間改過程式碼就在新 HEAD 重跑）。
   # 後端 pnpm dev:api（:8787）；前端 opennextjs-cloudflare build && preview --port 8790；
   # 兩語系各頁 200 且 lang／title 正確、/zh-TW 307、未知路徑與 /foo.txt 為完整 404、/api/health 200、無 Set-Cookie。
   # （L1 教訓：preview 驗收早於最後一個程式碼 commit，合併後才發現 SSG 頁在 workerd 全部 404；E2E 用 dev server 抓不到）
   ```
   另外：tasks.md 勾選數與 `git log main..HEAD` 對得上；抽 2～3 個 RED commit 用 `git show <commit>^:<path>` 複驗；
   `hardcodedHan` 允許清單相對 `main` 只減不增（自 L3 起以涵蓋範圍判定）；`messages/en.json` 內不含中日韓字元（允許清單除外）。
5. **verify**：在 change 分支上跑 `/opsx:verify`，依「verify 規則」處理（最多四輪，未解項目留紀錄）。

   5a. **全瀏覽器 gate（整棒唯一一次 E2E）**：verify 收斂後，在最新 HEAD 雙鎖執行。實作期間沒人跑過新寫的 E2E，
   第一次跑出現失敗屬預期：照派工規則修正（Implementer → Stage 1 → Stage 2），再依「verify 規則」3 重跑。
   ```bash
   # 依 project 分開跑；webkit／mobile-safari 各分 3 份（每份不得超過 64 條，超過改 4 份）
   for p in chromium firefox mobile-chrome user-data recording i18n; do pnpm --filter ./nextjs-pickball exec playwright test --workers=1 --project=$p; done
   for p in webkit mobile-safari; do for i in 1 2 3; do pnpm --filter ./nextjs-pickball exec playwright test --workers=1 --project=$p --shard=$i/3; done; done
   ```
6. 合併回本機 `main`（**不 push**；commit 訊息不加任何 attribution／footer 行）：
   ```bash
   git switch main
   git merge --no-ff change/<change-id> -m "feat(i18n): 合併<一句話說明>（<Ln>）"
   ```
   合併後複驗 `pnpm -r exec tsc --noEmit` 與 `pnpm test`，無迴歸才算完成。
7. `/opsx:archive`（逐棒封存，下一波 propose 以已封存的主 spec 為基準）。封存後
   `DO_NOT_TRACK=1 openspec validate --all --strict`，並以 root `CLAUDE.md` 的 python 計數法確認主 spec 零重複標題
   （**不要用 `sort | uniq -d`**）。
8. 刪分支：`git branch -d change/<change-id>`。
9. 更新本檔「狀態快照」「各棒紀錄」「`main` 品質基線」並 commit（`docs: runbook 記錄 <Ln> 完成`）。
10. 下一棒。

測試不綠就**不合併**，回報使用者。E2E 失敗不得自行判定為雜訊：先隔離重跑並看 `uptime`，證據留存。

## Leader prompt 模板

> 佔位符：`<change-id>`、`<Ln>`。「術語表」一節要整段貼在模板後面。

```
你是 openspec change `<change-id>`（<Ln>）的 apply 階段 leader。你的工作：在主 repo 的
change/<change-id> 分支上，依 /opsx:apply 流程與該 change 的 execution-plan 把全部 task 做完
（TDD、依 execution-plan 逐組派 subagent、兩階段審查、Final Code Review），全部 commit
在 change 分支上，最後回報。

## 環境（已就緒，不要重建）
- 工作位置：主 repo /Users/m2_24gb/Desktop/project/nextjs-pickball，已切到分支
  change/<change-id>（用 git branch --show-current 確認）。本批不用 git worktree：
  禁止 git worktree add、禁止切換分支、禁止 git merge、禁止 git push。
- environment.md 宣告的路徑就是主 repo，apply Step 0 的 cwd 檢查直接通過。
- 禁止改動 i18n-runbook-l1-l9.md 與 openspec/changes/ 下其他 change 的目錄；禁止手改 openspec/specs/ 主 spec。
- 前端 dev server :3005、後端 :8787。禁止把任何密碼、secret 寫進會被 commit 的檔案或 commit 訊息。
- 禁止對遠端 CF 資源執行任何操作（deploy、d1 create、--remote、secret put）；只允許 --local 與 --dry-run。

## 流程
1. 讀 .claude/commands/opsx/apply.md，照它的步驟執行，change 名稱固定為 <change-id>。
   openspec CLI 在 repo root 執行並帶 DO_NOT_TRACK=1。
2. Step 0：git status --porcelain 乾淨、分支正確；pnpm install（之後 git status 仍須乾淨，
   除非本 change 的 proposal 宣告新增相依）；跑完整 pnpm test 取得 baseline，回填 environment.md
   的 Verification 並 commit。後端測試若噴 listen EPERM 127.0.0.1 是沙箱擋 localhost，放行重跑再判定。
3. 完整讀取 change 的所有 artifact。tasks §1 的「對齊 main」與「Context7 查證」每一項都要實際做
   （next-intl 的 API 一律以 Context7 查到的現行文件為準，不憑記憶）；查證結果與 design 假設不同時，
   記進 design.md Open Questions 並 commit，再開始 §2。
4. 嚴格照 execution-plan.md 執行逐組派工、兩階段審查、Escalation 與 Final Code Review；
   派工時要求的內容全部貼完整原文給 subagent，不可只給路徑。群組之間序列，禁止平行派 Implementer。
5. 派出 subagent 之後不可以結束回合。等長指令時留在同一回合輪詢，不可丟給背景 process 後結束回合。
   脈絡將盡就在派下一組之前乾淨停止：把狀態寫進 design.md 的 ## Open Questions 並 commit 後回報。

## 模型規定（使用者硬性要求）
- 你自己跑在 opus。每次呼叫 Agent tool 必須明確帶 model 參數，值依 execution-plan 的 Roles
  （Implementer sonnet、Spec Reviewer sonnet、Code-Quality／Final opus，升級照 Escalation）。
  任何情況不得使用 fable，也不得省略 model 參數。

## 本批（雙語系）硬規則——原樣寫進每一張派工單
- 中文文案逐字不變（含全形標點與空白）：搬進 messages/zh-TW.json 是搬移，不是改寫。
- 既有測試檔不得修改；確有必要時先停下來回報，經 leader 確認並逐檔記入 design.md 才可改。
- messages/en.json 不得殘留中文、不得留 TODO 或佔位字串；譯名一律依下方「術語表」，表內沒有的新術語回報 leader 補表。
- 英文單複數用 ICU plural，不得用字串相加拼句子；日期數字格式化一律帶 locale。
- 非 React 模組（lib/**、hooks/** 的純函式、@pickball/core）不得 import next-intl 的 hook：
  回傳 key／code＋參數，由元件層翻譯。
- 禁止直接 import next/link 與 next/navigation 的 useRouter／usePathname／redirect，一律用 @/i18n/navigation。
- 每個 layout／page 都要維持靜態產出：不得在 request config 讀 cookie／header；改完跑 build 看路由表。
- hardcodedHan 允許清單只減不增；本組負責的目錄先從允許清單移除（紅燈）再搬字串（綠燈）。
- 台灣在地內容（市場價格等）的英文版必須明確標示為台灣價格、幣別 NT$。
- 實作期間不執行 E2E（使用者指示）：E2E spec 照寫照 commit，但 leader 與所有 subagent 都不跑 playwright test；
  E2E 由 coordinator 在合併前一次跑。以 E2E 驗收的 task 標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。

## 派工單必帶（每張都要）
- 指令裡禁止 cd，一律用絕對路徑。
- 單檔測試：pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/<workspace> test --run <路徑>
  （--run 前不可加 --；不要用 pnpm --dir <root> --filter，cwd 不在 root 時會 No projects matched 且 exit 0）。
- RED 與對應 GREEN 在同一個任務內連續完成，不得停在 RED 狀態結束（Stop hook 會擋主 worktree 的 tsc 紅燈）。
- Implementer 交件前自跑 mutation 並列出「幾次／改什麼／是否轉紅」；Stage 2 Reviewer 獨立再做，
  逐分支逐欄位機械盤點，不採信 Implementer 自述。mutation harness 三重落地檢查：
  src.count(old) == 1、替換後 new != old、git --no-pager diff --stat -- <file> 有輸出。
- 紅燈宣稱一律用 git show <commit>^:<path> 機械複驗；查核不過改標 regression guard。嚴禁改斷言偽造紅燈。
- Stage 1 Reviewer 額外逐條核對：英文譯文與術語表一致、en 與 zh-TW 的 key 與 ICU 參數一致、中文值與搬移前的字面量相同。
- 逐 task commit：test: 一個、feat: 一個。註解只寫「為什麼」，用繁體中文（台灣用語）。commit 訊息不加任何 footer。
- 編輯器診斷不可信，一律以 tsc exit code 為準。
- 重負載（全套 eslint、全套 vitest、build）雙鎖：/tmp/lock-fast.sh nextjspickball "<說明>" →
  python3 /Users/m2_24gb/Desktop/project/mini4wd/app/scripts/heavy.py --label nextjspickball -- <指令> →
  /tmp/heavy-lock.sh release nextjspickball；取鎖後 uptime load < 20 才跑。
- 新寫或改過的 E2E spec 只做載入檢查，不執行：tsc exit 0，加上
  pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball exec playwright test --list <spec 路徑>
  能列出預期的測試數。清 process 只 kill 路徑含本 repo 的 PID，禁止 pkill -f。

## 專案硬規則
- TDD 三步與「紅燈要是真的」見 root CLAUDE.md；前端例外層見 nextjs-pickball/CLAUDE.md；
  後端測試慣例見 hono-pickball/CLAUDE.md；核心套件見 packages/pickball-core/CLAUDE.md。
- 新增 hooks/use*.ts 時照 delta 同步 pickleball-guide-page 的 hooks 歸屬清單（hooksInventory.test.ts 會擋）。
- tasks.md checkbox 完成一個勾一個。Commit 用 Conventional Commits、繁體中文。
```

## 術語表（初稿，L1、L2 propose 時以實際文案校正；之後只增不改，改動需記入各棒紀錄）

> 歸檔後本節仍為現行術語表，可追加（root `CLAUDE.md`「新增使用者可見文案」第 5 點）；新術語先列在該 change design 的「新增翻譯用語」，合併時追加到本節。

| 中文 | 英文 | 備註 |
|---|---|---|
| 匹克球 | pickleball | 小寫，句首才大寫 |
| 首頁／完整體驗／計分板／測驗／對戰分配 | Home／Tour／Scoreboard／Quiz／Matchmaker | navbar 五個項目 |
| 參賽者 | player | |
| 名單 | roster | |
| 回合、本輪 | round | |
| 場地 | court | |
| 場次 | match | |
| 強度分數 | rating | |
| 暫停出場 | sitting out | |
| 單打／雙打 | singles／doubles | |
| 目標分數 | target score | 例：Play to 11 |
| 計時回合 | timed round | |
| 歷史紀錄／統計／資料 | History／Stats／Data | 對戰分配分頁名稱 |
| 匯入／匯出／備份 | import／export／backup | |
| 本機資料／雲端 | data on this device／cloud | |
| 訪客 | guest | |
| 廚房（非截擊區） | the Kitchen (Non-Volley Zone) | 首次出現寫全稱 |
| 兩跳規則 | Two-Bounce Rule | 依 USA Pickleball 規則書用語 |
| 發球／接發球 | serve／return | |
| 台灣市場價格 | Taiwan market prices (NT$) | 使用者定案：必須標示台灣 |
| 匹克球指南 | Pickleball Guide | 網站名稱（L1 新增） |
| 找不到頁面 | Page Not Found | 404 標題（L1 新增） |
| 登入／登出 | Sign in／Sign out | 頁面標題用 Sign In（L2 新增） |
| 已登入：<name> | Signed in as <name> | L2 |
| 電子郵件／密碼 | Email／Password | L2 |
| 回首頁 | Back to home | L2 |
| 互動體驗 | Interactive Tour | 頁面標題；navbar 項目仍為 Tour（L2） |
| 規則隨堂測驗 | Rules Quiz | L2 |
| 新手完全入門 | Pickleball for Beginners | L2 |
| Traditional 計分 | traditional (side-out) scoring | L2 |
| 計分器 | scorekeeper | L2 |
| 雲端 | the cloud | 句中用法（L2） |
| 重新整理 | refresh | L2 |
| 先用這台裝置的資料 | Use data on this device for now | L2 |
| 自動重試 | retry automatically | L2 |
| 休息 | resting | L3 |
| 重排 | reshuffle | L3 |
| 臨時換人 | swap players | L3 |
| 產生本輪／產生新一輪 | generate the round／generate a new round | L3 |
| 計時長度 | timer duration | L3 |
| 平局／平手 | tie／draw | L3 |
| 評分計算 | rating calculation | L3 |
| 備份檔案 | backup file | L3 |
| 標題列 | header row | CSV（L3） |
| 語系切換鈕上的語言名稱 | 繁體中文／English | 各自以該語言書寫，不翻譯 |

規則用語一律對照 USA Pickleball 官方規則書的英文說法，不自行直譯。

### Wave 3 追加（2026-12-05 術語整合；來源標於備註，跨棒裁定見「Wave 3 交叉檢查與裁定」的「術語整合」條）

**規則與球技**

| 中文 | 英文 | 備註 |
|---|---|---|
| 截擊 | volley | 動詞同形（L7、L8） |
| 落地球／打落地球 | a ball that has bounced／hit the ball after it bounces（off the bounce） | 規則語境，不譯 groundstroke（L7、L8） |
| 地面擊球 | groundstroke | 只用於擊球術語卡（L7 `shotTerms`） |
| 短吊球／丁克 | dink | 擊球術語（L7） |
| 放短球／長丁克 | drop shot | L7 |
| 第三拍放短 | third shot drop | L7 |
| 高吊球／扣殺／平擊球 | lob／smash／drive | L7 |
| 上旋／下旋 | topspin／backspin | L7 |
| 下手發球 | underhand serve | L7、L8 |
| 落地發球 | drop serve | L7 |
| 凌空發球（標準發球） | volley serve | L7 |
| 讓球（Let serve） | let serve | 2021 年起廢除（L8） |
| 發球失誤 | service fault | 泛指失誤用 fault（L8） |
| 犯規／違規 | fault／violation | 規則書以 fault 為主；互動體驗印章寫 FAULT（L7、L8） |
| 換邊發球（失去發球權） | side out | 句中小寫；計分板既有 UI「Side Out」維持（L4、L8）。**規則題「發球失誤」的結果譯 loss of serve**（雙打第一發球員失誤只換第二發球員，不是 side out；L8 verify 第 1 輪 W1） |
| 動量規則 | momentum rule | L7 |
| 發球方／接球方 | serving side／receiving side | 中文為「方」一律用 side（單雙打通用）（L7、L8；術語整合裁定） |
| 發球隊／接球隊 | serving team／receiving team | 只在中文明寫「隊」時用 team（L7） |
| 發球員／接發球員 | server／receiver | L8 |
| 發球員編號 | server number（server 1、server 2） | 規則內文；計分板 UI 沿用 Server #N（L7、L8） |
| 第一位發球員／第二發球員 | first server／second server | 規則專有詞；**不得**用於計分板的「先發球方」（術語整合裁定） |
| 雙打發球輪轉 | doubles serving rotation | L7 |
| 唱報比分／報分 | call the score／score call | L7、L8 |
| 回合（規則語境，一來一往的攻防） | rally | 既有「回合、本輪＝round」只指對戰分配機的輪次（L7、L8；術語整合裁定） |
| 局 | game | L7、L8 |
| 拉力計分法 | rally scoring | L7 |
| 邊際計分制／傳統計分制 | traditional (side-out) scoring | 沿用既有「Traditional 計分」條目（L7、L8） |
| 界內 | in／in bounds | L8 |
| 讓分 | handicap | L8 |
| 非截擊區線／廚房線 | non-volley line／Kitchen line | 本站以 Kitchen line 為主；Kitchen 一律大寫（L7、L8） |
| 廚房（圖示、短標籤） | Kitchen (NVZ) | 圖中標示、圖例用；內文全稱規則見本節末（L7） |
| 底線／邊線／中線 | baseline／sideline／centerline | L7、L8 |
| 發球區／左發球區／右發球區 | service court／left service court／right service court | L7、L8 |
| 球網／網柱 | net／post | L7、L8 |
| 球網中心高度 | net height at the center | L8 |
| 公尺／公分／英尺／英吋 | m／cm／ft（句中 feet）／in（句中 inches） | 逐項對譯、不換算數值（L8） |
| 網球場／匹克球場 | tennis court／pickleball court | L7 |

**球具與通路**

| 中文 | 英文 | 備註 |
|---|---|---|
| 球拍 | paddle | L7、L8 |
| 玻璃纖維／碳纖維／凱夫拉 | fiberglass／carbon fiber／Kevlar | 互動體驗卡片的簡寫「玻纖／碳纖」為 Fiberglass／Carbon（L7、L8） |
| 聚丙烯蜂巢芯／泡棉芯／Nomex 芯 | polypropylene honeycomb core／foam core／Nomex core | L7 |
| 甜區 | sweet spot | L7 |
| 寬體拍／加長拍 | standard (wide-body) paddle／elongated paddle | L7 |
| 握把尺寸／纏繞把皮 | grip size／overgrip | L7 |
| 入門套組／雙拍套組 | starter set／two-paddle set | L7 |
| 室內球／室外球 | indoor ball／outdoor ball | L8 |
| USAPA 認證 | USA Pickleball (USAPA) approved | L7 |
| 價位 N／10 顆星 | Taiwan price level: N/10 stars | 使用者定案 2（L7） |
| 台灣市場（段落標籤） | Taiwan Market | L7 |
| momo 購物網／蝦皮購物／迪卡儂／捷利體育／HEAD 台灣 | momo shop／Shopee／Decathlon／JellySport／HEAD Taiwan | 官方英文名（L7） |
| 匹克日俱樂部 | （英文改寫為 other specialist venues） | 查無官方英文名（L7，已裁定） |
| 品牌中文名（久奈司、馬克匹克球等） | 只留拉丁字母原文（JNICE、MARC） | L7 |
| 代運 | forwarding service | L7 |

**計分板與錄影**

| 中文 | 英文 | 備註 |
|---|---|---|
| 我方／對方 | Us／Them | 計分板隊伍標籤與字幕，當名詞不加冠詞；規則解說裡的「我方分–對方分」依語意譯 serving side／receiving side（L4、L8） |
| 我方獲勝／對方獲勝 | We win／They win | L4 |
| 我方發球／對方發球 | Our serve／Their serve | L4 |
| 右場／左場 | Right court／Left court | 發球位置（L4） |
| 發球員 #N | Server #N | L4 |
| 換發球員 | Switch to server | L4 |
| N 分制 | Play to N | L4 |
| 贏這球 | Won rally | 按鈕文字；accessible name 用「Rally to <隊伍>」（L4） |
| 撤銷上一分 | Undo last point | L4 |
| 重置比賽 | Reset match | L4 |
| 再來一局 | Play again | L4 |
| 比賽結束 | Game over | 字幕（L4） |
| 比賽形式 | Match format | L4 |
| 先發球方 | Serving first | 下拉選項「先發：我方／對方」＝Serve: Us／Serve: Them；不用 First server（術語整合裁定） |
| 專注模式 | focus mode | L4 |
| 獨立計分板 | standalone scoreboard | 不綁定場次（L4） |
| 返回對戰／回到對戰頁 | Back to matches | 按鈕；內文指該頁時寫 the Matches page（L4；術語整合裁定） |
| 已離開名單 | Left the roster | 佔位名稱，計分板與匯出圖共用（L4、L6） |
| 開啟錄影 | Open recording | L4 |
| 錄影（入口按鈕）／錄影（懸浮框名稱）／錄影中 | Record／Recording／Recording | L4 |
| 畫質 | quality | L4 |
| 存影片／放棄影片 | Save video／Discard video | L4 |
| 字幕檔（SRT） | captions (SRT) | L4 |
| 錄影尚未存檔 | Recording not saved | L4 |
| 留在此頁／仍要離開 | Stay on this page／Leave anyway | L4 |
| 影片顯示比分 | Show score in video | 錄影懸浮框的開關；可見文字為「比分」／Score（add-recording-score-overlay） |
| 勝（比分條） | WIN | 燒進影片的比分條專用，全大寫；一般文案的獲勝仍用 We win／They win（add-recording-score-overlay） |

**對戰分配**

| 中文 | 英文 | 備註 |
|---|---|---|
| 對戰（分頁） | Matches | 區段導覽分頁；navbar 的「對戰分配」仍為 Matchmaker（L5） |
| 參賽者（分頁）／參賽者名單 | Players／Player Roster | 分頁用 Players，頁面標題用 Player Roster（L5） |
| 對戰分配機（App 名稱） | Pickleball Matchmaker | 匯出圖標題（L6） |
| 第一隊／第二隊 | Team 1／Team 2 | L5、L6 |
| 混雙／男雙／女雙／一般雙打 | Mixed doubles／Men's doubles／Women's doubles／Open doubles | 不用 general doubles（L5、L6） |
| 雙打組成 | doubles type | CSV 欄名（L6） |
| 對戰方式 | format | L5、L6 |
| 勝 | Win | L5、L6 |
| 平手 | Draw | 既有「平局／平手＝tie／draw」依序對應：平局＝tie（錯誤訊息）、平手＝draw（L5、L6） |
| 計分中／繼續計分／進入計分板 | Scoring／Resume scoring／Open scoreboard | L5 |
| 換人／無可換之人 | Swap／No one to swap in | L5 |
| 時間到／不計時 | Time's up／No timer | L5 |
| 已達上限／已達下限 | At max／At min | 強度分數觸頂、觸底（L5） |
| 休息名單 | Resting players | L5 |
| 設為暫停／恢復出場 | Sit out／Bring back | 動作按鈕；狀態仍為 sitting out（L5） |
| 重置名單 | Reset roster | L5 |
| 漸層起始色／漸層結束色 | Gradient start color／Gradient end color | 參賽者表單（L5） |
| 顏色起點／顏色終點 | Color start／Color end | CSV 欄名；中文本就與表單不同，不強求一致（L6；術語整合裁定） |
| 已不在名單 | No longer on roster | 排行榜（L6） |
| 對戰歷史 | Match history | 頁面標題（L6） |
| 對戰 ID | Match ID | L6 |
| 球員排行榜 | Player leaderboard | L6 |
| 名次／目前強度／出場數／勝負和／勝率 | Rank／Current rating／Played／W-L-D／Win rate | 統計表頭（L6；「出場數」依術語待決四項改 Played） |
| 強度淨變化 | Rating change | L6 |
| 最常搭檔／最常對手 | Top partner／Top opponent | L6 |
| 今日／本週／本月／上月／更早 | Today／This week／This month／Last month／Earlier | 歷史區間（L6） |
| 附加（匯入方式） | append | L6 |
| 匯出 JPG／列印 PDF | Export JPG／Print PDF | L6 |
| 未完成 | Not finished | 匯出圖（L6） |

**測驗與指南介面**

| 中文 | 英文 | 備註 |
|---|---|---|
| 實力分級／自評 | skill levels／self-assessment | L7 |
| 實力分級表 | skill level chart | 句中小寫（L5 連結文字） |
| 新手／初學者／入門級／初中階／中階／進階／菁英／半職業／職業選手 | Beginner／Novice／Advanced Beginner／Lower Intermediate／Intermediate／Advanced／Elite／Semi-Pro／Pro | 實力分級名稱，L5 建立 `skillLevelsEn`，L7 沿用不得改 |
| 另開分頁 | opens in a new tab | 視覺隱藏文字（L5） |
| 擊球術語 | shot terms | L7 |
| 該做／不該做 | Do／Don't | 段落標題 Dos and Don'ts（L7） |
| 常見迷思／正確規則 | Myth／The rule | L7 |
| 目錄 | Contents | L7 |
| 推薦 | Recommended | 表格徽章（L7） |
| 導覽進度 | Tour progress | L7 |
| 跳過 | Skip | L7 |
| 進入完整體驗 | Start the Tour | L7 |
| 回到完整指南 | Back to the full guide | 互動體驗（L7，已裁定不與「回到指南」統一） |
| 回到指南 | Back to the guide | 測驗結果頁（L8） |
| 14 萬（台灣玩家） | 140,000 players in Taiwan／140K+ | 在地內容標示 Taiwan（L7） |
| 第 N 題，共 M 題 | Question N of M | L8 |
| 解說 | Explanation | 標籤值結尾帶一個半形空白（L8） |
| 下一題／看結果 | Next question／See results | L8 |
| 再試一次 | Try again | L8 |
| 答對題數 | correct answer(s) | ICU plural（L8） |
| 正確／錯誤（是非題選項） | True／False | L8 |
| 規則達人 | rules expert | L8 |

**語系切換**

| 中文 | 英文 | 備註 |
|---|---|---|
| （L9 無新增用語） | — | 切換鈕不加 `aria-label`／`title`，可及名稱即既有條目「繁體中文／English」 |

#### R1 追加（2026-12-06 內容勘誤；依 2026 USA Pickleball Official Rulebook）

| 中文 | 英文 | 備註 |
|---|---|---|
| 失去發球權 | loses the serve／loss of serve | **不一定換邊**：雙打第一發球員失去發球權是換隊友發，第二發球員才換邊（side out） |
| 延長線（邊線、中線的） | imaginary extension | 規則 3.A.4.g；踩在延長線上合法 |
| 擊球瞬間 | at the moment the serve is hit／at contact | 規則 7.A、7.C |
| 著地 | on the ground | 發球時至少一腳著地（7.A.1） |
| 場內 | the court | 依規則定義含底線與邊線 |
| 場內場外 | on or off the court | foul-04（5.B.4） |
| 手腕關節 | wrist joint | 7.C.2 |
| 決勝分 | game-winning point | 拉力計分（14.A） |
| 暫行規則 | provisional rule | 14.A 拉力計分 |
| 動量結束 | the momentum ends | 11.A.2、第 2 節 Momentum 定義 |
| 第一／第二發球員 | 測驗：server 1／server 2；指南：first server／second server | 兩種並存（L8 測驗、L7 指南各自沿用），R1 coordinator 裁定 |

#### R2 追加（2026-12-06 S1 英文文案驗收）

| 中文 | 英文 | 備註 |
|---|---|---|
| 名單頁／參賽者名單／參賽者頁（指稱或前往參賽者分頁時） | the Players page；按鈕 Go to Players | 與分頁標籤 Players、the Matches page 平行；「roster」只用於名單本身（R2） |
| 價位中高／便宜（材質卡的相對價位） | mid-to-high price in Taiwan／Affordable in Taiwan | 台灣在地相對價位也標示 Taiwan（R2） |
| 指南段落標題 | sentence case | 含 `twMarket`、`levels`、`conclusion` 標題（R2） |

#### F2 追加（2026-12-07 `ui-small-fixes`）

| 中文 | 英文 | 備註 |
|---|---|---|
| 關閉（對話框關閉鈕） | Close | 對話框右上角與頁尾的關閉按鈕（F2） |
| 球員統計 | Player stats（頁面 `h1`）／Player Stats（文件標題） | 統計頁標題；分頁名稱仍為 Stats（F2） |
| 資料匯入匯出 | Data import & export（`h1`）／Data Import & Export（文件標題） | 資料頁標題；分頁名稱仍為 Data（F2） |
| 頁面文件標題（`metaTitle`） | Title Case＋` \| Pickleball Guide` | 既有頁慣例明文化：`h1` 用 sentence case 時文件標題仍用 Title Case，例如 Match history／Match History（F2） |

#### C1 追加（2026-12-08 `add-rally-scoring-mode`）

| 中文 | 英文 | 備註 |
|---|---|---|
| 落地得分制 | rally scoring | 計分板 UI 選項寫「Rally」、名稱行寫「Rally to N」（C1） |
| 發球得分制 | side-out scoring | 與既有「Traditional 計分＝traditional (side-out) scoring」同義；計分板 UI 選項寫「Side-out」（C1） |
| 計分方式 | scoring | 設定列下拉的名稱（C1） |

#### C2 追加（2026-12-08 `add-round-scoring-mode`）

| 中文 | 英文 | 備註 |
|---|---|---|
| 計分方式（句中受詞） | scoring method | 避免與句首 Scoring has started 重複；設定名稱仍為 Scoring（C2） |
| 答錯的題目、錯題 | missed question(s) | 測驗結果頁；不用 wrong answers（指答案而非題目）、不用 mistakes（來源 change `quiz-review-links`） |
| 只重考錯題 | Retry missed questions | 結果頁按鈕；與既有「再試一次＝Try again」區隔，不含 try again 字樣（來源 change `quiz-review-links`） |
| 看規則（測驗結果頁連到指南段落） | Read in the guide | 部分題目連到器材段落，不一定是「rule」，所以英文以 guide 表達目的地（來源 change `quiz-review-links`） |
| 你的答案／正確答案 | Your answer／Correct answer | 標籤，結尾冒號比照 Explanation:（來源 change `quiz-review-links`） |
| 球聚 | session | 一次聚會打球的時段；與登入 session 無關，UI 只出現在 Start new session 等字樣（來源 change `session-rest-baseline`） |
| 開新球聚 | Start new session | 動作按鈕；確認框標題為 Start a new session（來源 change `session-rest-baseline`） |
| 休息次數 | rest count | 敘述用；休息名單的既有「Rested # times」不變（來源 change `session-rest-baseline`） |
| 接龍 | sign-up list | LINE 群組報名的接龍文字；按鈕為 Roll call from sign-up list（來源 change `roster-roll-call-paste`） |
| 點名 | roll call | 動作名稱；確認鈕為 Confirm roll call（來源 change `roster-roll-call-paste`） |
| 空號 | empty slot | 接龍中編號後沒有名字的格子（來源 change `roster-roll-call-paste`） |
| 未具名的同行者（+1） | unnamed plus-one | 複數 plus-ones（來源 change `roster-roll-call-paste`） |
| 即時看板 | live board | 頁面標題 Live Board（來源 change `live-board-share`） |
| 分享即時看板 | Share live board | 按鈕（來源 change `live-board-share`） |
| 看板連結／分享連結 | board link／link | （來源 change `live-board-share`） |
| 停止分享 | Stop sharing | （來源 change `live-board-share`） |
| 下一輪預估 | next-round estimate | （來源 change `live-board-share`） |
| 優先上場／可能上場／可能繼續休息 | Up next／May play／Likely resting | 預估分層標籤（來源 change `live-board-share`） |
| QR code | QR code | 兩語系皆寫 QR code（來源 change `live-board-share`） |
| 答對了／答錯了 | Correct／Incorrect | 測驗揭曉時的作答結果，不加標點（來源 change `improve-quiz-answer-feedback-a11y`） |
| 測驗進度 | Quiz progress | 進度條的無障礙名稱；比照 Tour progress（來源 change `improve-quiz-answer-feedback-a11y`） |
| 安排（球聚）對戰 | arrange matches | 沿用站內既有譯法，入口文字與說明句相同；頁面名稱仍為 Matchmaker（來源 change `add-next-step-and-live-share-entry`） |
| 測驗看看學會多少 | Quiz yourself | 互動體驗結尾的測驗入口（來源 change `add-next-step-and-live-share-entry`） |
| 分享（系統分享鈕） | Share | 叫出系統分享選單；入口按鈕仍為 Share live board（來源 change `add-next-step-and-live-share-entry`） |
| 勝負紀錄（敘述用） | win-loss record | 頁面描述用；統計表頭仍為 W-L-D（add-share-preview-and-search-metadata） |
| 備份與還原 | back up and restore | 動詞；名詞備份仍為 backup（add-share-preview-and-search-metadata） |
| 每日規則挑戰／每日挑戰 | Daily Rules Challenge／Daily Challenge | 頁名用前者，編號與分享文字用後者（來源 change `add-daily-quiz-challenge`） |
| 連續 N 天 | N-day streak；Current streak | 完成即累積，與分數無關；中文不用「連勝」（來源 change `add-daily-quiz-challenge`） |
| 分享成績 | Share result | 按鈕（來源 change `add-daily-quiz-challenge`） |
| 再練習 10 題 | Practice 10 random questions | 每日挑戰結果頁連到 `/quiz`（來源 change `add-daily-quiz-challenge`） |
| 撤銷（按鈕） | Undo | 計分板動作列的可見文字，accessible name 為「撤銷上一分」／Undo last point（來源 change `fix-contrast-and-dark-mode-leak`） |
| zh-TW | en | 備註 |
| 戰報（球局戰報） | recap（Session Recap） | 當天對戰紀錄整理成的圖片 |
| 最接近的一場 | Closest match | 分差最小的一場 |
| 連勝 | win streak；`N wins` | 對戰連勝；每日挑戰的連續天數仍用「連續 N 天」 |
| 隱藏姓名 | Hide player names | |
| 並列 | tied | |
| 你是哪一型球友？ | What's Your Pickleball Type? | 測驗名稱；內文用 pickleball type（來源 change `add-player-type-quiz`） |
| 小火慢燉型／大火快炒型／甩餅師傅型 | The Slow Cooker／The Blowtorch／The Pizza Tosser | 型別名稱，不直譯（來源 change `add-player-type-quiz`） |
| 獨門醬汁型／洗碗機型／主廚型 | The Secret Sauce／The Dishwasher／The Head Chef | 同上（來源 change `add-player-type-quiz`） |
| 場上的你／招牌菜／還差一點鹽／最佳搭檔（結果頁段落） | You on the court／Signature dish／Needs a pinch of salt／Pairs well with | 廚房主題的段落標題；統計頁的「最常搭檔」仍為 Top partner（來源 change `add-player-type-quiz`） |
| 我也要測 | Find my type | 按鈕（來源 change `add-player-type-quiz`） |
| 分享給球友 | Share with friends | 按鈕（來源 change `add-player-type-quiz`） |
| 交換（雙打互換左右位置時的喊聲） | Switch! | 不寫「換邊」，與換邊發球（side out）區隔（來源 change `add-player-type-quiz`） |
| 分享對戰文字 | Share as text | 對戰頁按鈕（來源 change `add-round-text-share`） |
| 對（兩隊之間） | vs | 只用於分享文字（來源 change `add-round-text-share`） |
| 免登入 | no sign-in needed | 分享文字末行（來源 change `add-round-text-share`） |
| 終場比分 | Final score | 輪轉互動 |
| 互換左右 | swap sides | 同隊兩人交換位置，不是 side out |
| 重來（輪轉互動） | Start over | 回到 0-0-2 |
| 報分練習 | Score-calling practice（標題用 Score-Calling Practice） | 功能名稱 |
| 練習題（不計分） | Practice {n} of {total}, not counted | 第一次使用時的前三題 |
| 最佳紀錄（報分練習） | best round | 以一輪答對題數計 |
| 規則速查表 | Rules cheat sheet（標題用 Pickleball Rules Cheat Sheet） | 頁名（來源 change `add-rules-cheatsheet`） |
| 雙打輪轉表 | doubles round-robin table | 固定號碼的換搭檔表；與「雙打發球輪轉 doubles serving rotation」不同（來源 change `add-doubles-rotation-tables`） |
| 開團文 | sign-up post | 貼進群組開放接龍報名的文字（來源 change `add-signup-post-builder`） |
| 主揪 | organizer | 開團並收單的人（來源 change `add-signup-post-builder`） |
| 跳到主要內容 | Skip to main content | 鍵盤與報讀器用的連結；來源 change `add-error-pages-and-landmarks` |
| 出了點問題 | Something went wrong | 錯誤頁標題；來源 change `add-error-pages-and-landmarks` |
| 匹克球互動體驗 | Interactive pickleball tour | `/tour` 僅供報讀器的 h1；頁面標題仍為 Interactive Tour；來源 change `add-error-pages-and-landmarks` |
| 第三拍／第四拍 | third shot／fourth shot | 發球為第一拍；來源 change `improve-tour-two-bounce-and-landscape` |
| 落地（圖中標記） | Bounce | 名詞；句中用 bounce 作動詞；來源 change `improve-tour-two-bounce-and-landscape` |
| 比賽賽程表 | tournament schedules | 固定隊伍的循環賽與單淘汰；換搭檔的是「雙打輪轉表 doubles round-robin table」（來源 change `add-tournament-schedules`） |
| 循環賽 | round robin | 固定隊伍（來源 change `add-tournament-schedules`） |
| 單淘汰 | single elimination | （來源 change `add-tournament-schedules`） |
| 輪空 | bye | （來源 change `add-tournament-schedules`） |
| 四強賽／八強賽／十六強賽 | Semifinals／Quarterfinals／Round of 16 | （來源 change `add-tournament-schedules`） |
| 得失分差 | point diff. | 名次表欄位（來源 change `add-tournament-schedules`） |
| 大螢幕模式 | big-screen mode | 即時看板放在場邊電視或平板的版面 |
| 爭議（判定） | dispute | 常見爭議頁 |
| 重打 | replay (the rally) | 這一球不算，重新打 |
| 握拍的手 | paddle hand | 規則書寫作 hand in contact with the paddle |
| 發球的腳步犯規 | service foot fault | 依規則書用語 |
| 練習菜單 | practice plan | 功能名稱（標題用 Practice Plans） |
| 半場單打 | half-court singles | 也叫 skinny singles；與規則書依分數換半邊的 Mini-Singles 不同 |
| 餵球 | feed | 練習時把球打給對方 |
| 隊伍抽籤 | team draw | 功能名稱（標題用 Team Draw） |
| 對（賽程表與抽籤） | vs. | 有句點；對戰文字的 `vs` 不變 |
| 前發球線（羽球） | short service line |
| 雙打後發球線（羽球） | doubles long service line |
| 單打邊線（羽球） | singles sideline |
| 半截擊 | half volley |
| 擋球 | block |
| 化解 | reset |
| 突然加速 | speed-up |
| 繞柱球 | around the post (ATP) |
| 場外截擊 | Erne |
| 疊位 | stacking |
| 搶打 | poach |
| 換位 | switch |
| 過渡區 | transition zone |
| 腳步犯規 | foot fault |
| 死球 | dead ball |
| 干擾 | hinder |
| 被剃光頭 | pickled |
| 重砲型球員 | banger |
| 臨打 | open play |
| 排拍 | paddle queue |
| 跨區場外截擊 | Bert |
| 一抽一撲 | shake and bake |
| 故意發球打人 | Nasty Nelson |
| 零零二開局 | zero-zero-two start |
| 回發球 | return of serve |
| 術語表 | glossary |
| 個人戰績 | player recap |
| 內建的瀏覽器（App） | built-in browser |
| 同題挑戰 | same-question challenge |
| 四上四下 | four on, four off |
| 贏的留場 | winners stay |
| 碰拍 | tap paddles |
| 羽球 | badminton |
| 桌球 | table tennis |
| 甩腕 | wrist flick |
| 暖身 | warm-up（動詞 warm up） |
| 弓步 | lunge |
| 賓果 | bingo |
| 連成一線 | line（get a line） |
| 隊名 | team name |
| 新手常見問題 | Pickleball FAQ（頁面標題）／Beginner FAQ（工具總覽） |
| 臨打告示 | open play sign |
| 盎司／公克 | ounce (oz)／gram (g) |
| 獎狀 | certificate |
| 獎項 | award |
| 口頭警告／技術警告 | verbal warning／technical warning |
| 語音報分（計分板） | call score（按鈕）／call the score aloud（說明） |
| 升降場 | King of the Court |
| 下載影片 | Download video |

**Kitchen 全稱規則（術語整合裁定，補充既有「首次出現寫全稱」）**：「首次」以**使用者可能直接進入的閱讀單位**計——
指南首頁與互動體驗各為一頁、測驗為每一題、實力分級說明（`skillLevelsEn`，可經 `/#levels` 錨點直接抵達）為一個單位。
單位內第一處**內文**寫 `the Kitchen (Non-Volley Zone)`，其餘寫 `the Kitchen`；標題、目錄、按鈕、圖中標示等短標籤不計（可用 `Kitchen`／`Kitchen (NVZ)`）。
同時提到兩個名稱時一律 Kitchen 在前（`the Kitchen, or Non-Volley Zone`），不寫成 Non-Volley Zone 在前。球友類型測驗（`/quiz/type`）為例外，以整頁為一個單位，由頁首說明寫全稱，各題不重複；六個結果頁各為一個單位（來源 change `add-player-type-quiz`）。

## 教訓（沿用，細節見兩份歸檔手冊的「教訓」節）

1. 兩個 leader 同時在同一個工作樹會互相污染：派新 leader 前確認前一個已停、`ps` 無殘留。
2. 判斷 subagent 卡住只能看 transcript 最後一筆是「發出指令後再無後續」且 process 已消失；tsc／lint／E2E 本來就會長時間無輸出。
3. tasks.md 勾選數常落後於實際 commit：續跑前以 `git log main..HEAD` 為準補勾。
4. Implementer 自述的 mutation 結果不可採信。
5. spec 自身的內部矛盾要到 apply 才現形：Stage 1 Reviewer 授權裁決，leader 同步回 delta spec。
6. E2E 一律 `pnpm --filter ./nextjs-pickball exec playwright test --workers=1`；`test:e2e -- --workers=1` 旗標會失效。
7. 清 process 禁止 `pkill -f`；指令裡的 `cd` 會觸發權限提示讓背景 agent 卡死。
8. service binding 失敗先找重複的 dev server（root `CLAUDE.md`）。
9. WebKit 單一 browser 超過 64 個 context 會卡住；load average > 20 就等。
10. 審查者只跑指定 spec 檔時抓不到跨頁回歸：**合併前全瀏覽器 gate 不可省**。
11. 擷取 Playwright 摘要時加 `NO_COLOR=1`，否則 ANSI 碼會吃掉摘要行。
12. 主 spec 不可直接編輯；稽核重複標題不要用 `sort | uniq -d`。
13. **preview（workerd）驗收必須在最終 HEAD 重跑**：L1 verify 第 1 輪加的 `dynamicParams = false` 在 `next start` 與 E2E（dev server）下都正常，
    但 OpenNext 未設 incrementalCache 時讓所有 SSG 頁回 404；L2 leader 跑 preview 才發現（`main` 當時含此迴歸，未 push）。
14. **gate 12 段全部在 webServer 啟動逾時、log 滿是 `next/font/google queries have exactly one entry`**：是 Google 字型檔一時抓取失敗，
    Turbopack 把解析錯誤寫進 `.next/dev` 快取，之後每段 dev server 都沿用（L5 首次 gate）。不是程式碼問題：清 `.next` 重起即恢復。
    gate 腳本在清 `.next` 後先單獨起 dev、確認首頁 200 且 log 無 `Module not found` 才開跑（`/tmp/l5-gate.sh` 的預熱段）。
15. **教訓 14 不只發生在 gate 開頭**：preview 矩陣會清 `.next` 並以 OpenNext 重 build，之後再跑任何 E2E（含單一 shard 重跑）都要先清 `.next` 並預熱（L6 重跑 mobile-safari 3／3 時再遇一次）。
16. **E2E 掃「全頁」控制項會掃進 Next 開發工具**：開發工具按鈕在 open shadow root，Playwright 的 CSS 選擇器會穿透，其 `scrollWidth > clientWidth`。溢出掃描一律限定 `header, [data-section-nav], main` 這類產品範圍（L6 gate 首跑 `i18n` 因此失敗）。
17. **教訓 14 也會發生在預熱成功之後**：L7 重跑 gate 時預熱 200，第一個 project 的 webServer 仍因字型抓取失敗被快取而逾時，之後每段都沿用。gate 腳本的 `run()` 改為偵測 `Timed out waiting … from config.webServer` 時停掉本 repo 的 dev server、清 `.next` 重新預熱後重跑該段（最多 2 次，`/tmp/l7-gate.sh`）。
18. **server component 以陣列 props 傳給 client 元件的 React 元素都要帶 key**：段落改 server component 後，`ComparisonTable` 的 `rows` 經 RSC 序列化，開發模式會對陣列內無 key 的元素報「Each child in a list should have a unique "key" prop」；client→client 時不會報，所以 `main` 沒有。單元測試（happy-dom）看不到，本棒自寫的英文 E2E 只過濾 `MISSING_MESSAGE` 也沒抓到，是既有 `quiz.spec.ts`（斷言 console 無錯誤）從 `/` 出發才抓到（L7 gate 首跑）。

## `main` 品質基線

> 每棒合併後重量一次，數字只能增加不能減少（skipped 數不變）。

```
（2026-12-06 R2 合併後於 main@77162282（封存 79ec0adb 實測）：前端 254 檔／1535 測試、後端 29／240、核心 13／36；E2E 1019 tests（同 L9）；
 tsc 三段 exit 0；lint 0／3；validate --all 24/24、--specs --strict 0 ERROR／164 WARNING（= 本批開始前 main@54563c8 的 164）)

（2026-12-06 L9 合併後於 main@f8da42de（封存 aac297d5 實測）：前端 253 檔／1530 測試、後端 29／240、核心 13／36；E2E 1019 tests／50 files
 （chromium／firefox／webkit／mobile-chrome／mobile-safari 各 175、user-data 50、recording 12、i18n 82）；tsc 三段 exit 0；lint 0／3；
 validate --all 24/24、--strict 0 ERROR／165 WARNING（封存前 168）；7 個觸及 capability 零重複標題）

（2026-12-06 R1 合併後於 main（最終 HEAD e8af883a 實測）：前端 245 檔／1510 測試、後端 29／240、核心 13／36；E2E 986 tests（i18n 61、recording 11）；
 tsc 三段 exit 0；lint 0／3；validate --specs --strict 1 passed／23 failed 皆 warning（同 L8）；build 路由表與 L8 後相同）

（2026-12-06 L8 合併後於 main@fae43705（最終 HEAD 618defe9 實測）：前端 243 檔／1492 測試、後端 29／240、核心 13／36；E2E 986 tests（i18n 61、recording 11）；
 tsc 三段 exit 0；lint 0／3；validate --specs --strict 1 passed／23 failed 皆 warning（同 L7）；build 路由表與 L7 後逐列相同；
 quiz HTML gzip 4,048／4,005 → 7,556／7,083 B（zh-TW／en；題庫改走 RSC payload，原含中文題庫的 client chunk 5,598 B 消失））

（2026-12-06 L7 合併後於 main@423e2979（最終 HEAD 59e42c1d 實測）：前端 235 檔／1478 測試、後端 29／240、核心 13／36；E2E 982 tests（i18n 57、recording 11）；
 tsc 三段 exit 0；lint 0／3；validate --specs --strict 1 passed／23 failed 皆 warning（與 L6 後相同）；build 路由表與 L6 後逐列相同；
 三頁 HTML＋JS gzip 總量：/ +1,036 B、/en −1,041 B、/tour −684 B（HTML 增、JS 減，見 L7 design）)

（2026-12-05 L6 合併後於 main@bf906d7d（最終 HEAD b942af74 實測）：前端 219 檔／1446 測試、後端 29／240、核心 13／36；E2E 970 tests（i18n 45、recording 11）；
 tsc 三段 exit 0；lint 0／3；validate --all --strict 無 ERROR；build 路由表與 L5 後逐列相同；matchmaker 各頁 HTML gzip 較 L5 增 2.3～2.7 KB）

（2026-12-05 L5 合併後於 main@0473c9f（最終 HEAD e414b03 實測）：前端 194 檔／1395 測試、後端 29／240、核心 13／36；E2E 964 tests（i18n 39、recording 11）；
 tsc 三段 exit 0；lint 0／3；validate --all --strict 無 ERROR；player-roster「刪除參賽者」重複為既有基線）

（2026-12-05 L4 合併後於 main@3446e89（最終 HEAD 588f40b 實測）：前端 181 檔／1358 測試、後端 29／240、核心 13／36；E2E 957 tests（i18n 32、recording 11）；
 tsc 三段 exit 0；lint 0／3；build 路由表與 L3 後逐列相同）

（2026-12-05 L3 合併後於 main@99ddad7：前端 166 檔／1326 測試、後端 29／240、核心 13／36；E2E 949 tests（i18n 26）；tsc 三段 exit 0；
 validate --all --strict 24 份主 spec 中 23 份失敗皆 warning（無 error）；重複標題仍只有基線兩組）

（2026-12-05 L2 合併後於 main@487d4fb：前端 161 檔／1313 測試、後端 28／238、核心 10／31；E2E 947 tests（i18n 24），全瀏覽器 gate 全綠；
 validate --all --strict 23 份主 spec 失敗皆 warning，與 L1 後相同；重複標題仍只有基線兩組）

（2026-12-05 L1 合併後於 main@cecb1d8 實測，雙鎖下執行）
前端單元   151 檔 / 1294 測試
後端單元   28 檔 / 238 測試
核心單元   10 檔 / 31 測試
tsc        pnpm -r exec tsc --noEmit → exit 0；hono-pickball、pickball-core typecheck 皆 exit 0
lint       0 errors / 3 warnings
E2E 清單   940 tests：chromium／firefox／webkit／mobile-chrome／mobile-safari 各 173、user-data 49、recording 9、i18n 17
E2E 實跑   全瀏覽器 gate 全綠（細節見「各棒紀錄」L1）
build      ● /[locale]（/zh-TW、/en）及 login、matchmaker（含 data／history／players／stats）、quiz、tour 兩語系；
           ƒ /_not-found（global-not-found）、/[locale]/health、/[locale]/scoreboard、/api/[[...route]]、Proxy (Middleware)
HTML gzip  / 增加 681 B、/matchmaker 增加 658 B（相對 S0 前基線 20,851／3,596 B）
spec       validate --all --strict：1 passed／23 failed（皆 warning；基線 22 份既有，L1 新增 i18n 的 Purpose 佔位，與前例 scoreboard-recording 相同未改）

（2026-12-04 於 main@54563c8 實測的 S0 前基線：前端 138／1258、後端 28／238、核心 10／31；lint 0／3；E2E 922 tests）
```

## 跨 change 對齊提醒

（各波 propose 的交叉檢查結果寫在這裡。）

**L1 留給後續各棒（2026-12-05，來自 L1 leader 與 verify）**
- 慣例以 `nextjs-pickball/CLAUDE.md` 多語系段為準（L1 已寫入：namespace 登記、`setRequestLocale`、`dynamicParams`、測試替身、`Button asChild` 禁忌）。
- **L2**：用 `import zhTW` 取靜態 metadata 是 L1 的過渡寫法，不要照抄（尤其不可用在 client component），改 `generateMetadata`；
  `/en/health`、`/en/tour`、`/en/scoreboard` 等頁 `<title>` 仍是中文，屬 L2 範圍；`SiteNavbar`／`MatchmakerTabs` 的重複匯入在 L2 合併；
  評估在 `tests/i18n-mock.ts` 加 `onError`，讓單元測試遇到缺參數直接轉紅。
- **第一個用 `useFormatter` 的棒**：在 `i18n/request.ts` 設 `timeZone`。
- **L9**：加語系切換鈕時，`ReloadOnPathnameChange` 改用 `next/navigation` 原始的 `usePathname`（行內 lint 例外），
  否則 `/en/x` ↔ `/x` 去語系後 pathname 相同不會重載；補「從 404 切換語系」E2E；`Scoreboard` 跨語系分支 `push(href, { locale })` 補測試（目前無覆蓋）。
- 測試替身沒有 `permanentRedirect`；第一個使用者出現時補。
- 新增 namespace 時記得 `hardcodedHan` 允許清單只減不增、`messages.test.ts` 會檢查兩語系 key／ICU 參數一致。

**L2 留給後續各棒（2026-12-05）**
- **propose 盤點既有測試檔變動時，grep 所有 `setTestLocale("en")` 的既有測試**：裡面若以中文文案查元素，翻譯該元件時必紅（L2 因此 BLOCKED）。
- **巢狀 provider 漏列 namespace 只有 E2E 抓得到**：L4～L6 每加一層 provider，補一條關掉 JS 的 SSR 檢查（範例 `tests/e2e/i18n/sync.spec.ts`）；matchmaker 底下的子 provider 必須包含 `sync`（L3 起再加 `errors`）。
- key 範式照抄 `lib/sync/sync-status.ts`、`tests/zh-text/sync-status.ts` 與 AST 守門 `lib/sync/sync-status.keys.test.ts`；第二個使用者出現時可抽成共用 helper。
- 新增頁面除加進 `PageNamespace` 聯集，也要加進 `metadata.test.ts` 的 `PAGE_CASES`（漏 `metaTitle` 時 tsc 不報錯）。
- ICU 參數 tsc 不檢查，只有替身 `onError` 會擋：英文測試要實際渲染帶參數的路徑。`MessageDescriptor` 由第一個需要的棒建在 `i18n/message-descriptor.ts`。
- `pageMetadata` 的 locale 型別必須是 `Locale`；各頁 `params` 型別用 `Promise<{ locale: Locale }>`。
- reviewer 做 mutation 可能被權限分類器拒絕：派工單預先註明在 /tmp 副本做，或由 Implementer 負責。
- `CLIENT_NAMESPACES.scoreboard` 與 `scoreboard` namespace 同名，L4 加入範圍時 `metaTitle`／`metaDescription` 會一起送到前端（量小，刻意接受）。
- **L9**：README「部署前手動檢查清單」第 7 步補「preview 下 `/`、`/en` 皆 200」、第 8 步補「push 後 `nextjs-pickball` deploy log 有 Populating Workers static assets...、正式站 `/`、`/en` 200」；
  `tests/e2e/i18n/routing.spec.ts:127` 過時註解（navbar 在 L1 仍為中文）順手更正。

**L6 留給後續各棒（2026-12-05）**
- **改公開函式簽章（必填 `locale`、字串改 `MessageDescriptor` 等）時，propose／design 階段就 grep 所有既有測試的呼叫點與手寫型別 fixture**，不能只查 `toEqual`／鍵集合；`toThrow(/中文/)` 這類斷言中文訊息的地方也要列入。L6 兩次 BLOCKED 都是漏查（`remote-transfer.test.ts:294` 手寫 fixture、`roster-csv.test.ts` 的中文正規式）。
- **改了簽章的那一組，要同時做連帶的 zh-text 包裝與 import 修改**，不要排到後面的組，否則中間的 commit 會讓主 worktree 的 tsc 轉紅（Stop hook 擋下）；仍有過渡 commit 單獨 checkout 時 tsc 紅，要在 tasks 紀錄註明。
- **`hardcodedHan` 的過期檢查**：檔案清空漢字後，對應項目會被判過期而紅，直到收斂組處理；design 要事先寫明這段期間的紅燈範圍。**允許清單的 `reason` 必須寫英文**（允許清單檔本身也在掃描範圍內）。
- **ICU 78.2 的 zh-TW `Intl.DateTimeFormat` 在日期與時間之間輸出 U+2009**，要正規化；之後若改用 `useFormatter` 或設定全域 `timeZone`，要重新評估歷史卡片與 CSV 的時區一致性。
- **shadcn `Button` 預設 `whitespace-nowrap shrink-0`**：英文長字串在窄螢幕要加 `h-auto min-h-9 max-w-full whitespace-normal`。E2E 溢出掃描同時查「右緣超出 `document.documentElement.clientWidth`」與「`scrollWidth > clientWidth`」，範圍限定產品區域（教訓 16），而且要等 hydration 後才出現的按鈕都可見再量（L6 verify 第 2 輪：只等伺服器就有的按鈕會空轉）。
- Playwright 的 `locator.locator()` 不比對範圍根節點本身：屬性掛在 `<main>` 上時用 `page.locator('main[...]')`。
- `messages.test.ts` 與 tsc 都不檢查呼叫端傳入的 ICU 參數名：新的 descriptor 產生端一定要有英文渲染測試，靠替身的 `onError` 擋住缺漏。
- **payload**：`CLIENT_NAMESPACES.matchmaker` 已有 11 個 namespace，matchmaker 各頁 HTML gzip 較 L5 增 2.3～2.7 KB，接近 3 KB 門檻；L7～L9 若再往 matchmaker 範圍加 namespace，先量。
- 結束 preview 時只 kill 監聽埠的 process 會留下 `opennextjs-cloudflare preview` 與 workerd 子程序，要依 PID 一併結束。
- **L7**：`matchmakerLabels` 已含 `notOnRoster` 等；`csv-vocabulary.zh-TW.ts` 是永久逐檔項目（CSV 檔案格式詞彙，不是 UI 文案）。

**L5 留給後續各棒（2026-12-05）**
- **L6**：允許清單 L6 的 24 個逐檔項目（`removeIn: "i18n-matchmaker-data"`）逐檔刪除；`round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 三個永久項目不處理，也不得假設 `scoreboard-binding.ts` 已無漢字。`CLIENT_NAMESPACES.matchmaker` 追加時只改 `client-namespaces.test.ts` 的期望值，**不再改 it 名稱**。需要「已不在名單」時加進 `matchmakerLabels`，不另建同義 namespace。
- **L6**：hook 失敗型別已放寬為含 `messageKey` 的 `RoundStoreFailure`；`describeRoundFailure` 目前在 `app/[locale]/matchmaker/page.tsx`，L6 若有第二個使用者再抽到 `i18n/`。
- **CSS 與產品程式碼不得以會翻譯的文字當選擇器**（L5 D 組：`globals.css` 以中文 `aria-label` 隱藏列印導覽，英文頁失效）。改用 `data-*`（如 `nav[data-section-nav="matchmaker"]`）。propose／apply 盤點要 grep `globals.css` 與 `*.css` 中的 `aria-label=`、`:has-text`。
- **英文窄螢幕溢出**：英文字串較長，flex 列在 320～375px 容易撐出水平捲動；修法用 `flex-wrap`，按鈕 `shrink-0`、輸入欄 `min-w-0`，不用 `overflow-x-auto`（會把分頁藏到畫面外）。L5 verify 兩輪 critical 都是這個；L6 的匯出／列印／統計表、L9 的 navbar 切換鈕都要以 E2E 掃 320 寬 `button, a, [role=combobox]` 是否超出視窗。
- **MODIFIED 一律以主 spec 原文為底，只改必要的句子**（以 difflib 比對，不得濃縮或省略原有規範條款）；L5 修正者曾把 2015 字的本文縮掉條款，被 coordinator 退回。
- **L7**：`data/guide/skillLevels.en.ts` 的 `skillLevelsEn` 已建立；不得改匯出名、`level` 序列與 `name`（`PlayerForm.en.test.tsx` 綁住），`description` 可改。`players.form.levelsHint` 是第一個含 rich text 標籤的值（`<link>`、`<srOnly>`），L7 的 `rich-tags` 測試會涵蓋。
- **L9**：區段導覽加了 `flex-wrap`，中文在 337px 以下也會換行（低於支援下限 390px，已接受）。

**L4 留給後續各棒（2026-12-05）**
- `i18n/message-descriptor.ts` 已建立：`MessageDescriptor<K>` 形狀 `{ key, params? }`，params 值只放字串與數字；L6 沿用，形狀不得改。
- **L6**：`lib/matchmaker/{player-stats,export-scene}.ts`、`components/matchmaker/{LocalStatsContent,PlayerStatsTable}.tsx` 仍各自寫死「已離開名單」，改匯入 `@/lib/scoreboard/missing-player` 的 `MISSING_PLAYER_NAME`／`isMissingPlayerName`。`scoreboard-binding.ts` 仍有 `TARGET_SCORE_LOCKED_REASON` 一行漢字，由 L5 列為逐檔永久項目。
- **英文 E2E 的中日韓檢查不能假設頁面有 `main`**（計分板頁就沒有）：一律掃 `body` 內 `header` 以外（裁定③；L9 `no-cjk` 為例外）。
- `CLIENT_NAMESPACES.scoreboard` 為 `["sync","scoreboard","recording"]`。前端 CLAUDE.md 新增三條慣例：整段輸出（SRT）在開始時鎖定翻譯函式、儲存值用佔位值並在顯示時翻譯、`console.warn` 不翻譯並以逐檔永久項目登記。
- **不要把已翻譯的字串當參數拼句**：需要依隊伍／列舉切換文字時傳列舉值配 ICU `select`（L4 verify 第 1 輪修正的教訓）。
- 只寫不跑的 E2E 一律請 reviewer 逐一對照原始碼核對 locator（L4 E 組的 `main` 問題就是靠這一步攔下）。

**L3 留給後續各棒（2026-12-05）**
- **propose 盤點既有測試時，除了 `toEqual`／`toStrictEqual`，也要 grep `Object.keys(…).sort()` 這類鍵集合比對**：在結果物件加欄位會讓它轉紅（L3 因 `round.test.ts:1791` BLOCKED 一次）。
- **前端顯示核心錯誤一律 `describeError(useTranslations("errors"), result)`**，不直接顯示 `result.message`、不自寫 `t(result.errorCode)`。matchmaker 以外的範圍要顯示核心錯誤時，把 `errors` 加進該範圍的 `CLIENT_NAMESPACES`，並以 delta MODIFIED 同步 `i18n/client-namespaces.test.ts`（它斷言其他範圍不含 `errors`）；漏登記時單元測試抓不到、畫面默默退回中文，只有 E2E 驗得出來。
- **新增核心錯誤碼必改既有測試**：同步 `CORE_ERROR_CODES`、`core-error-codes.test.ts`（`EXPECTED_CODES`、`toHaveLength(28)`、領域清單）、`round-error-codes`／`transfer-error-codes` 測試表、前端 `core-error-messages.test.ts` 樣本、兩份翻譯檔 `errors`，以及 `pickball-core` 主 spec 寫死的「共 28 個、四種領域」（delta MODIFIED）。propose 時就列進 design「既有測試檔變動清單」。只漏核心表格不會轉紅，靠審查。
- **後端 body 的 `code` 是 `CoreErrorCode`（取自 `result.errorCode`），與核心結果的 kebab `code` 同名不同義**：轉送寫 `code: result.errorCode`、body 標 `ApiErrorBody`。`ApiErrorBody` 尚無 params 欄位、前端 `requestJson` 尚不解析錯誤 body；要轉送帶 `errorParams` 的失敗前先擴充契約。
- **參數只放語言中立值**（列舉值配 ICU `select`／`plural`），不傳 `FORMAT_LABEL`。`labels.ts` 是永久允許檔，元件匯入它的中文標籤不會被守門擋下：L5、L6 翻譯元件時主動拿掉這類匯入，最後由 L9 的 `/en` 無中日韓字元 E2E 把關。
- **L5**：`app/[locale]/matchmaker/layout.tsx:14` 註解只寫 sync，順手補 `errors`。
- **L6**：`transfer.*` 前端接線（`TRANSFER_ERROR_CODE`＋`missingRosterCsvHeadersParams`；`JsonBackupSection`、`RosterCsvImportSection` 目前仍直接顯示 `message`）；`headers` 參數以「、」連接中文欄位名，英文介面會夾中日韓標點，依 D4 決定是否改由前端組參數；`transfer-types.ts` 的 `join("、")` 重複。
- 在 `/tmp` 用 `git archive` 副本做 mutation 時，`node_modules` 要 `cp -RP` 並確認 `@pickball/core` 的 realpath 落在副本內，否則解析回原 repo 得假綠。

**Wave 2 交叉檢查與裁定（2026-12-05，coordinator）**
- **順序：L2 先、L3 後**。L3 apply 以 L2 合併後的 `main` 為底，i18n delta（MODIFIED「寫死漢字的允許清單只減不增」）以 L2 封存後的主 spec 原文重寫。
- **matchmaker namespace**：最終形狀 `CLIENT_NAMESPACES.matchmaker = ["sync", "errors"]`。L2 建 `app/[locale]/matchmaker/layout.tsx` 的巢狀 provider 並定 `["sync"]`；L3 只追加 `"errors"`、不建 `SHELL` 常數。`scoreboard: ["sync"]` 由 L2 建立。
- **範式（L2 定、L4～L8 照抄）**：非 React 模組只回傳翻譯 key（型別以 `import type` 從 zh-TW.json 推導，不以值匯入翻譯檔），需插值時回傳 `{ key, params }`；
  既有測試的中文比對值改由 `tests/zh-text/<同名>.ts` 提供（值讀自 zh-TW.json），既有測試只改 import。
- **錯誤碼（L3 定、L4～L6 照用）**：核心錯誤新增可選 `errorCode`（`<領域>.<原因>`，lowerCamelCase，即翻譯 key `errors.<領域>.<原因>`）與 `errorParams`，既有 kebab-case `code` 不動；
  前端單一入口 `i18n/describe-error.ts` 的 `describeError(t, error)`：有 `errorCode` 且 `t.has` 為真就翻譯，否則退回 `message`。
- **labels.ts**：內容不改、成為 zh-TW 參考值並轉為允許清單永久逐檔項目；顯示標籤由消費端以列舉值向翻譯檔取字——**L5** 處理 CourtCard／RoundControls／RoundTimerBanner，**L6** 處理其餘 5 個消費者。不加「前端不得匯入 labels」守門，由 L9 的 `/en` 無中日韓字元 E2E 兜底。
- **匯入匯出錯誤（transfer.*）的前端接線全部留給 L6**（L3 只在核心配碼）。
- **允許清單檢查**：自 L3 起「相對 main 只減不增」改以**涵蓋範圍**判定（目錄項目可收窄為多個逐檔永久項目，項目數可增加）。
- 既有測試檔變動核可：L2 共 16 項（it 名稱與斷言不變；第 16 項 `LoginForm.locale.test.tsx` 為 apply 期追加）、L3 共 2 項（`hono-pickball/test/matchmaker-score.test.ts` 期望值加 `code`；apply 期追加 `nextjs-pickball/lib/matchmaker/round.test.ts:1791` 鍵集合比對加 `errorCode`）。

**Wave 3 交叉檢查與裁定（2026-12-05，coordinator；六份 propose 皆 validate 通過後）**
- **合併順序固定 L4 → L5 → L6 → L7 → L8 → L9**。每棒 apply 的 tasks 1.2 以前一棒封存後的主 spec 與 `main` 現況重寫自己的 delta 與盤點；前提不成立就 BLOCKED 回報。
- **i18n「client 元件只收到所需的 namespace」**（L4～L8 都 MODIFIED，字數已逼近 500）：全波採 L7 結構——**本文只寫原則、不逐項列範圍**，範圍清單放在 Scenario「登記的範圍」；
  第一個合併的 L4 改本文結構，之後各棒只在該 Scenario 追加自己的範圍與新 Scenario。`client-namespaces.test.ts` 的 it 名稱**不寫數量**（matchmaker 用「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」，由 L5 改名，L6 不再改名）。
- **長篇資料雙語化**：每語系一個資料模組 `<模組>.en.ts`，匯出名加 `En`，只以 `import type` 取中文模組型別；中文模組原地不動。選取器依領域各一個（`data/guide/guide-data.ts` 的 `getGuideData(locale)`、`data/quiz/question-bank.ts` 的 `getQuestionBank(locale)`），不強制每份資料一個 `get*`。
  `skillLevels.en.ts`／`skillLevelsEn` 由 **L5** 建立（L7 不得改匯出名與 level 序列，由 `getGuideData(locale).skillLevels` 取用）。結構一致性測試必備。
- **`i18n/message-descriptor.ts`（`{ key, params? }`）由 L4 建立**，L6 沿用。
- **開發者 log（`console.warn`）維持中文**，所在檔列為允許清單逐檔永久項目（L4：`lib/scoreboard/{storage,match-slots}.ts`；L5：`lib/matchmaker/{round-storage,storage}.ts`）。不是使用者可見文字。
- **`lib/matchmaker/scoreboard-binding.ts`**：採 L5 立場——列為逐檔永久項目（主 spec round-lifecycle 要求輸出中文鎖定原因，該 Requirement 本文 1619 字無法在 strict 下 MODIFIED）；`RoundControls` 改顯示自己的翻譯 `controls.targetScoreLocked`（L5）。
  L4 只把「已離開名單」佔位常數移到 `lib/scoreboard/missing-player.ts`；**L6 不得假設該檔已無漢字**。刪 `reason` 欄位列為後續候選。
- **L6 裁定**：`EmptyHistory`、`LocalImportNotice`、`local-import-view.ts` 歸 L6；既有測試斷言變動第 9、12、13 項核可（`errorCode` 可列舉，與 L3 一致）；採單一 matchmaker 範圍（10.3 量 gzip，差異 > 3 KB 回報）；
  不設 `timeZone`（無人用 `useFormatter`；日期格式化 MUST 只在 client hydration 後執行，不得在 SSR 產出依時區的字串）；歷史／統計／資料頁的 metadata **不在本批**（列後續候選）；**英文 CSV 比分分隔改用半形 `:`**（全形「：」屬中日韓字元），匯入兩者皆收；「一般雙打」→ Open doubles。
- **L8 裁定**：中文只有 `other` 的 plural、英文 `Explanation: ` 結尾空白皆接受；Kitchen 全稱以「每一題」至少一次。
- **L7 裁定**：「匹克日俱樂部」英文改寫為 other specialist venues 接受；「回到完整指南」與「回到指南」中文不同，英文分別為 Back to the full guide／Back to the guide，不統一。StarterSection 室內／室外球孔洞描述疑似相反——**本批不改中文、英文照原意**，列後續候選（兩語系一起修）。
- **L9 裁定**：Q2 不加 HTML `<link rel="alternate">`（沿用 next-intl 的 `Link` 標頭）；Q3 照提案（§1.2 等 L4、L7、L8 封存後以當時原文補 MODIFIED 只改括註）；Q4 不清 `I18nChangeId`／`VALID_REMOVE_IN`；Q5 用 `hardcoded-han-final.test.ts` 完整清單比對；
  Q6 核可 `navbar-account-entry.spec.ts` 只改註解（第 7 項既有測試變動）；Q7 術語表留在本檔，S1 隨本檔歸檔至 `docs/`，root `CLAUDE.md` 的新增文案流程指向歸檔位置。語系切換鈕採原生 `<a>` 整頁載入。英文 navbar 640～719px 溢出（L2 起的既有缺陷）由 L9 修。
- **術語整合（2026-12-05）**：六份 design 的新譯名與文案表已整合進「術語表」的「Wave 3 追加」。跨棒不一致的裁定如下（中文 → 定案英文 → 需改的 change 與 design 位置；「不需改」者為確認一致、只收錄）：
  1. 先發球方 → **Serving first**（`first server` 是規則專有詞，指雙打第一位發球員，L7 `guide.serve.p3` 即此義）→ **L4**：design「翻譯 key 與英文文案」`scoreboard.setup.firstServerLabel`、「新增術語」表「先發球方」列，連同 `specs/scoreboard/spec.md:20`、`test-plan.md:38` 的「First server」。
  2. 發球方／接球方 → **serving side／receiving side**（中文「方」用 side、「隊」才用 team）→ **L7**：design `guide` 表 `fouls.p1`（現為 receiving team／serving team）、`conclusion.bounceText`（serving team's → serving side's）。L8 與 L7 其餘句子已一致。
  3. 對戰分頁的指稱 → 分頁名 **Matches**；按鈕 **Back to matches**（比照 Back to home 的句首大寫）；內文 **the Matches page** → **L4**：design「翻譯 key 與英文文案」`scoreboard.bindingNotice.description` 的「Go back to Matches to check」改為「Go back to the Matches page to check」。
  4. Kitchen 全稱 → 依術語表「Kitchen 全稱規則」（閱讀單位內第一處內文寫全稱；短標籤不計；Kitchen 在前）→ **L7**：design `tour` 表 `kitchenCaption` 改寫 `the Kitchen (Non-Volley Zone)`（互動體驗頁目前沒有任何內文寫全稱，`kitchenLabel` 是標題不計）；design `guide` 表 `court.diagramCaption` 改為 Kitchen 在前（例：`the green areas are the Kitchen, or Non-Volley Zone`）；「新譯名」節開頭的「單位為一頁」說明照新規則改寫。L5（`skillLevelsEn` 首次寫全稱）、L8（每一題）不需改。
  5. 一般雙打 → **Open doubles** → **L6**：design「術語表新增建議」表刪去「候選另有 general doubles」並改大寫形式。L5 不需改。
  6. 落地球／地面擊球 → 規則語境 **a ball that has bounced**／**off the bounce**，擊球術語卡 **Groundstroke** → 不需改；L8「新譯名」表「落地球」列「若 L7 另有譯名…回頭統一」一句已有結論，審查時可刪。
  7. 回合 → 規則語境 **rally**、對戰分配輪次 **round**（既有條目）；贏這球 → Won rally → 不需改（L4、L5、L7、L8 已一致）。
  8. 第一隊／第二隊 → **Team 1／Team 2**；已離開名單 → **Left the roster**；已不在名單 → **No longer on roster** → 不需改（L4、L5、L6 已一致）。
  9. 底線／邊線／中線 → **baseline／sideline／centerline**；玻璃纖維／碳纖維 → **fiberglass／carbon fiber**（互動體驗卡片「碳纖」簡寫 Carbon 接受）→ 不需改（L7、L8 已一致）。
  10. 顏色欄 → 表單 **Gradient start color／Gradient end color**、CSV 欄名 **Color start／Color end**（中文本就不同，不強求一致）→ **L6**：design「術語表新增建議」表「顏色起點／顏色終點」列的「需與 L5 `PlayerForm` 的顏色欄一致」改為「CSV 欄名，與表單標籤不同屬刻意」。
  11. 我方／對方 → 計分板 **Us／Them**；測驗 score-03 解說的「我方分–對方分」依語意譯 serving side／receiving side → 不需改。
  12. Back to … → home／matches／the full guide／the guide 四者並存（L7 裁定沿用）→ 不需改。
- **術語待決四項（coordinator 2026-12-05）**：計分板 Reset match 與字幕 Game over 並存；統計表頭「出場數」→ **Played**（避免與分頁名 Matches 撞字，L6 改）；skill level chart 與 Skill Level Guide 中文本不同，不統一；`USA Pickleball (USAPA) approved` 照 L7 原譯。
- **審查後追加裁定（coordinator 2026-12-05）**：
  ① **英文 CSV 比分分隔改用 en dash `11–7`**（撤回先前「半形 `:`」：試算表會把 `11:7` 轉成時間 11:07 且不可逆；`11-7` 會被轉成日期）；中文維持全形「：」。專案沒有讀取歷史 CSV 的功能，**刪除「匯入兩者皆收」**，不為不存在的功能寫規格。
  ② i18n「client 元件只收到所需的 namespace」Scenario「登記的範圍」的驗收文字**不寫任何 change 的 task 編號**（會逐字進主 spec、在他棒指錯對象），改為中性寫法「以閱讀 `nextjs-pickball/i18n/client-namespaces.ts` 對照確認，閱讀紀錄記在該 change 的指令驗收」。
  ③ 英文 E2E 的「不含中日韓字元」斷言一律先排除 `header`（L9 切換鈕含「繁體中文」）。
  ④ L4 錄影檔大小 `{sizeMb}` 不帶 number 格式（中文逐字優先）；L7 標線譯為 `Kitchen line (non-volley line)`；L7 `rich-tags.test.ts` 改以 `home.heroTitle` 為紅燈錨點；L9 追加 `api-connectivity` 括註修正。

**L7 留給後續各棒（2026-12-06，來自 L7 leader、verify 與 gate）**
- **L8**：英文資料模組寫法照 `data/guide/*.en.ts`（`En` 後綴、只以 `import type` 取中文型別、結構一致性測試）；`messages/rich-tags.test.ts` 與 `messages/tw-market-label.test.ts` 掃描**整份**翻譯檔，`quiz` 新增 rich 標籤或含金額字樣都會被抓；新增 `quiz` client 範圍時要同步三處：`i18n/client-namespaces.ts`、`client-namespaces.test.ts` 期望值、delta MODIFIED「登記的範圍」Scenario（`i18n/client-namespaces-guide-tour.test.ts` 另守 `guide` 不得登記）。server→client 的陣列 props 元素都要帶 key（教訓 18）。英文 E2E 只過濾 `MISSING_MESSAGE`，要抓其他 console 錯誤須另寫斷言（verify 第 4 輪 S2，見後續候選）。
- **L9**：切換鈕的「繁體中文」MUST 放在 `<header>`／`[role=banner]` 內（L7 的 `/en` 內容掃描排除 header，放外面會讓 `guide.spec.ts`、`tour.spec.ts` 轉紅）；移除 `/en` noindex 後，L7 tasks 10.8 矩陣的 noindex 斷言要跟著改（`/en`、`/en/tour` 改為無 noindex）；`HeroTourCta` 沒標 `"use client"`（只被 client 的 `Hero` 匯入，文件已註明）；前端 `CLAUDE.md` 的 server→client props 規則補一句「以陣列傳遞的 React 元素每個都要帶穩定 key（不用 index），由 `components/guide/comparison-table-keys.test.tsx` 守住」（L7 verify 第 4 輪 S1，屬文件收尾）。
- 術語表新增（L7 實作定案）：`spare ball`（備用球）、`Lightweight`／`Midweight`／`Heavyweight`（輕拍／中量拍／重拍）、面積單位 `m²`（中文 `㎡`，由 `tour.areaUnit` 分語系）、雙彈跳規則句型「the first two shots of every rally (the serve and the return) must bounce before they are hit; after that, players may choose to volley or play the ball off the bounce」。

**L8 留給後續各棒（2026-12-06）**
- **L9**：`i18n` project 已有 `quiz.spec.ts`，`/en/quiz` 的中日韓掃描同樣先排除 header（切換鈕）；移除 noindex 後 L8 tasks 7.7 的矩陣不受影響（未斷言 noindex）。題庫匯入守門只認整句 `import type`（行內 `type` 仍載入模組，L7／L8 判定一致）。
- **R1**：改測驗題文字不改索引，`questions.en.test.ts` 結構一致性照綠；`data/quiz/questions.ts` 為允許清單永久項目，修改中文無需動清單。英文題庫 serve-05、score-01、two-bounce-03 已在 L8 改為正確說法，R1 以查證報告為準再對齊一次。

## 各棒紀錄

（每棒完成後追加：合併與封存的 commit、tasks 數、測試數、verify 各輪數字、遺留事項。）

### R2 i18n-acceptance-fixes（2026-12-06 完成，S1 審出）

- S1 英文文案審查（opus 唯讀）0／6／9；coordinator 裁定 11 項修、5 項延後（見後續候選），另把 R1 撐到 510 字的「首頁的英文語系呈現」縮到 496 字，使判準 6 回到基線。apply 由 opus leader 從 propose 一路做完：A3 原定稿「no second serve」與 R1 守門測試及主 spec 衝突，leader 停下回報，改「unlike tennis, there is no second attempt」；第二輪追加 A13～A16（conclusion 標題、fiberglass 標 Taiwan、品牌標題與迪卡儂措辭、匯入錯誤句構）。只改英文，中文零差異。
- 合併 `77162282`；封存 `79ec0adb`；tasks 17／17。主 spec：`i18n` ADDED「英文文案與中文原意及站內稱呼一致」（464 字）、`pickleball-guide-page` MODIFIED。新增 `messages/en-acceptance.test.ts`（5 it，兩次真紅燈）；既有測試檔零修改。
- 測試：前端 253／1530 → 254／1535。
- **verify 一輪：0／0／2（收斂）**：Scenario 標題與 it 名稱逐字一致；`localStorageUnavailable` 的 so 句構維持定稿。
- 全瀏覽器 gate：11 段全綠；i18n 兩次各 1 條 `metadata.spec.ts:56` 30 秒逾時。診斷：單獨跑 4～5 秒；整個 i18n project 一起跑 main 31.8 秒**失敗**、本分支 28.7 秒通過（82/82）——main 既有、順序相關的計時問題（L8 3.4 秒 → L9 19.5 秒），列後續候選。
- 最終 preview：11.4 矩陣 ①～⑥ 全符；S1 走查 48 次全 OK。

### L9 i18n-launch（2026-12-06 完成）

- apply 由 opus leader 執行（第一個 leader 脈絡將盡時於 `659807f2` 乾淨停止，續派 leader 完成 E／F 組）。新增語系切換鈕 `LocaleSwitcher`（原生 `<a>`，整頁載入；`i18n/locale-switch.ts`、`i18n/locale-names.ts`）、`/en` 移除 noindex、hreflang 與 `og:locale`；`ReloadOnPathnameChange` 改用原始 `usePathname`（帶理由的 lint 例外）；允許清單收斂為最終狀態。新增 E2E：`specs/navbar-locale-switcher`、`i18n/{locale-switcher,seo,no-cjk}`、`recording/i18n-locale-switch`、`user-data/locale-switch`。既有測試檔只改授權的 7 個。
- 合併 `f8da42de`；archive 為 `openspec/changes/archive/2026-12-06-i18n-launch/`（封存 `aac297d5`）；tasks 45／45。主 spec 觸及 `i18n`、`site-navbar`、`dev-workflow`、`quiz`、`scoreboard`、`tour-experience`、`api-connectivity`（+9／~9／−1，REMOVED「英文版上線前不進搜尋索引」）。
- 測試：前端 245／1510 → 253／1530；後端、核心不變；E2E 986 → 1019。
- **verify 兩輪：0／3／8 → 0／0／1（收斂）**，全部處理。W1 dev-workflow 的改寫方向敘述（`/` 改寫到 `/zh-TW`、`/en` 不改寫）；W2 三條 E2E 點切換鈕前先等登入連結（hydration 訊號）；W3 封存判準改為「不惡化」。S1（`site-navbar` 括註）延後，見後續候選；第 2 輪 S-1 統一 `specs/` 目錄用語。
- 全瀏覽器 gate：11 段一次全綠（navbar 相關 spec 五個瀏覽器全過）；user-data 首跑 2 條在第一個 `request.get("/api/session")` 收到 `ECONNRESET`（未進入斷言）。本棒未動 `/api` 轉發路徑，預熱後同條件對照 main 49 ×2、本分支 50 ×2 全過，判定環境性（見後續候選）。repeat-each（webkit／mobile-safari ×30，三條）分支 90／90、main 60／60。preview 矩陣 11.4 ①～⑥ 全符（22 頁、404、307、切換鈕 `href`）。
- 對照 main 改用 APFS 複本 `/tmp/pickball-main`（`cp -cR`），主資料夾不切分支（使用者要求避免切分支期間誤改）。

### R1 guide-quiz-rules-corrections（2026-12-06 完成）

- 使用者 2026-12-06 追加（明確授權改中文、中英同步）。propose 由 opus 撰寫，coordinator 裁決 6 項（含 `serve.p1` 首句「下手方式」限定凌空發球；`serve.title`、結論卡不改），提案審查兩輪 2／3／5 → 0／1／1。
- apply 由 opus leader 執行，A（題庫）、B（指南）兩組 Stage 1／2 皆 PASS，Final PASS。新增 `data/quiz/questions.rules.test.ts`、`messages/guide-rules.test.ts`（18 it：16 TDD＋2 regression guard）；既有測試檔只改中文首頁快照（機械比對證明差異只有勘誤文字）。
- 合併 `0d0b674d`；archive 為 `openspec/changes/archive/2026-12-06-guide-quiz-rules-corrections/`（封存 `d64b5900`）；tasks 15／15（含 verify 第 1 輪新增的 4.8）。主 spec `quiz`、`pickleball-guide-page` 各 ADDED 一條「規則敘述與 2026 USA Pickleball 規則書一致」。
- 測試：前端 243／1492 → 245／1510；後端、核心、E2E 不變。
- **verify 三輪：0／3／6 → 0／0／1 → 0／0／1（收斂）**，全部處理。重點：英文發球站位改以「觸地」為準（7.A.3）、拉力計分例外改寫「USA Pickleball 全國錦標賽」（15.C.2）、多處中文句構與用詞對齊。
- 全瀏覽器 gate **一次全綠、無 flaky**（既有 `tour.spec.ts:31` 未發作）；preview 通用矩陣 25 列＋勘誤內容 4 列全符合。

### L8 i18n-quiz（2026-12-06 完成）

- apply 由 opus leader 執行，A～D 四組 Stage 1／2 皆 PASS，Final APPROVE。中途 03:22 網路斷線（ENOTFOUND）使 leader 與 Group C implementer 中止，以 SendMessage 續跑同一 leader，未遺失 commit（未審查的 E2E 草稿由新 implementer 審過再 commit）。
- 題庫改由 server 頁面依語系選定、以 props 傳入 `useQuiz`；`CLIENT_NAMESPACES.quiz = ["quiz"]`。
- 合併 `fae43705`；archive 為 `openspec/changes/archive/2026-12-06-i18n-quiz/`（封存 `730cda74`）；tasks 29／29。既有測試檔只改 `hooks/useQuiz.test.ts`（16 行 `useQuiz()`→`useQuiz(QUESTION_BANK)`）。允許清單刪三個 `i18n-quiz` 項目、加永久項目 `data/quiz/questions.ts`。
- 測試：前端 235／1478 → 243／1492、後端與核心不變；E2E 982 → 986（i18n 57 → 61）。
- **verify 四輪：1／1／3 → 0／1／2 → 0／0／2 → 0／0／1**，全部處理。重點：英文 `two-bounce-03` 重犯 L7 的雙彈跳錯譯（critical）；`serve-05` 英文改 loss of serve；題庫匯入守門收緊為只認整句 `import type`；英文題庫匯入中文題庫的守門（regression guard）。
- 全瀏覽器 gate：除 chromium 的既有 `tour.spec.ts:31` 外全綠（這次首見於 chromium，load 約 16）；最終 HEAD 重跑 `i18n` 61、chromium 173、隔離 15／15。preview 通用矩陣 25 列＋7.7 矩陣全符合。

### L7 i18n-guide-tour（2026-12-06 完成）

- apply 由 opus leader 執行（40／44 由 leader 完成，10.7～10.10 由 coordinator），段落改 server component、`guide` namespace 不送前端、`home`／`tour` 兩個 client 範圍；首頁三頁 payload A/B 實測後總量持平（HTML 增約 11～13 KB、JS 減約 12 KB）。
- 合併 `423e2979`；archive 為 `openspec/changes/archive/2026-12-06-i18n-guide-tour/`（封存 `175cfb16`）；tasks 44／44。既有測試檔 0 變動。允許清單刪 `app/[locale]/page.tsx`、`components/guide/`、`components/tour/`、`data/guide/` 四個目錄項目，`data/guide/` 換成 10 個中文資料模組的逐檔永久項目（OQ9）。
- 測試：前端 219／1446 → 235／1478、後端與核心不變；E2E 970 → 982（i18n 45 → 57）。
- **verify 四輪：1／4／6 → 0／1／1 → 0／0／2 → 0／1／2**，全部處理。重點：雙彈跳規則英文錯譯（C1，改兩次才正確）；品牌段標題標示 Taiwan 的 SHALL 與 Scenario 歸位；`260 m²` 分語系單位並實測 SVG 與窄螢幕版面；迷思／該做／不該做的順序守門（5 項 mutation 皆紅）。
- 全瀏覽器 gate：首跑抓到比較表缺 key（教訓 18，RED `ef0154b5`／GREEN `cb6ae954`）；最終 HEAD 八個 project 除 webkit／mobile-safari 3／3 的既有 `tour.spec.ts:31` 外全綠，重跑 57＋57 passed、隔離 10／10；首段遇字型快取（教訓 17）。preview 通用矩陣 25 列＋10.8 矩陣全符合，`/en` HTML 中日韓字元 0。

### L6 i18n-matchmaker-data（2026-12-05 完成）

- apply 由 opus leader 執行，A～G 七組皆 Stage 1 sonnet／Stage 2 opus APPROVED（A、F、G 組各退回一次已修），Final 唯一必修為 CLAUDE.md 舊常數名（已修）。C 組 BLOCKED 一次：兩個既有測試超出變動清單授權（`remote-transfer.test.ts:294` 手寫 fixture 型別、`roster-csv.test.ts` 以中文正規式斷言開發者錯誤），coordinator 裁定授權改測試、開發者錯誤改英文（`roster-csv.ts` 因此無漢字，允許清單只減不增）。
- 合併 `bf906d7d`；archive 為 `openspec/changes/archive/2026-12-05-i18n-matchmaker-data/`（封存 `5bc659cc`）；tasks 57／57。既有測試檔變動 16 檔，皆列於 design。
- 測試：前端 194／1395 → 219／1446、後端與核心不變；E2E 964 → 970（i18n 39 → 45）。允許清單刪 26 項，新增永久項目 `csv-vocabulary.zh-TW.ts`（design Decision 9）。
- **verify 四輪：0／2／7 → 0／1／4 → 0／1／1 → 0／0／0**，全部處理。重點：delta 補述主 spec 舊常數名（`REMOTE_TRANSFER_MESSAGES`、`LOCAL_IMPORT_MESSAGES`）與匯出文字物件的對應；新增英文資料頁與匯出按鈕列 320／375 溢出 E2E，並修正其量測時機與掃描範圍；英文 CSV 比分 en dash 的 E2E 斷言；畫布左右緣不重疊斷言；雲端 JSON 匯出失敗英文 regression guard。
- 全瀏覽器 gate：`i18n` 首跑 1 失敗為 E2E 掃進 Next 開發工具（教訓 16，已修）；webkit／mobile-safari 3／3 為既有 `tour.spec.ts:31` 偶發，最終 HEAD 重跑 57 passed、隔離 10／10；重跑時再遇教訓 14 字型快取（教訓 15）。最終 HEAD `b942af74` 的 preview 通用矩陣 25 列＋10.4 矩陣全符合。

### L5 i18n-matchmaker-play（2026-12-05 完成）

- apply 由 opus leader 執行，A～D 四組皆 Stage 1 sonnet／Stage 2 opus APPROVED（B 組退回一次：補 `teamScore` 的 `select` regression guard；C 組追加中文分支 regression guard 檔 `PlayerRoster.zh`；D 組自攔 `globals.css` 以中文 `aria-label` 當列印選擇器的回歸，改 `data-section-nav`），Final READY with notes；無 BLOCKED。
- 合併 `0473c9f`；archive 為 `openspec/changes/archive/2026-12-05-i18n-matchmaker-play/`（封存 `9779fa0`）；tasks 35／35。
- 測試：前端 181／1358 → 194／1395、後端與核心不變；E2E 957 → 964（i18n 32 → 39）。
- **verify 四輪：1／3／4 → 1／1／2 → 0／0／3 → 0／0／3**，全部處理。兩輪 critical 都是英文窄螢幕溢出（計時 radiogroup、區段導覽、`ScoreEntry`），以 `flex-wrap`／`shrink-0`／`min-w-0` 修正（`21a181a`、`bfe15e3`）；match-stage 補三條 MODIFIED（含「計時器顯示與時間到提示」以主 spec 原文最小修改，`6f497c5`）；`levelsHint` 英文第二句改為 `Your rating then adjusts automatically based on match results.`（`d707d4f`）；`visual-export.spec.ts` 改以 `data-section-nav` 定位（既有測試變動第 7 項，coordinator 授權）。
- 全瀏覽器 gate：首次 12 段全部 webServer 逾時（教訓 14，環境問題）；加預熱後重跑 11 段一次全綠，webkit 3／3 為既有 `tour.spec.ts:31` 計時偶發，整份重跑 57 passed、隔離 5／5。最終 HEAD `e414b03` 的 preview 矩陣 25 列＋本棒補充檢查全符合。

### L4 i18n-scoreboard（2026-12-05 完成）

- apply 由 opus leader 執行，A～E 五組皆 Stage 1 sonnet／Stage 2 opus APPROVED（C 組退回一次：兩隊 label 對調仍全綠，已補強；E 組 leader 送審前自攔：計分板頁沒有 `main` landmark，E2E 改掃 `body` 內 `header` 以外），Final APPROVED；無 BLOCKED。
- 合併 `3446e89`；archive 為 `openspec/changes/archive/2026-12-05-i18n-scoreboard/`（封存 `eb7990d`）；tasks 39／39。
- 測試：前端 166／1326 → 181／1358、後端與核心不變；E2E 949 → 957（i18n 26 → 32、recording 9 → 11）。
- **verify 四輪：0／0／3 → 0／1／2 → 0／0／2 → 0／0／1**，全部修正（第 4 輪只改 test-plan 兩列）。重點：`panel.scoreLabel`／`winRallyLabel` 改 `{team, select}`、不再拼已翻譯隊名（`6aa0714`），並補兩隊 label 對調與中文「對方」分支的 regression guard（皆實跑 mutation 看紅）。
- 全瀏覽器 gate 12 段一次全綠（verify 第 4 輪與 gate 並行，第 4 輪只改文件故不重跑）；最終 HEAD 的 preview 矩陣 24 網址＋本棒補充檢查全符合。

### L3 core-error-codes（2026-12-05 完成）

- apply 由 opus leader 執行，A～E 五組皆 Stage 1 sonnet／Stage 2 opus APPROVED（A、D 組各退回一次已修），Final APPROVED。
- 2.4 BLOCKED 一次：`round.test.ts:1791` 以鍵集合比對失敗結果，coordinator 核可第 2 項既有測試變動。
- 合併 `99ddad7`；archive 為 `openspec/changes/archive/2026-12-05-core-error-codes/`；tasks 全勾。
- 測試：前端 161／1313 → 166／1326、後端 28／238 → 29／240、核心 10／31 → 13／36；E2E 947 → 949（i18n 24 → 26）。
- **verify 兩輪：0／1／5 → 0／0／0**（全為文件與四則英文措辭）。
- 全瀏覽器 gate：WebKit 系 shard 3 首跑與重跑皆因既有測試 `tour.spec.ts:31` 計時問題失敗，乾淨狀態整份重跑 57 passed；判定與本棒無關（見後續候選）。
- 最終 HEAD 的 preview curl 矩陣 24 網址全符合（教訓 13 首次照做）。

### L2 i18n-site-shell（2026-12-05 完成）

- propose `b9a79d2`（與 L3 同波，各兩輪審查）；apply 由 opus leader 執行，A～E 五組加 F 組（OpenNext 修正）皆 Stage 1 sonnet／Stage 2 opus APPROVED，Final 退回一次（兩項必修已修）。
- apply 中途 BLOCKED 一次：L1 寫的 `LoginForm.locale.test.tsx` 以中文按鈕名稱查元素，翻譯後必紅；coordinator 核可第 16 項既有測試變動。
- **發現並修正 L1 迴歸**：OpenNext preview 下所有 SSG 頁 404（`dynamicParams = false` × 未設 incrementalCache）。
  修法：`open-next.config.ts` 設 `staticAssetsIncrementalCache`＋`enableCacheInterception`（唯讀、讀既有 `ASSETS` binding，部署設定不需變更）；preview curl 矩陣在最終 HEAD 全符合。
- 合併 `487d4fb`；archive 為 `openspec/changes/archive/2026-12-05-i18n-site-shell/`；tasks 全勾。
- 測試：前端 151／1294 → 161／1313；E2E 940 → 947（i18n 17 → 24）。
- **verify 兩輪：0／2／3 → 0／0／4**（全為文件）；全瀏覽器 gate 一次全綠。
- 定下的範式：非 React 模組回傳翻譯 key（`lib/sync/sync-status.ts`）、`tests/zh-text/<模組名>.ts` 提供既有測試的中文比對值、`i18n/page-metadata.ts` 與各頁 `generateMetadata`、server 端測試替身（`tests/i18n-mock.ts`，含 `onError` 缺參數即失敗）。

### L1 i18n-routing-foundation（2026-12-05 完成）

- propose `5a9554a`（opus 作者＋opus 審查兩輪）；apply 由 opus leader 執行，A～E 五組皆 Stage 1 sonnet／Stage 2 opus APPROVED，Final 退回一次（純文件）。
- 合併 `cecb1d8`、封存 `f918806`（archive 到 `openspec/changes/archive/2026-12-05-i18n-routing-foundation/`）；tasks 53/53。
- 測試：前端 138／1258 → 151／1294；後端、核心不變；E2E 922 → 940（i18n project 17 條、recording 9 條）。
- **verify 四輪：0／2／6 → 0／2／4 → 0／0／3 → 0／0／3**，全部修正或寫明不改理由；無未解 critical。
- 全瀏覽器 gate：首輪 i18n 1 失敗（新寫的「soft navigation 進 404」test 前提錯誤——Next 16.2.9 導向 global Not Found 一律整頁載入）、
  mobile-safari `tour.spec.ts:31` 1 失敗（隔離 5/5 通過，判偶發）；修正後重跑 i18n 17、chromium 173 全綠。
- 8.10 View Transition：以 CDP Animation domain 量測，**正式站（main）與本分支六個操作皆無 view transition 動畫**——方向性過場在 main 上本來就沒觸發（既有問題，見「後續候選」），L1 無退化。
- 主要設計結果：404 改用 `global-not-found`（SSR 帶正確 lang／title／h1）；`[locale]/layout.tsx` 設 `dynamicParams = false`；
  404 按鈕抽成 client 元件 `NotFoundActions`（server component 內 `Button asChild` 包 next-intl `Link` 會在 hydration 偶發 Slot 錯誤）；
  `ReloadOnPathnameChange` 處理從 404 離開時畫面停留的問題；每頁只傳該頁 namespace（`i18n/client-namespaces.ts`＋`pickMessages`）。
- 規則調整：2026-12-05 起 E2E 只在合併前跑一次（使用者指示）；L1 的 apply 階段仍照舊規則跑了部分 E2E。
- **合併後發現的迴歸（L2 apply 期間）**：verify 第 1 輪 S1 加的 `dynamicParams = false`（`06fd522`）使 OpenNext preview 下所有 SSG 頁回 404；
  coordinator 的獨立驗證與 gate 都沒在最終 HEAD 跑 preview 而漏掉。裁定：在 OpenNext 設定 incrementalCache（保留 `dynamicParams = false`），修正併入 L2（tasks §9）。

## 後續候選（不在本批範圍）

> **2026-12-06 起移至 root `followup-runbook-f1-f4.md`（2026-12-07 全部完成，已歸檔為 `docs/followup-runbook-f1-f4.md`）**：本節原列的待辦（可開 change 的 F1～F4、需使用者決定的 V1～V4、
> 不建議現在做的項目）已全數搬過去並自本節刪除；本檔他處寫「列入後續候選」者，現況一律以該 runbook 為準。
> 以下只保留本批內已處理完的歷史項。

- ~~L4 英文版面待目視~~ → S1 已目視（`MatchBindingNotice` 按鈕在視口內、略超內距；SRT 按鈕未截斷）。
- ~~指南 StarterSection 室內／室外球孔洞寫反（L7 發現）~~ → 移入 R1。
- ~~JOOLA 產地敘述前後矛盾（L7 verify 第 1 輪 S5）~~ → 移入 R1。
- ~~中文題庫既有規則簡化（L8 verify：serve-01、serve-02、score-01、score-04、「換邊發球」）~~ → 移入 R1。

## 非目標

- 不翻譯使用者自己輸入的資料（參賽者名稱等）。
- 不翻譯後端的內部錯誤與 log、程式碼註解、`openspec/`、`docs/` 與各 `CLAUDE.md`（維持繁體中文）。
- 不為英文版另設網域，也不做右到左語系支援。
