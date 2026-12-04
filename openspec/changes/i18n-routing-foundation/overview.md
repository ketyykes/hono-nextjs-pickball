# Overview: i18n-routing-foundation

## Scope

讓網站可以用 `/en/...` 進入英文語系，並把翻譯檔、型別、測試替身、守門測試等基礎建設一次備齊，
後面 L2～L9 只要「搬字串、補英文」。中文網址與畫面完全不變；英文版目前只有 404 頁、`/health`
主內容與全站預設標題已翻譯，而且帶 noindex、沒有任何入口。

**Size**: large — 影響 15 個 capability（1 個新增）、tasks 超過 20 項，並新增中間件與一個相依套件。
**Frontend involved**: yes — 404 頁與 `/health` 有英文畫面，站內所有連結改為保留語系。
**DB schema touched**: no — 不碰後端、D1 與同步資料格式。
**Data migration**: no — 只有路由檔搬移，沒有資料要轉換。
**Cross-component flow**: yes — 請求先經中間件判定語系，再由 layout／`global-not-found` 依語系渲染，順序敏感。

---

## What Changes

- 新增 `next-intl@^4.16.3` 與 `middleware.ts`；路由設定 `zh-TW`（預設、不帶前綴）與 `en`
- 全部頁面搬進 `app/[locale]/`；文件外殼抽成 `app/site-document.tsx`，字型抽成 `app/fonts.ts`
- 未知網址改由 `app/global-not-found.tsx` 依語系渲染完整的 404 文件
- 18 個檔的 `next/link`／`next/navigation` 改走 `@/i18n/navigation`，ESLint 擋回歸
- 錄影離開確認、實力分級表連結、Google 登入導回網址改為保留語系
- `messages/{zh-TW,en}.json`、client namespace 登記表、一致性測試、寫死漢字守門與允許清單
- 單元測試全域替身（既有測試零修改）、Playwright 第八個 project `i18n`
- `/en` 全部 noindex

下圖對照路由結構的前後差異：

```
=== Before ===
request ──► app/layout.tsx (lang=zh-Hant) ──► app/<page>
            app/not-found.tsx (root 404, static)
/en ──────► 404

=== After ===
request ──► middleware.ts (next-intl)
              │  /         -> rewrite /zh-TW
              │  /en/...   -> pass
              │  /zh-TW/.. -> 307 to no-prefix
              ▼
            app/[locale]/layout.tsx ──► SiteDocument(lang) ──► page
            unknown path ──► app/global-not-found.tsx
                               └─► SiteDocument(lang) + NotFound
/api/*, /_next/*, *.svg ──► not touched by middleware
```

---

## UI Mockups

畫面只有兩處看得出差異：英文 404 頁與英文 `/health`。中文版逐字不變（State 1、3）。

```
=== State 1: GET /no-such-page (zh-TW, unchanged) ===

┌──────────────────────────────────────────────┐
│ [navbar: zh labels]                          │
├──────────────────────────────────────────────┤
│                  404                         │
│            找不到這個頁面                    │
│  你要找的網址不存在，可能是連結已失效...     │
│        [回首頁]   [前往對戰分配]             │  <- href / , /matchmaker
└──────────────────────────────────────────────┘
  <html lang="zh-Hant">  <title>找不到頁面 | 匹克球指南

=== State 2: GET /en/no-such-page ===

┌──────────────────────────────────────────────┐
│ [navbar: still zh labels, links keep /en]    │  <- translated in L2
├──────────────────────────────────────────────┤
│                  404                         │
│             Page not found                   │
│  The page you are looking for does not ...   │
│     [Back to home]   [Go to Matchmaker]      │  <- /en , /en/matchmaker
└──────────────────────────────────────────────┘
  <html lang="en">  <title>Page Not Found | Pickleball Guide
  <meta name="robots" content="noindex">
              │
              │ click [Back to home]
              ▼

=== State 3: GET /en (home, content still zh until L7) ===

┌──────────────────────────────────────────────┐
│ [navbar]                                     │
│ <home sections, zh text>                     │
└──────────────────────────────────────────────┘
  <html lang="en">  <title>Pickleball for Beginners: ...
  <meta name="robots" content="noindex, nofollow">

=== State 4: GET /en/health ===

┌──────────────────────────────────────────────┐
│ API connection status              [ok]      │
│ service: hono-pickball                       │
│ timestamp: 2026-...                          │
│ requestUrl: http://.../api/health            │
│ latency: 12 ms                               │
└──────────────────────────────────────────────┘
  <title> still zh until L2 (noindex page)
```

---

## Architecture

模組相依：`i18n/routing.ts` 是唯一的語系設定，其他模組都由它衍生；翻譯檔只經
`i18n/request.ts` 進入 server，經 `pickMessages` 裁切後才進入 client。

```
                 ┌──────────────────┐
                 │ i18n/routing.ts  │ locales, defaultLocale,
                 └───┬─────┬────┬───┘ localePrefix=as-needed
       ┌─────────────┘     │    └──────────────┐
       ▼                   ▼                   ▼
┌─────────────┐   ┌─────────────────┐  ┌──────────────────┐
│middleware.ts│   │i18n/navigation  │  │ i18n/request.ts  │
└─────────────┘   │Link,useRouter,  │  │ load messages/   │
                  │usePathname,     │  │ <locale>.json    │
                  │getPathname      │  └────────┬─────────┘
                  └───────┬─────────┘           │
                          │ used by 18 files    ▼
                          │           ┌──────────────────────┐
                          │           │ app/site-document.tsx│
                          │           │ html lang, fonts,    │
                          │           │ navbar, VT, Provider │
                          │           │ (pickMessages shell) │
                          │           └──────┬───────────────┘
                          │                  │
                          │     ┌────────────┴───────────┐
                          │     ▼                        ▼
                          │ app/[locale]/layout   app/global-not-found
                          │     │
                          ▼     ▼
                    components/** (client)

pure helpers: html-lang, seo, locale-path, pick-messages,
              icu-arguments, client-namespaces
tests:        tests/setup.ts mocks next-intl + @/i18n/navigation
```

---

## Sequence Diagram

未知網址的 404 是本 change 最容易出錯的路徑：語系由中間件標記，`global-not-found` 再讀回。

```
Browser        middleware       Next router      global-not-found
   │ GET /en/xyz    │                 │                  │
   │───────────────►│                 │                  │
   │                │ locale=en       │                  │
   │                │ (request hdr)   │                  │
   │                │────────────────►│                  │
   │                │                 │ no route match   │
   │                │                 │─────────────────►│
   │                │                 │                  │ getLocale()=en
   │                │                 │                  │ setRequestLocale
   │                │                 │                  │ SiteDocument en
   │◄─────────────────────────────────────────────────── │ 404 + full HTML
   │                │                 │                  │
   │ GET /xyz       │                 │                  │
   │───────────────►│ rewrite         │                  │
   │                │ /zh-TW/xyz      │                  │
   │                │────────────────►│─────────────────►│ getLocale()=zh-TW
   │◄─────────────────────────────────────────────────── │ 404 lang=zh-Hant
   │                │                 │                  │
   │ fail branch: OpenNext ignores global-not-found      │
   │   -> leader BLOCKED, coordinator decides fallback   │
```

---

## Task Tree

tasks.md 的群組相依：每組依賴前一組（§3 需要 §2 的 `routing.ts` 與翻譯檔），且共用同一工作樹，全程序列派工。

```
§1 對齊與基線 (leader)
├── §2 純函式與翻譯檔 (next-intl, routing, helpers, messages)
│   └── §3 導覽模組與測試替身 (navigation.ts, tests/setup.ts)
│       └── §4 路由搬移與文件外殼
│           │   (middleware, [locale], site-document, layout
│           │    metadata+noindex, global-not-found, E2E RED)
│           │   rm -rf .next after moves
│           └── §5 導覽替換
│               │   (18 files, ESLint, Scoreboard, PlayerForm,
│               │    Google callback, recording E2E)
│               └── §6 試點翻譯與守門
│                   │   (not-found, health, hardcodedHan)
│                   └── §7 文件 (nextjs-pickball/CLAUDE.md)
│                       └── §8 指令驗收 C1-C16, Final Review,
│                               verify, merge (coordinator)
```

---

## Cross-Cutting Impact

受影響的檔案與模組：

| 區域 | 檔案 | 變動 |
|------|------|------|
| 相依 | `nextjs-pickball/package.json`、`pnpm-lock.yaml` | 新增 next-intl |
| 設定 | `next.config.ts`、`eslint.config.mjs`、`playwright.config.ts`、`global.d.ts`、`middleware.ts` | 外掛、globalNotFound、lint 規則、i18n project |
| 路由 | `app/**` 全部頁面與 layout | `git mv` 到 `app/[locale]/`，server page 加 `setRequestLocale` |
| 外殼 | `app/site-document.tsx`、`app/fonts.ts`、`app/global-not-found.tsx`；`components/layout/ReloadOnPathnameChange.tsx`（apply 期追加）、`components/layout/NotFoundActions.tsx`（verify 第 1 輪 W2 追加） | 新增 |
| i18n | `i18n/**`、`messages/**` | 新增 |
| 導覽 | 18 個元件／頁面 | 匯入改為 `@/i18n/navigation` |
| 觸點 | `Scoreboard.tsx`、`PlayerForm.tsx`、`session-client.ts`、`LoginForm.tsx` | 保留語系 |
| 測試 | `tests/setup.ts`、5 個搬移測試、`app/emojiFree.test.ts` | 替身；純搬移；新增 1 個 it |
| E2E | `tests/e2e/i18n/routing.spec.ts`、`tests/e2e/recording/i18n-leave.spec.ts` | 新增 |
| 文件 | `nextjs-pickball/CLAUDE.md` | 路由、i18n、`.next` 清除 |
| 不改 | `hono-pickball/**`、`packages/pickball-core/**`、`lib/navActive.ts`、`hooks/useLeaveConfirm.ts` | — |
