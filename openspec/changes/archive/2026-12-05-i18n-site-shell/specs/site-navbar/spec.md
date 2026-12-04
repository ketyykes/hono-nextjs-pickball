# Specification: site-navbar

## ADDED Requirements

### Requirement: 英文語系的 navbar 與帳號入口

英文語系下，`SiteNavbar` 的 logo 文字 MUST 為「Pickleball Guide」，五個連結依序為「Home」「Tour」「Scoreboard」「Quiz」「Matchmaker」（href 帶 `/en` 前綴）；`AccountEntry` 的登入連結可及名稱為「Sign in」，登出按鈕為「Sign out」、`title` 為「Signed in as <name>」。文案 MUST 取自翻譯檔 `navbar`、`account` namespace，`NAV_LINKS` 只保存 `href` 與翻譯 key。英文連結在 `sm` 斷點以下 MUST 加上 `max-sm:text-xs` 與 `max-sm:tracking-tight`，讓 320px 與 375px 仍維持單行且完整落在視口內；中文的 class、文案、順序、active 判定與佔位寬度規則 SHALL NOT 改變。header 內的可見文字與可及名稱 SHALL NOT 含中日韓字元。

#### Scenario: 英文語系的 navbar 文案

- **GIVEN** 測試語系設為 `en`，pathname 為 `/`
- **WHEN** 渲染 `SiteNavbar`
- **THEN** 存在名稱依序為「Home」「Tour」「Scoreboard」「Quiz」「Matchmaker」的五個導航連結，logo 文字為「Pickleball Guide」；五個連結的 class 皆含 `max-sm:text-xs` 與 `max-sm:tracking-tight`；header 的 `textContent` 不含中日韓字元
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
- **THEN** `banner` 內五個連結的名稱為英文且 href 依序為 `/en`、`/en/tour`、`/en/scoreboard`、`/en/quiz`、`/en/matchmaker`；未登入時有名稱「Sign in」的連結，已登入時有名稱「Sign out」的按鈕；`banner` 的 `innerText` 不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/navbar.spec.ts`，test 名稱「英文語系的 navbar 與帳號入口為英文且不含中日韓字元」

#### Scenario: 英文 navbar 在窄螢幕不換行也不切出視口

- **GIVEN** 前後端 dev server 皆已啟動，`/api/session` 回啟用且未登入
- **WHEN** 視口寬度分別為 320px、375px、390px 開啟 `/en`
- **THEN** 五個導航連結與帳號入口皆通過 `toBeInViewport({ ratio: 1 })`，且五個連結的高度不高於 1280px 寬度下的高度（容許 4px）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/navbar.spec.ts`，test 名稱「英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內」
