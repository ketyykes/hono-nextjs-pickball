# Design: add-tournament-schedules

## Context

- 輪轉表（`/rotation`）已有「收合的表＋只印展開的那張」的做法，標記為 `data-print="rotation*"`，列印按鈕是共用的 `PrintButton`。
- 輪轉表的號碼是「人」、每輪換搭檔；這裡的號碼是「隊」，搭檔固定。兩者是不同的需求，分成兩頁，互相連結。

## Goals

- 選好隊數就能照表打；印出來能直接填寫。
- 賽程由規則算出，不手抄。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：賽程是純函式

`lib/tournament/schedule.ts`：

```ts
/** 單淘汰對戰的一方：直接上場的隊伍，或前面某一場的勝者。 */
export type Slot = { team: number } | { winnerOf: number };

export interface KnockoutMatch {
	/** 全表連續編號，依序打不會等不到對手。 */
	number: number;
	/** 在該輪由上往下的位置（含輪空），從 0 開始，供排版對齊。 */
	position: number;
	slots: readonly [Slot, Slot];
}

/** 循環賽：每兩隊恰好交手一次。回傳各輪的對戰，隊數為奇數時每輪有一隊不在其中。 */
export function roundRobin(teams: number): number[][][] {
	// 1 號不動、其餘每輪轉一格；奇數隊補一個空位，對到空位的隊伍輪空
	const seats = Array.from({ length: teams + (teams % 2) }, (_, index) => index + 1);
	const rounds: number[][][] = [];
	for (let round = 1; round < seats.length; round += 1) {
		const pairs = seats
			.slice(0, seats.length / 2)
			.map((team, index) => [team, seats[seats.length - 1 - index]].sort((left, right) => left - right));
		rounds.push(pairs.filter(([, higher]) => higher <= teams));
		seats.splice(1, 0, ...seats.splice(-1));
	}
	return rounds;
}

/** 種子在對戰表由上往下的順序：相鄰兩個號碼的和固定，1 號與 2 號分在上下半區。 */
function seedOrder(size: number): number[] {
	let seeds = [1];
	while (seeds.length < size) {
		const sum = seeds.length * 2 + 1;
		seeds = seeds.flatMap((seed) => [seed, sum - seed]);
	}
	return seeds;
}

/** 單淘汰：回傳各輪的對戰。隊數不是 2 的次方時，號碼小的隊伍第一輪輪空。 */
export function knockout(teams: number): KnockoutMatch[][] {
	const size = 2 ** Math.ceil(Math.log2(teams));
	let entrants: (Slot | null)[] = seedOrder(size).map((team) => (team <= teams ? { team } : null));
	const rounds: KnockoutMatch[][] = [];
	let number = 0;
	while (entrants.length > 1) {
		const matches: KnockoutMatch[] = [];
		const next: (Slot | null)[] = [];
		for (let index = 0; index < entrants.length; index += 2) {
			const [upper, lower] = [entrants[index], entrants[index + 1]];
			if (upper && lower) {
				number += 1;
				matches.push({ number, position: index / 2, slots: [upper, lower] });
				next.push({ winnerOf: number });
			} else {
				next.push(upper ?? lower);
			}
		}
		rounds.push(matches);
		entrants = next;
	}
	return rounds;
}
```

**Rationale**：兩種賽制都有標準作法，規則短，以性質測試（每兩隊一次、每隊一個起點、每場勝者只被引用一次、1 與 2 號決賽才相遇）比逐表核對可靠。輪轉表用固定資料是因為它靠搜尋才找得到好解，情況不同。

**Alternatives considered**：
- 放進 `@pickball/core`：後端用不到。
- 畫成 SVG 或圖片：不能選取文字、讀屏讀不到，列印也難填寫。

### D2：頁面

`app/[locale]/tournament/page.tsx`，伺服器渲染，沒有新的 client 元件。

- 一個 `h1`；`h2` 兩個：循環賽（錨點 `round-robin`）、單淘汰（錨點 `knockout`）；頁首有前往兩者的連結。
- 每個隊數一個 `<details>`，預設收合。
- 循環賽：每輪列出「1 對 4」；輪空的隊伍用既有的 `restingPlayers(teams, round)` 算出。
- 單淘汰：外層 `ol` 是各輪、內層 `ol` 是各場。窄螢幕由上往下排；`sm` 以上每輪一欄，內層以 grid 列對齊：共 `size / 2` 列，第 r 輪（從 0 起）的一場佔 `2^r` 列，起點為 `position × 2^r + 1`，所以每一場都在它的兩個來源中間。列數與起點以行內樣式給定，窄螢幕不是 grid、不受影響。
- 頁尾按鈕與輪轉表頁尾的新連結都用 `components/layout/NextStepButton.tsx`。初版直接在伺服器元件用 `Button asChild` 包 `Link`，E2E 首次開啟就落到錯誤頁，因此先開 `fix-rotation-footer-link-crash` 修正。
- 單淘汰有隊伍首輪輪空時，在表的上方列出號碼。放進第一輪那一欄會讓各欄的列對不齊。
- 內層 `ol` 以 `aria-labelledby` 指向輪次名稱。
- 不畫連接線：每個位置已寫明「第 3 場勝者」。

輪次名稱由最後一輪往回：決賽、四強賽、八強賽、十六強賽。

### D3：列印

沿用輪轉表的標記，得到相同的行為（只印展開的表、多張各自換頁、沒展開時印提示、隱藏導覽列）：`main` 為 `rotation`、內容為 `rotation-body`、兩個段落為 `rotation-section`、提示為 `rotation-hint`、說明為 `rotation-note`、循環賽各輪為 `rotation-rounds`、單淘汰的隊名格線為 `rotation-names`。新增三個標記：

- `tournament-standings`：循環賽的名次表（隊名、勝、負、得失分差、名次），只在列印時顯示，取代隊名格線。
- `tournament-score`：比分空格，只在列印時顯示。循環賽每一場後面一個，單淘汰每一方的右側一個。
- `tournament-bracket`：單淘汰各輪並排，列印時固定用多欄，不依賴斷點。

```css
[data-print="rotation-names"],
[data-print="tournament-standings"],
[data-print="tournament-score"] { display: none; }

@media print {
  [data-print="tournament-standings"] { display: table; … }
  [data-print="tournament-score"] { display: inline; }
  [data-print="tournament-bracket"] { display: grid; grid-auto-flow: column; … }
}
```

單淘汰的每一場在列印時縮小字級與間距，讓 16 隊的表在 A4 與 Letter 都是一頁；`rotation-note` 的列印字級一併定為 0.875rem（輪轉表的說明原本就是這個大小）。

供手寫的欄位以 `aria-hidden` 隱藏，讀屏不會讀到空表。

### D4：文案

「輪」「列印」「先展開再列印」「無法開啟列印」「、」沿用 `rotation` 的 key。`tournament` 新增：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球比賽賽程表：循環賽與單淘汰 \| 匹克球指南 | Pickleball Tournament Schedules: Round Robin and Brackets \| Pickleball Guide |
| `metaDescription` | 3 到 8 隊循環賽、4 到 16 隊單淘汰的匹克球賽程表，不用登入。選好隊數就能照表打，印出來可以填隊名和比分，循環賽還附名次表。 | Ready-made pickleball schedules: round robin for 3 to 8 teams and single elimination for 4 to 16. No sign-in needed. Pick your team count and play, or print a sheet with room for names and scores, plus standings for round robin. |
| `heading` | 比賽賽程表 | Tournament Schedules |
| `intro` | 搭檔固定、想分出名次時使用。先給每一隊一個號碼，再照表上的號碼對打。單打也能用，一個人就是一隊。 | For fixed partners who want a winner. Give each team a number, then play the matches as listed. It works for singles too: one player is one team. |
| `jumpLabel` | 選擇賽制 | Choose a format |
| `roundRobin` | 循環賽 | Round Robin |
| `roundRobinIntro` | 每一隊都會跟其他隊各打一場，輸了也能繼續打。同一輪的比賽可以同時開打，場地不夠就依序打完再換下一輪。名次先比勝場；勝場相同時怎麼比，開打前先說好。 | Every team plays every other team once, so a loss doesn't end your day. Matches in the same round can be played at the same time; if you're short on courts, finish them in order before the next round. Rank teams by wins, and agree on a tiebreaker before you start. |
| `knockout` | 單淘汰 | Single Elimination |
| `knockoutIntro` | 輸一場就出局，隊伍多、時間少時適合。實力最強的隊伍當 1 號，次強的當 2 號，依此類推；不想排實力就用抽籤。隊數不是 4、8、16 時，號碼小的隊伍第一輪輪空。同一輪的比賽可以同時開打，場地不夠就依場次號碼打；剛打完又要上場的隊伍，先讓他們休息一下。想分出第三名，就讓四強賽輸的兩隊再打一場。 | Lose once and you're out, so it suits many teams and little time. Number the strongest team 1, the next strongest 2, and so on, or draw lots. If you don't have exactly 4, 8 or 16 teams, the lowest numbers skip the first round. Matches in the same round can be played at the same time; if you're short on courts, go in match order, and give a team that has just played a short break. To decide third place, have the two losing semifinalists play one more match. |
| `roundRobinTitle` | {teams} 隊：共 {matches} 場，每隊打 {games} 場 | {teams} teams: {matches} matches, {games} per team |
| `knockoutTitle` | {teams} 隊：共 {matches} 場，分 {rounds} 輪 | {teams} teams: {matches} matches in {rounds} rounds |
| `pairing` | {a} 對 {b} | {a} vs. {b} |
| `bye` | 輪空：{team} | Bye: {team} |
| `firstRoundByes` | 第一輪輪空：{teams} | First-round byes: {teams} |
| `final` | 決賽 | Final |
| `semifinals` | 四強賽 | Semifinals |
| `quarterfinals` | 八強賽 | Quarterfinals |
| `roundOf16` | 十六強賽 | Round of 16 |
| `matchNumber` | 第 {match} 場 | Match {match} |
| `team` | {team} 號 | Team {team} |
| `winnerOf` | 第 {match} 場勝者 | Winner of match {match} |
| `standingsTeam` | 隊伍 | Team |
| `standingsWins` | 勝 | Won |
| `standingsLosses` | 負 | Lost |
| `standingsDiff` | 得失分差 | Point diff. |
| `standingsRank` | 名次 | Rank |
| `nextStep` | 不分名次，只想輪流換搭檔？ | Just want to rotate partners, without picking a winner? |
| `nextStepLink` | 看雙打輪轉表 | See the rotating-partner tables |

`rotation` 新增：

| key | zh-TW | en |
|---|---|---|
| `tournamentPrompt` | 搭檔固定、想分出名次？ | Fixed partners and want a winner? |
| `tournamentLink` | 看比賽賽程表 | See the tournament schedules |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 比賽賽程表 | tournament schedules | 固定隊伍的循環賽與單淘汰；換搭檔的是「雙打輪轉表 doubles round-robin table」 |
| 循環賽 | round robin | 固定隊伍 |
| 單淘汰 | single elimination | |
| 輪空 | bye | |
| 四強賽／八強賽／十六強賽 | Semifinals／Quarterfinals／Round of 16 | |
| 得失分差 | point diff. | 名次表欄位 |

### D5：公開頁登記與既有測試的修改

- `i18n/seo.ts` 的 `PUBLIC_PATHS` 在 `/rotation` 之後加 `/tournament`；`i18n/page-metadata.ts` 的 `PageNamespace` 加 `tournament`。
- 授權修改的既有測試，只加項目、不改既有斷言：
  - `app/[locale]/canonical.test.ts`、`app/[locale]/layout.metadata.test.ts`：各加一筆
  - `app/sitemap.test.ts`：加兩個網址，總數 42 改 44
  - `tests/e2e/i18n/no-cjk.spec.ts`：加 `/en/tournament`
- 前端 `CLAUDE.md` 加一條。

## Risks

- [Risk] 十六隊的表印不進一頁 → Mitigation：E2E 以 A4 與 Letter 實際計算頁數。
- [Risk] 與輪轉表混淆（英文都有 round robin）→ Mitigation：兩頁互相連結，並寫明「搭檔固定」與「輪流換搭檔」。
- [Risk] 共用 `rotation*` 標記，改輪轉表列印時會影響這一頁 → Mitigation：`globals.css` 註解與 `CLAUDE.md` 寫明，兩頁各有列印 E2E。

### 審查處置

獨立審查：0 critical、2 warning、7 suggestion，全部處理。賽程另以不同的演算法比對，3 至 8 隊循環賽與 4 至 16 隊單淘汰全部相符。

- 搜尋描述寫有比分與名次欄，單淘汰卻沒有：單淘汰每一方加比分空格，描述寫明名次表只有循環賽附。
- 英文頁尾連結與本頁的 Round Robin 混淆：改為「See the rotating-partner tables」。
- 沒說明開打順序、沒列出輪空的隊伍：說明補一句，表的上方列出號碼。
- 同時展開兩張表、說明文字沒有測試：E2E 加 1 個 test，單元測試加斷言。沒有展開任何表時的提示沿用輪轉表的規則，由輪轉表的 E2E 涵蓋。
- 單淘汰內層清單沒有名稱：加 `aria-labelledby`。
- environment.md 的起點、proposal 的需求敘述：已更正。
