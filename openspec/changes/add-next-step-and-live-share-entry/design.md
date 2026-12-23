# Design: add-next-step-and-live-share-entry

## Context

撰寫時以工作樹（`pre-develop@a33a5dfc` 加上未 commit 的 Playwright 1.66 升級）讀碼查證。開工時前三個 change 已封存，tasks 1.1 會重新比對。以下路徑未註明者皆在 `nextjs-pickball/` 下。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 首頁結語 | `components/guide/Conclusion.tsx` 為 server component，三張文字卡、零連結 |
| 2 | 測驗結果 | `components/quiz/ResultScreen.tsx`：再試一次、（選用）只重考錯題、「回到指南」連結 |
| 3 | 互動體驗結尾 | `ClosingStage.tsx` 只有「回到完整指南」按鈕，以 `router.push("/", { transitionTypes: ["nav-back"] })` 返回 |
| 4 | 看板 | `LiveBoardView.tsx` 四種狀態的內容都沒有連結；頁首的全站導覽列（`app/site-document.tsx` 的 `SiteNavbar`）仍有「對戰分配」連到 `/matchmaker`；`/live` 只收到 `liveBoard` namespace |
| 5 | 分享對話框 | `LiveShareSection.tsx` 只有複製與 QR code；`requestSeq` 在關閉、換帳號、重新讀取、重新產生與停止時遞增，用來丟棄較早的回應 |
| 6 | 系統分享 | 產品程式碼中 `navigator.share` 只在 `components/scoreboard/recording/RecordingPanel.tsx` 使用 |
| 7 | 過場方向 | `SiteNavbar.tsx`、`NotFoundActions.tsx`：往首頁 `nav-back`，其他頁 `nav-forward` |
| 8 | server 端連結 | `CLAUDE.md` 規定 server component 不用 `Button asChild` 包 `@/i18n/navigation` 的 `Link`（Slot 遇到 suspend 會偶發 hydration 錯誤）；直接使用 `Link` 不經 Slot，不受影響。next-intl 4.16.3 的 `Link` 以 `...rest` 原樣轉傳 `transitionTypes` 給 `next/link`（讀 `node_modules/next-intl/dist/esm/development/navigation/shared/`） |
| 9 | 對話框高度 | `components/ui/dialog.tsx` 的 `DialogContent` 沒有高度上限與捲動。以 class 估算，375 寬時顯示連結的畫面約 618px 高，加上分享列約 720px，超過 667px 的視窗，上下會被裁掉且捲不到 |
| 10 | Web Share（MDN，經 Context7 查證） | 需要使用者點擊當下的啟用狀態；取消或沒有分享目標回 `AbortError`；另一次分享進行中再呼叫回 `InvalidStateError`；`text`、`url` 至少一個 |
| 11 | happy-dom 20.10.2 | `navigator` 沒有 `share`，所以既有 `LiveShareSection.test.tsx` 走不支援的分支，不需修改 |
| 12 | 單元測試的連結替身 | `tests/i18n-mock.ts` 的 `Link` 轉接 `next/link` 且不補 `/en` 前綴；`/en/...` 只能由 E2E 驗。替身以動態 import 取 `next/link`，測試檔可自行 `vi.mock("next/link")` 讀取 `transitionTypes` |
| 13 | 既有英文譯法 | 「安排對戰」：`matchStage.emptyStage.noPlayersDescription`（before arranging matches）與 `players.empty.description`（start arranging matches）都用 arrange matches，術語表尚未收錄。前往計分板：術語表「進入計分板」與 `matchStage.court.openScoreboard` 都是 Open scoreboard |

### 授權修改的既有測試

| 檔案 | 修改 | 原因 |
|---|---|---|
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新；差異只能是 `text` 與 `blocks` 中結語那一段，在「可以進去，但不能在裡面凌空打球」之後多出「做規則測驗開計分板安排球聚對戰」 | 結語多三個連結 |
| `app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新；差異只能是 `text` 與最後一個 `blocks` 結尾多出「測驗看看學會多少」 | 結尾多一個連結 |
| `tests/e2e/specs/scoreboard.spec.ts` | 「從首頁 Navbar 可進入 /scoreboard 並顯示雙方面板」的 `getByRole("link", { name: "計分板" })` 加 `exact: true` | 首頁多出「開計分板」，非精確比對會命中兩個 |
| `tests/e2e/specs/quiz.spec.ts` | 「A. 從 Navbar 點「測驗」連結進入 /quiz…」的 `getByRole("link", { name: "測驗" })` 加 `exact: true` | 首頁多出「做規則測驗」 |
| `tests/e2e/user-data/live-board.spec.ts` | 只在檔尾新增 1 個 test，既有 test 不動 | 登入態的分享 E2E 共用此檔的 helper |

`ariaLabels` 與 `emphasis` 有任何差異，或其他既有測試轉紅，都停下回報，不改測試遷就。

已逐一確認不受影響：`page.en.test.tsx`（以 `h2` 數量與 `.grid > div > div:nth-child(2)` 定位，所以新容器 MUST NOT 使用 `h2` 或 `grid`）；`ResultScreen*.test.tsx`（以 `button` 數量斷言，新入口是 link）；`LiveBoardView.test.tsx`（沒有斷言連結）；`scoreboard.spec.ts` 其餘三處與 `tests/e2e/recording/` 的「計分板」「測驗」定位（頁面在 `/scoreboard` 或作答中的 `/quiz`，沒有新入口）；`navbar-rwd`、`navbar-active`、`route-view-transition`（精確比對或限定導覽列）。

### 使用者可見文案

| key | zh-TW | en | 位置 |
|---|---|---|---|
| `guide.conclusion.quizLink` | 做規則測驗 | Take the rules quiz | `kitchenText` 之後 |
| `guide.conclusion.scoreboardLink` | 開計分板 | Open scoreboard | 同上 |
| `guide.conclusion.matchmakerLink` | 安排球聚對戰 | Arrange matches | 同上 |
| `quiz.result.openScoreboard` | 開計分板打一場 | Open scoreboard | `backToGuide` 之前 |
| `tour.quizLink` | 測驗看看學會多少 | Quiz yourself | `backToGuide` 之後 |
| `liveBoard.hostOwn` | 我也要安排球聚對戰 | Arrange matches for my session | 最後 |
| `matchStage.liveShare.share` | 分享 | Share | `copyFailed` 之後 |
| `matchStage.liveShare.shareNote` | 拿到連結的人不需登入就能看到看板，請只傳給參加的球友。 | Anyone with the link can view the board without signing in. Send it only to your players. | `share` 之後 |

「開計分板」沿用術語表「進入計分板」的 Open scoreboard，不另列新用語。「開計分板打一場」的英文不直譯：結果頁按鈕在 320px 寬約只有 220px 可放文字且不換行，較長的句子會溢出。看板頁文案不得出現 rating 或「強度」（既有 E2E 掃描）。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 安排（球聚）對戰 | arrange matches | 沿用站內既有譯法，入口文字與說明句相同；頁面名稱仍為 Matchmaker（來源 change `add-next-step-and-live-share-entry`） |
| 測驗看看學會多少 | Quiz yourself | 互動體驗結尾的測驗入口（來源同上） |
| 分享（系統分享鈕） | Share | 叫出系統分享選單；入口按鈕仍為 Share live board（來源同上） |

## Goals

- 讀完內容或看完看板的人，不必回到導覽列就能前往工具頁。
- 主揪在手機上一次點擊就能把看板連結送到聊天軟體。
- 提供之後各 change 可共用的文字／網址分享 helper。
- 既有按鈕、過場、看板公開範圍與不支援系統分享的裝置畫面不變。

## Non-Goals

- 看板公開欄位、分享碼位置、到期時間、noindex。
- 追蹤參數、點擊統計、賽後戰報頁、navbar、頁尾連結。
- 讓錄影存檔改用新的 helper（它分享的是檔案，退回方式是下載）。
- 既有複製鈕的行為。

## Decisions

### Decision D1：分享 helper 放在 `lib/share/share-text.ts`

**Choice**：

```ts
// 文字與網址的分享：優先用系統分享，不支援或失敗時改為複製。

export interface ShareTextPayload {
	text?: string;
	url?: string;
}

export interface ShareTextDeps {
	/** 對應 `navigator.share`；不存在代表瀏覽器不支援 */
	share?: (data: ShareTextPayload) => Promise<void>;
	/** 對應 `navigator.clipboard.writeText` */
	writeText?: (text: string) => Promise<void>;
}

/** `cancelled`：使用者取消，不是失敗；`failed`：分享與複製都沒有成功。 */
export type ShareTextResult = "shared" | "copied" | "cancelled" | "failed";

export async function shareText(payload: ShareTextPayload, deps: ShareTextDeps): Promise<ShareTextResult> {
	if (deps.share) {
		try {
			// 前面不可有 await：瀏覽器要求在使用者點擊的同一個呼叫堆疊內呼叫
			await deps.share(payload);
			return "shared";
		} catch (error) {
			// 取消不可改為複製，否則會覆寫使用者的剪貼簿
			if (error instanceof Error && error.name === "AbortError") return "cancelled";
		}
	}
	if (!deps.writeText) return "failed";
	try {
		await deps.writeText([payload.text, payload.url].filter(Boolean).join("\n"));
		return "copied";
	} catch {
		return "failed";
	}
}

/** 只帶入瀏覽器實際提供的功能；只能在瀏覽器端呼叫。 */
export function browserShareDeps(): ShareTextDeps {
	const deps: ShareTextDeps = {};
	if (typeof navigator.share === "function") {
		deps.share = (data) => navigator.share(data);
	}
	// 非 HTTPS 的頁面沒有 clipboard
	if (typeof navigator.clipboard?.writeText === "function") {
		deps.writeText = (text) => navigator.clipboard.writeText(text);
	}
	return deps;
}
```

**Rationale**：判斷方式與 `save-video.ts` 相同，相依可注入，單元測試不需要瀏覽器。`browserShareDeps` 放在同檔，之後使用的 change 不必各寫一份。

**Alternatives considered**：
- 沿用 `saveVideo`：它只收檔案，失敗時下載。不選。
- 匯出 `save-video.ts` 的 `isAbortError` 共用：會讓通用模組相依錄影模組；判斷只有一行，重寫即可。不選。
- `payload` 加 `title`：MDN 註明目標可能忽略，目前沒有使用者需要。需要時再加。不選。

### Decision D2：分享鈕放在連結列與 QR code 之間

**Choice**：`LiveShareSection.tsx` 的改動：

1. `State` 加 `sharing: boolean`，`INITIAL_STATE` 為 `false`；`Action` 加 `{ type: "shareStart" }` 與 `{ type: "shareEnd" }`：

```ts
case "view":
	// 換畫面一律結束進行中並清掉複製結果，舊連結的「已複製」不該留在新畫面
	return { view: action.view, busy: false, sharing: false, copy: "idle" };
case "shareStart":
	return { ...state, sharing: true, copy: "idle" };
case "shareEnd":
	return { ...state, sharing: false };
```

2. 新增 `const shareNoteId = useId();`，以及 `copyLink` 之後的函式：

```ts
async function shareLink(url: string) {
	const seq = requestSeq.current;
	// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，所以暫時停用按鈕
	dispatch({ type: "shareStart" });
	const result = await shareText({ url }, browserShareDeps());
	// 分享期間對話框已關閉或換成其他畫面
	if (seq !== requestSeq.current) return;
	dispatch({ type: "shareEnd" });
	// 分享成功或取消時不動複製結果：分享期間使用者可能已按過「複製連結」
	if (result === "copied" || result === "failed") dispatch({ type: "copy", copy: result });
}
```

3. `shown` 分支在連結區塊與 `<LiveShareQr>` 之間加入：

```tsx
{canShare && (
	<div className="flex flex-col items-start gap-1">
		<Button
			className="max-md:min-h-11"
			disabled={busy || state.sharing}
			aria-describedby={shareNoteId}
			onClick={() => void shareLink(url)}
		>
			{t("share")}
		</Button>
		<p id={shareNoteId} className="text-sm text-muted-foreground">
			{t("shareNote")}
		</p>
	</div>
)}
```

`const canShare = browserShareDeps().share !== undefined;` 寫在 `shown` 分支內。此分支只在使用者開啟對話框後於瀏覽器渲染，沒有 hydration 不一致的問題。

4. 對話框改為標題與關閉鈕固定、只捲動內文，結構與 `RollCallDialog` 相同：

```tsx
<DialogContent className="flex max-h-[90dvh] flex-col">
	<DialogHeader>{/* 既有標題與說明，不變 */}</DialogHeader>
	{/* 捲動容器會裁掉超出邊界的內容，留 4px 給按鈕與輸入框的焦點外框；負邊界讓位置不變 */}
	<div className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">{renderBody()}</div>
</DialogContent>
```

**Rationale**：用既有的 `requestSeq` 判斷晚到的結果，不另建機制；結果沿用既有的 `role="status"` 區域。只傳網址，是因為連結預覽由頁面 metadata 提供，且不同聊天軟體對「文字加網址」的處理不一致。提醒文字與建立前的說明不同句：建立前的說明只在未分享畫面出現，既有測試斷言顯示連結後不再出現。

**Alternatives considered**：
- 不支援的瀏覽器也顯示「分享」並直接複製：與旁邊的「複製連結」重複。不選。
- 以分享鈕取代複製鈕：桌面與部分聊天軟體仍需要複製。不選。
- 分享中改用 `aria-disabled` 保留焦點：同一對話框的其他按鈕都用 `disabled`，且分享選單開啟時焦點本來就在系統介面。不選。
- 直接在 `DialogContent` 加 `overflow-y-auto`：關閉鈕是框內的 `absolute`，會跟著內容捲走，捲到「停止分享」時看不到關閉鈕。不選。
- 高度上限加在共用的 `DialogContent`：會影響計分板的比賽結束對話框，超出範圍。不選。

### Decision D3：首頁結語用純 `Link`，維持 server component

**Choice**：`Conclusion.tsx` 匯入 `@/i18n/navigation` 的 `Link`，檔內新增常數，並在三張卡的 `div.grid` 之後加入容器：

```tsx
const nextStepLinks = [
	{ href: "/quiz", labelKey: "conclusion.quizLink" },
	{ href: "/scoreboard", labelKey: "conclusion.scoreboardLink" },
	{ href: "/matchmaker", labelKey: "conclusion.matchmakerLink" },
] as const;
```

```tsx
<div className="mt-10 flex flex-wrap justify-center gap-3">
	{nextStepLinks.map((link) => (
		<Link
			key={link.href}
			href={link.href}
			transitionTypes={["nav-forward"]}
			className="inline-flex min-h-11 items-center justify-center rounded-md border border-lime-400 px-5 py-2 text-sm font-semibold text-lime-400 transition-colors hover:bg-lime-400/10"
		>
			{t(link.labelKey)}
		</Link>
	))}
</div>
```

**Rationale**：`guide` namespace 不必送到前端；不經 Radix Slot，避開 Context 8 的問題。不加 `nav` 或 `aria-label`，首頁已有兩個 `nav`，也讓快照的無障礙名稱不變。

**Alternatives considered**：抽成 client 元件用 `Button asChild`（同 404 頁）：三個連結不需要 `Button` 的狀態，多一個檔案與 props 傳遞。不選。

### Decision D4：測驗結果頁與互動體驗結尾

**Choice**：`ResultScreen.tsx` 在「回到指南」的 `Button` 之前加入：

```tsx
<Button variant="outline" size="lg" className="w-full" asChild>
	<Link href="/scoreboard" transitionTypes={["nav-forward"]}>{t("result.openScoreboard")}</Link>
</Button>
```

`ClosingStage.tsx` 改為從 `@/i18n/navigation` 匯入 `Link, useRouter`，把既有 `Button`（內容與 class 一字不改）包進新容器，並在其後加入連結：

```tsx
<div className="flex flex-wrap items-center justify-center gap-3">
	{/* 既有的「回到完整指南」Button */}
	{/* 不用 outline 變體：它內建的 dark: 樣式在系統為深色模式時會蓋掉外框與透明底 */}
	<Button
		asChild
		className="h-auto min-h-9 max-w-full whitespace-normal border border-lime-400 bg-transparent text-lime-400 hover:bg-lime-400/10 hover:text-lime-300"
	>
		<Link href="/quiz" transitionTypes={["nav-forward"]}>{t("quizLink")}</Link>
	</Button>
</div>
```

**Rationale**：兩個檔案都是 client component，`Button asChild` 可用。橫向換行讓寬度足夠的視窗不增加高度。320×568 時估算：圖 163、間距 24、標題最多兩行 84、間距 24、兩列按鈕 84，共約 379px，可用高度為 512 − 56 ＝ 456px，放得下；實際由既有的 320px E2E 判定。

測驗入口沿用預設變體並覆寫顏色（與旁邊的返回按鈕相同），不用 `outline`：本站沒有深色主題，`dark:` 跟著系統設定生效，`outline` 內建的深色樣式不會被一般的 `border-*`、`bg-*` 覆寫。

**Alternatives considered**：
- 直向堆疊：手機橫放時高度已經不足，會多裁一列。不選。
- 保留 `outline`，再補三個 `dark:` 覆寫：變體日後增減深色樣式時要跟著改。不選。
- 用 `router.push` 的按鈕：連結可另開分頁、可預先載入。既有返回按鈕不動。不選。
- MODIFIED `quiz`「測驗 UI 呈現」：同批前一個 change 剛改過該條；ADDED 內註明該條的「兩個行動按鈕」不含本入口，即可避免數量不一致。不選。

### Decision D5：看板頁的開場入口

**Choice**：`LiveBoardView.tsx` 新增檔內元件，放在 `unavailable` 分支的最後，以及主分支的 `<BoardContent>` 之後（同一個非載入中的條件內）：

```tsx
// 看板是主持人傳給整群球友的頁面，看的人可能就是下一個開場的主持人。
function HostOwnLink() {
	const t = useTranslations("liveBoard");
	return (
		<Button asChild variant="outline" className="h-auto min-h-11 max-w-full self-start whitespace-normal">
			<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
				{t("hostOwn")}
			</Link>
		</Button>
	);
}
```

**Rationale**：載入中不顯示，避免伺服器輸出先出現連結又被內容往下推。連結是固定路徑，fragment 內的分享碼不會跟著帶走。

**Alternatives considered**：放在頁面最上方：會搶走看板內容的位置，球員是來看對戰的。不選。

### Decision D6：TDD 分層與預期紅燈

| 測試檔 | it 數 | 寫入時預期 | 失敗原因 |
|---|---|---|---|
| `lib/share/share-text.test.ts` | 5 | 整檔載入失敗（1 個檔案 failed、0 個 it 執行） | 模組不存在 |
| `components/matchmaker/LiveShareSection.share.test.tsx` | 7 | 5 failed／1 passed；審查第 1 輪補的 1 個為 1 failed | 沒有分享鈕；分享結束時清掉複製結果；「不支援系統分享時…」加入即綠，屬 regression guard |
| `components/guide/Conclusion.next-step.test.tsx` | 2 | 2 failed | 沒有連結 |
| `components/quiz/ResultScreen.next-step.test.tsx` | 2 | 2 failed | 只有「回到指南」一個連結 |
| `components/tour/stages/ClosingStage.test.tsx` | 4 | 2 failed／1 passed；審查第 1 輪補的 1 個為 1 failed | 沒有連結；`outline` 內建深色樣式；「返回按鈕仍以返回過場…」屬 regression guard |
| `components/live-board/LiveBoardView.next-step.test.tsx` | 2 | 2 failed | 沒有連結 |

合計 6 檔 22 個 it：20 個真紅燈（其中 5 個以整檔載入失敗呈現）、2 個 regression guard。E2E 新增 4 個 test（`--list` ＋12、＋2 檔），由合併前 gate 驗收，不宣稱紅燈。對話框的高度上限與捲動屬樣式，只由 E2E 驗。

## Risks / Trade-offs

- [Risk] iPhone 的分享選單無法自動驗證 → Mitigation: 單元測試守住「點擊當下直接呼叫」；真機確認列入 Open Questions，不宣稱已驗證。
- [Risk] 分享連結等同看板閱讀權 → Mitigation: 按鈕旁常駐提醒，並以 `aria-describedby` 關聯；到期與停止分享不變。
- [Risk] 分享失敗後改為複製時，點擊的啟用狀態可能已失效而寫入失敗 → Mitigation: 顯示既有的「無法複製，請長按連結自行複製」，連結仍在畫面上。
- [Risk] 分享途中關閉對話框後分享失敗，仍可能把連結寫入剪貼簿 → 接受：內容就是使用者剛才要分享的連結，畫面不受影響。
- [Trade-off] 首頁捲到結語時會多預先載入三個路由；導覽列本來就連到相同頁面，影響很小。

## Migration Plan

無資料與設定變更。回復方式為 revert 合併 commit。

## Open Questions

1. iPhone 與 Android 真機的分享選單（尤其是 LINE 收到的內容）需由使用者確認，不阻擋合併。
2. 手機橫放時互動體驗結尾的可用高度本來就不足（估算 667×375 時內容約 332px、可用 319px），本 change 不增加高度也不修正；是否另開小修由 coordinator 決定。

## 審查處置

### 第 1 輪（2026-12-23；WARNING 1／SUGGESTION 4，全部採納）

- **結語入口沒有點名是哪一條的例外**（suggestion）：採納。ADDED「結語的下一步入口」註明它是「首頁顯示含 Part 01～03 的完整匹克球指南」所定 Conclusion 與原型結構一致的例外。
- **「首頁的英文語系呈現」多改兩處無關措辭**（suggestion）：採納，還原為主 spec 現文，改由本 change 新增的例外句縮短（「除…外」句型），本文不超過 500 字元。
- **測驗入口在系統深色模式下外觀跑掉**（warning）：成立。先補失敗測試（class 實際含 `dark:bg-input/30`、`dark:border-input`、`dark:hover:bg-input/50`），再改用預設變體。以編譯後的 `globals.css` 在 Chromium 與 WebKit 量測，light 與 dark 的外框、底色、文字顏色與滑過樣式皆相同，高度同為 38px。測驗結果頁與看板頁的入口仍用 `outline`：兩者在淺色底上，與同頁既有的按鈕一致，不在此輪修改。
- **分享結束時清掉剛出現的「已複製」**（suggestion）：成立。先補失敗測試，再讓 `shareEnd` 只結束進行中狀態，只有 `copied`／`failed` 才寫入結果。分享選單開啟時真機能否點到頁面仍未驗證。
- **中英 E2E 各有一份相同的步驟**（suggestion）：採納。四個函式移到 `tests/e2e/helpers/next-step.ts`，以語系、翻譯檔與路徑前綴建立；`<html lang>` 的斷言改由 helper 依語系判定，中文版因此也會檢查。test 名稱與 `--list` 數量（1261）不變；依分工未執行 E2E，由 tasks 9.7 驗收。

### 第 2 輪（2026-12-23；SUGGESTION 1，採納）

- **tasks 9.10 的封存後預期數過期**（suggestion）：成立。在暫存複本以 `pre-develop`@18d8c19f 的主 spec 依序執行 `openspec archive self-host-fonts` 與本 change：`pickleball-guide-page` 為 23／95（原寫 22／91）、`tour-experience` 為 14／46（原寫 13／45），其餘三份與原值相符。原因是提案後前置 change 有增減（多了 self-host-fonts，show-hero-before-hydration 多 1 個 Requirement），第 1 輪只在舊值上加 1。除了更正數字，也附上本 change 封存前後的增減，前置 change 再變動時仍可核對。
