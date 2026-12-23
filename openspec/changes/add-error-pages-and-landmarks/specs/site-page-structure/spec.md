# Specification: site-page-structure

## Purpose

全站頁面共用的語意結構，讓報讀器與鍵盤使用者知道這一頁是什麼，並能直接到達內容。各頁自己的標題文字與層級由該頁的 capability 規範。

## ADDED Requirements

### Requirement: 每個公開頁恰有一個 main 與一個 h1

所有公開頁與 `/login`、`/live` 的內容 SHALL 放在恰一個 `main` 內，且該頁 SHALL 恰有一個 `h1`，兩個語系皆同。沒有可見大標題的頁面 SHALL 使用僅供報讀器的 `h1`，不占版面高度：計分板為 `navbar.links.scoreboard`、登入頁為 `account.signIn`、互動體驗為 `tour.heading`。計分板的 `main` 與 `h1` SHALL 在一般、場次失效與資料等待三種畫面都存在。內部診斷頁 `/health` 不在此限；對戰分配各頁在資料載入或載入失敗時 MAY 暫時沒有 `h1`。

#### Scenario: 首頁

- **WHEN** 渲染首頁
- **THEN** 恰有一個 `main` 與一個 `h1`，`h1` 與頁尾都在 `main` 內
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「首頁的內容放在 main 內且只有一個 h1」

#### Scenario: 計分板

- **WHEN** 渲染計分板頁
- **THEN** 計分板元件在 `main` 內；恰有一個 `h1`「計分板」且僅供報讀器
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「計分板頁有 main 與僅供報讀器的 h1」

#### Scenario: 登入頁

- **WHEN** 渲染登入頁，登入表單尚未顯示
- **THEN** `main` 內恰有一個 `h1`「登入」且僅供報讀器
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「登入頁有僅供報讀器的 h1」

#### Scenario: 互動體驗

- **WHEN** 渲染互動體驗頁
- **THEN** `main` 內恰有一個 `h1`「匹克球互動體驗」且僅供報讀器，位於第一個 stage 之前
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「互動體驗頁有僅供報讀器的 h1」

#### Scenario: 即時看板

- **WHEN** 渲染即時看板頁
- **THEN** 看板元件在恰一個 `main` 內
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「即時看板頁的內容放在 main 內」

#### Scenario: 英文語系

- **GIVEN** 語系為 `en`
- **WHEN** 渲染計分板、登入與互動體驗頁
- **THEN** `h1` 依序為「Scoreboard」「Sign in」「Interactive pickleball tour」
- **驗收**：`nextjs-pickball/app/[locale]/page-structure.test.tsx`，it 名稱「英文語系的計分板、登入與互動體驗頁標題為英文」

#### Scenario: 瀏覽器中的所有公開頁

- **GIVEN** 前後端 dev server 皆已啟動，訪客未登入、沒有任何紀錄
- **WHEN** 以兩個語系逐一開啟網站地圖中的每個公開頁（同一個動態路由取一頁），以及 `/login` 與沒有分享碼的 `/live`
- **THEN** 前端程式接管後，每一頁都恰有一個 `main` 與一個 `h1`，`h1` 在 `main` 內且文字不為空；`/live` 為「連結無法使用」的畫面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/page-structure.spec.ts`，test 名稱「每個公開頁恰有一個 main 與一個 h1」（E2E 驗收，合併前 gate）

### Requirement: 跳到主要內容

一般頁面與 404 頁的文件外殼 SHALL 以「跳到主要內容」連結作為第一個可聚焦的元素。它平時只供報讀器讀取，取得焦點時 SHALL 顯示在導覽列之上，列印時不出現。啟用後焦點 SHALL 移到該頁的 `main`，`main` 的開頭 SHALL NOT 被固定導覽列蓋住，`main` 本身不畫焦點框。啟用時 SHALL NOT 改變網址，因為即時看板以網址的錨點存放分享碼。JavaScript 停用時，連結 SHALL 仍可跳到內容開頭。

#### Scenario: 焦點移到主要內容且網址不變

- **GIVEN** 頁面有 `main`，目前網址帶有錨點
- **WHEN** 按下「跳到主要內容」
- **THEN** 焦點在 `main` 上，網址與錨點不變
- **驗收**：`nextjs-pickball/components/layout/SkipToContentLink.test.tsx`，it 名稱「按下後焦點移到 main，網址不變」

#### Scenario: 英文語系的連結

- **GIVEN** 語系為 `en`
- **WHEN** 渲染連結
- **THEN** 文字為「Skip to main content」
- **驗收**：`nextjs-pickball/components/layout/SkipToContentLink.test.tsx`，it 名稱「英文語系的連結文字為英文」

#### Scenario: 位於導覽列之前

- **WHEN** 檢查文件外殼輸出的元素順序
- **THEN** 「跳到主要內容」在導覽列之前；頁面內容之前有一個 `id` 與連結的 `href` 相同的錨點
- **驗收**：`nextjs-pickball/app/site-document.test.tsx`，it 名稱「文件外殼把跳到主要內容放在導覽列之前，並提供錨點」

#### Scenario: 瀏覽器中以鍵盤使用

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 分別在 `/quiz`、`/matchmaker/data`（先捲到底）、`/en/scoreboard`、`/tour` 載入後按一次 Tab，再按 Enter
- **THEN** Tab 後連結完整可見，且沒有被導覽列蓋住；Enter 後連結消失、焦點在 `main` 且不畫焦點框、網址不變；前兩頁的 `h1` 上緣在導覽列下緣以下
- **驗收**：`nextjs-pickball/tests/e2e/i18n/page-structure.spec.ts`，test 名稱「第一次按 Tab 出現跳到主要內容，按下後焦點在 main 且不被導覽列蓋住」（E2E 驗收，合併前 gate）
