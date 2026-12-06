# Overview: i18n-launch

## Scope

雙語系批次的最後一棒：在 navbar 加上語系切換鈕（手機只有圖示、桌機加語言名稱），讓使用者能在中文與英文版之間切換同一頁；拆掉英文版的 `noindex`，補 `og:locale` 並以測試守住 hreflang；
把 `hardcodedHan` 允許清單收斂到最終狀態；加上「英文版每個路由不含中日韓字元」的 E2E；並更新 README 與兩份 CLAUDE.md。

**Size**: large — 改 3 個 capability 的 delta（另 4 個於 §1.2 補只改括註的 MODIFIED），tasks 超過 40 條，新增 3 個模組、8 個單元測試檔與 6 個 E2E 檔。
**Frontend involved**: yes — navbar 新按鈕、版面斷點調整、metadata。
**DB schema touched**: no — 後端與資料格式零變動。
**Data migration**: no — 兩語系共用同一份 LocalStorage 與雲端資料。
**Cross-component flow**: yes — 錄影保護下按切換鈕：document capture 攔截 → 確認框 → `Scoreboard` 的跨語系導覽。

---

## What Changes

- navbar 最右側新增語系切換鈕（原生連結、整頁載入、保留查詢字串與錨點）
- 連結內距與間距在 `sm` 以下各縮 2px、品牌名延後顯示（中文 `md`、英文 `lg`），同時修正英文 640～719px 溢出
- `/en` 開放索引；layout 輸出 `og:locale`；hreflang 沿用中間件 `Link` 標頭
- `ReloadOnPathnameChange` 改讀含語系前綴的實際網址
- 允許清單只剩逐檔永久項目，新增 `i18n/locale-names.ts`
- E2E：`/en` 不含中日韓字元、切換鈕各情境、索引與語系宣告
- 文件：README 檢查清單第 7、8 步；root 與前端 CLAUDE.md

Before / after 對照：

```
=== Before ===
navbar   : [logo] ............ [5 links] [account]
/en      : no entry point, <meta name=robots content=noindex>
og:locale: none
allowlist: 9 core files + per-change entries (some removeIn != null)
404 page : /en/x -> /x soft nav compares stripped path -> no reload

=== After ===
navbar   : [logo] ............ [5 links] [account] [switcher]
/en      : linked from every page, indexable, Link: hreflang x3
og:locale: zh_TW / en_US (+ alternate)
allowlist: permanent per-file entries only (+ i18n/locale-names.ts)
404 page : raw pathname compared -> reload on locale change
```

---

## UI Mockups

手機寬度（< 640px）：切換鈕只有圖示，可及名稱為目標語言名稱。

```
=== State 1: before, zh, 390px ===
┌──────────────────────────────────────────────┐
│ (L)   Home  Tour  Score  Quiz  Match  [In]   │
└──────────────────────────────────────────────┘

=== State 2: after, zh, 390px ===
┌──────────────────────────────────────────────┐
│ (L)  Home Tour Score Quiz Match [In] [A文]   │  <- [A文] = Languages icon
└──────────────────────────────────────────────┘     name "English" (sr-only)
```

桌機寬度（>= 1024px）：切換鈕顯示圖示與語言名稱。

```
=== State 3: after, zh, 1280px ===
┌───────────────────────────────────────────────────────────────────────┐
│ (L) Pickleball Guide    Home Tour Score Quiz Match [In] [A文 English] │
└───────────────────────────────────────────────────────────────────────┘

=== State 4: after, en, 1280px ===
┌────────────────────────────────────────────────────────────────────────┐
│ (L) Pickleball Guide    Home Tour Score Quiz Match [In] [A文 繁體中文] │
└────────────────────────────────────────────────────────────────────────┘
```

錄影保護下按切換鈕的狀態流（英文頁）：

```
=== State 5: /en/scoreboard, recording ===
┌──────────────────────────────────────────────┐
│ navbar ...                     [A文]          │
│ ┌ Recording 00:05 ┐                          │
└──────────────────────────────────────────────┘
              │ click switcher
              ▼
=== State 6: leave-confirm dialog (en text) ===
┌──────────────────────────────────────────────┐
│  Recording not saved                         │
│  [Stay on this page]   [Leave anyway]        │
└──────────────────────────────────────────────┘
       │ Stay                     │ Leave
       ▼                          ▼
  /en/scoreboard           /scoreboard, lang=zh-Hant
  recording continues      (not 404)
```

（對話框文案為示意，實際以 L4 封存後的 `en.json` 為準。）

---

## Architecture

切換鈕的資料來源與網址計算；`locale-switch.ts` 是純函式，與離開確認共用 `splitLocalePrefix`。

```
            SiteNavbar (client)
   ┌──────────┬───────────┬────────────────────┐
   │ logo     │ <nav> x5  │ AccountEntry       │ LocaleSwitcher
   └──────────┴───────────┴────────────────────┘      │
                                                       │ render:
   @/i18n/navigation usePathname (stripped) ───────────┤  localeSwitchHref
   window.location (pointerdown/focus/keydown) ────────┤  (i18n/locale-switch.ts)
   useLocale ─► switchTargetLocale ────────────────────┤        │
   i18n/locale-names.ts ─► link text (sr-only < lg) ───┘        ▼
                                                   splitLocalePrefix
                                                   (i18n/locale-path.ts)

   app/[locale]/layout.tsx generateMetadata
        └─► i18n/seo.ts openGraphFor(locale) ─► og:locale (+alternate)
   middleware.ts (next-intl, alternateLinks default) ─► Link: hreflang x3
```

---

## Sequence Diagram

錄影保護期間按切換鈕：從點擊到落地中文頁。未在保護期間時，點擊不被攔截，直接由瀏覽器整頁載入。

```
User      Switcher <a>   useLeaveConfirm   Dialog     Scoreboard     Router
 │  click     │                │              │            │            │
 │───────────►│ capture click  │              │            │            │
 │            │───────────────►│ preventDefault            │            │
 │            │                │ open         │            │            │
 │            │                │─────────────►│            │            │
 │  "Leave anyway"             │              │            │            │
 │───────────────────────────────────────────►│ onNavigate(href="/scoreboard")
 │            │                │              │───────────►│            │
 │            │                │              │  split: zh-TW != en      │
 │            │                │              │            │ push("/scoreboard",
 │            │                │              │            │  {locale:"zh-TW"})
 │            │                │              │            │───────────►│
 │            │                │              │            │   /scoreboard
```

---

## Task Tree

tasks.md 的依賴結構；§1 完成前不得開工，§8 的 E2E 只寫不跑。

```
1. Align & verify (leader)
   ├── 1.1 baseline
   ├── 1.2 align main after L4-L8 (spec, allowlist, pages, routes)
   └── 1.3 Context7 + eslint probe
2. locale-switch.ts (RED -> GREEN -> REFACTOR)
3. allowlist final state + locale-names.ts (RED -> GREEN)
4. LocaleSwitcher + navbar layout (depends on 2, 3)
   ├── 4.1 RED LocaleSwitcher.test   4.2 GREEN
   ├── 4.3 RED SiteNavbar tests      4.4 GREEN (+en test adjust)
   └── 4.5 REFACTOR
5. ReloadOnPathnameChange raw pathname (RED -> GREEN)
6. SEO: seo.ts, layout metadata, hreflang guard
7. Scoreboard cross-locale guard (regression guard)
8. E2E specs (write + --list only; depends on 4-7)
9. Docs: README, root CLAUDE.md, nextjs-pickball/CLAUDE.md
10. Command checks C1-C14
11. Coordinator: verify, gate, repeat-each, preview curl, merge
```

---

## Cross-Cutting Impact

| File / module | Change kind | Risk |
|---------------|-------------|------|
| `components/layout/LocaleSwitcher.tsx` | new | medium |
| `i18n/locale-switch.ts`、`i18n/locale-names.ts` | new | low |
| `components/layout/SiteNavbar.tsx`、`navItemStyles.ts` | modify | medium（版面、webkit 競態） |
| `components/layout/ReloadOnPathnameChange.tsx` | modify | low |
| `app/[locale]/layout.tsx`、`i18n/seo.ts` | modify | medium（索引開放） |
| `i18n/hardcoded-han-allowlist.ts` | modify | low（L4～L8 重疊） |
| `i18n/page-metadata.ts`、`app/[locale]/metadata.test.ts` | comment | low |
| 既有測試 7 檔 | modify | low（逐檔授權；第 7 項只改註解） |
| `tests/e2e/**` 新 6 檔 | new | medium（gate 時才執行） |
| `README.md`、root／前端 `CLAUDE.md` | docs | low |
