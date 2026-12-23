# Design: add-doubles-rotation-tables

## Context

- 既有分配引擎依休息次數與強度逐輪決定，不保證整張表的搭檔不重複，所以不沿用。
- `matchmaker` 區段的 layout 會帶入多個 client namespace；新頁放在 `/rotation`，文案由伺服器元件渲染，不增加首次下載量。

## Goals

- 不輸入任何資料，三步內開始打：選人數、展開表、照著打。
- 表的品質可由測試逐張驗證，不靠產生程式的保證。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：表是固定資料

`data/rotation/tables.ts` 收錄 15 張表：

| 人數 | 場地 | 輪數 | 每人上場 | 對手最多 | 連續休息 |
|---|---|---|---|---|---|
| 5／6／7 | 1 | 5／6／7 | 4 | 2 | 無 |
| 8 | 1 | 8 | 4 | 2 | 最多 2 輪 |
| 8 | 2 | 7 | 7 | 2 | 無 |
| 9／10 | 2 | 9／10 | 8 | 3 | 無 |
| 11 | 2 | 11 | 8 | 2 | 無 |
| 12 | 2 | 9 | 6 | 2 | 無 |
| 12 | 3 | 9 | 9 | 2 | 無 |
| 13 | 3 | 13 | 12 | 2 | 無 |
| 14 | 3 | 7 | 6 | 2 | 無 |
| 15 | 3 | 10 | 8 | 2 | 無 |
| 16 | 3 | 8 | 6 | 1 | 無 |
| 16 | 4 | 8 | 8 | 2 | 無 |

- **輪數**：取「打完時每人上場數相同」的最小實用輪數，大約涵蓋兩到三小時。想打更久就從第 1 輪重來。
- **場地數**：每次等待的人不超過一面場地的人數（4 人）。8 人 1 面若不允許連續休息，會分成永遠不相遇的兩組，所以放寬為最多兩輪，並在頁面寫明。
- **產生方式**：休息先依「休息最少者優先」排定，任何一輪停下來都公平；再以模擬退火減少搭檔與對手重複；8 人 2 面、12 與 13 人 3 面、16 人 4 面用循環構造（一輪定案、其餘每輪號碼加 1）得到對手更平均的表。最後依第 1 輪的出場順序重新編號。程式留在本 change 的 `scripts/`；搜尋有時間限制，重跑不保證得到同一張表，所以以資料檔為準、由測試驗證品質，產生程式不進產品。

### D2：統計由資料算出

`lib/rotation/summary.ts`：

```ts
import type { RotationTable } from "@/data/rotation/tables";

export interface RotationSummary {
	/** 打完整張表時每人的上場數；所有表都是每人相同。 */
	gamesPerPlayer: number;
	/** 同一對球員最多當幾次對手。 */
	maxOpponentMeetings: number;
	maxConsecutiveRests: number;
}

/** 這一輪沒上場的號碼，由小到大。 */
export function restingPlayers(players: number, round: readonly (readonly number[])[]): number[] {
	const playing = new Set(round.flat());
	return Array.from({ length: players }, (_, index) => index + 1).filter((player) => !playing.has(player));
}

export function summarizeRotation({ players, rounds }: RotationTable): RotationSummary {
	const meetings = new Map<string, number>();
	const restStreaks = new Array<number>(players + 1).fill(0);
	let maxConsecutiveRests = 0;
	for (const round of rounds) {
		for (const [a1, a2, b1, b2] of round) {
			for (const pair of [[a1, b1], [a1, b2], [a2, b1], [a2, b2]]) {
				const key = pair.sort((left, right) => left - right).join("-");
				meetings.set(key, (meetings.get(key) ?? 0) + 1);
			}
		}
		const resting = new Set(restingPlayers(players, round));
		for (let player = 1; player <= players; player += 1) {
			restStreaks[player] = resting.has(player) ? restStreaks[player] + 1 : 0;
			maxConsecutiveRests = Math.max(maxConsecutiveRests, restStreaks[player]);
		}
	}
	return {
		gamesPerPlayer: rounds.flat(2).filter((player) => player === 1).length,
		maxOpponentMeetings: Math.max(...meetings.values()),
		maxConsecutiveRests,
	};
}
```

頁面寫的上場數、對手次數與連續休息都由此計算，改資料時文字不會過期。

### D3：頁面

`app/[locale]/rotation/page.tsx`：

```tsx
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { Button } from "@/components/ui/button";
import { ROTATION_TABLES } from "@/data/rotation/tables";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { restingPlayers, summarizeRotation } from "@/lib/rotation/summary";

interface RotationPageProps {
	params: Promise<{ locale: Locale }>;
}

const PLAYER_COUNTS = [...new Set(ROTATION_TABLES.map(({ players }) => players))];

export async function generateMetadata({ params }: RotationPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "rotation", { alternates: canonicalFor(locale, "/rotation") });
}

export default async function RotationPage({ params }: RotationPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "rotation" });

	return (
		<main data-print="rotation" className="min-h-screen bg-background pt-14">
			<div data-print="rotation-body" className="mx-auto max-w-[960px] px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="mt-2">{t("intro")}</p>
				<p className="mt-2 text-muted-foreground">{t("fairness")}</p>

				<div data-print="hide" className="mt-6">
					<nav aria-label={t("jumpLabel")}>
						<ul className="flex flex-wrap gap-2">
							{PLAYER_COUNTS.map((players) => (
								<li key={players}>
									<a
										href={`#p${players}`}
										className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-3 font-medium"
									>
										{t("players", { players })}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<p className="mt-6 text-sm text-muted-foreground">{t("printHint")}</p>
					<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
				</div>

				{PLAYER_COUNTS.map((players) => (
					<section key={players} id={`p${players}`} data-print="rotation-section" className="mt-8 scroll-mt-20">
						<h2 className="text-xl font-bold">{t("players", { players })}</h2>
						{ROTATION_TABLES.filter((table) => table.players === players).map((table) => {
							const summary = summarizeRotation(table);
							return (
								<details key={table.courts} className="mt-3 rounded-lg border">
									<summary className="min-h-11 cursor-pointer px-4 py-2.5 font-semibold">
										{t("tableTitle", {
											courts: table.courts,
											rounds: table.rounds.length,
											games: summary.gamesPerPlayer,
										})}
									</summary>
									<div className="border-t px-4 py-3">
										<p className="text-sm text-muted-foreground">
											{t("opponents", { count: summary.maxOpponentMeetings })}
											{summary.maxConsecutiveRests > 1 && t("rests", { count: summary.maxConsecutiveRests })}
										</p>
										{/* 印出來後用手寫上名字 */}
										<ol data-print="rotation-names" aria-hidden="true">
											{Array.from({ length: players }, (_, index) => (
												<li key={index}>{index + 1}</li>
											))}
										</ol>
										<ol data-print="rotation-rounds" className="mt-3 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
											{table.rounds.map((round, roundIndex) => {
												const resting = restingPlayers(players, round);
												return (
													<li key={roundIndex}>
														<p className="font-semibold">{t("round", { round: roundIndex + 1 })}</p>
														{round.map(([a1, a2, b1, b2], courtIndex) => (
															<p key={courtIndex} className="tabular-nums">
																{t("match", { court: courtIndex + 1, a1, a2, b1, b2 })}
															</p>
														))}
														{resting.length > 0 && (
															<p className="text-muted-foreground tabular-nums">
																{t("resting", { players: resting.join(t("separator")) })}
															</p>
														)}
													</li>
												);
											})}
										</ol>
									</div>
								</details>
							);
						})}
					</section>
				))}

				<div data-print="hide" className="mt-12 border-t pt-6">
					<p>{t("nextStep")}</p>
					<Button asChild variant="outline" className="mt-3 h-auto min-h-11 max-w-full whitespace-normal">
						<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
							{t("nextStepLink")}
						</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
```

- 用原生 `<details>`：不需要 JavaScript 就能展開，也直接決定列印哪一張。
- 每一輪是一個區塊而不是表格的一列：4 面場地的表格在 320px 寬一定溢出。
- `PrintButton` 沿用規則速查表的元件，不搬移也不改名。

### D4：列印

`[data-print="rotation-names"] { display: none; }` 放在速查表的螢幕規則之後；`@media print` 區塊末尾加入：

```css
  /* 雙打輪轉表：只印出展開的表，並留下手寫名字的格線。 */
  body:has([data-print="rotation"]) > header,
  [data-print="rotation-section"]:not(:has(details[open])),
  [data-print="rotation-section"] details:not([open]) {
    display: none !important;
  }
  [data-print="rotation"],
  [data-print="rotation-body"] {
    min-height: 0;
    max-width: none;
    padding: 0;
  }
  [data-print="rotation-names"] {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.75rem 1rem;
    margin-top: 0.75rem;
  }
  [data-print="rotation-names"] > li {
    border-bottom: 1px solid;
  }
  [data-print="rotation-rounds"] {
    grid-template-columns: repeat(3, 1fr);
  }
  [data-print="rotation-rounds"] > li {
    break-inside: avoid;
  }
```

### D5：公開頁登記、入口與文件

- `i18n/seo.ts` 的 `PUBLIC_PATHS` 在 `"/cheatsheet"` 之後加 `"/rotation"`；`i18n/page-metadata.ts` 的 `PageNamespace` 加 `"rotation"`。
- `EmptyStage.tsx`：沒有可出場參賽者時，按鈕列之後加：

```tsx
{!hasActivePlayers && (
	<Link
		href="/rotation"
		transitionTypes={["nav-forward"]}
		className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
	>
		{t("rotationLink")}
	</Link>
)}
```

- `nextjs-pickball/CLAUDE.md` 的路由清單加一條 `/rotation`。

## 文案

| key | zh-TW | en |
|---|---|---|
| `rotation.metaTitle` | 匹克球雙打輪轉表：5～16 人換搭檔循環賽 | 匹克球指南 | Pickleball Round-Robin Tables for 5–16 Players | Pickleball Guide |
| `rotation.metaDescription` | 5 到 16 人的匹克球雙打輪轉表，免輸入名字。搭檔不重複、上場數公平，選好人數與場地數照表打，也可以印出來。 | Doubles round-robin tables for 5 to 16 pickleball players. No names to enter, no repeated partners, and even playing time. Pick your group size and courts, then play or print. |
| `rotation.heading` | 雙打輪轉表 | Doubles Round-Robin Tables |
| `rotation.intro` | 人數固定、不想輸入名字時，照表輪流換搭檔。每人選一個號碼，從第 1 輪依序往下打。 | For a fixed group that doesn't want to enter names. Everyone picks a number and changes partners by the table, starting from round 1. |
| `rotation.fairness` | 每張表的搭檔都不重複。不管打到第幾輪結束，每個人的上場數最多差 1 場。 | You never get the same partner twice in a table. Whenever you stop, nobody has played more than one game more than anyone else. |
| `rotation.jumpLabel` | 選擇人數 | Choose the number of players |
| `rotation.players` | {players} 人 | {players} players |
| `rotation.printHint` | 要印出來時，先展開要用的表再按列印，只會印出展開的表。 | To print, open the table you need first. Only open tables are printed. |
| `rotation.print` | 列印 | Print |
| `rotation.printBlocked` | 無法開啟列印，請改用瀏覽器選單的「列印」。 | Couldn't open the print dialog. Use Print in your browser menu instead. |
| `rotation.tableTitle` | {courts} 面場地：共 {rounds} 輪，每人上場 {games} 場 | {courts, plural, one {# court} other {# courts}}: {rounds} rounds, {games} games each |
| `rotation.opponents` | 同一位對手最多遇到 {count} 次。 | You face the same opponent at most {count, plural, one {once} other {# times}}. |
| `rotation.rests` | 人多場地少，最多會連續休息 {count} 輪。 |  With this many players on so few courts, you may rest {count} rounds in a row. |
| `rotation.round` | 第 {round} 輪 | Round {round} |
| `rotation.match` | 場地 {court}：{a1}、{a2} 對 {b1}、{b2} | Court {court}: {a1} & {a2} vs. {b1} & {b2} |
| `rotation.resting` | 休息：{players} | Resting: {players} |
| `rotation.separator` | 、 | ,  |
| `rotation.nextStep` | 想記名字、記比分，或中途有人加入、離開？ | Want to use names, keep score, or let people join and leave partway through? |
| `rotation.nextStepLink` | 改用對戰分配 | Use Matchmaker |
| `matchStage.emptyStage.rotationLink` | 不想輸入名字？看雙打輪轉表 | Don't want to enter names? See the round-robin tables |

## 新增翻譯用語

| 中文 | 英文 | 說明 |
|---|---|---|
| 雙打輪轉表 | doubles round-robin table | 固定號碼的換搭檔表；與「雙打發球輪轉 doubles serving rotation」不同（來源 change `add-doubles-rotation-tables`） |

## 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `app/[locale]/canonical.test.ts` | `PUBLIC_CASES` 加 `/rotation` 一筆（期望網址寫死） |
| `app/sitemap.test.ts` | 期望網址加兩筆，總數 38 改為 40 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加 `rotation` 一筆 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 加 `/en/rotation` |

其他既有測試轉紅時停下回報。

## TDD 分層與預期紅燈

| 檔案（皆為新檔） | 新 it | 預期紅燈 |
|---|---|---|
| `data/rotation/tables.test.ts` | 4 | 整檔載入失敗 |
| `lib/rotation/summary.test.ts` | 1 | 整檔載入失敗 |
| `app/[locale]/rotation/page.test.tsx` | 4 | 整檔載入失敗 |
| `app/globals.rotation-print.test.ts` | 1 | 1 failed |
| `components/matchmaker/EmptyStage.rotation.test.tsx` | 1 | 1 failed |

共 11 個新 it，全部是真紅燈。

## Risks / Trade-offs

- [Risk] 有人中途加入或離開時表就不能用 → 頁尾說明並導向對戰分配。
- [Risk] 一頁 15 張表使 HTML 變大 → preview 記錄壓縮後大小，超過首頁再處理。
- [Trade-off] 沒有展開任何表就列印，只會印出標題與說明；按鈕上方已寫明。

## Migration Plan

純新增靜態頁。回復方式為 revert。

## Open Questions

（無）
