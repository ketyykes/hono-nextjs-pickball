## MODIFIED Requirements

### Requirement: navbar 帳號入口於各寬度可見且預留固定寬度

`SiteNavbar` SHALL 在 `<nav>` 之後渲染 `nextjs-pickball/components/layout/AccountEntry.tsx`。`AccountEntry` 在**任何狀態**下都 MUST 渲染恰好一個根元素，
且該元素的水平尺寸在各狀態之間 MUST 相同——`/api/session` 回應前後、登入前後，五個導航連結的位置 SHALL NOT 改變。依 `useSession` 呈現四種狀態：

- `status === "loading"` 或 `authEnabled === false`：一個**隱形佔位元素**（`<span>`），class MUST 為登入連結的 class 再加上 `invisible`，
  MUST 帶 `aria-hidden="true"`，內含一個與圖示同尺寸（`size-4`）的空元素；SHALL NOT 含任何連結、按鈕或可聚焦元素。
  `data-account-entry` 屬性分別為 `loading` 與 `disabled`（供 E2E 判斷 session 已回應）。
- 啟用且未登入：一個指向 `/login` 的連結（在對戰分配區段的頁面另帶 `from` 參數，見 `auth`「登入後回到原本的對戰分配頁」），內容為 `lucide-react` 的 `LogIn` 圖示，可及名稱為「登入」，`transitionTypes={["nav-forward"]}`。
- 已登入：一個按鈕，內容為 `lucide-react` 的 `LogOut` 圖示，可及名稱為「登出」，`title` 為「已登入：<name>」。
  點擊後呼叫 `signOut()`，再呼叫 store 的 `refresh()`（`signOut` 失敗時亦同）；停留在目前頁面。

三種元素 MUST 共用同一組版面 class：`inline-flex`、`shrink-0`、`items-center` 與 `NAV_ITEM_BASE`（含 `whitespace-nowrap` 與內距階梯，見「窄螢幕導航呈現」）。
帳號入口在**所有視口寬度**皆 MUST 顯示（佔位狀態為佔位但不可見），SHALL NOT 套用任何斷點隱藏（`hidden`、`sm:inline-flex` 等）。
圖示 MUST 為 `aria-hidden`，可及名稱由 `aria-label` 提供（`emoji-free-ui`：通用記號用 `lucide-react`）。

帳號入口 SHALL NOT 列入 `NAV_LINKS`，`/login` 亦 SHALL NOT 列入（`NAV_LINKS` 僅含公開內容路由的既有約束不變）。
專注模式（`html.sb-focus`）下入口隨 header 一起隱藏，不需額外處理。

> **為什麼未啟用時也佔寬度**：auth 是否啟用只有 `/api/session` 回應後才知道。若只在 `loading` 佔位、`disabled` 時移除，
> 正式站（auth 停用）每次整頁載入都會在回應後**向右**位移——等於把目前只在開發環境出現的位移搬到正式站。
> 代價是正式站 navbar 右側多一格看不見的寬度（`>= sm` 時五個連結整體左移 64px）；G1 上線後該格即由登入入口填滿。
>
> **為什麼取代舊版 `< sm` 隱藏**：舊版（2026-10-21 裁決）因 320／375px 擠不下而在 `< sm` 隱藏入口，手機只能自行輸入 `/login`。
> 本版改由「窄螢幕導航呈現」縮小 `< sm` 的連結內距與容器間距讓出空間，入口在所有寬度顯示。

#### Scenario: 帳號入口：載入中或未啟用時渲染隱形佔位元素

- **GIVEN** `useSession` 分別回傳 `{ status: "loading" }` 與 `{ status: "ready", authEnabled: false, user: null }`
- **WHEN** 渲染 `AccountEntry`
- **THEN** 兩種情況的 container 皆恰有一個子元素，其 `aria-hidden` 為 `"true"`、class 含 `invisible`、`data-account-entry` 分別為 `loading` 與 `disabled`
- **THEN** 不存在任何 link 或 button role，且該元素內含一個 class 含 `size-4` 的子元素
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「載入中或未啟用時渲染隱形佔位元素且不含互動元素」

#### Scenario: 帳號入口：佔位元素與登入入口共用同一組版面 class

- **GIVEN** 以相同的 `solid` 分別渲染 loading、啟用且未登入、已登入三種狀態
- **WHEN** 比較三者根元素的 class token 集合
- **THEN** 佔位元素的 token 集合等於登入連結的 token 集合再加上 `invisible`；登出按鈕的 token 集合等於登入連結的 token 集合
- **THEN** 三者的 token 集合皆包含 `NAV_ITEM_BASE` 的每一個 token（內距只有 `NAV_ITEM_BASE` 一個來源）
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「佔位元素、登入連結與登出按鈕共用同一組版面 class」

#### Scenario: 帳號入口：登入連結與登出按鈕於所有寬度顯示

- **GIVEN** `useSession` 分別回傳啟用且未登入、已登入
- **WHEN** 渲染 `AccountEntry`
- **THEN** 登入連結與登出按鈕的 class token 皆含 `inline-flex`，且不含 `hidden`、`sm:inline-flex`
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「登入連結與登出按鈕不在任何斷點隱藏」

#### Scenario: 未登入時顯示登入連結

- **GIVEN** `useSession` 回傳啟用且 `user` 為 null
- **WHEN** 渲染 `AccountEntry`
- **THEN** 存在名稱為「登入」的連結，`href === "/login"`，class 含 `whitespace-nowrap`，內含一個 `aria-hidden="true"` 的 `svg`
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「啟用且未登入時顯示指向 /login 的登入連結」

#### Scenario: 對戰分配頁的登入連結帶上來源頁

- **GIVEN** `useSession` 回傳啟用且未登入，目前頁面為 `/matchmaker/players`
- **WHEN** 渲染 `AccountEntry`
- **THEN** 登入連結為 `/login?from=/matchmaker/players`；目前頁面為 `/quiz` 時為 `/login`
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.return.test.tsx`，it 名稱「只有對戰分配頁的登入連結帶上來源頁」

#### Scenario: 已登入時顯示登出按鈕

- **GIVEN** `useSession` 回傳已登入、`name` 為「測試員」
- **WHEN** 渲染 `AccountEntry`
- **THEN** 存在名稱為「登出」的按鈕，`title` 為「已登入：測試員」，class 含 `whitespace-nowrap`；不存在「登入」連結
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「已登入時顯示登出按鈕且 title 含使用者名稱」

#### Scenario: 點擊登出後重新取得 session

- **GIVEN** 已登入，`signOut` 回傳 `true`
- **WHEN** 點擊「登出」
- **THEN** `signOut` 被呼叫一次，之後 store 的 `refresh` 被呼叫一次
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.test.tsx`，it 名稱「點擊登出後呼叫 signOut 並重新取得 session」

#### Scenario: 未登入時 navbar 顯示登入入口並可前往登入頁

- **GIVEN** 前後端 dev server 皆已啟動、`.dev.vars` 齊備，瀏覽器為訪客，viewport 寬度 >= 640px
- **WHEN** 開啟 `/` 並點擊 navbar 的「登入」
- **THEN** 導向 `/login` 並顯示「電子郵件」欄位
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「未登入時 navbar 顯示登入入口並可前往登入頁」

#### Scenario: 帳號入口：session 回應前後導航連結位置不變

- **GIVEN** 以 `page.route` 攔住 `/api/session`，使頁面停在 loading；瀏覽器為各 E2E project 的預設視口
- **WHEN** 等 `document.fonts.ready` 後量測五個導航連結與帳號入口根元素（header 內層容器中緊接在 `<nav>` 之後的元素，即帳號入口；其後的語系切換鈕不在此列）的 bounding box，再依序以 `{ authEnabled: true, user: null }`、
  `{ authEnabled: true, user: { id, email, name } }`、`{ authEnabled: false, user: null }` 三種回應之一放行，等到對應狀態出現（「登入」連結、「登出」按鈕、`data-account-entry="disabled"`）並再等 `document.fonts.ready` 後再量一次
- **THEN** 三種回應下，五個導航連結與帳號入口根元素的 `x` 與 `width` 前後差皆 ≤ 0.5px
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts`，test 名稱「帳號入口載入前後導航連結位置不變」

#### Scenario: 帳號入口：各寬度下入口與五個導航連結皆完整落在視口內

- **GIVEN** 以 `page.route` 回應 `/api/session` 為啟用且未登入，及已登入兩種狀態
- **WHEN** viewport 寬度分別為 320、375、390、640、1280px
- **THEN** 帳號入口（「登入」連結或「登出」按鈕）與「首頁」「完整體驗」「計分板」「測驗」「對戰分配」五個連結皆以 `toBeInViewport({ ratio: 1 })` 完整落在視口內
- **THEN** 五個連結的高度不高於 1280px 下的高度＋4px（不換行）；帳號入口右緣不小於「對戰分配」右緣（位於 `<nav>` 之後）
- **THEN** header 內層容器 `scrollWidth <= clientWidth`，且 `document.documentElement.scrollWidth <= window.innerWidth`（頁面無水平溢出）
- ⚠️ 兩條 `scrollWidth` 斷言為輔助：header 是 `fixed` 的 flex 容器，溢出通常撐不大 document；主要把關是 `toBeInViewport({ ratio: 1 })`
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts`，test 名稱「各寬度下帳號入口與五個導航連結皆完整落在視口內且不溢出」

#### Scenario: 帳號入口：窄螢幕下可由 navbar 前往登入頁

- **GIVEN** 前後端 dev server 皆已啟動、`.dev.vars` 齊備，瀏覽器為訪客，viewport 寬度 390px
- **WHEN** 開啟 `/` 並點擊 header 內的「登入」
- **THEN** 導向 `/login` 並顯示「電子郵件」欄位
- **驗收**：`nextjs-pickball/tests/e2e/specs/auth-session.spec.ts`，test 名稱「窄螢幕下 navbar 登入入口可前往登入頁」
