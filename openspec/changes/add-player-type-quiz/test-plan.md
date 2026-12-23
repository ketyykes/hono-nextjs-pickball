# Test Plan: add-player-type-quiz

> 只寫測什麼、預期結果與為何先寫。Test name 與 delta spec 的「驗收」逐字一致。
> **真紅燈**：寫入當下執行必定失敗；模組不存在時 vitest 顯示 1 個 failed suite、0 個 it，照實記錄。**regression guard**：加入即綠，照實標註，不偽造紅燈。
> **E2E 驗收**：實作期間不執行，只以 `--list` 確認載入，由合併前 gate 執行。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`；含 `[locale]`、`[slug]` 的路徑要加引號）。

測試資料與替身：
- 期望文案取自 `@/messages/zh-TW.json`、`@/messages/en.json`；標題、主要網址、代號寫死。英文用 `setTestLocale("en")`。
- `PlayerTypeQuiz.test.tsx` 與 `quiz/type/page.test.tsx` 以 `vi.mock("next/navigation", …)` 提供 `useRouter: () => ({ push })`；`PlayerTypeQuiz.test.tsx` 的題目為檔內產生的 8 題（`題目 1`～`題目 8`，選項 `1-a`、`1-b`、`1-c`…）。
- 頁面元件為 async server component：先 `await` 取得元素再 `render`。
- 系統分享：`Object.defineProperty(navigator, "share", { configurable: true, value: share })`，`afterEach` 以 `Reflect.deleteProperty` 刪除；happy-dom 沒有 `share`，不設定就是不支援。剪貼簿以 `vi.spyOn(navigator.clipboard, "writeText")` 監看，MUST 在 `userEvent.setup()` 之後建立，`afterEach` 執行 `vi.restoreAllMocks()`。

## player-type-quiz

### Requirement: 由作答結果算出球友類型

檔案：`nextjs-pickball/lib/quiz/player-type.test.ts`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 每題的三個選項涵蓋六型各一次，每一型主要與次要傾向各四次 | 題目權重平衡 | 題數 8、選項數 3；每題六個傾向排序後等於六型；各型計數皆為 4 | 真紅燈：守住平衡，日後改題會被擋下 | unit |
| 窮舉所有作答時六型都會出現且占比介於 12% 與 22% | 每一型都抽得到且占比不極端 | 6,561 種作答逐一計算 | 真紅燈 | unit |
| 主要傾向得兩分、次要傾向得一分，總分最高者為結果 | 總分最高者為結果 | 全 1 → `headChef`；全 2 → `dishwasher` | 真紅燈（golden path） | unit |
| 同分時由最後一題往前比，留下得分較高的型別 | 同分時由最後一題往前比 | 全 0 → `pizzaTosser`；`[1,0,0,1,0,0,0,0]` → `secretSauce` | 真紅燈（edge case） | unit |
| 網址代號與型別互相對應，未知代號回傳 null | 網址代號與型別對應 | 六個代號寫死；`no-such-type`、空字串、`toString` → `null` | 真紅燈：代號不可改名 | unit |
| 最佳搭檔兩兩互為搭檔，指南段落存在於兩語系目錄 | 最佳搭檔與指南段落 | `partner` 的 `partner` 等於自己；`guideAnchor` 在 `tocItems`、`tocItemsEn` | 真紅燈：錨點打錯 tsc 抓不到 | unit |

### Requirement: 球友類型測驗的作答流程

檔案：`nextjs-pickball/components/quiz/PlayerTypeQuiz.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 選擇後直接到下一題並更新題號與進度 | 選擇後到下一題 | 題號、題目、三個選項、`aria-valuenow` 與 `aria-valuemax`、「上一題」出現 | 真紅燈（golden path） | integration |
| 按上一題後可重新選擇，先前的選擇不計入結果 | 回上一題重新選擇 | 回到第 1 題且進度 0；最後 `push` 的網址為 `/quiz/type/head-chef` | 真紅燈 | integration |
| 選完最後一題後只導向一次對應的結果頁且不保存作答 | 選完導向結果頁 | `push` 恰 1 次，參數為網址與 `{ transitionTypes: ["nav-forward"] }`；狀態區文字；選項 `aria-disabled="true"` 且沒有 `opacity` class；沒有「上一題」；兩種 storage 的 `length` 為 0 | 真紅燈 | integration |
| 換題後立即再點不會選到下一題 | 連點兩下 | 第 7 題點完立即點第 8 題：仍在第 8 題、`push` 未呼叫、選項 `aria-disabled`；300ms 後點擊才導向 | 真紅燈：立即導向 | integration |
| 瀏覽器由快取還原已完成的測驗時從第一題重新開始 | 由快取還原 | `pageshow` 的 `persisted` 為 `false` 時不變，為 `true` 時回到第 1 題且可作答 | 真紅燈：停在第 8 題 | integration |
| 首次載入不移動焦點，換題後焦點移到題目標題 | 焦點 | `StrictMode` 渲染後 `document.activeElement` 不在容器內；選擇與「上一題」後為 level 2 標題 | 真紅燈 | integration |
| E2E：從測驗頁進入球友類型測驗，完成後看結果、分享並前往搭檔型別（`nextjs-pickball/tests/e2e/specs/player-type-quiz.spec.ts`） | E2E 完整流程 | 見下方「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 球友類型測驗頁與結果頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗頁以 main 包住標題、說明、趣味說明與第一題（`nextjs-pickball/app/[locale]/quiz/type/page.test.tsx`） | 測驗頁結構 | 兩語系各渲染一次；一個 `main`；標題、說明、趣味說明、第 1 題與三個選項；英文不命中 `CJK_PATTERN` | 真紅燈：模組不存在 | integration |
| 六型的結果頁顯示特徵、強項、可加強處、最佳搭檔與趣味說明（`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`） | 結果頁內容 | 6 型 × 2 語系；`h1`、`h2` 順序、各段文字；搭檔連結名稱與 `href`；指南連結 `href`；英文不命中 `CJK_PATTERN` | 真紅燈：模組不存在 | integration |
| 結果頁只預產六型，未知代號為找不到頁面（同檔） | 只有六型的代號有效 | `generateStaticParams()` 等於寫死的六個代號；`dynamicParams` 為 `false`；兩個呼叫 `rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404")` | 真紅燈 | unit |
| E2E：不存在的型別代號顯示 404 頁（`nextjs-pickball/tests/e2e/specs/player-type-quiz.spec.ts`） | E2E 未知代號為 404 | 狀態碼 404、404 頁標題可見。名稱含「404 頁」，gate 會排到最後單獨跑 | E2E 驗收 | e2e |
| 指令驗收（tasks 7.4） | 建置後為靜態頁 | 路由表兩個路由皆 ●，預產 2＋12 頁 | build 才能判定 | integration |
| E2E：英文球友類型測驗與六個結果頁皆為英文且手機寬度不溢出（`nextjs-pickball/tests/e2e/i18n/player-type-quiz.spec.ts`） | 英文版在手機寬度 | 見下方「E2E 內容」 | E2E 驗收 | e2e |

### Requirement: 球友類型頁開放搜尋並各有標題與描述

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗頁的標題、描述與主要網址依語系產生且開放索引（`nextjs-pickball/app/[locale]/quiz/type/page.test.tsx`） | 測驗頁的標題與描述 | 標題與主要網址寫死；沒有 `robots`、`openGraph` 鍵 | 真紅燈：模組不存在 | unit |
| 結果頁的標題、描述與主要網址依語系與型別產生且開放索引（`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`） | 結果頁的標題與描述 | 12 組：標題以名稱開頭且互不相同、描述以標語開頭、主要網址寫死；沒有 `robots`、`openGraph` 鍵；英文不命中 `CJK_PATTERN` | 真紅燈：模組不存在 | unit |
| 每個頁面檔都列為公開頁或不索引的頁面（`nextjs-pickball/app/[locale]/canonical.test.ts`） | 列入公開頁清單與網站地圖 | `[slug]` 展開後七個路由都在 `PUBLIC_PATHS` | 真紅燈：匯入的頁面不存在，整檔載入失敗 | unit |
| 網站地圖恰為兩語系的公開頁（`nextjs-pickball/app/sitemap.test.ts`） | 列入公開頁清單與網站地圖 | 期望網址加 14 筆，共 34 | 真紅燈：1 failed | unit |

### Requirement: 球友類型結果可分享

檔案：`nextjs-pickball/components/quiz/PlayerTypeActions.test.tsx`

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 支援系統分享時送出文字與結果頁網址 | 系統分享 | `share` 收到 `{ text, url }`；`writeText` 未呼叫；狀態區為空；進行中 `aria-disabled="true"`、沒有 `disabled` 與 `opacity` class、再按不重複呼叫，結束後恢復 | 真紅燈（golden path） | integration |
| 不支援系統分享時複製文字與網址並提示 | 不支援時複製 | `writeText` 收到「文字換行網址」；`role="status"` 為 `shareCopied` | 真紅燈 | integration |
| 取消分享時不提示，無法複製時提示改用網址列 | 取消與失敗 | `AbortError` → 狀態區為空、按鈕可按、未寫入剪貼簿；寫入失敗 → `shareFailed` | 真紅燈 | integration |
| 英文語系下按鈕與提示為英文且網址帶語系前綴 | 英文語系的分享 | 網址以 `/en/quiz/type/dishwasher` 結尾；`container.textContent` 不命中 `CJK_PATTERN` | 真紅燈 | integration |

## quiz

### Requirement: 測驗頁提供前往球友類型測驗的入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 測驗頁在每日挑戰連結之後提供前往球友類型測驗的連結（`nextjs-pickball/app/[locale]/quiz/type-entry.test.tsx`） | 測驗頁的球友類型測驗連結 | 兩語系各渲染一次；`main` 內 `href` 為 `/quiz/type` 的連結恰一個、名稱為該語系文案、以 `compareDocumentPosition` 確認在 `/quiz/daily` 連結之後 | 真紅燈：找不到連結 | unit |

## i18n

### Requirement: 英文版各路由不含中日韓字元

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文版 /en/quiz/type 的可見文字與可及名稱不含中日韓字元（`nextjs-pickball/tests/e2e/i18n/no-cjk.spec.ts`，`ROUTES` 加一筆） | 英文版每個路由不含中日韓字元 | 等待「Question 1 of 8」可見後掃描 | E2E 驗收 | e2e |
| 英文版 /en/quiz/type/slow-cooker 的可見文字與可及名稱不含中日韓字元（同檔，`ROUTES` 加一筆） | 英文版每個路由不含中日韓字元 | 等待 level 1 標題可見後掃描 | E2E 驗收 | e2e |
| 各頁 generateMetadata 不回傳 openGraph（`nextjs-pickball/app/[locale]/layout.metadata.test.ts`） | 主 spec 既有 Scenario，套用到新頁面 | `PAGE_GENERATORS` 加兩筆 | regression guard | unit |

### Requirement: client 元件只收到所需的 namespace

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 指令驗收（tasks 7.3） | 登記的範圍 | 登記表不變；傳入 `CLIENT_NAMESPACES.quiz` 的頁面恰為 `app/[locale]/quiz/` 下的四個 `page.tsx` | 沿用該情境既有的驗收方式 | integration |
| quiz 範圍恰為 quiz namespace（`nextjs-pickball/i18n/client-namespaces-quiz.test.ts`，不改） | quiz 範圍只含 quiz namespace | 不改即綠 | regression guard | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

翻譯檔的 key 一致、深度、ICU 參數、英文不含中日韓字元與 emoji，由既有的 `messages/messages.test.ts` 等守門測試涵蓋，不另加測試。

### E2E 內容

共同寫法：console 監看比照 `tests/e2e/i18n/quiz.spec.ts`，並先以 `isBrowserNoise` 過濾；不用 `waitForTimeout`；每次點選前先等該題題號可見；選項以 `h2 + div button` 定位。第一題在伺服器端就渲染，hydration 前的點擊會遺失：由 `/quiz` 進入者先等該頁測驗題號（只在瀏覽器端渲染）可見再點連結；直接開啟 `/en/quiz/type` 者比照 `no-cjk.spec.ts` 攔截 `/api/session`，等登入連結出現後再作答。

`specs/player-type-quiz.spec.ts`（文案取自 `zh-TW.json`）：

1. 主流程：`addInitScript` 把 `navigator.share` 設為 `undefined`，`navigator.clipboard` 換成把內容存到 `window` 變數的替身。開啟 `/quiz`，點 `quiz.type.entryLink`；第 1 題選第一個選項後按「上一題」，再把 8 題都選第一個選項。
2. 網址為 `/quiz/type/pizza-tosser`，`h1` 為「甩餅師傅型」；按「分享給球友」→ 狀態區為 `shareCopied`，內容等於 `typeQuiz.shareText` 代入名稱與標語後換行加 `<origin>/quiz/type/pizza-tosser`。
3. 點最佳搭檔 → 網址為 `/quiz/type/dishwasher`、`h1` 為「洗碗機型」；按「我也要測」→ `/quiz/type` 且題號為第 1 題。hydration、console、page error 皆為 0。
4. 404：開啟 `/quiz/type/no-such-type` → 狀態碼 404，404 頁標題可見（不監看 console，瀏覽器會記錄 404 本身）。

`i18n/player-type-quiz.spec.ts`（375 × 667，`test.slow()`）：分享與剪貼簿替身同上。開啟 `/en/quiz/type`，8 題都選第三個選項，每題檢查移除 `header` 後的 `body` 文字不命中 `CJK_PATTERN` 且 `scrollWidth <= clientWidth`；結果頁為 `/en/quiz/type/dishwasher`，分享內容含該網址；再逐一開啟六個英文結果頁做同樣檢查。錯誤皆為 0。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以 delta 驗收的中文名稱為準）
