# Overview: i18n-site-shell

## Scope

把每一頁都看得到的「外殼」做成雙語：navbar、帳號入口、登入頁、同步提示與本機備援提示，以及各頁的 `<title>`／description。同時定下兩個後面各棒會照抄的寫法：非 React 模組回傳翻譯 key（`lib/sync/sync-status.ts` 為第一例），以及既有測試的中文比對值改由 `tests/zh-text/` 提供。

**Size**: large — 影響 9 個 capability（i18n、site-navbar、auth、user-data-sync、api-connectivity、site-not-found、quiz、scoreboard、dev-workflow），tasks 34 項（含 leader 對齊 4 項與收尾 10 項）。
**Frontend involved**: yes — navbar、登入頁、同步提示的英文呈現與窄螢幕版面。
**DB schema touched**: no — 純前端文案與 metadata。
**Data migration**: no — 不動 localStorage key 與雲端資料。
**Cross-component flow**: no — metadata 與翻譯都在同一次 render 內同步取得；session 無法確認的流程沿用既有行為，只換文案。

---

## What Changes

- navbar 五個連結與品牌、帳號入口的可及名稱與 title 改讀 `navbar`、`account` namespace；英文窄螢幕字級縮一階
- `LoginForm` 全部文案改讀 `login`＋`account`；登入頁包巢狀 provider
- `sync-status.ts` 改回傳 key（`syncStatusMessageKey`），三個中文常數移除；`SyncStatusNotice`、`LocalFallbackBanner` 用 `useTranslations`
- `CLIENT_NAMESPACES`：`shell` 補三個 namespace，新增 `login`、`matchmaker`、`scoreboard` 範圍
- 六個頁面的 metadata 改為 `generateMetadata`，經 `i18n/page-metadata.ts` 取 `metaTitle`／`metaDescription`
- 測試替身：`next-intl/server` 全域替身、缺 key 即丟錯；`tests/zh-text/sync-status.ts`
- 允許清單刪 6 項

Before / after 對照：

```
=== Before ===
/en/...   navbar: 首頁 完整體驗 計分板 測驗 對戰分配   (Chinese)
          <title>: 登入 | 匹克球指南                  (Chinese)
          sync notice: 正在載入雲端資料…              (Chinese)
sync-status.ts  --exports-->  "正在載入雲端資料…" (string)
pages           --export-->   const metadata = { title: "..." }

=== After ===
/en/...   navbar: Home Tour Scoreboard Quiz Matchmaker
          <title>: Sign In | Pickleball Guide
          sync notice: Loading cloud data…
sync-status.ts  --returns-->  "loading" (key)  --> t(key) in component
pages           --export-->   generateMetadata({ params }) -> pageMetadata()
/  (zh)   unchanged, character for character
```

---

## UI Mockups

英文 navbar（寬螢幕與 320px）與帳號入口兩種狀態。中文版畫面不變，不另畫。

```
=== State 1: before, /en at 1280px ===

┌──────────────────────────────────────────────────────────────┐
│ (o) 匹克球指南          首頁  完整體驗  計分板  測驗  對戰分配  (->) │
└──────────────────────────────────────────────────────────────┘

=== State 2: after, /en at 1280px, guest ===

┌──────────────────────────────────────────────────────────────┐
│ (o) Pickleball Guide   Home  Tour  Scoreboard  Quiz  Matchmaker (->)│
└──────────────────────────────────────────────────────────────┘
                                                aria-label="Sign in" ┘

=== State 3: after, /en at 320px, signed in ===

┌──────────────────────────────────────┐
│ Home Tour Scoreboard Quiz Matchmaker (x)│ <- text-xs, tight
└──────────────────────────────────────┘
       (x) = "Sign out", title="Signed in as Tester"
```

英文登入頁（`/en/login`，Google 與測試帳號皆啟用）：

```
=== State 4: /en/login, guest ===

┌──────────────────────────────┐
│ [Sign in with Google]        │
│                              │
│ Email                        │
│ [___________________]        │
│ Password                     │
│ [___________________]        │
│ [Sign in]                    │
└──────────────────────────────┘
              │ wrong password
              ▼
=== State 5: error ===

┌──────────────────────────────┐
│ ! Incorrect email or password│ <- role="alert"
│ Email   [tester@example.com] │
│ Password[___________________]│ <- cleared
│ [Sign in]                    │
└──────────────────────────────┘

=== State 6: /en/login, signed in ===

┌──────────────────────────────┐
│ Signed in as Tester          │
│ Back to home   [Sign out]    │
└──────────────────────────────┘
```

英文同步提示（`/en/matchmaker/players`，session 無法確認）：

```
=== State 7: unavailable ===

┌──────────────────────────────────────────────┐
│ Couldn't load cloud data. Please refresh the │ <- role="status"
│ page.                                        │
│ [Use data on this device for now]            │
└──────────────────────────────────────────────┘
              │ click
              ▼
=== State 8: local fallback ===

┌──────────────────────────────────────────────┐
│ (roster from this device)                    │
└──────────────────────────────────────────────┘
┌──────────────────────────────────────────────┐
│ Can't reach the cloud right now, so changes  │ <- banner, fixed
│ are saved only on this device. ...           │
└──────────────────────────────────────────────┘
```

---

## Architecture

翻譯從哪裡來、送到哪裡。server 端（metadata）直接讀；client 端只收到登記過的 namespace。

```
messages/{zh-TW,en}.json
  │ navbar account login sync localFallback scoreboard tour quiz ...
  │
  ├─(server)─ i18n/page-metadata.ts ── getTranslations({locale,ns})
  │              ▲
  │              └─ generateMetadata in login/scoreboard/tour/quiz/
  │                 health page.tsx and not-found.tsx
  │
  └─(client)─ pickMessages(messages, CLIENT_NAMESPACES.<scope>)
                 │
   site-document ├─ shell: navbar account localFallback
                 │     └─ SiteNavbar, AccountEntry, LocalFallbackBanner
   login/page    ├─ login: account login
                 │     └─ LoginForm
   matchmaker/   ├─ matchmaker: sync
     layout      │     └─ SyncStatusNotice (5 pages)
   scoreboard/   └─ scoreboard: sync
     page              └─ Scoreboard -> SyncStatusNotice

lib/sync/sync-status.ts --(import type only)--> zh-TW.json
  syncStatusMessageKey(status) -> "loadFailed" -> t("loadFailed")
tests/zh-text/sync-status.ts --(value import)--> zh-TW.json (tests only)
```

---

## Task Tree

tasks.md 的依賴。各組依序執行（共用主 repo 工作樹，不並行）。

```
§1 對齊與基線 (leader)
└── §2 測試基礎建設        server 替身 + onError, page-metadata helper
    └── §3 metadata        6 pages generateMetadata, 3 existing tests
        └── §4 navbar      navbar/account, import merge, E2E (--list)
            └── §5 login   LoginForm, nested provider, E2E (--list)
                └── §6 sync  key function, zh-text, 10 imports,
                    │        nested providers, E2E (--list)
                    └── §7 文件  nextjs-pickball/CLAUDE.md
                        └── §8 指令驗收 -> Final review -> verify
                               -> 合併前 gate (coordinator) -> merge
```

---

## Cross-Cutting Impact

| 檔案／模組 | §2 | §3 | §4 | §5 | §6 | §7 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `tests/setup.ts`、`tests/i18n-mock.ts` | ✎ | | | | | |
| `i18n/page-metadata.ts`（新） | ✎ | | | | | |
| `app/[locale]/{login,scoreboard,tour,quiz,health}/page.tsx`、`not-found.tsx` | | ✎ | | login | scoreboard | |
| `messages/{zh-TW,en}.json` | ✎ | | ✎ | ✎ | ✎ | |
| `i18n/hardcoded-han-allowlist.ts` | | ✎ | ✎ | ✎ | ✎ | |
| `i18n/client-namespaces.ts` | | | ✎ | ✎ | ✎ | |
| `components/layout/{SiteNavbar,AccountEntry}.tsx` | | | ✎ | | | |
| `components/matchmaker/MatchmakerTabs.tsx`（只合併匯入） | | | ✎ | | | |
| `components/auth/LoginForm.tsx` | | | | ✎ | | |
| `lib/sync/sync-status.ts`、`components/sync/*` | | | | | ✎ | |
| `app/[locale]/matchmaker/layout.tsx` | | | | | ✎ | |
| `tests/zh-text/sync-status.ts`（新）＋ 10 個既有測試的 import | | | | | ✎ | |
| 3 個既有 metadata 測試 | | ✎ | | | | |
| `tests/e2e/i18n/*.spec.ts`（新，5 檔） | | ✎ | ✎ | ✎ | ✎ | |
| `nextjs-pickball/CLAUDE.md` | | | | | | ✎ |

與 L3（`core-error-codes`，同時 propose）重疊：`messages/*.json`、`i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`、`tests/i18n-mock.ts`／`tests/setup.ts`、`nextjs-pickball/CLAUDE.md`、`app/[locale]/matchmaker/layout.tsx`。coordinator 2026-12-05 裁定 **L2 先合併**：L2 在 matchmaker layout 建立巢狀 provider 並定 `matchmaker: ["sync"]`，L3 以 L2 合併後的 `main` 為底，只追加 `"errors"`（最終 `["sync", "errors"]`），不建 `SHELL` 常數。
