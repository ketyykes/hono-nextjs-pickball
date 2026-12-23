# Test Plan: add-error-pages-and-landmarks

> 路徑皆在 `nextjs-pickball/` 下。共 18 個新 it，全部是真紅燈；新增 E2E 2 檔、5 個 test，只在 `i18n` project（Desktop Chrome）執行。
> E2E 不走紅燈流程，合併前 gate 才執行。中英文期望值一律讀自 `messages/*.json`；spec 已列出字面值的中文標題另以字面值斷言一次。

## site-error-pages

### Requirement: 頁面內容出錯時的錯誤頁

檔案：`app/[locale]/error.test.tsx`（新）。直接渲染預設匯出，傳入 `error: new Error("secret detail")` 與 `unstable_retry: vi.fn()`（`error` 以展開物件傳入，元件型別沒有宣告它）。`next/navigation` 不需 mock。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 錯誤頁以中文顯示說明、重試與回首頁，不顯示錯誤內容 | 中文錯誤頁 | `main` 內 `h1` 恰 1 個、文字為「這個頁面出了點問題」；說明、按鈕、連結文字正確；`href` 為 `/`；內文不含 `secret detail` | golden path | unit |
| 按重試會重新取得並繪製這一頁 | 按重試 | 點擊「重試」→ mock 恰 1 次 | 接線 | unit |
| 英文語系的錯誤頁為英文，回首頁連結帶 /en | 英文錯誤頁 | 四段文字等於 `en.errorPage`；全文不符合 `CJK_PATTERN`；`href` 為 `/en` | 雙語 | unit |
| 頁面內容出錯時顯示該語系的錯誤頁，按重試後恢復 | 瀏覽器中出錯後重試恢復 | 見 design D9；兩個語系各一輪 | 真的由框架接手 | e2e |

### Requirement: 文件外殼出錯時的全站錯誤頁

檔案：`app/global-error.test.tsx`（新）。`vi.mock("./globals.css", () => ({}))`、`vi.mock("./fonts", () => ({}))`。元件沒有 hook，直接呼叫取得 `<html>` 元素；只渲染 `<body>` 的子元素，避免把 `<html>` 放進測試容器：

```tsx
type HtmlElement = ReactElement<{ lang: string; children: ReactElement<{ children: ReactNode }> }>;

function renderGlobalError(retry: () => void = vi.fn()) {
	const html = GlobalError({ unstable_retry: retry }) as HtmlElement;
	const view = render(<>{Children.toArray(html.props.children.props.children)}</>);
	return { lang: html.props.lang, ...view };
}
```

React 會把 `<title>` 移到 `document.head`，以 `document.title` 讀取。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 全站錯誤頁是完整文件且中英文並列 | 中英文並列的完整文件 | 根元素 `type` 為 `html`、`lang` 為 `zh-Hant`；`document.title` 如 spec；`main > section` 的 `lang` 為 `["zh-Hant", "en"]`；`h1`、`h2` 各 1 個且文字正確 | golden path | unit |
| 兩個語系都有可用的重試與首頁連結 | 兩個語系都能重試與回首頁 | 依序點「重試」「Try again」→ mock 2 次；連結 `href` 為 `["/", "/en"]` | 接線 | unit |
| 全站錯誤頁的文案與翻譯檔相同，且不匯入整份翻譯檔 | 文案與翻譯檔一致 | JSON 深度相等於 `{ "zh-TW": zh.errorPage, en: en.errorPage }`；`readFileSync` 讀 `app/global-error.tsx` 不含 `@/messages/` | 兩份文案不會各走各的 | unit |
| 導覽列出錯時顯示中英文並列的全站錯誤頁，按重試後恢復 | 瀏覽器中外殼出錯後重試恢復 | 見 design D9；開 `/en/quiz`；出錯時 `header` 0 個，恢復後 `header` 與 `main h1` 可見、網址不變 | 真的由框架接手 | e2e |

## site-page-structure

### Requirement: 每個公開頁恰有一個 main 與一個 h1

檔案：`app/[locale]/page-structure.test.tsx`（新）。以 `await Page({ params: Promise.resolve({ locale }) })` 渲染（計分板另傳 `searchParams: Promise.resolve({})`）。mock：`next/navigation` 提供 `useRouter`（`push: vi.fn()`）與 `usePathname`；`Scoreboard`、`LiveBoardClient` 換成 `<div data-testid="page-body" />`，`LoginForm` 換成 `() => null`。「僅供報讀器」以 `h1` 的 class 含 `sr-only` 判定。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 首頁的內容放在 main 內且只有一個 h1 | 首頁 | `main`、`h1` 各 1；`main` 含 `h1` 與 `footer` | 現行為 `div` | unit |
| 計分板頁有 main 與僅供報讀器的 h1 | 計分板 | `main` 1 個且含 `page-body`；`h1` 為「計分板」、`sr-only` | 兩者都缺 | unit |
| 登入頁有僅供報讀器的 h1 | 登入頁 | `main h1` 為「登入」、`sr-only` | 表單未顯示時也要有 | unit |
| 互動體驗頁有僅供報讀器的 h1 | 互動體驗 | `main h1` 為「匹克球互動體驗」、`sr-only`，下一個元素的 `data-stage-id` 為 `court-size` | 順序正確 | unit |
| 即時看板頁的內容放在 main 內 | 即時看板 | `main` 1 個且含 `page-body` | 現行為 `div` | unit |
| 英文語系的計分板、登入與互動體驗頁標題為英文 | 英文語系 | 三頁 `h1` 為 spec 所列 | 雙語 | unit |
| 每個公開頁恰有一個 main 與一個 h1 | 瀏覽器中的所有公開頁 | 逐頁 `toHaveCount(1)`；`main h1` 的 `textContent` 去空白後長度 > 0 | 一次守住全部頁面 | e2e |

E2E 檔：`tests/e2e/i18n/page-structure.spec.ts`（新）。網址清單依開工時 `i18n/seo.ts` 的 `PUBLIC_PATHS` 手寫（不匯入，該模組會載入 next-intl 導覽），加上 `/login`、`/live`；含動態結果頁時取其中一個即可。這個 test 要開二十多頁，開發伺服器首次編譯較慢，設 `test.setTimeout(240_000)`（同 `metadata.spec.ts`）。

### Requirement: 跳到主要內容

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 按下後焦點移到 main，網址不變 | 焦點移到主要內容且網址不變 | 先 `window.location.hash = "#share-token"`；渲染連結與 `<main>`，點擊後 `document.activeElement` 為 `main`、hash 仍為 `#share-token`、`scrollIntoView` 以 `{ block: "start" }` 呼叫 1 次（在 `HTMLElement.prototype` 上 spy，測試後還原） | 守住 `/live` 的分享碼 | unit |
| 英文語系的連結文字為英文 | 英文語系的連結 | 文字為「Skip to main content」 | 雙語 | unit |
| 文件外殼把跳到主要內容放在導覽列之前，並提供錨點 | 位於導覽列之前 | `body > provider` 的子元素 `type`：`SkipToContentLink` 的索引為 0、`SiteNavbar` 為 1；`id` 為 `main-content` 的元素在 `ViewTransition` 之前 | 順序錯了就沒有作用 | unit |
| 第一次按 Tab 出現跳到主要內容，按下後焦點在 main 且不被導覽列蓋住 | 瀏覽器中以鍵盤使用 | `/quiz`、`/en/scoreboard`、`/tour`：Tab 後連結 `toBeInViewport({ ratio: 1 })`，中心點的最上層元素是連結；Enter 後 `main` 為焦點、`page.url()` 不變；`/quiz` 的 `h1` 上緣 ≥ `header` 下緣 | 真實鍵盤路徑 | e2e |

前兩列在 `components/layout/SkipToContentLink.test.tsx`（新），第三列在 `app/site-document.test.tsx`，第四列在 `tests/e2e/i18n/page-structure.spec.ts`。

## site-navbar

### Requirement: 標誌連結的名稱與點擊範圍

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 標誌連結以品牌名稱作為無障礙名稱（`SiteNavbar.test.tsx`） | 中文語系的名稱 | 不在 `nav` 內的標誌連結 `aria-label` 為「匹克球指南」、`href` 為 `/`；其 `svg` 的 `aria-hidden` 為 `true` | happy-dom 不計算 Tailwind 樣式，名稱以屬性判定 | unit |
| 英文語系的標誌連結以英文品牌名稱作為無障礙名稱（`SiteNavbar.en.test.tsx`） | 英文語系的名稱 | `aria-label` 為「Pickleball Guide」 | 雙語 | unit |
| 窄螢幕的標誌連結有品牌名稱且點擊範圍放大 | 窄螢幕的點擊範圍 | 375×667，兩個語系；以 `document.elementFromPoint` 取 spec 所列五點，`closest("a")` 比對；`getByRole("link", { name: 品牌, exact: true })` 可見 | 真實命中測試 | e2e |

## i18n

### Requirement: client 元件只收到所需的 namespace

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| shell 範圍恰為 navbar、account、localFallback 與 errorPage，其他範圍不含 errorPage（`i18n/client-namespaces-shell.test.ts`，新） | 文件外殼範圍含錯誤頁的翻譯 | `shell` `toEqual` 四項；其餘範圍逐一不含 `errorPage` | 漏登記時只有瀏覽器看得到 | unit |

「登記的範圍」以閱讀對照（tasks 6.3）；其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

## tour-experience

### Requirement: 互動體驗的英文語系呈現

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文互動體驗頁的文字與無障礙名稱與變更前逐字相同（既有，只更新快照） | 中文互動體驗逐字不變 | 差異只有多出的「匹克球互動體驗」；`emphasis`、`ariaLabels` 不變 | regression guard：GREEN 後轉紅屬預期，核對後以 `-u` 更新 | unit |

其餘 Scenario 文字不變，由 delta 所列的既有測試覆蓋。

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（依本 repo 慣例以繁體中文描述行為）
