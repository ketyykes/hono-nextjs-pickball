# Design: add-live-board-my-status

## Context

- 看板頁為靜態產出，資料在瀏覽器端每 10 秒讀取一次（`LiveBoardClient`），呈現由 `LiveBoardView` 負責。
- 公開欄位沒有參賽者 id：`players` 只有姓名與色塊，場次、休息與預估以陣列索引引用。索引依名單順序產生，名單增減就會改變，不能當成識別存下來。
- 分享看板須登入，所以受益者是登入主持人的球友。

## Goals

- 一眼看到自己這輪在哪、和誰打；下次打開不必重選。
- 分不出是誰時誠實說明。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：以名字對應，邏輯為純函式

`lib/live-board/my-status.ts`：

```ts
import type { LiveBoard } from "@pickball/core/api/live-board";

type Outlook = LiveBoard["nextUp"][number]["outlook"];

/** 本輪的狀況：在場上（partners、opponents 為看板內序號）、休息，或本輪產生後才加入。 */
export type MyRound =
	| { kind: "court"; courtNumber: number; completed: boolean; partners: number[]; opponents: number[] }
	| { kind: "resting" }
	| { kind: "none" };

export type MyStatus =
	| { kind: "missing" }
	// 看板沒有公開 id，同名就分不出是哪一位；寧可不判定，也不要指到別人的場地
	| { kind: "duplicate"; count: number }
	| { kind: "found"; index: number; round: MyRound; outlook: Outlook | null };

/** 可選的名字，依看板順序；同名只列一次。 */
export function selectableNames(board: LiveBoard): string[] {
	const names = board.players.flatMap(({ name }) => (name ? [name] : []));
	return [...new Set(names)];
}

function findRound(round: NonNullable<LiveBoard["round"]>, index: number): MyRound {
	for (const match of round.matches) {
		const side = match.teams.findIndex((team) => team.includes(index));
		if (side === -1) continue;
		return {
			kind: "court",
			courtNumber: match.courtNumber,
			completed: match.status === "completed",
			partners: match.teams[side].filter((player) => player !== index),
			opponents: match.teams[1 - side],
		};
	}
	return { kind: round.resting.includes(index) ? "resting" : "none" };
}

/** 以名字在看板上找出自己；只讀已公開的欄位。 */
export function findMyStatus(board: LiveBoard, round: NonNullable<LiveBoard["round"]>, name: string): MyStatus {
	const matches = board.players.flatMap((player, index) => (player.name === name ? [index] : []));
	if (matches.length === 0) return { kind: "missing" };
	if (matches.length > 1) return { kind: "duplicate", count: matches.length };
	const [index] = matches;
	const tier = board.nextUp.find(({ players }) => players.includes(index));
	return { kind: "found", index, round: findRound(round, index), outlook: tier?.outlook ?? null };
}
```

不為此在公開看板加 id：後端規格明文不外露資料庫的鍵，而同名在一場球聚中少見，說明原因即可。

### D2：名字存在 localStorage

`lib/live-board/my-name-storage.ts`：

```ts
// 看板上「我是誰」：只存在這台裝置、不送往伺服器。用 localStorage 而不是 sessionStorage，
// 因為聊天 App 每次點連結都可能是新分頁，下次球聚打開看板也不必重選。
export const MY_NAME_KEY = "live-board:my-name:v1";

export function loadMyName(): string {
	try {
		return localStorage.getItem(MY_NAME_KEY) ?? "";
	} catch {
		return "";
	}
}

/** 傳入空字串代表取消選擇。 */
export function saveMyName(name: string): void {
	try {
		if (name === "") {
			localStorage.removeItem(MY_NAME_KEY);
		} else {
			localStorage.setItem(MY_NAME_KEY, name);
		}
	} catch {
		// 無痕模式或儲存空間被禁用時只是下次要重選，不影響這次使用
	}
}
```

研究階段的草案是 sessionStorage；改用 localStorage 的理由如註解。只有一個名字，不分看板：換到別的球聚時名字若不在看板上，會提示重選。共用裝置最多看到上一位選的名字，而該名字本來就在看板上。data-transfer 的匯出與清除只涵蓋對戰分配資料，不納入這個 key（與每日一題、報分練習的紀錄一致）。

### D3：選單與狀態

`components/live-board/MyStatusPanel.tsx`：

```tsx
"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { selectableNames, type MyStatus } from "@/lib/live-board/my-status";

interface MyStatusPanelProps {
	board: LiveBoard;
	/** 尚未產生本輪時為 null：不顯示選單，只留下空的狀態區。 */
	roundNumber: number | null;
	name: string;
	/** 還沒選名字或尚未產生本輪時為 null。 */
	status: MyStatus | null;
	onNameChange: (name: string) => void;
}

/** 選出自己並顯示本輪在哪個場地；選單用原生 select，手機上是系統的選取器，也不增加下載量。 */
export function MyStatusPanel({ board, roundNumber, name, status, onNameChange }: MyStatusPanelProps) {
	const t = useTranslations("liveBoard");
	const locale = useLocale();
	const selectId = useId();
	const noteId = useId();

	function joinNames(indices: readonly number[]): string {
		const names = indices.map((index) => board.players[index]?.name ?? t("my.leftPlayer"));
		return new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
	}

	function describeRound(found: Extract<MyStatus, { kind: "found" }>, roundNumber: number): string {
		const { round } = found;
		if (round.kind === "resting") return t("my.resting", { roundNumber });
		if (round.kind === "none") return t("my.notInRound", { roundNumber });
		const { courtNumber, completed, partners, opponents } = round;
		if (completed) return t("my.completed", { roundNumber, courtNumber });
		if (partners.length === 0) {
			return t("my.singles", { roundNumber, courtNumber, opponents: joinNames(opponents) });
		}
		return t("my.doubles", {
			roundNumber,
			courtNumber,
			partners: joinNames(partners),
			opponents: joinNames(opponents),
		});
	}

	return (
		<div className={roundNumber === null ? "sr-only" : "flex flex-col gap-2 rounded-xl border p-4"}>
			{roundNumber !== null && (
				<>
					<label htmlFor={selectId} className="font-semibold">
						{t("my.label")}
					</label>
					<select
						id={selectId}
						aria-describedby={noteId}
						value={name}
						onChange={(event) => onNameChange(event.target.value)}
						className="min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring"
					>
						<option value="">{t("my.placeholder")}</option>
						{/* 記住的名字不在看板上時仍列出來，使用者才能改選或取消 */}
						{status?.kind === "missing" && <option value={name}>{t("my.missingOption", { name })}</option>}
						{selectableNames(board).map((option) => (
							<option key={option} value={option}>
								{option}
							</option>
						))}
					</select>
					<p id={noteId} className="text-sm text-muted-foreground">
						{t("my.note")}
					</p>
				</>
			)}
			{/* 尚未產生本輪時就存在，內容改變才會播報；輪詢得到相同結論時文字不變，不會重複播報 */}
			<div role="status" className="flex flex-col gap-1 wrap-anywhere">
				{status?.kind === "missing" && <p>{t("my.missing", { name })}</p>}
				{status?.kind === "duplicate" && <p>{t("my.duplicate", { name, count: status.count })}</p>}
				{status?.kind === "found" && roundNumber !== null && (
					<>
						<p className="text-lg font-semibold">{describeRound(status, roundNumber)}</p>
						{status.outlook !== null && status.outlook !== "unknown" && (
							<p className="text-sm">{t("my.next", { outlook: t(`nextUp.${status.outlook}`) })}</p>
						)}
					</>
				)}
			</div>
		</div>
	);
}
```

- 不用 `components/ui/select.tsx`（Radix）：看板在球場以行動網路開啟，目前沒有載入 Radix Select；原生選單在手機上的操作也較好。
- 選單在讀取成功後才渲染，靜態產出的畫面不含它，所以可以在 state 初始化時讀 localStorage，不會造成 hydration 不一致。

### D4：接進 `LiveBoardView`

- 新增 `const MyIndexContext = createContext<number | null>(null);`，`PlayerChips` 讀取後把 `isMe` 傳給 `PlayerChip`。名單隔了三層元件，用 context 不必讓每一層多一個 prop。
- `PlayerChip` 的本人：文字改為 `t("my.me", { name })`，class 加 `ring-2 ring-foreground ring-offset-2 ring-offset-background`。
- `BoardContent`：

```tsx
const [myName, setMyName] = useState(loadMyName);
const myStatus = round === null || myName === "" ? null : findMyStatus(board, round, myName);

// 同名時分不出是哪一位；其中一位離開後，剩下的不一定是自己，所以清除選擇，也不記到下次
const isDuplicate = board.players.filter((player) => player.name === myName).length > 1;
const [wasDuplicate, setWasDuplicate] = useState(isDuplicate);
if (wasDuplicate !== isDuplicate) {
	setWasDuplicate(isDuplicate);
	if (wasDuplicate) setMyName("");
}
useEffect(() => {
	if (isDuplicate) saveMyName("");
}, [isDuplicate, myName]);

function changeMyName(name: string): void {
	setMyName(name);
	setWasDuplicate(false);
	saveMyName(name);
}
```

`MyStatusPanel` 一律渲染在最前面，`round` 為 `null` 時只留空的狀態區；整個內容包在 `MyIndexContext.Provider`，值為 `myStatus?.kind === "found" ? myStatus.index : null`。

### D5：文件

`nextjs-pickball/CLAUDE.md` 的 `/live` 一節加一條「個人狀態」。

### D6：審查處置

- **同名者離開後指到別人**：同名時不記到下次；其中一位離開後清除選擇，由使用者重選。
- **E2E 假設一定是雙打**（實跑時發現）：自動分配也會排出單打，改以場上人數決定預期的句型；產品顯示原本就正確。
- **第一輪產生時讀屏聽不到**：狀態區改為一直存在，內容才隨回合出現。
- **沒有測試守住的行為**：補上預估為 `unknown`、讀取失敗又恢復、說明文字關聯、序號越界。
- **E2E 只看得到「第 1 輪」**：改為核對結論與被標示的位置一致，並檢查所有請求的網址與內容。
- **找不到名字時無法取消**：選單列出「不在看板上」的名字；文案說明暫停出場者恢復後會自動顯示。
- **不處理**：對手隊為空陣列時句子不完整（正常流程不會產生）；兩位對手都已離開時重複同一說法（少見，意思仍正確）。

## 使用者可見文案

`liveBoard.my`，接在 `nextUp` 之後：

| key | zh-TW | en |
|---|---|---|
| `my.label` | 你是哪一位？ | Which player are you? |
| `my.placeholder` | 選擇你的名字 | Choose your name |
| `my.note` | 選好後會標出你在哪個場地。名字只記在這台裝置，不會傳出去。 | We'll point out your court. Your choice stays on this device and isn't sent anywhere. |
| `my.me` | {name}（你） | {name} (you) |
| `my.doubles` | 第 {roundNumber} 輪：你在第 {courtNumber} 場地，搭檔是{partners}，對手是{opponents}。 | Round {roundNumber}: You're on Court {courtNumber} with {partners}, against {opponents}. |
| `my.singles` | 第 {roundNumber} 輪：你在第 {courtNumber} 場地，對手是{opponents}。 | Round {roundNumber}: You're on Court {courtNumber} against {opponents}. |
| `my.completed` | 第 {roundNumber} 輪：你在第 {courtNumber} 場地的比賽已完成。 | Round {roundNumber}: Your match on Court {courtNumber} is finished. |
| `my.resting` | 第 {roundNumber} 輪：你這輪休息。 | Round {roundNumber}: You're resting this round. |
| `my.notInRound` | 第 {roundNumber} 輪：你還沒排進這一輪。 | Round {roundNumber}: You're not in this round yet. |
| `my.next` | 下一輪預估：{outlook} | Next-round estimate: {outlook} |
| `my.missing` | 看板上找不到「{name}」。如果名字改了，請重新選擇；如果是暫停出場或已移出名單，回到看板後會自動顯示。 | We can't find “{name}” on this board. If the name changed, choose again. If you're sitting out or were taken off the roster, you'll show up here once you're back. |
| `my.missingOption` | {name}（不在看板上） | {name} (not on the board) |
| `my.duplicate` | 有 {count} 位都叫「{name}」，分不出哪一位是你，請直接看下方名單。 | {count} players are named “{name}”, so we can't tell which one is you. Please check the lists below. |
| `my.leftPlayer` | 一位已離開的球友 | a player who left |

名單的連接詞由 `Intl.ListFormat` 依語系產生（「小明和阿強」「A and B」）。

## 新增翻譯用語

沒有新術語；live board、next-round estimate 沿用術語表。

## 授權修改的既有測試

無。`tests/e2e/user-data/live-board.spec.ts` 只新增一個 test。

## TDD 分層與預期紅燈

| 測試檔 | 新 it | 預期 |
|---|---|---|
| `lib/live-board/my-status.test.ts`（新） | 4 | 整檔載入失敗 |
| `lib/live-board/my-name-storage.test.ts`（新） | 1 | 整檔載入失敗 |
| `components/live-board/LiveBoardView.my-status.test.tsx`（新） | 6＋2 | 6 failed；審查後補的「同名者離開後…」1 failed，「下一輪無法預估時…」為 regression guard |

共 13 個新 it：12 個真紅燈，1 個 regression guard。

## Risks / Trade-offs

- [Risk] 主持人改名後看板找不到人 → 提示原因並請使用者重選。
- [Risk] 記住的名字在另一場球聚剛好是別人 → 選單顯示目前的名字、結論寫出搭檔與對手，看得出不對；接受。
- [Risk] 既有測試以姓名找元素，選單多出相同文字 → 既有斷言都限定在場地或名單區域內，實作後以既有測試確認。
- [Trade-off] 下一輪預估仍可能改變；用語沿用「可能」「預估」，區塊內已有說明。

## Migration Plan

純前端新增。回復方式為 revert；留在裝置上的 key 不影響其他功能。

## Open Questions

（無）
