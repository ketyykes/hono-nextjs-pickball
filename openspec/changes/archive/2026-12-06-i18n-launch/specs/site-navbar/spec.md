# Specification: site-navbar

## ADDED Requirements

### Requirement: navbar 語系切換鈕

`SiteNavbar` SHALL 在帳號入口之後渲染 `nextjs-pickball/components/layout/LocaleSwitcher.tsx`：header 內層容器的最後一個子元素，位於 `<nav>` 之外、不列入 `NAV_LINKS`，所有寬度皆顯示。切換鈕為指向另一語系同一路徑的原生 `<a>`，帶 `data-locale-switcher`、`hrefLang`（目標語系代碼）、`lang`（目標語系的 html lang），SHALL NOT 帶 `aria-current`。內容為 `aria-hidden` 的 `lucide-react` `Languages` 圖示加語言名稱（以目標語言自身書寫，來源 `i18n/locale-names.ts`），名稱 `< lg` 為 `sr-only`、`>= lg` 可見。class MUST 含 `inline-flex`、`shrink-0`、`items-center`、`NAV_ITEM_BASE` 與 `navItemTone(solid)`。

#### Scenario: 中文語系的切換鈕

- **GIVEN** 測試語系為 `zh-TW`，pathname 為 `/quiz`
- **WHEN** 渲染 `LocaleSwitcher`
- **THEN** 存在可及名稱為「English」的連結，`href` 為 `/en/quiz`、`hrefLang` 為 `en`、`lang` 為 `en`、`data-locale-switcher` 存在、沒有 `aria-current`；內含一個 `aria-hidden="true"` 的 `svg`；名稱元素的 class 含 `sr-only` 與 `lg:not-sr-only`
- **驗收**：`nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，it 名稱「中文語系的切換鈕指向英文版同一路徑且以英文書寫語言名稱」

#### Scenario: 英文語系的切換鈕

- **GIVEN** 測試語系為 `en`，pathname 為 `/quiz`
- **WHEN** 渲染 `LocaleSwitcher`
- **THEN** 存在可及名稱為「繁體中文」的連結，`href` 為 `/quiz`、`hrefLang` 為 `zh-TW`、`lang` 為 `zh-Hant`
- **驗收**：`nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，it 名稱「英文語系的切換鈕指向中文版同一路徑且以繁體中文書寫語言名稱」

#### Scenario: 操作時依目前網址更新目標網址

- **GIVEN** 測試語系為 `zh-TW`，pathname 為 `/scoreboard`，`window.location` 為 `/scoreboard?match=m1#top`
- **WHEN** 渲染後尚未操作；再對切換鈕觸發 `pointerdown`；另以 `focus` 與 `keydown` 各重做一次
- **THEN** 操作前 `href` 為 `/en/scoreboard`；三種操作後 `href` 皆為 `/en/scoreboard?match=m1#top`
- **驗收**：`nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，it 名稱「操作切換鈕時以目前網址的查詢字串與錨點更新目標網址」

#### Scenario: 點擊交給瀏覽器整頁導覽

- **WHEN** 對切換鈕觸發一般左鍵點擊
- **THEN** 點擊事件未被 `preventDefault`（`fireEvent.click` 回傳 `true`），且未呼叫任何 router 方法
- **驗收**：`nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，it 名稱「切換鈕是原生連結且不攔截點擊」

#### Scenario: 切換鈕共用導航項目的版面

- **WHEN** 以 `solid` 為 `true` 與 `false` 各渲染一次
- **THEN** 根元素的 class token 含 `inline-flex`、`shrink-0`、`items-center`、`whitespace-nowrap`、`NAV_ITEM_BASE` 的每一個 token 與 `navItemTone(solid)` 的每一個 token
- **驗收**：`nextjs-pickball/components/layout/LocaleSwitcher.test.tsx`，it 名稱「切換鈕共用導航項目的版面 class 且不帶 aria-current」

#### Scenario: 切換鈕位於帳號入口之後

- **WHEN** 渲染 `SiteNavbar`
- **THEN** header 內層容器的最後一個子元素為 `[data-locale-switcher]`，其前一個兄弟元素為帳號入口根元素，`<nav>` 內不含切換鈕，`<nav>` 內的連結仍為 5 個
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.locale-switcher.test.tsx`，it 名稱「語系切換鈕位於帳號入口之後且在導航連結區塊之外」

#### Scenario: 中文頁各寬度皆放得下切換鈕

- **GIVEN** 前後端 dev server 皆已啟動，`/api/session` 回啟用且未登入
- **WHEN** 視口寬度依序為 320、375、390、640、700、768、1024、1280px 開啟 `/`
- **THEN** 五個導航連結、帳號入口與切換鈕皆以 `toBeInViewport({ ratio: 1 })` 完整落在視口內；切換鈕右緣不超出容器內容框；連結高度不高於 1280px 下的高度＋4px；header 內層容器 `scrollWidth <= clientWidth`
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-locale-switcher.spec.ts`，test 名稱「語系切換鈕在各寬度完整落在視口內且導航列不溢出」（五個瀏覽器 project；E2E 驗收，合併前 gate）

#### Scenario: 英文頁各寬度皆放得下切換鈕

- **GIVEN** 同上
- **WHEN** 視口寬度依序為 320、375、390、640、700、768、1024、1280px 開啟 `/en`
- **THEN** 同上一個 Scenario 的四項斷言皆成立（640～719px 的既有溢出一併消除）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/locale-switcher.spec.ts`，test 名稱「英文 navbar 含語系切換鈕在各寬度皆單行且完整落在視口內」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 窄螢幕導航呈現

SiteNavbar SHALL 在所有斷點維持 5 個導航連結、帳號入口與語系切換鈕全部可見且單行，SHALL NOT 收合為漢堡選單或橫向捲動。空間依斷點讓出：`< sm` 容器 `gap-1 px-4`、`<nav>` 連結間距 `gap-0`、連結內距 `px-1`；`< 375px`（以 `max-[375px]:` 表達，SHALL NOT 以 JS 量測）logo 整個隱藏、容器 `px-3`、連結內距 `px-0.5`；`>= sm` 容器 `gap-6 px-6`、`<nav>` 間距 `gap-1`、連結內距 `px-3`。logo 文字中文自 `md`、英文自 `lg` 起顯示，以下只留 `LogoMark`。內距 MUST 只由 `navItemStyles.ts` 的 `NAV_ITEM_BASE` 表達。logo、連結、帳號入口與切換鈕 MUST 套用 `whitespace-nowrap`。歷次實測與取捨見 change `navbar-narrow-viewport-fit` 與 `i18n-launch` 的 design。

#### Scenario: 窄螢幕下 logo 與導航連結皆不換行

- **GIVEN** viewport 寬度為 390px（iPhone 12）
- **WHEN** 開啟任一路由
- **THEN** logo 與導航連結的高度不高於寬螢幕（1280px）下的高度（容許 4px 字型度量誤差）
- **實測基準**：修正前 logo 高度 20px → **40px**、連結高度 36px → **56px**（皆換行）；修正後兩者在窄寬螢幕一致
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「窄螢幕下 logo 與導航連結皆不換行」

#### Scenario: 窄螢幕下四個連結全部可見

- **GIVEN** viewport 寬度為 390px
- **WHEN** 開啟任一路由
- **THEN** 「首頁」「完整體驗」「計分板」「測驗」四個連結皆為 visible
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「窄螢幕下四個導航連結全部可見」

#### Scenario: 窄螢幕下對戰分配連結亦可見

- **GIVEN** viewport 寬度為 390px
- **WHEN** 開啟任一路由
- **THEN** 第 5 條連結「對戰分配」亦為 visible，且與其餘四條同列不換行
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「窄螢幕下對戰分配連結亦全部可見」

#### Scenario: logo 文字依斷點收合

- **WHEN** viewport 寬度 ≥ 768px（`md`）
- **THEN** logo 顯示 `LogoMark` 符號與「匹克球指南」
- **WHEN** viewport 寬度 < 768px
- **THEN** logo 只顯示 `LogoMark` 符號，「匹克球指南」文字為 hidden
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「寬螢幕顯示 logo 文字，窄螢幕收合只留圖示」（量測 1280px 與 390px）；斷點 class 由 `nextjs-pickball/components/layout/SiteNavbar.locale-switcher.test.tsx`，it 名稱「logo 文字在中文語系自 md、英文語系自 lg 起顯示」

#### Scenario: 窄螢幕下不橫向溢出

- **GIVEN** viewport 寬度為 390px
- **WHEN** 量測 header 內層容器
- **THEN** `scrollWidth <= clientWidth`
- ⚠️ **此條為輔助斷言，不可單獨作為驗收**：header 是 flex 容器，子元素會被壓縮到剛好填滿寬度，
  因此該等式在修正前後皆恆成立，驗不出換行問題
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「窄螢幕下導航列內容不橫向溢出」

#### Scenario: 320px 下五個導航連結完整落在視口內

- **GIVEN** viewport 寬度為 320px
- **WHEN** 開啟任一路由
- **THEN** 「首頁」「完整體驗」「計分板」「測驗」「對戰分配」五個連結皆**完整**落在視口內（不只是 visible，左右邊緣皆不被切出視口）
- **THEN** 五個連結的高度不高於寬螢幕（1280px）下的高度（容許 4px 字型度量誤差），即不換行
- ⚠️ 斷言 MUST 使用 Playwright 的 `toBeInViewport({ ratio: 1 })`：`toBeVisible()` 不檢查元素是否被切出視口，修正前「對戰分配」右緣在 346px 時它依然通過——這正是本缺陷未被既有 390px 測試抓到的原因
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「320px 下五個導航連結完整落在視口內」

#### Scenario: 小於 375px 時隱藏 logo、375px 起恢復

- **GIVEN** viewport 寬度為 320px
- **WHEN** 開啟任一路由
- **THEN** header 內的 logo 連結為 hidden
- **WHEN** viewport 寬度改為 375px
- **THEN** logo 連結恢復為 visible（只顯示 `LogoMark` 符號，「匹克球指南」文字仍依 `md` 斷點 hidden）
- **驗收**：`nextjs-pickball/tests/e2e/specs/navbar-rwd.spec.ts`，test 名稱「小於 375px 時隱藏 logo、375px 起恢復」

#### Scenario: 窄螢幕導航呈現：連結內距與容器間距依斷點遞減

- **WHEN** 渲染 `SiteNavbar`
- **THEN** 五個導航連結的 class 皆含 `px-1`、`max-[375px]:px-0.5`、`sm:px-3`，且不含 `px-1.5`、`px-2`、`max-[375px]:px-1`
- **THEN** header 內層容器的 class 含 `gap-1` 與 `sm:gap-6`，且不含 `gap-3`
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.test.tsx`，it 名稱「窄螢幕下導航連結內距與容器間距依斷點遞減」

#### Scenario: 窄螢幕下導航連結之間不留間距

- **WHEN** 渲染 `SiteNavbar`
- **THEN** `<nav>` 的 class 含 `gap-0` 與 `sm:gap-1`，且不含 `gap-0.5`
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.locale-switcher.test.tsx`，it 名稱「窄螢幕下導航連結之間不留間距」

### Requirement: 英文語系的 navbar 與帳號入口

英文語系下，`SiteNavbar` 的 logo 文字 MUST 為「Pickleball Guide」，五個連結依序為「Home」「Tour」「Scoreboard」「Quiz」「Matchmaker」（href 帶 `/en` 前綴）；`AccountEntry` 的登入連結可及名稱為「Sign in」，登出按鈕為「Sign out」、`title` 為「Signed in as <name>」。文案 MUST 取自翻譯檔 `navbar`、`account` namespace，`NAV_LINKS` 只保存 `href` 與翻譯 key。英文連結在 `sm` 以下 MUST 加上 `max-sm:text-xs` 與 `max-sm:tracking-tight`；logo 文字自 `lg` 起才顯示。中文的文案、順序、active 判定與佔位寬度規則 SHALL NOT 改變。header 內的可見文字與可及名稱 SHALL NOT 含中日韓字元，唯一例外是語系切換鈕（`[data-locale-switcher]`）上的「繁體中文」。

#### Scenario: 英文語系的 navbar 文案

- **GIVEN** 測試語系設為 `en`，pathname 為 `/`
- **WHEN** 渲染 `SiteNavbar`
- **THEN** 存在名稱依序為「Home」「Tour」「Scoreboard」「Quiz」「Matchmaker」的五個導航連結，logo 文字為「Pickleball Guide」；五個連結的 class 皆含 `max-sm:text-xs` 與 `max-sm:tracking-tight`；header 除 `[data-locale-switcher]` 以外的 `textContent` 不含中日韓字元
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.en.test.tsx`，it 名稱「英文語系的 navbar 顯示英文品牌與五個英文連結」

#### Scenario: 中文語系的連結不加英文專用的字級

- **GIVEN** 測試語系為預設的 `zh-TW`
- **WHEN** 渲染 `SiteNavbar`
- **THEN** 五個導航連結的 class 皆不含 `max-sm:text-xs` 與 `max-sm:tracking-tight`
- **驗收**：`nextjs-pickball/components/layout/SiteNavbar.en.test.tsx`，it 名稱「中文語系的導航連結不套用英文專用的窄螢幕字級」

#### Scenario: 英文語系的帳號入口

- **GIVEN** 測試語系設為 `en`；`useSession` 分別回傳啟用且未登入、已登入（`name` 為「Tester」）
- **WHEN** 渲染 `AccountEntry`
- **THEN** 未登入時存在名稱為「Sign in」、指向 `/login` 的連結；已登入時存在名稱為「Sign out」的按鈕，`title` 為「Signed in as Tester」
- **驗收**：`nextjs-pickball/components/layout/AccountEntry.en.test.tsx`，it 名稱「英文語系的登入連結與登出按鈕可及名稱為英文且 title 含使用者名稱」

#### Scenario: 英文 navbar 端到端

- **GIVEN** 前後端 dev server 皆已啟動；以 `page.route` 讓 `/api/session` 先回啟用且未登入、再回已登入
- **WHEN** 開啟 `/en` 與 `/en/matchmaker`
- **THEN** `banner` 內五個連結的名稱為英文且 href 依序為 `/en`、`/en/tour`、`/en/scoreboard`、`/en/quiz`、`/en/matchmaker`；未登入時有名稱「Sign in」的連結，已登入時有名稱「Sign out」的按鈕；`banner` 除語系切換鈕以外的 `innerText` 不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/navbar.spec.ts`，test 名稱「英文語系的 navbar 與帳號入口為英文且不含中日韓字元」

#### Scenario: 英文 navbar 在窄螢幕不換行也不切出視口

- **GIVEN** 前後端 dev server 皆已啟動，`/api/session` 回啟用且未登入
- **WHEN** 視口寬度分別為 320px、375px、390px 開啟 `/en`
- **THEN** 五個導航連結與帳號入口皆通過 `toBeInViewport({ ratio: 1 })`，且五個連結的高度不高於 1280px 寬度下的高度（容許 4px）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/navbar.spec.ts`，test 名稱「英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內」
