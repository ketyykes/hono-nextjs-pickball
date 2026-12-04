# Design: i18n-site-shell

## Context

L1（`i18n-routing-foundation`，2026-12-05 封存）建好語系路由（`middleware.ts`、`localePrefix: "as-needed"`、`/en`）、翻譯檔、`CLIENT_NAMESPACES` 登記表（`shell` 為空陣列）、`hardcodedHan` 守門與允許清單、單元測試翻譯替身（`tests/setup.ts` 全域 mock `next-intl` 與 `@/i18n/navigation`）與 Playwright `i18n` project。L1 只做了三個試點（`site`、`notFound`、`health`），其中 `not-found.tsx` 與 `health/page.tsx` 的 metadata 是「`import zhTW` 取靜態值」的過渡寫法，runbook 明訂 L2 收掉。

L2 處理「每一頁都看得到的外殼」：navbar、帳號入口、登入頁、同步提示與本機備援提示、各頁 `<title>`。其中 `lib/sync/sync-status.ts` 是第一個要從「回傳中文字串」改為「回傳翻譯 key」的非 React 模組；L3（`@pickball/core` 錯誤碼）與 L4～L8 都會遇到同類模組，本 change 的寫法要能讓後面各棒照抄。

盤點以與 `hardcodedHan` 相同的 AST 規則掃描（字串字面值、template 片段、JSX 文字；註解不算），結果如下。行號為變更前 `main`（`9b992d7`）：

| 檔案 | 行數 | 含漢字的行 | 目的 namespace |
|---|---|---|---|
| `components/layout/SiteNavbar.tsx` | 89 | 19～23（五個連結）、63（品牌） | `navbar.links.*`、`navbar.brand` |
| `components/layout/AccountEntry.tsx` | 74 | 50（登入）、66（登出）、67（已登入：） | `account.signIn`、`account.signOut`、`account.signedInAs` |
| `components/auth/LoginForm.tsx` | 183 | 17～20（四個錯誤訊息常數）、57、59、63、127、143、155、168 | `login.*`；57／63／168 共用 `account.*` |
| `lib/sync/sync-status.ts` | 65 | 21、24、31（三個常數）、38～42（`MESSAGES` 表） | `sync.*`；31 → `localFallback.notice` |
| `app/[locale]/login/page.tsx` | 27 | 8 | `login.metaTitle` |
| `app/[locale]/scoreboard/page.tsx` | 32 | 7、8 | `scoreboard.metaTitle`、`scoreboard.metaDescription` |
| `app/[locale]/tour/page.tsx` | 34 | 13、14 | `tour.metaTitle`、`tour.metaDescription` |
| `app/[locale]/quiz/page.tsx` | 34 | 8、9（metadata）；24、27（頁面本文，**不在本棒**） | `quiz.metaTitle`、`quiz.metaDescription` |
| `app/[locale]/not-found.tsx` | 33 | 0（L1 已改讀 `zhTW.notFound.metaTitle`） | 沿用 `notFound.metaTitle` |
| `app/[locale]/health/page.tsx` | 69 | 0（L1 已改讀 `zhTW.health.metaTitle`） | 沿用 `health.metaTitle` |
| `components/sync/SyncStatusNotice.tsx`、`LocalFallbackBanner.tsx` | 49、25 | 0（文案來自 `sync-status.ts`） | 改用 `sync`、`localFallback` |
| `components/layout/{NotFoundActions,ReloadOnPathnameChange}.tsx`、`navItemStyles.ts` | — | 0 | — |
| `lib/sync/` 其餘檔案 | — | 0 | — |

合計本棒搬移 33 行（layout 9、auth 11、sync 8、三個頁面 metadata 5）＋ quiz metadata 2 行。`quiz/page.tsx` 的允許清單項目 `removeIn` 為 `i18n-quiz`，頁面本文 2 行仍在清單內，本棒**不刪**該項；首頁 `app/[locale]/page.tsx` 的 5 行屬 L7（允許清單 `removeIn: "i18n-guide-tour"`）。

允許清單中 `removeIn: "i18n-site-shell"` 的 6 項全部刪除：`app/[locale]/login/page.tsx`、`app/[locale]/scoreboard/page.tsx`、`app/[locale]/tour/page.tsx`、`components/auth/`、`components/layout/`、`lib/sync/`。

## Goals

- `/en/...` 的 navbar、帳號入口、登入頁、同步提示、本機備援提示與各頁 `<title>`／description 為英文；中文版逐字不變
- 定下「非 React 模組回傳 key＋參數」與「既有測試的中文比對來源」兩個可照抄的範式
- 各頁 metadata 一律 `generateMetadata`，L1 的 `import zhTW` 過渡寫法歸零
- 單元測試可直接呼叫 `generateMetadata`（server 翻譯替身），且替身遇缺 key 會失敗
- 允許清單移除 6 項，`hardcodedHan` 守門維持綠燈

## Non-Goals

- 語系切換鈕、移除 `/en` 的 noindex、hreflang／canonical（L9）
- 各頁主內容（scoreboard L4、matchmaker L5／L6、首頁與 tour L7、quiz L8）
- `@pickball/core` 錯誤訊息與 `errors` namespace（L3）
- `useFormatter` 的 `timeZone` 單一來源（第一個用 `useFormatter` 的棒處理，L2 不用）
- 改動 `app/site-document.tsx`、`middleware.ts`、`i18n/routing.ts`、`i18n/request.ts`

## Decisions

### Decision: 非 React 模組回傳翻譯 key（＋參數），由元件層翻譯——可照抄的範式

**Choice**：

`lib/**`、`hooks/**` 這類非 React 模組不再產生使用者可見的字串（仍在允許清單者除外，由負責移除的 change 改寫；verify 第 1 輪 W1），改回傳翻譯檔的 key；key 的型別以 `import type` 自 `messages/zh-TW.json` 推導（只在編譯期存在，不進 bundle；`i18n/client-namespaces.ts` 已有同樣寫法）。模組 SHALL NOT 匯入 `next-intl`（含型別）、SHALL NOT 以值匯入翻譯檔。需要插入值時回傳 `{ key, params }`。

範本（後面各棒照抄，只換 namespace 與函式名）：

```ts
// lib/<領域>/<模組>.ts —— 非 React 模組
import type zhTW from "@/messages/zh-TW.json";

/** 本模組可能回傳的 key（限定在單一 namespace 內） */
export type SyncMessageKey = keyof (typeof zhTW)["sync"];

// 情況一：不需要參數 → 直接回傳 key
export function syncStatusMessageKey(status: SyncStatus): SyncMessageKey | null {
	return STATUS_KEYS[status];
}

// 情況二：需要參數 → 回傳 { key, params }（L2 沒有這種情況，以下為範本）
export interface MessageDescriptor<K extends string> {
	key: K;
	params?: Record<string, string | number>;
}
```

```tsx
// components/<領域>/<元件>.tsx —— 元件層翻譯
const t = useTranslations("sync");
const key = syncStatusMessageKey(status);
if (key === null) {
	return null;
}
return <p role="status">{t(key)}</p>;
// 有參數時：t(descriptor.key, descriptor.params)
```

本 change 的落點：

- `sync-status.ts`：`syncStatusMessage(status): string | null` → `syncStatusMessageKey(status): SyncMessageKey | null`；`MESSAGES` 表改為 `STATUS_KEYS`（`Record<SyncStatus, SyncMessageKey | null>`）；`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE` 三個常數刪除（元件直接 `t("dataPending")`、`t("localFallbackAction")`，banner 用 `useTranslations("localFallback")` 的 `t("notice")`）。`SyncStatus`、`DataStatus`、`isContentBlocked`、`localDataStatus` 不變
- `MessageDescriptor` **本棒不建立**（沒有使用者；建立了會是無人呼叫的匯出）。第一個需要參數的棒在 `i18n/message-descriptor.ts` 建立，形狀照上方範本。欄位名稱定為 `params`（coordinator 2026-12-05 採預設，見 Open Questions 2）

**Rationale**：next-intl 的 `useTranslations` 只能在 React 元件中使用，`getTranslations` 只能在 server；非 React 模組同時被 client 元件與測試使用，讓它回傳 key 是唯一兩邊都能用的寫法。key 的型別從 JSON 推導，打錯 key 會在 `tsc` 階段被抓到，且元件端 `t(key)` 的型別也對得上（`global.d.ts` 的 `AppConfig.Messages` 同樣來自 `zh-TW.json`）。

**Alternatives considered**：

- 模組接收 `t` 當參數（`syncStatusMessage(status, t)`）：模組得認識 next-intl 的翻譯函式型別，違反「不匯入 next-intl」；測試也得建 translator。
- 模組改以值匯入兩份翻譯檔、依語系挑字串：兩份完整翻譯檔進 client bundle，正是 L1 用 `CLIENT_NAMESPACES` 要避免的事。
- 只回傳 key 字串、參數另以第二個函式回傳：同一則訊息拆成兩次呼叫，容易只換其中一邊。

### Decision: 既有測試以 `tests/zh-text/<模組檔名>.ts` 取得中文比對值

**Choice**：新增 `tests/zh-text/sync-status.ts`，以**與舊匯出同名**的方式提供中文值，值一律讀自 `messages/zh-TW.json`：

```ts
// tests/zh-text/sync-status.ts —— 只供測試使用
import zhTW from "@/messages/zh-TW.json";
import { syncStatusMessageKey, type SyncStatus } from "@/lib/sync/sync-status";

export function syncStatusMessage(status: SyncStatus): string | null {
	const key = syncStatusMessageKey(status);
	if (key === null) {
		return null;
	}
	return zhTW.sync[key];
}
export const DATA_PENDING_MESSAGE = zhTW.sync.dataPending;
export const LOCAL_FALLBACK_ACTION_LABEL = zhTW.sync.localFallbackAction;
export const LOCAL_FALLBACK_NOTICE = zhTW.localFallback.notice;
```

既有 10 個測試檔（見「既有測試檔變動清單」）只把這四個名稱的 import 來源由 `@/lib/sync/sync-status` 改為 `@/tests/zh-text/sync-status`，斷言、it 名稱、其他匯入 0 行變動。後面各棒照抄：`lib/a/b.ts` 的中文常數移走時建 `tests/zh-text/b.ts`（以模組檔名命名；撞名時放在以領域命名的子目錄）。

**Rationale**：既有斷言比對的是「搬移前的中文全文」，值改為讀翻譯檔後，這些測試同時守住「`zh-TW.json` 的值與搬移前逐字相同」。名稱不變，diff 只有 import 行，Spec Reviewer 一眼可核。

**Alternatives considered**：

- 把既有測試改成 `t("sync.loading")` 或直接寫字面值：要動斷言，失去「搬移前後逐字相同」的守門，且 diff 大。
- 在 `lib/sync/sync-status.ts` 保留中文常數供測試用：違反本 change 的目的（`hardcodedHan` 也會擋）。
- 放在 `lib/` 旁的 `sync-status.zh.ts`：產品目錄混入只供測試的檔案，`hardcodedHan` 與 bundle 邊界都要另開例外。

### Decision: namespace 與 key

**Choice**（`messages/zh-TW.json` 與 `en.json` 同步新增；中文值與變更前逐字相同）：

| namespace | key | 中文 | 英文 |
|---|---|---|---|
| `navbar` | `brand` | 匹克球指南 | Pickleball Guide |
| | `links.home` | 首頁 | Home |
| | `links.tour` | 完整體驗 | Tour |
| | `links.scoreboard` | 計分板 | Scoreboard |
| | `links.quiz` | 測驗 | Quiz |
| | `links.matchmaker` | 對戰分配 | Matchmaker |
| `account` | `signIn` | 登入 | Sign in |
| | `signOut` | 登出 | Sign out |
| | `signedInAs` | 已登入：{name} | Signed in as {name} |
| `login` | `metaTitle` | 登入 \| 匹克球指南 | Sign In \| Pickleball Guide |
| | `unavailable` | 此環境未開放登入 | Sign-in is not available in this environment |
| | `invalidCredentials` | 帳號或密碼錯誤 | Incorrect email or password |
| | `failed` | 登入失敗，請稍後再試 | Sign-in failed. Please try again later. |
| | `googleFailed` | Google 登入失敗，請稍後再試 | Google sign-in failed. Please try again later. |
| | `googleSignIn` | 使用 Google 登入 | Sign in with Google |
| | `backHome` | 回首頁 | Back to home |
| | `email` | 電子郵件 | Email |
| | `password` | 密碼 | Password |
| `sync` | `loading` | 正在載入雲端資料… | Loading cloud data… |
| | `retrying` | 尚未儲存到雲端，將自動重試 | Not saved to the cloud yet. Retrying automatically. |
| | `conflict` | 資料已在其他裝置更新，已重新載入最新資料 | Your data was updated on another device. The latest data has been reloaded. |
| | `loadFailed` | 無法載入雲端資料，請重新整理頁面 | Couldn't load cloud data. Please refresh the page. |
| | `rejected` | 雲端拒絕儲存，請重新整理頁面 | The cloud rejected the save. Please refresh the page. |
| | `dataPending` | 正在載入資料… | Loading data… |
| | `localFallbackAction` | 先用這台裝置的資料 | Use data on this device for now |
| `localFallback` | `notice` | 目前連不上雲端，修改只會存在這台裝置。重新整理會再次連線雲端，請先到「資料」頁匯出 JSON 備份，連線後再選擇備份檔匯入雲端 | Can't reach the cloud right now, so changes are saved only on this device. Refreshing will reconnect to the cloud, so first export a JSON backup on the Data page, then import the backup file to the cloud after reconnecting. |
| `scoreboard` | `metaTitle` | 計分板 \| 匹克球指南 | Scoreboard \| Pickleball Guide |
| | `metaDescription` | 支援單打與雙打的匹克球 Traditional 計分器 | Pickleball scorekeeper with traditional (side-out) scoring for singles and doubles |
| `tour` | `metaTitle` | 匹克球新手完全入門 · 互動體驗 \| 匹克球指南 | Pickleball for Beginners · Interactive Tour \| Pickleball Guide |
| | `metaDescription` | 用捲動的方式快速看完匹克球規則與器材重點，6 個互動場景帶你 5 分鐘上手 | Scroll through the key pickleball rules and gear in 6 interactive scenes and get started in 5 minutes |
| `quiz` | `metaTitle` | 規則隨堂測驗 \| 匹克球指南 | Rules Quiz \| Pickleball Guide |
| | `metaDescription` | 從 25 道題庫中隨機抽 10 題，測驗你對匹克球規則的掌握程度 | Test your knowledge of pickleball rules with 10 random questions from a bank of 25 |

（表格中的 `\|` 是 Markdown 跳脫，JSON 值為 `|`。）

- `account` 由 `AccountEntry` 與 `LoginForm` 共用：登入頁的送出鈕「登入」、登出鈕「登出」、「已登入：<name>」與 navbar 是同一組字，分兩份會各自演化
- `LoginForm` 的已登入文字目前是 `已登入：{session.user.name}`（JSX 內插），改為 `t("signedInAs", { name })`；`AccountEntry` 的 `title` 同
- `scoreboard`、`tour`、`quiz` 目前只有 metadata，是 server-only namespace；L4（scoreboard）、L7（tour）、L8（quiz）翻頁面本文時在同一 namespace 下加 key，若需要給 client 元件，再登記進 `CLIENT_NAMESPACES`
- `sync.dataPending`、`sync.localFallbackAction` 與五個狀態文案同屬 `sync`：三者都由 `SyncStatusNotice` 呈現，放一起讓元件只要一個 `useTranslations("sync")`
- `localFallback` 獨立成 namespace：`LocalFallbackBanner` 在文件外殼（每頁都有），`sync` 只在 matchmaker 與 scoreboard 才需要；拆開才能讓首頁不帶 `sync`

**新詞彙**（coordinator 已於 2026-12-05 補進 runbook「術語表」，`9b22c0c`；下表為本棒用法說明）：

| 中文 | 英文 | 備註 |
|---|---|---|
| 登入／登出 | Sign in／Sign out | 動詞、按鈕；頁面標題用 Title Case「Sign In」 |
| 已登入：<name> | Signed in as <name> | |
| 電子郵件 | Email | 欄位 label |
| 密碼 | Password | |
| 回首頁 | Back to home | 與 L1 `notFound.backHome` 一致 |
| 完整體驗 | Tour | navbar；頁面標題為「Interactive Tour」 |
| 互動體驗 | Interactive Tour | |
| 規則隨堂測驗 | Rules Quiz | |
| 新手完全入門 | Pickleball for Beginners | 與 L1 `site.metaTitle` 用語一致 |
| Traditional 計分 | traditional (side-out) scoring | |
| 計分器 | scorekeeper | |
| 雲端 | the cloud | 句中用法（術語表另有「本機資料／雲端 data on this device／cloud」） |
| 重新整理（頁面） | refresh | |
| 先用這台裝置的資料 | Use data on this device for now | 與詞彙表「本機資料 data on this device」一致 |
| 自動重試 | retry automatically | |

**Alternatives considered**：

- 登入頁的「登入」「登出」放在 `login` namespace：與 navbar 重複兩份。
- `sync` 拆為 `sync.status.*` 與 `sync.pending`：深度增加但沒有第二個使用者，不值得。

### Decision: client namespace 範圍與巢狀 provider

**Choice**：`i18n/client-namespaces.ts`：

```ts
export const CLIENT_NAMESPACES = {
	shell: ["navbar", "account", "localFallback"],
	login: ["account", "login"],
	matchmaker: ["sync"],
	scoreboard: ["sync"],
} as const satisfies Record<string, readonly Namespace[]>;
```

- `shell`：`app/site-document.tsx` 已以 `CLIENT_NAMESPACES.shell` 呼叫 `pickMessages`，**該檔不改**
- `login`：`app/[locale]/login/page.tsx` 以 `getMessages()` ＋ `pickMessages(messages, CLIENT_NAMESPACES.login)` 包一層 `NextIntlClientProvider`。因巢狀 provider 整包取代上層，`account` MUST 再列一次（`LoginForm` 用到）
- `matchmaker`：`app/[locale]/matchmaker/layout.tsx`（server）包住 `MatchmakerTabs` 與 `children`；`/matchmaker`、`/players`、`/history`、`/data`、`/stats` 五頁的同步提示都在其下
- `scoreboard`：`app/[locale]/scoreboard/page.tsx` 包住 `<Scoreboard>`
- 巢狀 provider 內的 client 元件仍要用 `shell` 的 namespace 嗎？不用：navbar 與 banner 在 `site-document.tsx` 的 provider 下，不在頁面 provider 內

使用 `SyncStatusNotice` 的元件經 grep 確認只在上述兩處渲染：`app/[locale]/matchmaker/{page,players/page}.tsx`、`components/matchmaker/{HistoryModeSwitch,HistoryView,RemoteHistoryView,JsonBackupSection,HistoryCsvSection,RosterCsvImportSection,LocalStatsContent,RemoteStatsContent}.tsx`（皆在 matchmaker 區段）與 `components/scoreboard/Scoreboard.tsx`。

**與 L3（`core-error-codes`）的分工（coordinator 2026-12-05 裁定，runbook「Wave 2 交叉檢查與裁定」）**：

- 合併順序 **L2 先、L3 後**。最終形狀為 `CLIENT_NAMESPACES.matchmaker = ["sync", "errors"]`
- **L2**：在既有的 `app/[locale]/matchmaker/layout.tsx`（目前只有 `setRequestLocale` 與 `MatchmakerTabs`）加上巢狀 `NextIntlClientProvider`，以 `getMessages()`＋`pickMessages(messages, CLIENT_NAMESPACES.matchmaker)` 包住 `MatchmakerTabs` 與 `children`，並定義 `matchmaker: ["sync"]`；同時建立 `scoreboard: ["sync"]`
- **L2 不建立 `SHELL` 常數**，`matchmaker` 也不展開 `shell`：navbar 與 `LocalFallbackBanner` 在 `site-document.tsx` 的 provider 下，不在 matchmaker provider 內，展開只會多送三個用不到的 namespace
- **L3**：以 L2 合併後的 `main` 為底，只在 `matchmaker` 陣列追加 `"errors"`（不再新增 provider、不建 `SHELL`）；L3 的 i18n delta 以 L2 封存後的主 spec「client 元件只收到所需的 namespace」原文重寫。`scoreboard` 範圍不含 `errors`（L3 的前端接線只做對戰頁）
- 本棒 Risks 與 tasks 1.2／1.4 依此順序撰寫；L3 artifact 的同步由 coordinator 處理，本棒不改 L3 目錄

**跨棒注意**（寫進 `nextjs-pickball/CLAUDE.md`）：L5／L6 在 matchmaker 子頁再包一層 provider 時，該層範圍陣列 MUST 含 `sync`（以及 L3 加入的 `errors`）；新增範圍時逐項列出 namespace，不展開其他範圍。

**Rationale**：L1 的決策是「每個路由只傳該頁需要的 namespace」；`sync` 七個字串放進 `shell` 會讓首頁、tour、quiz 都帶同步文案（目前那些頁沒有任何同步提示）。

**Alternatives considered**：

- `sync` 放進 `shell`：最簡單、不必改 matchmaker layout 與 scoreboard page，但違反 L1 的裁切原則，且 L4～L6 仍要處理同一個問題。coordinator 2026-12-05 裁定採巢狀 provider，不採此案。
- 每個用到 `SyncStatusNotice` 的元件各自包 provider：client 元件無法呼叫 `getMessages`，做不到。

### Decision: 各頁 metadata 經 `i18n/page-metadata.ts` 依語系產生

**Choice**：

```ts
// i18n/page-metadata.ts
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

type PageNamespace = "login" | "scoreboard" | "tour" | "quiz" | "health" | "notFound";

export async function pageMetadata(
	locale: Locale,
	namespace: PageNamespace,
	extra: Pick<Metadata, "robots"> = {},
): Promise<Metadata> {
	const t = await getTranslations({ locale, namespace });
	const metadata: Metadata = { title: t("metaTitle"), ...extra };
	if (t.has("metaDescription")) {
		metadata.description = t("metaDescription");
	}
	return metadata;
}
```

各頁：

```ts
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "login", { robots: { index: false, follow: false } });
}
```

- `login`、`health` 帶 `robots: { index: false, follow: false }`；`scoreboard`、`tour`、`quiz` 不帶，**回傳物件不得出現 `robots` key**：Next 的 metadata 是淺層合併，頁面若回傳 `robots: undefined` 會蓋掉 layout 依語系給的 `robotsForLocale`（`/en` 的 noindex）
- `PageNamespace` 寫死成聯集型別，而不是 `keyof Messages`：只有含 `metaTitle` 的 namespace 才合法，新增頁面時在此加一筆。聯集內的每個 namespace 都必須已存在於 `zh-TW.json`（`global.d.ts` 讓 `getTranslations` 的 `namespace` 受型別檢查），因此 tasks 2.4 建立 helper 時一次加入 `login`、`scoreboard`、`tour`、`quiz` 四個 namespace 的 metadata key
- 型別風險：`namespace` 為聯集時，`t` 與 `t.has` 的 key 型別可能收斂為各 namespace 的共同 key（`metaTitle`），`t.has("metaDescription")` 可能無法通過 `tsc`（use-intl 4.15.1 的 `has<TargetKey extends NamespacedMessageKeys<…>>`）。tasks 1.3 ⑤ 先驗證；不通過時在 helper 內以單一處型別斷言收斂（例如把 `t` 視為接受 `"metaTitle" | "metaDescription"` 的 translator），不改函式簽章與行為，結論記入 Open Questions
- `not-found.tsx`：同樣改為 `generateMetadata`。Next 16.2.9 `resolve-metadata.js` 的 `getDefinedMetadata` 對 not-found 這類 error convention 模組也會呼叫 `generateMetadata`，props 帶該 segment 的 `params`。apply 時先以 Context7／原始碼確認 not-found 的 `params` 實際有值；若沒有，改用 `getLocale()` 取語系（server 替身已提供），結果記入 tasks 1.3
- `health/page.tsx`、`not-found.tsx` 刪除 `import zhTW from "@/messages/zh-TW.json"`
- `app/[locale]/layout.tsx` 的 `site` metadata 與 `global-not-found.tsx` 已是 `generateMetadata`，不改
- 首頁、matchmaker 各頁沒有自己的 metadata（沿用 layout 的 `site`），不新增
- 已以 Context7 確認：靜態渲染的頁面在 `generateMetadata` 內以 `getTranslations({ locale, namespace })` 傳入 `locale` 是 next-intl 文件的建議寫法；審查時另讀 `node_modules` 內 use-intl 4.15.1 的原始碼確認 `t.has(key)` 只做路徑解析、不呼叫 `onError`（namespace 不存在時回 `false`）

**Rationale**：L1 決策已把 `<title>` 固定命名為 `metaTitle`、description 為 `metaDescription`，一個 helper 就能涵蓋所有頁面；五個頁面各寫一份 `getTranslations` 會重複，且容易漏掉「沒有 description 時不輸出」這種細節。

**Alternatives considered**：

- 各頁自寫 `generateMetadata`、不抽 helper：六份幾乎相同的程式碼。
- helper 接受 `Metadata` 全部欄位當 `extra`：目前只有 `robots` 有需求，開放全部欄位會讓 `title` 被意外覆蓋。
- 在 `app/[locale]/layout.tsx` 用 `title.template`（`%s | 匹克球指南`）：要改所有 `metaTitle` 的值與既有測試對完整標題的斷言，且 `global-not-found` 不在該 layout 下，範圍超出本棒。

### Decision: navbar 英文連結的窄螢幕字級

**Choice**：`SiteNavbar` 依 `useLocale()` 判斷，英文時五個連結額外加 `max-sm:text-xs max-sm:tracking-tight`；中文 class 0 變動。`NAV_ITEM_BASE` 不改（帳號入口是圖示，寬度不受語系影響）。

**估算**（Noto Sans 拉丁字寬約 0.55em，`text-sm` 14px）：中文五個連結共 15 字 × 14px ≈ 210px，site-navbar spec 記載 320px 餘裕 10px、375px 餘裕 13px。英文「Home／Tour／Scoreboard／Quiz／Matchmaker」共 32 字元，`text-sm` 約 245～260px，超出約 40px；`text-xs`（12px）約 211～223px，再加 `tracking-tight`（−0.025em × 32 字 ≈ −10px）約 201～213px，320px 與 375px 估計餘裕 0～10px。

估算有誤差，實際以 E2E「英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內」在合併前 gate 判定。gate 若失敗，依序採取（由 leader 決定，不必回頭改 spec 的情境）：① 英文 `max-[375px]:` 再降為 `text-[11px]`；② 仍不足則回報協調者裁決是否縮短英文連結（例如「Scoreboard」→「Score」，需改詞彙表）。

**Rationale**：site-navbar spec 的立場是「不收合、不橫向捲動」，英文字長比中文多，只能縮字級或縮文案；縮字級不改詞彙表，且只影響 `< sm`。

**Alternatives considered**：

- 不處理、等 gate 失敗再說：英文 `text-sm` 估計超出 40px，幾乎確定會在 320px 切出視口。
- 中英一律 `text-xs`：中文已通過既有 navbar-rwd 驗收，沒有理由改。
- 英文窄螢幕改漢堡選單：違反 site-navbar「窄螢幕導航呈現」。

### Decision: 合併重複匯入（L1 留下的整理項）

**Choice**：`SiteNavbar.tsx` 與 `MatchmakerTabs.tsx` 的 `import { Link } from "@/i18n/navigation"; import { usePathname } from "@/i18n/navigation";` 合併為一行。`MatchmakerTabs.tsx` 只動這一行（它不在本棒的翻譯範圍，本文仍由 L5 處理）。

**Rationale**：runbook「L1 留給後續各棒」點名 L2；純格式、無行為，放在 navbar 組一起做。屬 refactor，不需紅燈。

### Decision: server 端翻譯替身與 `onError`

**Choice**：

- `tests/i18n-mock.ts` 新增 `createNextIntlServerMock(actualServer, createTranslator)`，回傳 `{ ...actualServer, getTranslations, getLocale, getMessages, setRequestLocale }`：
  - `getTranslations(arg?)`：`arg` 為字串時當 namespace、為物件時取 `{ locale, namespace }`；未指定 `locale` 時用目前測試語系；回傳 `createTranslator({ locale, messages, namespace, onError })`（`async`）
  - `getLocale()` 回目前測試語系；`getMessages()` 回該語系的整份翻譯；`setRequestLocale` 為 no-op
- `tests/setup.ts` 新增 `vi.mock("next-intl/server", async (importOriginal) => createNextIntlServerMock(await importOriginal(), (await vi.importActual<ActualNextIntl>("next-intl")).createTranslator))`。`i18n-mock.ts` 仍不匯入 `"next-intl"`（L1 記錄的循環等待問題）
- `useTranslations` 與 server 版 `getTranslations` 的 translator 都帶 `onError: (error) => { throw error; }`：缺 key（`MISSING_MESSAGE`）或缺 ICU 參數（`FORMATTING_ERROR`）時測試直接失敗。L1 的替身在缺 key 時只印 console 並回傳 key 路徑，英文測試若打錯 key 會「綠燈但畫面是 key 路徑」
- `onError` 丟出的錯誤是否會穿過 `createTranslator` 傳到呼叫端，Context7 文件沒有寫明；審查時讀 use-intl 4.15.1 原始碼（`initializeConfig-*.js` 的 `getFallbackFromErrorAndNotify`），`onError` 在 `try` 區塊之外呼叫，丟出的錯誤會直接傳到呼叫端。apply 仍以 tasks 1.3 ① 與 2.1 的紅燈測試實證；若被吞掉，改為在替身包一層：呼叫 `t` 前先 `t.has(key)`，不存在就丟錯（ICU 參數缺漏另以 `getMessageFallback` 丟錯）。結果記入 tasks 2.1
- 已知影響：目前有 3 個既有測試匯入會呼叫 `next-intl/server` 的模組（`not-found`、`health/page`、`login/page`），但只取模組層的值，未呼叫 server API；加入全域 mock 後照常載入

**Rationale**：`generateMetadata` 要在單元測試呼叫，就需要 server 版的翻譯函式；做成全域替身與 L1 的 client 替身同一模式，測試檔不必各自 mock。`onError` 丟錯是 L1 design「測試替身的已知落差」中列給 L2 的評估項，英文斷言大量出現後，這是唯一能抓到打錯 key 的機制。

**Alternatives considered**：

- 每個 metadata 測試各自 `vi.mock("next-intl/server")`：重複且容易寫出與真實行為不同的替身。
- 不加 `onError`、靠 `messages.test.ts` 的 parity：parity 只保證兩份翻譯檔 key 相同，不保證程式碼用到的 key 存在。

### Decision: TDD 的紅燈來源

**Choice**：

| 項目 | 紅燈來源 |
|---|---|
| server 替身、`onError` | 新測試 `tests/i18n-server-mock.test.ts`：`next-intl/server` 未被 mock 時 `getTranslations` 在測試環境無法使用（或無法依指定語系回傳）；缺 key 時 L1 替身不丟錯 |
| `pageMetadata` | 新測試 `i18n/page-metadata.test.ts` 匯入尚不存在的模組 |
| 各頁 metadata | 新測試 `app/[locale]/metadata.test.ts` 呼叫尚不存在的 `generateMetadata`（metadata key 已在 2.4 隨 helper 加入，紅燈只來自匯出不存在） |
| navbar、帳號入口、登入頁、同步提示 | 各 `*.en.test.tsx`：`setTestLocale("en")` 後元件仍是寫死的中文 |
| `syncStatusMessageKey` | 新測試 `lib/sync/sync-status.keys.test.ts` 匯入尚不存在的函式；「不匯入 next-intl」的原始碼檢查在範式落地前是綠燈 → 誠實標註為 regression guard |
| 允許清單 | 先刪 6 項 → `hardcodedHan.test.ts` 紅（漢字未在清單內）；搬完字串 → 綠 |
| 翻譯檔 parity | `messages.test.ts` 既有測試：中文先加 key、英文未加時紅（不另寫新測試） |

既有 3 個 metadata 測試改寫取值方式後，在 `generateMetadata` 尚未實作前會紅（匯入不存在的匯出），實作後綠；這是同一組紅燈，不另計。

只改 import 來源的 10 個既有測試檔（見下方清單）與 `tests/zh-text/sync-status.ts` 在同一個 GREEN commit（tasks 6.4）建立與改向，前後皆綠，屬 **regression guard**，不宣稱紅燈。

### Decision: E2E 與執行時機

**Choice**：新增 `tests/e2e/i18n/{metadata,navbar,login,sync,namespaces}.spec.ts`（`i18n` project，Desktop Chrome；navbar 的窄螢幕情境以 `test.use({ viewport })` 或 `page.setViewportSize` 切換寬度）。所有 E2E 標註為「E2E 驗收（合併前 gate）」：實作期間 tasks **只**跑 `tsc` 與 `playwright test --list`（確認可被收集、名稱正確），實際執行在合併前 gate 由協調者統一跑。

- 登入頁與帳號入口的 E2E 一律以 `page.route("**/api/session", ...)` 回固定的 session（GET 與其他 method 都攔），不依賴後端 `.dev.vars` 的登入方式設定
- 中日韓字元判定共用 `tests/cjk.ts` 的 `CJK_PATTERN`（`…` U+2026 不在範圍內，英文 `Loading cloud data…` 可通過）
- 既有 `tests/e2e/specs/data-pending.spec.ts` 與 `tests/e2e/user-data/roster-sync.spec.ts` 只改 import 來源（見下表），預期在 gate 照常綠

### Decision: OpenNext 預產頁改由靜態資源快取回應（L1 迴歸修正，tasks §9）

**Choice**：`nextjs-pickball/open-next.config.ts` 改為

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
```

`app/[locale]/layout.tsx` 的 `dynamicParams = false` 保留。coordinator 2026-12-05 裁定採「合併前發現」的方向 ②，併入本 change。

**查證**（leader，2026-12-05；Context7 `/websites/opennext_js` 的 Caching 指南「SSG site」一節，與 `node_modules/@opennextjs/cloudflare` 1.19.11 原始碼）：

- 官方對純 SSG 網站的建議設定即上方兩行：唯讀的 Workers Static Assets 快取＋快取攔截，不需要 Queue 與 Tag Cache；限制是不支援 revalidate。本站沒有任何 `revalidate`／ISR 頁面
- 匯入路徑：套件 `exports` 的 `"./*"` 對應 `dist/api/*.js`，`dist/api/overrides/incremental-cache/static-assets-incremental-cache.js` 存在，預設匯出的 `name` 為 `cf-static-assets-incremental-cache`。它以既有的 `ASSETS` binding 讀 `cdn-cgi/_next_cache/<buildId>/<key>.cache`（`cdn-cgi/` 下的資源只有 worker 讀得到，不會對外公開），`set`／`delete` 只記錯誤
- **不需要新 binding、遠端資源或 `wrangler.jsonc` 變更**：`ASSETS` binding 與 `.open-next/assets` 已存在
- **快取在 preview／deploy／upload 時填入，不在 build**：`populate-cache.js` 對這種快取只做 `cp .open-next/cache → .open-next/assets/cdn-cgi/_next_cache`；`opennextjs-cloudflare preview`、`deploy`、`upload` 都會先呼叫它。`next build`（`pnpm build`）不受影響
- **Workers Builds 部署設定不需變更**：Dashboard 的 deploy command 不在 repo 內，但三種可能都會填入快取——`opennextjs-cloudflare deploy`／`pnpm run deploy` 直接呼叫；`wrangler deploy`（本 repo 鎖定 4.99.0）偵測到 `next.config.*`＋`open-next.config.*`＋已安裝 `@opennextjs/cloudflare` 時會改呼叫 `opennextjs-cloudflare deploy`（`wrangler-dist/cli.js` 的 `maybeDelegateToOpenNextDeployCommand`）。上線後可在 deploy log 看到「Populating Workers static assets...」確認
- **對 ƒ 路由沒有影響**：快取攔截（`@opennextjs/aws` 的 `cacheInterceptor`）只處理 prerender manifest 的 `routes` 或 `dynamicRoutes` 正規式命中的路徑；即使命中，快取讀不到（ƒ 頁沒有 `.cache`）就交回 Next server，行為與現在相同。`/api/*` 不經語系中間件、也不在預產清單內
- **與 `dynamicParams = false`、`global-not-found` 的互動**：預產頁在攔截階段就由快取回應，不再進到 Next server 的即時渲染，所以不會被 `dynamicParams = false` 判為未匹配；未知網址（含 `/foo.txt`）讀不到快取，照舊交給 Next server，由 `dynamicParams = false`／`global-not-found` 回完整 404。以 C15 的 preview curl 矩陣驗收

**Why**：方向 ① 要移除 `dynamicParams = false`，會讓 `/foo.txt` 退化成 `__next_error__` 外殼（L1 verify 第 1 輪 S1）；方向 ② 只改一個設定檔，且是官方對 SSG 網站的建議設定，預產頁還省掉每次請求的渲染。

**Alternatives**：R2／KV 快取需要新建遠端資源，且本站不需要 revalidate，排除。

**TDD**：設定屬例外層；仍以 `nextjs-pickball/open-next.config.test.ts` 斷言預設匯出的 incrementalCache `name` 與 `enableCacheInterception`（修改前為 `"dummy"` 與 `false`，真紅）。實際行為只有 preview 驗得到，以 C15 為準。

## 既有測試檔變動清單

**coordinator 2026-12-05 核可**下列 16 項（第 16 項為 apply 期追加）（it／test 名稱與斷言不變；runbook「Wave 2 交叉檢查與裁定」）。除此之外，既有測試檔（`*.test.ts(x)`、`tests/**`、`tests/e2e/**`）SHALL NOT 有任何 diff。

| 檔案 | 變動 | 理由 |
|---|---|---|
| `app/[locale]/not-found.test.tsx` | it「404 頁匯出中文 metadata 標題」改為 `async`，取值由匯入 `metadata` 改為 `await generateMetadata({ params: Promise.resolve({ locale: "zh-TW" }) })`；斷言值不變；另一個 it 0 變動 | `metadata` 匯出不復存在（Next 不允許同時匯出 `metadata` 與 `generateMetadata`）；it 名稱保留 |
| `app/[locale]/health/page.test.ts` | it「/health 匯出 metadata 且 robots.index 為 false」與「/health metadata 具備可辨識的 title」同上改法；`dynamic` 的 it 0 變動 | 同上 |
| `app/[locale]/login/page.test.ts` | it「/login 匯出 metadata 且 robots.index 為 false」同上改法 | 同上 |
| `lib/sync/sync-status.test.ts` | `syncStatusMessage`、`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE` 改自 `@/tests/zh-text/sync-status` 匯入；其餘匯入（`isContentBlocked`、`localDataStatus` 等）與斷言 0 變動 | 四個名稱已自 `sync-status.ts` 移除；見「既有測試以 `tests/zh-text/...` 取得中文比對值」 |
| `components/sync/SyncStatusNotice.test.tsx` | 只改上述名稱的 import 來源 | 同上 |
| `components/sync/LocalFallbackBanner.test.tsx` | 同上 | 同上 |
| `components/matchmaker/HistoryModeSwitch.test.tsx` | 同上 | 同上 |
| `components/matchmaker/HistoryCsvSection.test.tsx` | 同上 | 同上 |
| `components/matchmaker/JsonBackupSection.test.tsx` | 同上 | 同上 |
| `components/matchmaker/RosterCsvImportSection.test.tsx` | 同上 | 同上 |
| `app/[locale]/matchmaker/page.test.tsx` | 同上 | 同上 |
| `tests/e2e/specs/data-pending.spec.ts` | 同上 | 同上（spec 原文要求「E2E MUST 匯入常數，不抄字面值」，改為匯入 `tests/zh-text` 的常數仍符合） |
| `tests/e2e/user-data/roster-sync.spec.ts` | 同上 | 同上 |
| `tests/setup.ts` | 新增 `vi.mock("next-intl/server")` | 測試基礎建設（TDD 例外層 `tests/**`） |
| `tests/i18n-mock.ts` | 新增 `createNextIntlServerMock`；`createNextIntlMock` 的 `useTranslations` 加 `onError` | 同上；L1 留下的評估項 |
| `components/auth/LoginForm.locale.test.tsx` | 只改第 37 行（輔助函式 `clickGoogleButton`）的按鈕查詢：`screen.getByRole("button", { name: "使用 Google 登入" })` → `screen.getByRole("button", { name: /Google/ })`；it 名稱、斷言、其他行 0 變動 | **coordinator 2026-12-05 核可（apply 期追加）**：英文 it 先 `setTestLocale("en")`，依 auth「英文語系的登入頁」按鈕名稱必須為「Sign in with Google」，原中文名稱查詢必然找不到；改為中英皆含的「Google」（見 Open Questions「BLOCKED：D 組 5.2…」） |

`messages/messages.test.ts`、`i18n/hardcodedHan.test.ts`、`SiteNavbar.test.tsx`、`AccountEntry` 的既有測試、`LoginForm.test.tsx`、`navbar-rwd.spec.ts`、`auth-session.spec.ts`、`navbar-account-entry.spec.ts` 皆 0 變動（中文值逐字不變，預設測試語系為 `zh-TW`）。`i18n/hardcoded-han-allowlist.ts` 不是測試檔（只刪 6 項）。

## Risks / Trade-offs

- [英文 navbar 在 320px／375px 仍切出視口] → 已預先縮字級；gate 失敗時依 navbar 決策的 ①② 處置，不改 spec 的情境
- [`onError` 丟錯沒有穿過 `createTranslator`] → tasks 2.1 紅燈測試會直接驗出；替代實作已寫在決策中
- [加了 `onError` 後，既有測試因隱藏的缺 key 而轉紅] → 這正是要抓的問題；若發生，屬既有程式碼的缺 key，修翻譯檔或程式碼（不改測試），並記入 tasks
- [not-found 的 `generateMetadata` 拿不到 `params`] → 改用 `getLocale()`；兩種寫法都由 `metadata.test.ts` 與 metadata E2E 的 404 情境驗證
- [巢狀 provider 漏列 namespace] → next-intl 會在 console 報 `MISSING_MESSAGE`；E2E 的 console 監看與 `/en/matchmaker`、`/en/scoreboard` 的 sync E2E 會抓到
- [`login.metaTitle` 隨 `login` 範圍送到 client] → 多約 30 bytes；為了一個 key 拆 namespace 不划算，接受
- [`/en/scoreboard` 的 HTML 多帶 `sync` 七個字串] → 該頁本來就會顯示同步提示，屬必要
- [Workers Builds 的 deploy command 若不經 OpenNext（例如舊版 wrangler 或自訂指令）] → 快取不會被填入，預產頁回到即時渲染、在正式站 404；repo 內無法驗證 Dashboard 設定，push 後檢查 deploy log 有「Populating Workers static assets...」，並 curl 正式站 `/` 與 `/en`
- [之後加入 revalidate／ISR 頁面] → 靜態資源快取為唯讀，需改用 R2 快取（要建遠端資源），屆時另開 change
- [與 L3 的重疊檔案：`messages/*.json`、`client-namespaces.ts`、允許清單、`tests/i18n-mock.ts`、`app/[locale]/matchmaker/layout.tsx`、主 spec `i18n`] → coordinator 裁定 L2 先合併、L3 以 L2 合併後的 `main` 為底開分支，本棒不需 rebase；L3 在 `matchmaker` 陣列追加 `"errors"`（見「client namespace 範圍與巢狀 provider」）

## Migration Plan

純前端、無資料遷移。部署後中文頁面零差異；`/en/...` 外殼變英文（`/en` 仍無入口且 noindex）。回滾 = revert 合併 commit。

## Open Questions

> propose 時列給 coordinator 的五項已於 2026-12-05 裁定（runbook「Wave 2 交叉檢查與裁定」），結論如下；apply 期間 tasks 1.2～1.4 的查證結果續寫在本節。

1. **既有測試檔變動（已核可）**：「既有測試檔變動清單」的 16 項（3 個 metadata 測試改取值方式、10 個只改 import 來源、`tests/setup.ts`、`tests/i18n-mock.ts`，以及 apply 期追加的 `LoginForm.locale.test.tsx` 一行查詢）由 coordinator 核可，it 名稱與斷言不變。
2. **參數欄位名稱（採預設）**：key＋參數描述的欄位定為 `params`。L3 的核心錯誤採扁平的 `errorCode`／`errorParams`，方向一致；本棒不建立 `MessageDescriptor`，第一個需要參數的棒依範式建立。
3. **`sync` 的位置與 L3 的 `matchmaker` 範圍（已裁定）**：`sync` 走巢狀 provider；最終形狀 `matchmaker: ["sync", "errors"]`，L2 先合併、建立 provider 並定 `["sync"]`，L3 只追加 `"errors"`、不建 `SHELL`。分工全文見「client namespace 範圍與巢狀 provider」。
4. **metadata 既有 it 名稱（保留）**：「/login 匯出 metadata 且 robots.index 為 false」等 3 檔的 it 名稱保留，主 spec 的驗收錨點不變。
5. **新詞彙（已補表）**：coordinator 已補進 runbook「術語表」（`9b22c0c`）。

### apply 階段查證結果（leader，2026-12-05）

- **1.2 對齊 main**：主 spec 自 propose 時（`9b992d7`）至分支起點（`38f5256`）`git diff --stat -- openspec/specs` 為空（最後變動為 L1 封存 `f918806`，早於 propose）。以 python difflib 逐條比對 11 個 MODIFIED Requirement（`api-connectivity` 1、`auth` 1、`i18n` 1、`quiz` 1、`scoreboard` 1、`site-not-found` 2、`user-data-sync` 3）與主 spec：標題皆存在於主 spec，所有差異都是本 change 刻意修改處（`metadata` → `generateMetadata`、`syncStatusMessage` → `syncStatusMessageKey`、三個常數改為翻譯 key 與 `tests/zh-text/`、`CLIENT_NAMESPACES` 四個範圍與首頁情境、404 的 navbar 敘述）。無需重新套用；`DO_NOT_TRACK=1 openspec validate i18n-site-shell --strict` 通過。
- **1.3 查證**（Context7 `/amannn/next-intl` 現行文件＋`node_modules` 原始碼；use-intl 4.15.1、next 16.2.9）：
  ① **`onError` 丟出的錯誤會傳到呼叫端**：`use-intl/dist/esm/development/initializeConfig-Ii9ZQd7L.js` 的 `getFallbackFromErrorAndNotify` 在第 97 行直接呼叫 `onError(error)`，呼叫點都在 `catch` 區塊內（缺 key 的 `resolvePath` 失敗、`formatMessage` 失敗），不在任何 `try` 之內，因此 `onError` 內 `throw` 會穿出 `t()`。Context7 文件只寫「預設印 console 並回傳 `namespace.key`」，未寫丟錯行為，以原始碼為準。與 design 一致，不需備案。
  ② **`t.has` 不觸發 `onError`**：第 207–217 行 `translateFn.has` 只呼叫 `resolvePath` 並以 `try/catch` 回 `true`／`false`，不經 `getFallbackFromErrorAndNotify`。與 design 一致。
  ③ **not-found 的 `generateMetadata` 會收到 `params`**：`next/dist/lib/metadata/resolve-metadata.js` 的 `resolveMetadataItemsImpl`（第 500–522 行）以該 segment 累積的 `currentParams` 建 `props = { params }`，`collectMetadata` 在 `errorConvention` 為 not-found 時以同一份 `props` 呼叫 `getDefinedMetadata(errorMod, props)`（第 438–445 行），`getDefinedMetadata` 以 `createSegmentProps` 傳給 `mod.generateMetadata`（第 363–372 行）。`app/[locale]/not-found.tsx` 位於 `[locale]` segment 之下，`params` 含 `locale`。**採 `params` 寫法**，不需 `getLocale()` 備案。
  ④ **`next-intl/server` 可在 vitest（happy-dom）以 `importOriginal` 載入**：以暫存測試（已刪除、未 commit）`vi.mock("next-intl/server", async (importOriginal) => ({ ...(await importOriginal()), … }))` 後動態匯入，單檔 1 passed，無循環等待。
  ⑤ **`namespace` 為聯集時可通過 `tsc`，不需型別斷言**：以暫存檔（已刪除）對既有 `"site" | "notFound" | "health"`（只有 `site` 有 `metaDescription`）呼叫 `getTranslations({ locale, namespace })`，`t("metaTitle")`、`t.has("metaDescription")`、`t("metaDescription")` 皆 exit 0；對照組 `t("noSuchKey")`、`t.has("noSuchKey2")` 報 TS2345（仍受型別檢查）。注意：聯集下 key 型別為**各 namespace key 的聯集**（不是交集），例如 `t("title")` 在聯集下也會通過，型別無法擋「某頁 namespace 沒有該 key」——`pageMetadata` 只用 `metaTitle`（每個聯集成員都必須有）與以 `t.has` 保護的 `metaDescription`，執行期再由測試替身的 `onError` 抓缺 key。design 的型別備案不啟用。
- **1.4**：`/tmp/lock-fast.sh` 存在（與 `/tmp/heavy-lock.sh` 同一把鎖）。`main` 上 L3（`core-error-codes`）尚未合併：`openspec/changes/core-error-codes/` 只有 propose artifact、`archive/` 無該目錄、`main` 的 `client-namespaces.ts` 與 `messages/zh-TW.json` 無 `errors`。依裁定 L2 先合併，本棒不碰 L3 目錄。

### BLOCKED：D 組 5.2 需要改動清單外的既有測試檔（leader，2026-12-05；**已解除**：coordinator 同日核可為清單第 16 項，只改第 37 行為 `screen.getByRole("button", { name: /Google/ })`）

- **現象**：5.2 把 `LoginForm` 的文案改讀翻譯檔後，L1 的既有測試 `nextjs-pickball/components/auth/LoginForm.locale.test.tsx` 的 it「英文語系下 Google 登入的導回網址帶 /en 前綴」轉紅：該 it 先 `setTestLocale("en")`，再由檔內輔助函式 `clickGoogleButton()` 以 `screen.getByRole("button", { name: "使用 Google 登入" })` 找按鈕（第 37 行）；英文語系下按鈕依 spec 必須是「Sign in with Google」，因此找不到元素（`Unable to find an accessible element with the role "button" and name "使用 Google 登入"`）。同檔中文 it 不受影響。
- **判斷**：這是規格要求的行為（auth「英文語系的登入頁」），不是實作錯誤；產品端沒有可以讓該查詢通過又符合 spec 的寫法。propose 時「既有測試檔變動清單」漏列此檔（L1 寫該測試時按鈕文字不隨語系變）。依 execution-plan Escalation「需要修改 design『既有測試檔變動清單』以外的既有測試檔才能綠 → 停止回報 coordinator，屬範圍變更」，leader 停止，不自行核可。
- **建議修法（待核可）**：清單新增第 16 項 `components/auth/LoginForm.locale.test.tsx`，只改第 37 行的查詢為與語系無關的 `screen.getByRole("button", { name: /Google/ })`（中英文按鈕名稱都含「Google」），it 名稱、斷言、其餘 0 行變動。核可後同步 design「既有測試檔變動清單」（15 → 16 項）、test-plan 檔頭與 tasks 檔頭「授權改動的既有測試」的項數、proposal Impact 的項數。已以 grep 確認：其餘使用 `setTestLocale` 的既有測試（`app/[locale]/not-found.en.test.tsx`、`tests/i18n-mock.test.tsx`）與既有 E2E `tests/e2e/i18n/routing.spec.ts`（以 href 定位 banner 連結）不受本棒改動影響，預期 E 組不會再遇到同類問題。
- **目前狀態（續做者必讀）**：
  - HEAD 為 5.1 RED commit `b3ddceb`（新增 `LoginForm.en.test.tsx`、刪除允許清單 `components/auth/`、勾 5.1）。此狀態下 `pnpm -r exec tsc --noEmit` exit 0；前端 vitest 預期紅：`LoginForm.en.test.tsx` 3 條、`hardcodedHan`「原始碼中寫死的漢字都在允許清單內」（LoginForm.tsx 第 17～20、57、59、63、127、143、155、168 行）。
  - 5.2 的產品改動已完成但**未 commit**，存於 `git stash`：`stash@{0}`「L2 D 5.2 WIP（LoginForm 改讀翻譯檔；待 coordinator 核可 LoginForm.locale.test.tsx）」（備份 patch：`/tmp/i18n-l2-dispatch/D-5.2-wip.patch`，215 行）。內容：`messages/{zh-TW,en}.json` 的 `login` 補齊 9 個 key（文案依 design 表）、`LoginForm.tsx` 刪四個錯誤常數並改用 `useTranslations("login")`／`useTranslations("account")`、`client-namespaces.ts` 新增 `login: ["account", "login"]`、`app/[locale]/login/page.tsx` 以 `getMessages()`＋`pickMessages` 包巢狀 provider（metadata 未動）。Implementer 實測此狀態下 6 個相關測試檔 5 綠 1 紅（只有上述 it）、tsc exit 0、eslint 0 errors。**尚未經 Stage 1／2 審查。**
  - 續做順序：coordinator 核可 → `git stash pop` → 依核可修改 `LoginForm.locale.test.tsx` 第 37 行並同步 artifact 項數 → 5.2 單檔六檔綠、tsc → commit 5.2（`feat:`，勾 5.2）→ 5.3 E2E（只寫不跑）→ D 組 mutation、Stage 1（sonnet）、Stage 2（opus）→ E 組 → §7 → §8.1～8.7。A、B、C 三組已完成並經兩階段審查（紀錄見 tasks.md 各組紀錄）。

### 合併前發現：OpenNext preview 下所有 SSG 頁回 404（L1 既有問題，非本 change 引入；leader，2026-12-05；**已於 §9 修正**）

- **現象**：8.6 清 `.next` 後跑 preview，`/`、`/en`、`/login`、`/tour`、`/quiz`、`/matchmaker`（含子頁）與對應 `/en/*` 全部 404，回傳的是 not-found 頁（`x-opennext: 1`）。只有動態路由 `/scoreboard`、`/health`、`/api/*` 回 200。`next build` 的路由表正常，`.open-next/cache/<buildId>/` 也有各頁的 `.cache`。
- **不是 L2 引入**：把 `main`（`38f5256`）以 `git archive` 匯出到 `/tmp`（不建 worktree、不切分支），同樣 build＋preview，結果相同，SSG 頁全部 404。
- **根因（已實證）**：L1 的 `06fd522` 在 `app/[locale]/layout.tsx` 加了 `export const dynamicParams = false`。專案的 `open-next.config.ts` 沒有設定 incrementalCache，SSG 頁在 worker 內會改走即時渲染，再被 `dynamicParams = false` 判為未匹配。L1 的 8.6 preview 是在這個 commit 之前跑的，所以當時看到 200。在 `/tmp` 的 `main` 副本只把這一行註解掉後重 build，SSG 頁全部回 200；`/no-such-page`、`/foo.txt`、`/en/no-such` 仍回 404。`/foo.txt` 是否仍由 global-not-found 回完整 404 未逐項驗證。
- **影響**：正式站以 OpenNext 部署。若 `main` 現狀被 push，所有靜態頁在正式站很可能 404。E2E 跑的是 dev server，抓不到這個問題，只有 preview 抓得到。
- **本 change 不修**：`app/[locale]/layout.tsx` 不在 proposal Impact 內，修法也牽涉 L1 的 404 設計（帶副檔名網址的完整 404）。交 coordinator 裁定，可能的方向：
  - ① 拿掉 `dynamicParams = false`，帶副檔名網址改在 middleware 或 layout 處理；
  - ② 在 `open-next.config.ts` 設定 incrementalCache，讓預產頁從快取讀取；
  - ③ 其他做法。
  無論選哪一種，都要另開 change，並以 preview 的 curl 矩陣驗收。
- **8.6 C13 的驗法**：本 change 的 C13 改在 `/tmp` 的 HEAD 匯出副本上驗。副本套用同一個「拿掉 `dynamicParams`」的探針修改，只用來驗證 L2 內容；探針不進 repo。結果見 tasks 8.6。
- **裁定（coordinator，2026-12-05）**：採方向 ②，保留 `dynamicParams = false`（它讓 `/foo.txt` 回完整 404，見 L1 封存 design verify 第 1 輪 S1），修正**併入本 change** 為 tasks §9，不另開 change。
- **查證結果**：見 Decision「OpenNext 預產頁改由靜態資源快取回應」。要點：`@opennextjs/cloudflare` 1.19.11 提供 `overrides/incremental-cache/static-assets-incremental-cache`，是官方對 SSG 網站的建議設定；用既有 `ASSETS` binding，不需 R2／KV／D1 或 `wrangler.jsonc` 變更；快取在 `opennextjs-cloudflare preview／deploy／upload` 時填入，`wrangler deploy`（4.99.0）也會轉呼叫 OpenNext deploy，所以 Workers Builds 的 build／deploy command 不需變更；ƒ 路由與 `/api/*` 不受影響。
- **修法與 commit**：`00b7e33`（RED：`open-next.config.test.ts`）、`2f91874`（GREEN：`open-next.config.ts` 改用靜態資源快取＋`enableCacheInterception: true`）、`58c7ab5`（`nextjs-pickball/CLAUDE.md`）、`5a659b0`（縮排）。Stage 1、Stage 2 皆 APPROVED。
- **驗收（C15，repo 內、HEAD `5a659b0`）**：所有預產頁 200 且 `x-opennext-cache: HIT`、語系與 `<title>` 正確；ƒ 頁 200；`/zh-TW*` 307；`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz`、`/foo.txt` 皆 404 且為完整 404 頁（無 `__next_error__`）；`/api/health`、`/icon.svg` 200；無 `Set-Cookie`。逐項表格見 tasks 9.6；C13 在同一個 preview 上重驗通過（tasks 8.6）。
- **仍存風險**：CF Dashboard 的 deploy command 不在 repo 內，無法在本機驗證。push 後須確認 `nextjs-pickball` 的 deploy log 有「Populating Workers static assets...」，並 curl 正式站 `/`、`/en` 為 200（見 Risks）。

## Verify 處置紀錄

### 第 1 輪（0／2／3）

全部只改文件，由 coordinator 直接修正。

- **W1（warning，文件）**「非 React 模組以翻譯 key 回傳使用者文案」寫成全面性條文，但仍在允許清單的 `lib/scoreboard/`、`lib/matchmaker/`、`hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts` 還回傳中文，封存後主 spec 會描述不成立的現況。
  處置：修正。條文限定為「不在 `i18n/hardcoded-han-allowlist.ts` 內」的模組，並註明仍在清單者由負責移除該項的 change 依此改寫。
- **W2（warning，文件）**「push 後確認 OpenNext 快取已填入」只寫在會被封存的 design。
  處置：修正。`nextjs-pickball/CLAUDE.md` 的 OpenNext 段補「push 後必查」：deploy log 須出現「Populating Workers static assets...」、正式站 `/`、`/en` 皆 200；coordinator 另寫進 runbook S1 的 push 步驟。
- **S1（suggestion，文件）** test-plan 守門 it 的斷言描述仍是逐行比對、C9 未註明多行 import 需人工判讀。
  處置：修正（test-plan 兩處）。
- **S2（suggestion，文件）** runbook「Wave 2 交叉檢查與裁定」仍寫 L2 核可 15 項。
  處置：修正（coordinator 於 runbook 改為 16 項，第 16 項為 `LoginForm.locale.test.tsx`）。
- **S3（suggestion，文件）** `tests/e2e/i18n/routing.spec.ts:127` 註解「navbar 文案在 L1 仍為中文」已過時；該檔不在核可清單，本棒不改。
  處置：不改，記入 runbook「後續候選」，由之後動到該檔的棒（預期 L9）順手更正；測試以 href 定位，行為不受影響。

### 第 2 輪（0／0／4）

第 1 輪處置經核對皆已落實（S2、S3 在 runbook，本分支看不到屬正常）。本輪四條皆只改文件，由 coordinator 處理。

- **S1** test-plan C14／C15 間的空行讓表格斷開、C9 判準與補註矛盾。處置：修正（刪空行；C9 改為「多行 import 的成員行與 `} from` 行除外，人工判讀」）。
- **S2** README「部署前手動檢查清單」第 7、8 步沒涵蓋 preview 頁面狀態與 push 後快取檢查。處置：README 不在本 change Impact，記入 runbook，由 L9（本就負責更新 README 部署清單）補上。
- **S3** tasks E 組紀錄保留 `"i18n-site-shell"` 的理由寫錯。處置：修正理由（需同步改不在核可清單的 `hardcodedHan.test.ts` 的 `VALID_REMOVE_IN`）；清理已封存 change id 記入 runbook 後續候選。
- **S4** W1 修正後的條文路徑前綴不一致、design Decision 仍寫不限範圍。處置：修正（spec 補 `nextjs-pickball/` 前綴；design 加註允許清單除外）。

剩下的每一條都已在本處置紀錄內，依 runbook「verify 規則」2 提前收斂。verify 各輪：0／2／3 → 0／0／4。
