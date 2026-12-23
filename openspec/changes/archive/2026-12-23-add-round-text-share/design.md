# Design: add-round-text-share

## Context

實作前（2026-12-23）已重新核對：前面的 change 尚未全部合併，本分支疊在 `change/add-player-type-quiz` 之上。撰寫提案時主資料夾在 `change/add-next-step-and-live-share-entry`，主 spec 以 `/tmp/pickball-land/openspec/specs` 為準（`visual-export` 兩邊相同）。本 change 以「前面五個 change 都已合併封存」的程式碼為基準，尚未實作者的介面讀自各自的 design，由 tasks 1.2 核對。路徑除另註明外皆在 `nextjs-pickball/` 下。

| # | 項目 | 查證結果 |
|---|---|---|
| 1 | 匯出入口 | `ExportActions.tsx` 只有「匯出 JPG」「列印 PDF」，`scene` 為 `null` 時停用；按鈕列是 `flex flex-wrap gap-2`，外層由 `page.tsx` 包 `data-print="hide"` |
| 2 | 匯出內容 | `ExportScene` 只有標題、場地、球員格與狀態文字，沒有休息名單，文字要另由 `round` 與 `players` 組出 |
| 3 | 既有決策 | `visual-export` 主 spec 與 `archive/2026-09-03-matchmaker-visual-export` 沒有「不提供文字分享」的決策。即時看板入口只在 `remote` 模式顯示（`match-stage`「對戰頁的分享即時看板入口」），訪客確實沒有可傳的連結 |
| 4 | 分享 helper | `lib/share/share-text.ts` 已在前一個 change 分支：`shareText(payload, deps)` 回傳 `shared`／`copied`／`cancelled`／`failed`，第一次等待之前就呼叫系統分享；`browserShareDeps()` |
| 5 | 正式站網址 | `lib/site-origin.ts` 的 `SITE_ORIGIN`；`i18n/seo.ts` 的 `absoluteUrlFor(locale, path)`，`/matchmaker` 在 `PUBLIC_PATHS`。兩者由 `add-share-preview-and-search-metadata` 新增；`seo.ts` 執行期只匯入 `getPathname` 與常數，client 元件可用（`LiveShareSection` 已匯入同一個 `getPathname`） |
| 6 | 文字物件 | `components/matchmaker/export-scene-text.ts` 的 `createExportSceneText(t)` 與 `ExportTranslator` 型別；標題與「已離開名單」可直接重用 |
| 7 | 休息名單 | `MatchStage.tsx` 以名單查表並**略過**找不到的人；場上球員找不到時才用替代文字 |
| 8 | 姓名 | `PlayerSchema.name` 只做 `trim()`，由 CSV 匯入的姓名可能含換行 |
| 9 | `role="status"` | `tests/e2e/specs/matchmaker-local-mode.spec.ts` 斷言訪客沒有回合的 `/matchmaker` 沒有任何 `role="status"`；其他對 `role="status"` 的整頁斷言都在別的頁面，或在頁面內容被同步提示取代時 |
| 10 | 既有測試的按鈕定位 | 全部以「匯出 JPG」「列印 PDF」（英文同）的名稱定位，沒有計算按鈕數量。`tests/e2e/i18n/matchmaker-data.spec.ts` 會掃描整個按鈕列在 320、375 寬是否溢出，第三顆自動納入 |
| 11 | 分隔符翻譯 | `matchmakerData.rosterCsv.headerSeparator`（「、」與「, 」）已有把分隔符放進翻譯檔的先例，前後空白會保留 |
| 12 | 檔案衝突 | 前五個 change 都沒有改 `ExportActions.tsx`、`matchmakerExport`、`visual-export` 主 spec 或 `visual-export.spec.ts`；`messages/*.json` 與 `CLAUDE.md` 的改動位置不同 |

評審結果的 factCheck 全部成立。

本文程式碼於 2026-12-23 在 repo 外的暫存資料夾檢查：以前端 `tsconfig.json` 型別檢查 0 錯誤、以前端 ESLint 設定檢查 0 問題（`site-origin.ts`、`seo.ts` 以該 change design 的內容代入），並實際組出下方「輸出範例」。單元測試與瀏覽器行為尚未執行。

## Goals

- 主揪按一下就能把本輪對戰送進群組，任何聊天軟體與字寬下都讀得懂。
- 文字與畫面上的回合一致，不多送強度等欄位。
- 重用既有的分享 helper、標題與替代文字。

## Non-Goals

- 自動附上即時看板連結、LINE 專用按鈕、報名、候補、收款、推播。
- 分享前預覽或編輯文字；頁面上已經看得到同一份內容。
- 改動 JPG、列印、計分中場次的呈現。
- 統計分享次數。

## Decisions

### Decision D1：文字由獨立純函式組成

**Choice**：新增 `lib/matchmaker/round-text.ts`：

```ts
// 把一輪對戰組成可以貼進聊天群組的純文字：一場一行，不以空格對齊，任何字型與寬度下都讀得懂。
// 內容與 ExportScene 分開組：匯出圖沒有休息名單，也不需要依寬度換行。

import type { MatchFormat } from "@pickball/core/matchmaker/allocation-types";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";

/** 分享文字中的介面文字，由呼叫端依語系注入。 */
export interface RoundTextLabels {
	/** 首行：App 名稱、回合序號與對戰方式 */
	title(roundNumber: number, format: MatchFormat): string;
	/** 未完成的場次 */
	court(courtNumber: number, teamA: string, teamB: string): string;
	/** 已完成的場次，比分順序與隊伍順序相同 */
	courtWithScore(
		courtNumber: number,
		teamA: string,
		teamB: string,
		scores: { readonly teamA: number; readonly teamB: number },
	): string;
	resting(names: string): string;
	/** 末行，必須以網址結尾，聊天軟體才不會把後面的字當成網址的一部分 */
	link(url: string): string;
	/** 同隊兩人之間 */
	readonly partnerSeparator: string;
	/** 休息名單各人之間 */
	readonly nameSeparator: string;
	/** 場上球員已不在名單時的替代姓名 */
	readonly missingPlayerName: string;
}

// 姓名可能含換行（例如由 CSV 匯入），會破壞一場一行的格式
function toSingleLine(name: string): string {
	return name.replace(/\s+/g, " ");
}

function buildCourtLine(
	match: RoundMatch,
	nameById: ReadonlyMap<string, string>,
	labels: RoundTextLabels,
): string {
	const [teamA, teamB] = match.teams.map((team) =>
		team.playerIds.map((id) => nameById.get(id) ?? labels.missingPlayerName).join(labels.partnerSeparator),
	);
	if (match.status === "completed" && match.scores !== null) {
		return labels.courtWithScore(match.courtNumber, teamA, teamB, match.scores);
	}
	return labels.court(match.courtNumber, teamA, teamB);
}

/** 輸入視為唯讀；`url` 為對戰分配頁的正式網址。 */
export function buildRoundText(
	round: Round,
	players: readonly Player[],
	url: string,
	labels: RoundTextLabels,
): string {
	const nameById = new Map(players.map((player) => [player.id, toSingleLine(player.name)]));
	const lines = [
		labels.title(round.roundNumber, round.format),
		...round.matches.map((match) => buildCourtLine(match, nameById, labels)),
	];

	// 已離開名單的人不列入休息名單，與對戰頁的休息名單相同
	const restingNames = round.restingPlayerIds.flatMap((id) => nameById.get(id) ?? []);
	if (restingNames.length > 0) {
		lines.push(labels.resting(restingNames.join(labels.nameSeparator)));
	}

	return [...lines, "", labels.link(url)].join("\n");
}
```

- 只有 `status` 為 `completed` 才附比分；計分中視為未完成，與匯出圖相同。
- 不寫勝方：兩隊與比分同順序，看得出來。
- 沒有任何場次的回合輸出標題、休息名單與網址，不另寫說明。

**Rationale**：群組裡最常見的問題是對齊。一場一行、只用標點分隔，換行也不影響閱讀。姓名在建立查表時就整理成一行，場次與休息名單共用。

**Alternatives considered**：
- 擴充 `ExportScene` 再由它轉成文字：要多帶休息名單與隊伍分組，JPG 與列印卻用不到。不選。
- 休息名單也用替代文字：對戰頁略過這些人，「休息：已離開名單」對球友沒有意義。不選。
- 寫出「第一隊獲勝」：文字裡沒有隊名，讀者還要自己對應。不選。

### Decision D2：介面文字的組裝

**Choice**：新增 `components/matchmaker/round-text-labels.ts`：

```ts
// 分享文字的介面文字：把 matchmakerExport 的 ICU 訊息組成 lib 層 buildRoundText 要求的 RoundTextLabels。
import { createExportSceneText, type ExportTranslator } from "@/components/matchmaker/export-scene-text";
import type { RoundTextLabels } from "@/lib/matchmaker/round-text";

export function createRoundTextLabels(t: ExportTranslator): RoundTextLabels {
	// 標題與替代姓名和匯出圖用同一則翻譯
	const { title, missingPlayerName } = createExportSceneText(t);
	return {
		title,
		missingPlayerName,
		court: (courtNumber, teamA, teamB) => t("roundText.court", { number: courtNumber, teamA, teamB }),
		courtWithScore: (courtNumber, teamA, teamB, scores) =>
			t("roundText.courtWithScore", { number: courtNumber, teamA, teamB, a: scores.teamA, b: scores.teamB }),
		resting: (names) => t("roundText.resting", { names }),
		link: (url) => t("roundText.link", { url }),
		partnerSeparator: t("roundText.partnerSeparator"),
		nameSeparator: t("roundText.nameSeparator"),
	};
}
```

**Alternatives considered**：
- 在 `ExportSceneText` 加欄位：匯出圖不需要，會讓兩種輸出綁在一起。不選。
- 分隔符寫死在 lib：中英不同，全形「／」「、」在英文版屬中日韓標點。不選。

### Decision D3：`ExportActions` 的第三顆按鈕

**Choice**：`ExportActionsProps` 末尾加：

```ts
	/** 本輪對戰的分享文字，由呼叫端先組好；省略或 null 時分享按鈕停用。 */
	roundText?: string | null;
```

解構時預設 `roundText = null`。匯入 `browserShareDeps`、`shareText`（值）與 `ShareTextResult`（型別）。`isExportingJpg` 之後加兩個狀態，`handlePrint` 之後加處理函式與訊息：

```tsx
	// 系統分享選單開啟中：再按一次會讓 navigator.share 丟 InvalidStateError
	const [isSharing, setIsSharing] = useState(false);
	// 連同送出的文字一起記：目前內容與送出的不同時，先前的「已複製」不該顯示
	const [shareOutcome, setShareOutcome] = useState<{ text: string; result: ShareTextResult } | null>(null);
```

```tsx
	async function handleShareText() {
		if (roundText === null || isSharing) {
			return;
		}
		setIsSharing(true);
		setShareOutcome(null);
		// 之前不可有 await：系統分享只能在使用者點擊的同一個呼叫堆疊內叫出
		const result = await shareText({ text: roundText }, browserShareDeps());
		setShareOutcome({ text: roundText, result });
		setIsSharing(false);
	}

	let shareMessage = "";
	if (shareOutcome !== null && shareOutcome.text === roundText) {
		if (shareOutcome.result === "copied") {
			shareMessage = t("shareCopied");
		} else if (shareOutcome.result === "failed") {
			shareMessage = t("shareFailed");
		}
	}
```

按鈕列（`flex flex-wrap gap-2`）內、「列印 PDF」之後加：

```tsx
				<Button
					type="button"
					variant="outline"
					disabled={hasNoRound || roundText === null}
					// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShareText 擋下。
					aria-disabled={isSharing}
					className="aria-disabled:cursor-default aria-disabled:text-foreground/50"
					onClick={() => void handleShareText()}
				>
					{t("shareText")}
				</Button>
				{/* 先掛空的 live region 再填文字，讀屏才會播報；沒有回合時不掛，訪客的空頁面沒有 role="status" */}
				{!hasNoRound && (
					<p role="status" className="self-center text-sm text-muted-foreground">
						{shareMessage}
					</p>
				)}
```

檔內元件上方註解的「兩顆按鈕」改為「三顆按鈕」，並補一句「分享文字由 `roundText` 傳入，本元件只負責送出與顯示結果」。`page.tsx` 的 `NO_ROUND_FILE_NAME_PLACEHOLDER` 註解「兩顆按鈕皆為 disabled」改為「三顆」。

**Rationale**：
- `roundText` 為選用，既有 3 個單元測試檔的 `render` 都不必改，仍能證明原本兩顆按鈕的行為不變；頁面漏傳會由 `page.round-text.test.tsx` 抓到。
- 分享進行中用 `aria-disabled` 而不是 `disabled`：後者會讓焦點掉到 `body`。只淡化文字，不用 `opacity`，焦點框才不會變淡；作法同 `DailyResultSummary`、`SessionRecapDialog`。
- 狀態區放在按鈕列內，沒有訊息時不佔高度，有訊息時接在按鈕右側，窄螢幕自然換行。
- 只在目前文字與送出的文字相同時顯示結果，不需要 effect 清除，也涵蓋分享選單開著時回合被更新的情況。文字改變後又回到與送出時相同（只有 1 人休息時，換人再換回來），先前的結果會再次顯示；接受，因為訊息說的仍是同一份內容，規格也只要求內容不同時不顯示。
- 網址放進 `text`，不另傳 `url`：聊天軟體收到的就是完整文字，複製與系統分享的內容也相同。

**Alternatives considered**：
- `roundText` 設為必填：要改 3 個既有測試檔的所有 `render`，對行為沒有幫助。不選。
- 新元件 `ShareRoundText`：三個入口要共用同一列與同一則停用說明，拆開反而要處理版面。不選。
- 分享與複製各一顆按鈕（看板分享對話框的作法）：同一列已有三顆，第四顆在窄螢幕要多佔一行，本 change 的範圍也只有一顆。不選。代價是 helper 只在系統分享不存在或失敗時才改為複製，使用者取消後不會複製，見 Risks。
- 分享文字作為主要樣式：會改變既有「匯出 JPG」的主次。不選。
- `min-h-5` 的常駐狀態列（分享對話框的作法）：每輪都多佔一行空白。不選。

### Decision D4：對戰頁接線

**Choice**：`app/[locale]/matchmaker/page.tsx`：

- `import { useLocale, useTranslations } from "next-intl";`，元件開頭加 `const locale = useLocale();`
- 匯入 `absoluteUrlFor`（`@/i18n/seo`）、`createRoundTextLabels`、`buildRoundText`
- `exportScene` 之後加：

```tsx
	// 分享文字在 render 時就組好：按下後要立刻叫出系統分享，不能先等待。
	const roundText = useMemo(
		() =>
			round === null
				? null
				: buildRoundText(round, players, absoluteUrlFor(locale, "/matchmaker"), createRoundTextLabels(tExport)),
		[round, players, locale, tExport],
	);
```

- `<ExportActions … roundText={roundText} />`

**Rationale**：以 `SITE_ORIGIN` 為準，在本機或 preview 操作時送出的也是球友打得開的網址，而且 render 時就能組好，不需要 `window`。

**Alternatives considered**：
- `window.location.origin`（看板連結的作法）：看板資料綁定目前站台，對戰分配網址沒有這個限制，且 render 時不能讀 `window`。不選。
- 直接以 `SITE_ORIGIN` 與 `getPathname` 組合：與 `absoluteUrlFor` 重複。不選。
- 網址加追蹤參數：本站沒有追蹤。不選。

## 使用者可見文案

`matchmakerExport` 新增 9 個 key，插在 `printBlocked` 之後、`scene` 之前，兩語系位置相同：

| key | zh-TW | en |
|---|---|---|
| `shareText` | 分享對戰文字 | Share as text |
| `shareCopied` | 已複製，可以貼到聊天群組 | Copied. Paste it into your group chat. |
| `shareFailed` | 無法分享，也無法複製，請改用「匯出 JPG」。 | Couldn't share or copy. Use Export JPG instead. |
| `roundText.court` | `場地 {number}：{teamA} 對 {teamB}` | `Court {number}: {teamA} vs {teamB}` |
| `roundText.courtWithScore` | `場地 {number}：{teamA} 對 {teamB}（{a} : {b}）` | `Court {number}: {teamA} vs {teamB} ({a} : {b})` |
| `roundText.resting` | `休息：{names}` | `Resting: {names}` |
| `roundText.link` | `免登入排對戰：{url}` | `Set up matches, no sign-in needed: {url}` |
| `roundText.partnerSeparator` | `／` | `␠/␠` |
| `roundText.nameSeparator` | `、` | `,␠` |

`␠` 代表半形空格，實際值為 `" / "` 與 `", "`。標題與替代姓名沿用 `scene.title`、`scene.missingPlayer`；停用說明沿用 `noRound`。

輸出範例（以 D1、D2 的程式碼實際組出過相同格式；網址為正式站，也是 `round-text-labels.test.ts` 寫定的內容）：

```
匹克球對戰分配機　第 3 輪　雙打
場地 1：王小明／陳小華 對 林大同／已離開名單
場地 2：張美／李四 對 趙六／錢七（11 : 7）
休息：孫八、周九

免登入排對戰：https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker
```

```
Pickleball Matchmaker · Round 3 · Doubles
Court 1: Amy / Ben vs Cara / Left the roster
Court 2: Dan / Eve vs Finn / Gus (11 : 7)
Resting: Hana, Ian

Set up matches, no sign-in needed: https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker
```

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 分享對戰文字 | Share as text | 對戰頁按鈕（來源 change `add-round-text-share`） |
| 對（兩隊之間） | vs | 只用於分享文字（來源同上） |
| 免登入 | no sign-in needed | 分享文字末行（來源同上） |

## 主 spec 的 MODIFIED

三條都由主 spec 現文複製後修改。除了兩個改三個，另有兩處文字調整，不影響既有行為：

- 「對戰頁的匯出入口與可用狀態」刪除「不修改 `match-stage`……並行 worktree」一段（只說明當時的分工）與「見 design Decision 5」，停用說明由「繁體中文」改為「依語系」，與現有英文版一致；本文因此縮到 500 字元內。
- 「匯出為純前端唯讀操作」的「匯出的圖片……姓名與分數」改為「匯出的內容……姓名與比分」，避免與強度分數混淆，並補上文字分享的界線。

「對戰頁提供匯出 JPG 與列印 PDF 兩個入口」等既有測試名稱維持不變。

## 文件改動

`CLAUDE.md` 的 `/matchmaker` 一項，在「`components/matchmaker/PrintSheet.tsx` 列印版）」那一行之後加一行：

```
  另有**分享對戰文字**：`lib/matchmaker/round-text.ts` 把本輪組成純文字（一場一行，末行為正式站的對戰分配網址），由 `ExportActions` 經 `lib/share/share-text.ts` 交給系統分享，不支援或失敗時複製；內容與 `ExportScene` 分開組（匯出圖沒有休息名單）
```

## 授權修改的既有測試

既有單元測試一律不改，轉紅就停下回報。E2E 只允許下列修改，既有 test 名稱與原有斷言都不動：

1. `tests/e2e/specs/visual-export.spec.ts`
   - 檔頭匯入 `createTranslator`、`zhTW`、`SITE_ORIGIN`；新增檔內 helper `stubShare(page)`、`readShareCalls(page)`
   - 註解由兩個入口改為三個：檔頭「匯出 JPG／列印 PDF 兩個入口的 E2E 驗收」改為「匯出 JPG／列印 PDF／分享對戰文字三個入口的 E2E 驗收」；「匯出入口具備可存取名稱且可由鍵盤操作」上方的「兩個匯出入口 MUST…」改為「三個」
   - 「匯出過程不發出任何網路請求」：開頭加 `stubShare`，列印之後按「分享對戰文字」並確認替身收到 1 次
   - 「匯出入口具備可存取名稱且可由鍵盤操作」：結尾對第三顆按鈕做相同的三行檢查
   - describe 結尾新增 2 個 test
2. `tests/e2e/i18n/matchmaker-data.spec.ts`
   - 「英文語系的資料頁與對戰頁匯出按鈕列在 320 與 375 寬度下不溢出」：註解「兩顆按鈕」改「三顆按鈕」，加一行斷言分享按鈕可見
   - 「英文語系的匯出圖與列印版」describe 結尾新增 1 個 test；檔頭匯入 `SITE_ORIGIN`

## TDD 分層與預期紅燈

| 檔案 | it 數 | 寫入時的預期 | 失敗原因 |
|---|---|---|---|
| `lib/matchmaker/round-text.test.ts` | 7 | 整檔載入失敗（1 個檔案 failed、0 個 it 執行） | 模組不存在 |
| `components/matchmaker/round-text-labels.test.ts` | 2 | 整檔載入失敗 | 模組不存在 |
| `components/matchmaker/ExportActions.share.test.tsx` | 6 | 6 failed | 找不到按鈕 |
| `app/[locale]/matchmaker/page.round-text.test.tsx` | 2 | 2 failed | 頁面沒有傳 `roundText`，按鈕停用 |

合計 4 檔、17 個 it，全部是真紅燈；審查後另加 1 個 regression guard，共 18 個。E2E 由合併前 gate 驗收，不宣稱紅燈。

### Decision D5：審查處置

2026-12-23 獨立審查：warning 0、suggestion 3，全部採納。

- 手機上匯出區的按鈕高度只有 36px → 按鈕列加 `max-md:[&>button]:min-h-11`，三顆一起放大才會等高；英文 E2E 量高度。
- `ExportActions` 檔頭註解仍寫字串全在 `ExportScene` 內完成 → 改為分別說明兩個來源。
- 「再次複製時先清空訊息」沒有測試守住 → 補 regression guard「再次複製時先清空先前的結果」（加入即綠）。

## Risks / Trade-offs

- [Risk] 8 場地雙打有 32 個姓名，文字很長 → Mitigation：單元測試固定為一場一行；preview 以窄欄實看換行（tasks 7.7）。
- [Risk] 點擊與系統分享之間出現等待，iPhone 會拒絕 → Mitigation：文字在 render 時組好；測試以同步點擊確認當下就呼叫。
- [Risk] 分享選單的 promise 若一直不結束，按鈕會沒有反應到重新整理 → Mitigation：與分享對話框同一作法，不自行設逾時；其他兩個入口不受影響。
- [Risk] 支援系統分享的瀏覽器（含部分桌面瀏覽器）上，分享面板若沒有想用的聊天軟體，使用者只能取消；取消後不複製，也沒有直接複製這段文字的入口 → 接受：取消時改為複製會覆寫使用者的剪貼簿，仍可改用「匯出 JPG」。桌面 Chrome 與 Safari 的分享面板能否送出或複製文字列為確認事項（tasks 7.10），不能時另開 change 加「複製」。
- [Risk] 姓名本身含「／」「、」「對」時邊界不清楚 → 接受：只影響閱讀，不影響資料。
- [Risk] 姓名會離開本機 → Mitigation：只在使用者按下並選擇對象後才送出；不含強度與性別，主 spec 補上這個界線。
- [Risk] 換網域後，已送出的文字會留著舊網址 → 接受：程式碼只有 `SITE_ORIGIN` 一處要改。

## Open Questions

1. iPhone 與 Android 傳到 LINE 後的換行與連結預覽只能真機確認，列為回報使用者事項，不阻擋合併。
2. 桌面 Chrome 與 Safari 的分享面板是系統介面，自動化測試操作不到，能否把文字送出或複製同樣由人工確認，不阻擋合併；結果決定要不要另開 change 加「複製」。
