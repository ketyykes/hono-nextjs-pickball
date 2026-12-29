import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { TeamPlayers } from "@pickball/core/scoreboard/types";
// pickTextColor 是純函式（不依賴瀏覽器 API），測試檔匯入以獨立算出預期前景色供斷言比對
// 用，不違反 components/scoreboard/、lib/scoreboard/ 的單向相依限制（該限制只及於這兩個
// 目錄本身，不含 tests/）。
import { pickTextColor } from "@/lib/matchmaker/colors";
import zhTW from "@/messages/zh-TW.json";

// /scoreboard?match=<matchId> 對戰場次綁定的 E2E 驗收。
// 驗收範圍：失效說明與出口、
// 改用獨立計分板、綁定模式設定列（唯讀目標分數、場地標示、返回對戰）、
// 綁定模式下多 viewport 零捲動。
//
// 綁定有效性只看 scoreboard:matches:v1 有無該 matchId 的條目，
// 不需要真實的回合資料，因此以 page.addInitScript 直接寫入分槽即可。
// 種入的欄位形狀複製自 lib/scoreboard/types.ts 的 ScoreboardStateSchema，
// schema 若異動需同步更新本檔。
//
// 為避免 localStorage 跨測試污染，beforeEach 只清除本檔相關的兩個 key，
// 刻意不用 localStorage.clear()（沿用 match-stage.spec.ts 的既有慣例）。

const MATCH_SLOTS_KEY = "scoreboard:matches:v1";
const CURRENT_KEY = "scoreboard:current:v1";
const ROSTER_STORAGE_KEY = "matchmaker:roster:v1";
const ROUND_STORAGE_KEY = "matchmaker:round:v1";
const HISTORY_STORAGE_KEY = "matchmaker:history:v1";

// 零捲動驗收共用的四個 viewport（手機直向／手機橫向／平板直向／桌機臨界）
const VIEWPORTS = [
	{ width: 390, height: 844 },
	{ width: 844, height: 390 },
	{ width: 768, height: 1024 },
	{ width: 1024, height: 600 },
] as const;

// 計分方式相關文案一律取自翻譯檔；含 ICU 參數的字串以字串替換組出，不寫死字面量。
const SCORING_MODE_GROUP_NAME = zhTW.matchStage.controls.scoringMode;
const RALLY_OPTION_NAME = zhTW.matchStage.controls.scoringRally;
const SCORING_MODE_LOCKED_TEXT = zhTW.matchStage.controls.scoringModeLocked;

/** 「第一隊比分」等欄位名稱，由 ICU 樣板取出該隊的用語。 */
function teamScoreLabel(team: "teamA" | "teamB"): string {
	const template = zhTW.matchStage.scoreEntry.teamScore;
	const words = /teamA \{([^}]*)\} other \{([^}]*)\}/.exec(template) ?? [];
	return template.replace(/\{team, select,.*?\}\}/, words[team === "teamA" ? 1 : 2] ?? "");
}

function withTargetScore(template: string, targetScore: number): string {
	return template.replace("{targetScore}", String(targetScore));
}

// 計分按鈕 aria-label 的 RegExp：由 scoreLabel 的 ICU 樣板取出「我方」用語，其餘字元跳脫。
function usScoreLabel(score: number): RegExp {
	const template = zhTW.scoreboard.panel.scoreLabel;
	const usWord = /us \{([^}]*)\}/.exec(template)?.[1] ?? "";
	const label = template
		.replace(/\{team, select,.*?\}\}/, usWord)
		.replace("{score}", String(score));
	return new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
}

// 姓名色塊斷言用：瀏覽器讀出的 getComputedStyle().backgroundImage 一律把 hex 正規化為
// rgb()（無論讀 inline style 或 computed style 皆同），故不能直接用 hex 字串比對，
// 需先轉成同一種表示法再比對是否存在於 linear-gradient(...) 字串內。
function hexToRgb(hex: string): string {
	const value = hex.replace("#", "");
	const r = parseInt(value.slice(0, 2), 16);
	const g = parseInt(value.slice(2, 4), 16);
	const b = parseInt(value.slice(4, 6), 16);
	return `rgb(${r}, ${g}, ${b})`;
}

// 雙打綁定場次的球員姓名色塊種子資料（每隊 2 筆，內容量最大的情境）。
// foreground 為 seed 建立端已算好存入的欄位，測試不需要也不應該自行重算（見 spec
// 「計分板 SHALL NOT 自行計算球員姓名色塊的前景文字色」）。
const DOUBLES_TEAM_PLAYERS: TeamPlayers = {
	us: [
		{ name: "計分板測試員1", colorFrom: "#4f46e5", colorTo: "#818cf8", foreground: "#ffffff" },
		{ name: "計分板測試員2", colorFrom: "#16a34a", colorTo: "#4ade80", foreground: "#052e16" },
	],
	them: [
		{ name: "計分板測試員3", colorFrom: "#dc2626", colorTo: "#f87171", foreground: "#ffffff" },
		{ name: "計分板測試員4", colorFrom: "#d97706", colorTo: "#fbbf24", foreground: "#451a03" },
	],
};

// 種入單一場次的分槽條目，欄位形狀複製自 ScoreboardStateSchema（見頁首註解）。
// 以 addInitScript 於頁面任何 script 執行前寫入，保證第一次載入就讀到綁定資料。
function seedMatchSlot(
	page: import("@playwright/test").Page,
	matchId: string,
	overrides: {
		targetScore?: 11 | 15 | 21;
		courtNumber?: number | null;
		teamPlayers?: TeamPlayers | null;
		scoringMode?: "sideOut" | "rally";
	} = {},
) {
	// courtNumber 用 in 判斷而非 ??：`?? 3` 會把明確傳入的 null 一併吃成 3，
	// 使「綁定但無場地編號」這個分支在測試裡根本無法表達（mutation 補洞）。
	const courtNumber = "courtNumber" in overrides ? overrides.courtNumber : 3;
	// teamPlayers 同理用 in 判斷：未傳入時維持既有測試「無球員姓名色塊」的既有行為
	// （schema .default(null) 涵蓋的向後相容路徑），而非誤把「明確傳 null」與「未傳」混為一談。
	const teamPlayers = "teamPlayers" in overrides ? overrides.teamPlayers : null;
	const isRally = overrides.scoringMode === "rally";
	const seed = {
		mode: "doubles",
		scores: { us: 0, them: 0 },
		servingTeam: "us",
		// 落地得分制沒有第幾發球員，初始值與 createInitialState 的落地得分制一致
		serverNumber: isRally ? 1 : 2,
		isFirstServiceOfGame: !isRally,
		history: [],
		status: "playing",
		winner: null,
		firstServer: "us",
		targetScore: overrides.targetScore ?? 15,
		...(overrides.scoringMode ? { scoringMode: overrides.scoringMode } : {}),
		matchId,
		courtNumber,
		teamPlayers,
	};
	return page.addInitScript(
		(arg: { key: string; id: string; state: unknown }) => {
			const raw = window.localStorage.getItem(arg.key);
			const slots = raw ? JSON.parse(raw) : {};
			slots[arg.id] = arg.state;
			window.localStorage.setItem(arg.key, JSON.stringify(slots));
		},
		{ key: MATCH_SLOTS_KEY, id: matchId, state: seed },
	);
}

test.describe("/scoreboard 對戰場次綁定", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.evaluate(
			([slotsKey, currentKey]) => {
				window.localStorage.removeItem(slotsKey);
				window.localStorage.removeItem(currentKey);
			},
			[MATCH_SLOTS_KEY, CURRENT_KEY],
		);
	});

	test("場次失效時顯示繁中說明與兩個出口且不顯示技術錯誤碼", async ({ page }) => {
		await page.goto("/scoreboard?match=gone");

		// mutation 補洞：原本只斷言兩個出口，把標題與說明段落整段刪掉仍全綠——
		// 但 test 名稱要求的正是「顯示繁中說明」，需要對文案本身的正向斷言。
		await expect(page.getByText("這場比賽目前無法計分")).toBeVisible();
		await expect(
			page.getByText(/可能是本輪已重新配對，或該場次已被刪除。/),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: "回到對戰頁" }),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: "改用獨立計分板" }),
		).toBeVisible();

		// 不得顯示技術錯誤碼或堆疊字樣，避免使用者誤以為是系統壞掉
		const bodyText = await page.locator("body").innerText();
		expect(bodyText).not.toMatch(/Error/);
	});

	test("失效畫面可切換為獨立計分板並恢復計分", async ({ page }) => {
		await page.goto("/scoreboard?match=gone");

		await page.getByRole("link", { name: "改用獨立計分板" }).click();
		await expect(page).toHaveURL(/\/scoreboard$/);

		const usButton = page.getByRole("button", { name: /我方贏這一球/ });
		await usButton.click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();

		const stored = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			CURRENT_KEY,
		);
		expect(stored).toContain('"us":1');
	});

	test("綁定模式設定列以唯讀文字顯示目標分數且無比賽形式下拉", async ({ page }) => {
		// targetScore 刻意選 21（不同於 seed 預設的 15、也不同於 courtNumber 與
		// createInitialState 的 11），否則把「本輪 {targetScore} 分制」寫死成常數
		// 或改讀 courtNumber 都能蒙混過關（mutation 補洞）
		await seedMatchSlot(page, "m1", { targetScore: 21, courtNumber: 7 });
		await page.goto("/scoreboard?match=m1");

		await expect(page.getByText("本輪 21 分制")).toBeVisible();
		await expect(page.getByRole("radiogroup", { name: "目標分數" })).toHaveCount(0);
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toHaveCount(0);
	});

	test("綁定模式顯示場地標示且返回對戰可回到對戰頁", async ({ page }) => {
		// courtNumber 刻意選 7（不同於 seed 預設的 3、也不同於 targetScore 的 15），
		// 否則把「場地 {courtNumber}」寫死成常數 3 或改讀 targetScore 都能蒙混過關
		// （mutation 補洞）
		await seedMatchSlot(page, "m1", { courtNumber: 7, targetScore: 15 });
		await page.goto("/scoreboard?match=m1");

		await expect(page.getByText("場地 7")).toBeVisible();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);
	});

	// 綁定模式設定列組成改變（少三顆按鈕、多場地標示與返回入口），
	// 既有的零捲動測試只驗過獨立模式 URL，不會自動覆蓋綁定 URL，故需在此重跑一次。
	test("綁定模式多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見", async ({
		page,
	}) => {
		await seedMatchSlot(page, "m1");

		const viewports = [
			{ width: 390, height: 844 }, // 手機直向
			{ width: 844, height: 390 }, // 手機橫向
			{ width: 768, height: 1024 }, // 平板直向
			{ width: 1024, height: 600 }, // 桌機臨界
		];
		for (const vp of viewports) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard?match=m1");
			await expect(page.getByText("我方", { exact: true })).toBeVisible();

			if (vp.width > vp.height) {
				await expect(
					page.getByRole("status").filter({ hasText: "建議橫向使用" }),
				).toBeHidden();
			}

			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);

			const coreButtons = [
				page.getByRole("button", { name: /我方贏這一球/ }),
				page.getByRole("button", { name: /對方贏這一球/ }),
				page.getByRole("button", { name: "撤銷上一分" }),
				page.getByRole("button", { name: "重置比賽" }),
			];
			for (const button of coreButtons) {
				const box = await button.boundingBox();
				expect(box, `${vp.width}x${vp.height} 按鈕應可見`).not.toBeNull();
				if (box) {
					expect(box.y).toBeGreaterThanOrEqual(0);
					expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
					expect(box.x).toBeGreaterThanOrEqual(0);
					expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
				}
			}
		}
	});

	// 加入球員姓名色塊後，以雙打（每隊 2 筆，
	// 內容量最大的情境）重新跑一次既有的零捲動驗收公式，而非信任「新增內容量不大所以應該
	// 沒事」的直覺。
	test("綁定模式含球員姓名色塊時多 viewport 仍零捲動", async ({ page }) => {
		await seedMatchSlot(page, "m1", { teamPlayers: DOUBLES_TEAM_PLAYERS });

		for (const vp of VIEWPORTS) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard?match=m1");
			await expect(page.getByText("我方", { exact: true })).toBeVisible();
			// 確認姓名色塊確實有被渲染，而非因為 teamPlayers 被忽略、本測試在
			// 「畫面其實沒多渲染任何內容」的情況下巧合通過零捲動斷言。
			await expect(
				page.getByText(DOUBLES_TEAM_PLAYERS.us[0].name, { exact: true }),
			).toBeVisible();

			if (vp.width > vp.height) {
				await expect(
					page.getByRole("status").filter({ hasText: "建議橫向使用" }),
				).toBeHidden();
			}

			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);

			const coreButtons = [
				page.getByRole("button", { name: /我方贏這一球/ }),
				page.getByRole("button", { name: /對方贏這一球/ }),
				page.getByRole("button", { name: "撤銷上一分" }),
				page.getByRole("button", { name: "重置比賽" }),
			];
			for (const button of coreButtons) {
				const box = await button.boundingBox();
				expect(box, `${vp.width}x${vp.height} 按鈕應可見`).not.toBeNull();
				if (box) {
					expect(box.y).toBeGreaterThanOrEqual(0);
					expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
					expect(box.x).toBeGreaterThanOrEqual(0);
					expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
				}
			}
		}
	});

	// 落地得分制的綁定模式（含雙打姓名色塊）名稱行多出「落地」字樣，需重跑零捲動驗收。
	test("綁定落地得分制含球員姓名色塊時多 viewport 仍零捲動", async ({ page }) => {
		await seedMatchSlot(page, "m1", {
			teamPlayers: DOUBLES_TEAM_PLAYERS,
			scoringMode: "rally",
		});

		for (const vp of VIEWPORTS) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard?match=m1");
			await expect(page.getByText("我方", { exact: true })).toBeVisible();
			await expect(
				page.getByText(DOUBLES_TEAM_PLAYERS.us[0].name, { exact: true }),
			).toBeVisible();
			// 名稱行為「我方 · 落地 15 分制」（seed 預設 targetScore 15）；帶「· 」前綴才不會
			// 命中設定列的「本輪落地 15 分制」
			await expect(
				page.getByText(`· ${withTargetScore(zhTW.scoreboard.panel.targetScoreRally, 15)}`).first(),
			).toBeVisible();
			await expect(
				page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
			).toBeVisible();

			if (vp.width > vp.height) {
				await expect(
					page.getByRole("status").filter({ hasText: "建議橫向使用" }),
				).toBeHidden();
			}

			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);

			const coreButtons = [
				page.getByRole("button", { name: /我方贏這一球/ }),
				page.getByRole("button", { name: /對方贏這一球/ }),
				page.getByRole("button", { name: "撤銷上一分" }),
				page.getByRole("button", { name: "重置比賽" }),
			];
			for (const button of coreButtons) {
				const box = await button.boundingBox();
				expect(box, `${vp.width}x${vp.height} 按鈕應可見`).not.toBeNull();
				if (box) {
					expect(box.y).toBeGreaterThanOrEqual(0);
					expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
					expect(box.x).toBeGreaterThanOrEqual(0);
					expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
				}
			}
		}
	});

	// mutation 補洞：page.tsx 的 `Array.isArray(rawMatch) ? rawMatch[0] : rawMatch`
	// 收斂零覆蓋——改成直接 `rawMatch as string` 後全套仍綠。同名 query 重複出現時
	// searchParams 的值為 string[]，未收斂會把整個陣列當成 matchId，分槽查不到而
	// 把合法場次誤判為失效。
	test("match query 重複出現時取第一個值仍能綁定該場次", async ({ page }) => {
		await seedMatchSlot(page, "m1", { courtNumber: 7 });
		await page.goto("/scoreboard?match=m1&match=zzz");

		await expect(page.getByText("場地 7")).toBeVisible();
		// 正向對照：確實進到綁定模式，而不是因為選不到元素才「通過」
		await expect(page.getByRole("link", { name: "返回對戰" })).toBeVisible();
		await expect(page.getByRole("link", { name: "回到對戰頁" })).toHaveCount(0);
	});

	// mutation 補洞：courtNumber 為 null 的綁定場次（該場尚未指派場地）零覆蓋——
	// 原本的 seedMatchSlot 連 null 都表達不出來（`?? 3` 會吃掉）。此分支比一般綁定模式
	// 少渲染一個節點，需一併確認設定列其餘部分仍在、且高度預算不因此走樣。
	test("綁定模式 courtNumber 為 null 時不渲染場地標示且維持零捲動", async ({
		page,
	}) => {
		await seedMatchSlot(page, "m1", { courtNumber: null, targetScore: 21 });

		for (const vp of VIEWPORTS) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard?match=m1");

			// 先釘住綁定模式的其餘節點，下面的 toHaveCount(0) 才有對照、
			// 不會變成「選不到元素就自動通過」
			await expect(page.getByText("本輪 21 分制")).toBeVisible();
			await expect(page.getByRole("link", { name: "返回對戰" })).toBeVisible();
			await expect(page.getByText(/^場地/)).toHaveCount(0);

			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);
		}
	});

	// 補洞：失效說明畫面自成一個 h-dvh 容器，不共用計分板本體的
	// 高度預算，既有零捲動測試（只跑計分板本體）完全涵蓋不到它——往說明裡加內容
	// 會靜默溢出。
	test("場次失效畫面多 viewport 零捲動", async ({ page }) => {
		for (const vp of VIEWPORTS) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard?match=gone");

			await expect(page.getByRole("link", { name: "回到對戰頁" })).toBeVisible();
			await expect(
				page.getByRole("link", { name: "改用獨立計分板" }),
			).toBeVisible();

			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 失效畫面不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);
		}
	});
});

// /matchmaker 對戰頁的計分板接線 E2E 驗收。
// 驗收範圍：計分中標示與當前比分、離開後再進入接續、多場地互不覆蓋、
// 回填後轉為已完成、已完成場次不顯示入口、鎖定說明、手動輸入路徑不受影響、
// 重設本輪後舊連結顯示失效說明。
//
// 前置以真實路徑鋪設（建立參賽者 → 產生本輪對戰，見 seedRoster／generateRound），
// 沿用 match-stage.spec.ts 的既有慣例（seedRoster 用 addInitScript）。matchId 由
// crypto.randomUUID() 產生，測試無法預先得知，改由 courtMatchId() 從 CourtCard
// 既有的 data-testid（`court-${match.id}-grid`）反解析取得（design Risks：
// 能用 UI 操作產生的狀態優先用 UI 操作）。
//
// 種入「計分中」的槽狀態時改用 page.evaluate 直接寫 localStorage（而非
// addInitScript）：此時頁面已完成一次真實的產生本輪對戰，需要在既有頁面基礎上
// 疊加一個槽，而非在下一次載入前重新佔用整個 localStorage。槽欄位形狀複製自
// lib/scoreboard/types.ts 的 ScoreboardStateSchema（同上方 seedMatchSlot() 的
// 既有慣例），schema 若異動需同步更新本檔。
test.describe("/matchmaker 對戰頁的計分板接線", () => {
	// 每位測試球員配不同的漸層色，而非全員共用同一組色碼：若「由對戰頁進入時面板顯示
	// 球員姓名」test 只驗證色碼存在於畫面上某處，全員同色會讓「元件是否真的把每位球員
	// 自己的 colorFrom／colorTo 接到對應色塊」這件事測不出來。
	// 第一組刻意採「深色漸層」（pickTextColor 回傳淺色前景），其餘三組為淺色漸層（回傳
	// 深色前景）：四組若全部落在同一側，四位球員的預期 foreground 會是同一個值，
	// 「color 寫死成該值」的變異就殺不掉（mutation 補洞）。
	const PLAYER_COLOR_PALETTE = [
		{ colorFrom: "#0E6B63", colorTo: "#134E4A" },
		{ colorFrom: "#16a34a", colorTo: "#4ade80" },
		{ colorFrom: "#dc2626", colorTo: "#f87171" },
		{ colorFrom: "#d97706", colorTo: "#fbbf24" },
	] as const;

	function buildTestPlayer(index: number) {
		const palette = PLAYER_COLOR_PALETTE[(index - 1) % PLAYER_COLOR_PALETTE.length];
		return {
			id: `e2e-binding-player-${index}`,
			name: `計分板測試員${index}`,
			gender: "other" as const,
			colorFrom: palette.colorFrom,
			colorTo: palette.colorTo,
			rating: 5,
			restCount: 0,
			gamesPlayed: 0,
			isActive: true,
			createdAt: "2026-01-01T00:00:00.000Z",
		};
	}

	async function seedRoster(page: Page, count: number): Promise<void> {
		const players = Array.from({ length: count }, (_, i) => buildTestPlayer(i + 1));
		await page.addInitScript(
			({ key, value }) => {
				window.localStorage.setItem(key, value);
			},
			{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
		);
	}

	async function generateRound(page: Page, courtCount = 1): Promise<void> {
		await page.goto("/matchmaker");
		for (let i = 1; i < courtCount; i++) {
			await page.getByRole("button", { name: "增加場地數" }).click();
		}
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(courtCount);
	}

	// 從場地色塊既有的 data-testid（`court-${match.id}-grid`）反解析出 matchId——
	// 貪婪比對 `.*` 再要求結尾為 `-grid` 是刻意的：matchId 本身（crypto.randomUUID()）
	// 含連字號，非貪婪比對會在第一個連字號就截斷，取到錯誤的子字串。
	async function courtMatchId(page: Page, courtIndex: number): Promise<string> {
		const grids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		const testId = await grids.nth(courtIndex).getAttribute("data-testid");
		const match = /^court-(.*)-grid$/.exec(testId ?? "");
		if (!match) {
			throw new Error(`無法從 data-testid 解析 matchId：${String(testId)}`);
		}
		return match[1];
	}

	// 直接寫入單一場次的計分板槽（模擬「已在場邊計分到一半」的既有進度），
	// 欄位形狀複製自 ScoreboardStateSchema（見本 describe 頁首註解）。
	async function writeMatchSlot(
		page: Page,
		matchId: string,
		overrides: {
			scores: { us: number; them: number };
			status?: "setup" | "playing" | "finished";
			targetScore?: 11 | 15 | 21;
			courtNumber?: number | null;
		},
	): Promise<void> {
		await page.evaluate(
			(arg: { key: string; id: string; state: unknown }) => {
				const raw = window.localStorage.getItem(arg.key);
				const slots = raw ? JSON.parse(raw) : {};
				slots[arg.id] = arg.state;
				window.localStorage.setItem(arg.key, JSON.stringify(slots));
			},
			{
				key: MATCH_SLOTS_KEY,
				id: matchId,
				state: {
					mode: "singles",
					scores: overrides.scores,
					servingTeam: "us",
					serverNumber: 2,
					isFirstServiceOfGame: true,
					history: [],
					status: overrides.status ?? "playing",
					winner: null,
					firstServer: "us",
					targetScore: overrides.targetScore ?? 11,
					matchId,
					courtNumber: overrides.courtNumber ?? null,
				},
			},
		);
	}

	async function clickWin(page: Page, side: "us" | "them", times: number): Promise<void> {
		const label = side === "us" ? /我方贏這一球/ : /對方贏這一球/;
		const button = page.getByRole("button", { name: label });
		for (let i = 0; i < times; i++) {
			await button.click();
		}
	}

	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.evaluate(
			(keys) => {
				for (const key of keys) window.localStorage.removeItem(key);
			},
			[MATCH_SLOTS_KEY, CURRENT_KEY, ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY, HISTORY_STORAGE_KEY],
		);
	});

	test("計分中的場次顯示計分中標示與當前比分", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 2);
		const matchId = await courtMatchId(page, 1);

		await writeMatchSlot(page, matchId, { scores: { us: 8, them: 5 }, status: "playing" });
		await page.reload();

		const court = page.getByTestId(`court-${matchId}`);
		await expect(court.getByText("計分中")).toBeVisible();
		await expect(court.getByText("8:5")).toBeVisible();
		await expect(court.getByRole("link", { name: "繼續計分" })).toBeVisible();
	});

	test("未完成的計分進度可離開後再進入接續", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 2);
		const matchId = await courtMatchId(page, 1);
		const court = page.getByTestId(`court-${matchId}`);

		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await clickWin(page, "us", 8);
		// side-out 記分：我方先發、連贏 8 球後我方持續發球（比分 8:0）；接下來對方
		// 第 1 次贏球只換發球權不得分，第 2～6 次贏球才各 +1 分——6 次點擊使對方得 5 分
		// （見 lib/scoreboard/rules.ts 的 applyRallyResult）。
		await clickWin(page, "them", 6);
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await court.getByRole("link", { name: "繼續計分" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(page.getByLabel(/我方目前 8 分/)).toBeVisible();
		await expect(page.getByLabel(/對方目前 5 分/)).toBeVisible();
		// targetScore 仍為該輪設定值（createRoundSettings 預設 11）——確認接續進入時
		// 沒有被覆蓋成別的值（見 spec「已有進度時再次進入不覆蓋」）。
		await expect(page.getByText("本輪 11 分制")).toBeVisible();
	});

	test("多場地同時計分時各場進度互不覆蓋", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 2);
		const matchId1 = await courtMatchId(page, 0);
		const matchId2 = await courtMatchId(page, 1);
		const court1 = page.getByTestId(`court-${matchId1}`);
		const court2 = page.getByTestId(`court-${matchId2}`);

		await court1.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId1}$`));
		await clickWin(page, "us", 5);
		// side-out 記分：對方第 1 次贏球只換發球權不得分，故需點擊 3 次才能讓對方
		// 得 2 分（同上方測試的計算方式）。
		await clickWin(page, "them", 3);
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await court2.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId2}$`));
		await clickWin(page, "us", 3);
		await clickWin(page, "them", 2);
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await expect(court1.getByText("5:2")).toBeVisible();
		await expect(court2.getByText("3:1")).toBeVisible();

		await court1.getByRole("link", { name: "繼續計分" }).click();
		await expect(page.getByLabel(/我方目前 5 分/)).toBeVisible();
		await expect(page.getByLabel(/對方目前 2 分/)).toBeVisible();
	});

	test("由計分板判定勝負後返回，比分自動回填且該場轉為已完成", async ({ page }) => {
		await seedRoster(page, 4);
		// 兩個場地：第二場用來驗證回填只清除該場次的槽，不動其他場次的槽
		// （spec「回填後清除該場次的計分板槽」Scenario 的「其他場次的條目不受影響」半句，
		// 只用一個場次時沒有「其他場次」可供斷言，會是零覆蓋）。
		await generateRound(page, 2);
		const matchId = await courtMatchId(page, 0);
		const otherMatchId = await courtMatchId(page, 1);
		const court = page.getByTestId(`court-${matchId}`);

		const otherScores = { us: 3, them: 1 };
		await writeMatchSlot(page, otherMatchId, { scores: otherScores, status: "playing" });

		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		// 11 分制下我方連贏 11 球（side-out：對方全程未曾發球，得 0 分）觸發 GameOverDialog。
		await clickWin(page, "us", 11);
		await page.getByRole("dialog").locator('[data-slot="dialog-footer"]').getByRole("button", { name: "關閉" }).click();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		// E2E 由計分板完成一場並回填：對戰頁顯示最終比分、勝方與已完成樣式，且不再提供入口。
		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("11:0");
		await expect(court.getByTestId(`court-${matchId}-team-a`)).toHaveText("第一隊勝");
		await expect(court.getByRole("link", { name: "進入計分板" })).toHaveCount(0);
		await expect(court.getByRole("link", { name: "繼續計分" })).toHaveCount(0);

		// 回填後清除該場次的計分板槽：scoreboard:matches:v1 內該條目被移除，
		// 其他場次的條目不受影響——逐欄比對 scores 而非只斷言 key 存在，否則
		// 「清槽時把其他槽的內容清空但保留 key」這種壞法會存活。
		const slots = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			MATCH_SLOTS_KEY,
		);
		const parsedSlots: Record<string, { scores?: unknown }> = slots ? JSON.parse(slots) : {};
		expect(Object.prototype.hasOwnProperty.call(parsedSlots, matchId)).toBe(false);
		expect(Object.prototype.hasOwnProperty.call(parsedSlots, otherMatchId)).toBe(true);
		expect(parsedSlots[otherMatchId].scores).toEqual(otherScores);
	});

	test("刪除場上球員後該場說明原因，其他場地的比分照常回填", async ({ page }) => {
		// 換頁多，第一次請求的頁面還要編譯
		test.setTimeout(90_000);
		const stage = zhTW.matchStage;
		await seedRoster(page, 4);
		await generateRound(page, 2);
		const matchIds = [await courtMatchId(page, 0), await courtMatchId(page, 1)];
		const [brokenCourt, otherCourt] = matchIds.map((matchId) => page.getByTestId(`court-${matchId}`));
		const { index, total } = await page.evaluate(
			({ rosterKey, roundKey, matchId }) => {
				const { players } = JSON.parse(window.localStorage.getItem(rosterKey)!);
				const { round } = JSON.parse(window.localStorage.getItem(roundKey)!);
				const match = round.matches.find((item: { id: string }) => item.id === matchId);
				const deletedId = match.teams[0].playerIds[0];
				return { index: players.findIndex((player: { id: string }) => player.id === deletedId), total: players.length };
			},
			{ rosterKey: ROSTER_STORAGE_KEY, roundKey: ROUND_STORAGE_KEY, matchId: matchIds[0] },
		);

		// 只用站內連結換頁：整頁載入會讓 seedRoster 把被刪除的人種回來
		const sectionNav = page.getByRole("navigation", { name: zhTW.matchmakerNav.ariaLabel });
		await sectionNav.getByRole("link", { name: zhTW.matchmakerNav.tabs.players, exact: true }).click();
		const deleteButtons = page.getByRole("button", { name: zhTW.players.card.delete, exact: true });
		await expect(deleteButtons).toHaveCount(total);
		await deleteButtons.nth(index).click();
		const alert = page.getByRole("alertdialog", { name: zhTW.players.list.deleteTitle });
		await expect(alert.getByText(zhTW.players.list.deleteMatchHint, { exact: true })).toBeVisible();
		await alert.getByRole("button", { name: zhTW.players.list.confirmDelete, exact: true }).click();
		await expect(deleteButtons).toHaveCount(total - 1);

		// 缺人的場次先打完，排在待回填的前面；修正前它會擋住另一個場地
		await sectionNav.getByRole("link", { name: zhTW.matchmakerNav.tabs.play, exact: true }).click();
		for (const [order, court] of [brokenCourt, otherCourt].entries()) {
			await court.getByRole("link", { name: stage.court.openScoreboard }).click();
			await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchIds[order]}$`));
			await clickWin(page, "us", 11);
			await page.getByRole("dialog").getByRole("link", { name: zhTW.scoreboard.gameOver.backToMatchmaker }).click();
			await expect(page).toHaveURL(/\/matchmaker$/);
		}
		await expect(otherCourt.getByTestId(`court-${matchIds[1]}-score`)).toHaveText("11:0");

		// 缺人的場次維持未完成，手動送出時說明原因
		await brokenCourt.getByLabel(teamScoreLabel("teamA")).fill("11");
		await brokenCourt.getByLabel(teamScoreLabel("teamB")).fill("7");
		await brokenCourt.getByRole("button", { name: stage.scoreEntry.submit }).click();
		await expect(page.getByText(zhTW.errors.score.scoringFailed, { exact: true })).toBeVisible();
		await expect(brokenCourt.getByRole("button", { name: stage.scoreEntry.submit })).toBeEnabled();
		await expect(brokenCourt.getByTestId(`court-${matchIds[0]}-score`)).toHaveCount(0);
	});

	test("綁定場次比賽結束時對話框以返回對戰取代再來一局且返回後比分已回填", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await clickWin(page, "us", 11);

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("button", { name: "再來一局" })).toHaveCount(0);
		await dialog.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("11:0");
		await expect(court.getByTestId(`court-${matchId}-team-a`)).toHaveText("第一隊勝");
		await expect(court.getByRole("link", { name: "進入計分板" })).toHaveCount(0);
		await expect(court.getByRole("link", { name: "繼續計分" })).toHaveCount(0);
	});

	test("專注模式下綁定場次比賽結束後可由對話框返回對戰", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await page.getByRole("button", { name: "進入專注模式" }).click();
		// 專注模式隱藏設定列，頁面上不應再有「返回對戰」入口。
		await expect(page.getByRole("link", { name: "返回對戰" })).toHaveCount(0);
		await clickWin(page, "us", 11);

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await dialog.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("11:0");
		await expect(court.getByTestId(`court-${matchId}-team-a`)).toHaveText("第一隊勝");
	});

	// mutation 補洞（多筆同時符合零覆蓋）：reconcile effect 刻意寫成「每次只處理
	// 待送出清單的第一筆，靠 round 變動觸發重跑逐筆收斂」，但既有 e2e 從未同時存在兩個
	// finished 槽——把 clearMatchSlots([first.matchId]) 改成一次清掉 finished 全部的
	// matchId（只送出第一筆、其餘進度靜默遺失）後，全套仍綠。這條同時釘住「兩筆都會被
	// 送出」與「兩筆的槽都會被清掉」。
	test("兩場同時判定勝負時逐筆回填，兩場皆完成且對應的槽全數清除", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 2);
		const matchId1 = await courtMatchId(page, 0);
		const matchId2 = await courtMatchId(page, 1);

		// 兩場的比分刻意不同、且勝方分屬不同隊：只用同一組比分時，「兩筆都送出」與
		// 「送出第一筆兩次」在畫面上看起來一模一樣。
		await writeMatchSlot(page, matchId1, { scores: { us: 11, them: 4 }, status: "finished" });
		await writeMatchSlot(page, matchId2, { scores: { us: 7, them: 11 }, status: "finished" });
		await page.reload();

		const court1 = page.getByTestId(`court-${matchId1}`);
		const court2 = page.getByTestId(`court-${matchId2}`);
		await expect(court1.getByTestId(`court-${matchId1}-score`)).toHaveText("11:4");
		await expect(court1.getByTestId(`court-${matchId1}-team-a`)).toHaveText("第一隊勝");
		await expect(court2.getByTestId(`court-${matchId2}-score`)).toHaveText("7:11");
		await expect(court2.getByTestId(`court-${matchId2}-team-b`)).toHaveText("第二隊勝");

		const slots = await page.evaluate((key) => window.localStorage.getItem(key), MATCH_SLOTS_KEY);
		const parsedSlots: Record<string, unknown> = slots ? JSON.parse(slots) : {};
		expect(Object.keys(parsedSlots)).toEqual([]);
	});

	// mutation 補洞（分支零覆蓋）：回填送出失敗這條路徑從未被執行到——把
	// `if (result.ok) { clearMatchSlots(...) }` 的 ok 判定拿掉、或把送出分支尾端的
	// setMatchSlots(slots) 刪掉，全套皆仍綠。槽內比分平手是唯一能從資料面觸發
	// submitScore 失敗（TIE）而又通過回填三條件的情境，故以它當載體。
	test("回填送出失敗時不清槽也不遺失進度", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		await writeMatchSlot(page, matchId, { scores: { us: 5, them: 5 }, status: "finished" });
		await page.reload();

		// 送出被 round.ts 以「比分平手」拒絕：該場不得轉為已完成，槽也不得被清掉，
		// 且畫面仍要反映槽內既有進度（使用者才有機會回計分板改完比分）。
		await expect(court.getByText("計分中")).toBeVisible();
		await expect(court.getByText("5:5")).toBeVisible();
		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveCount(0);

		const slots = await page.evaluate((key) => window.localStorage.getItem(key), MATCH_SLOTS_KEY);
		const parsedSlots: Record<string, { scores?: unknown }> = slots ? JSON.parse(slots) : {};
		expect(parsedSlots[matchId]?.scores).toEqual({ us: 5, them: 5 });
	});

	test("已完成場次不顯示進入計分板入口", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		// 不經計分板，直接以手動輸入完成該場（prd.md 6.3 的 fallback 路徑）。
		await court.getByLabel("第一隊比分").fill("11");
		await court.getByLabel("第二隊比分").fill("5");
		await court.getByRole("button", { name: "送出比分" }).click();

		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("11:5");
		await expect(court.getByRole("link", { name: "進入計分板" })).toHaveCount(0);
		await expect(court.getByRole("link", { name: "繼續計分" })).toHaveCount(0);
	});

	test("本輪開始計分後目標分數控制項停用並說明原因", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		// 進入計分板打一球即視為「已開始計分」（isTargetScoreLocked：任一計分板槽
		// status !== "setup"），不需要真的打完整場。
		await court.getByRole("link", { name: "進入計分板" }).click();
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		const targetGroup = page.getByRole("radiogroup", { name: "目標分數" });
		const radios = targetGroup.getByRole("radio");
		await expect(radios).toHaveCount(3);
		for (const radio of await radios.all()) {
			await expect(radio).toBeDisabled();
		}
		await expect(page.getByText("本輪已開始計分，目標分數不可更改。")).toBeVisible();
	});

	// 在對戰頁選「落地得分」；用於產生本輪之前。
	async function selectRallyScoring(page: Page): Promise<void> {
		const group = page.getByRole("radiogroup", { name: SCORING_MODE_GROUP_NAME });
		await group.getByRole("radio", { name: RALLY_OPTION_NAME }).click();
		await expect(group.getByRole("radio", { name: RALLY_OPTION_NAME })).toHaveAttribute(
			"aria-checked",
			"true",
		);
	}

	test("落地得分制的回合進入計分板後以落地得分制計分並回填比分", async ({ page }) => {
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await selectRallyScoring(page);
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 11)),
		).toBeVisible();

		// 預設我方先發；落地得分制下對方每贏一球都得分，第 11 球即以 0：11 結束
		// （發球得分制下第一球只會換發，11 次後是 0：10 且未結束）。
		await clickWin(page, "them", 11);
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await dialog.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("0:11");
		await expect(court.getByRole("link", { name: "進入計分板" })).toHaveCount(0);
		await expect(court.getByRole("link", { name: "繼續計分" })).toHaveCount(0);
	});

	test("本輪開始計分後計分方式控制項停用並說明原因", async ({ page }) => {
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await selectRallyScoring(page);
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		// 進入計分板打一球即視為「已開始計分」，不需要打完整場。
		await court.getByRole("link", { name: "進入計分板" }).click();
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		const group = page.getByRole("radiogroup", { name: SCORING_MODE_GROUP_NAME });
		const radios = group.getByRole("radio");
		await expect(radios).toHaveCount(2);
		for (const radio of await radios.all()) {
			await expect(radio).toBeDisabled();
		}
		await expect(group.getByRole("radio", { name: RALLY_OPTION_NAME })).toHaveAttribute(
			"aria-checked",
			"true",
		);
		await expect(page.getByText(SCORING_MODE_LOCKED_TEXT)).toBeVisible();
	});

	test("產生本輪前選擇落地得分後新回合為落地得分制且重新整理後保留", async ({ page }) => {
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await selectRallyScoring(page);
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);

		await page.reload();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);
		await expect(
			page
				.getByRole("radiogroup", { name: SCORING_MODE_GROUP_NAME })
				.getByRole("radio", { name: RALLY_OPTION_NAME }),
		).toHaveAttribute("aria-checked", "true");

		const stored = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			ROUND_STORAGE_KEY,
		);
		const parsed: { round?: { scoringMode?: string } } = stored ? JSON.parse(stored) : {};
		expect(parsed.round?.scoringMode).toBe("rally");
	});

	// 進入過計分板但沒打球（槽仍為 setup）後改了本輪設定，再次進入必須採用新設定，
	// 否則計分板會沿用第一次進入時建立的舊目標分數與計分方式。
	test("進過計分板但未開打的場次改了本輪設定後再進入採用新設定", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);
		const enterLink = court
			.getByRole("link", { name: "進入計分板" })
			.or(court.getByRole("link", { name: "繼續計分" }));

		await enterLink.click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		const targetOption = page
			.getByRole("radiogroup", { name: zhTW.matchStage.controls.targetScore })
			.getByRole("radio", { name: "15" });
		await targetOption.click();
		await expect(targetOption).toHaveAttribute("aria-checked", "true");
		await selectRallyScoring(page);

		await enterLink.click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
		).toBeVisible();
		await expect(
			page.getByText(`· ${withTargetScore(zhTW.scoreboard.panel.targetScoreRally, 15)}`).first(),
		).toBeVisible();
	});

	// 同一頁的 localStorage 寫入不會觸發 storage 事件，用來模擬「另一處改過本輪設定」；
	// 只改兩個設定欄位，其餘沿用目前的容器內容。
	async function rewriteRoundSettings(page: Page): Promise<void> {
		await page.evaluate((key) => {
			const raw = window.localStorage.getItem(key);
			if (!raw) throw new Error("本輪回合不存在");
			const container = JSON.parse(raw) as { round: { targetScore: number; scoringMode: string } };
			container.round.targetScore = 15;
			container.round.scoringMode = "rally";
			window.localStorage.setItem(key, JSON.stringify(container));
		}, ROUND_STORAGE_KEY);
	}

	async function dispatchVisibilityChange(page: Page): Promise<void> {
		await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
	}

	async function readMatchSlot(
		page: Page,
		matchId: string,
	): Promise<{ targetScore: number; scoringMode?: string; status: string } | null> {
		return page.evaluate(
			([key, id]) => {
				const raw = window.localStorage.getItem(key);
				if (!raw) return null;
				const slots = JSON.parse(raw) as Record<string, unknown>;
				return (slots[id] ?? null) as { targetScore: number; scoringMode?: string; status: string } | null;
			},
			[MATCH_SLOTS_KEY, matchId],
		);
	}

	// 進入第一場計分板後不打球即返回對戰頁，把本輪改為 15 分制、落地得分。
	async function enterThenChangeRoundSettings(page: Page, matchId: string): Promise<void> {
		const court = page.getByTestId(`court-${matchId}`);
		await court.getByRole("link", { name: zhTW.matchStage.court.openScoreboard }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();
		await page.getByRole("link", { name: zhTW.scoreboard.setup.backToMatchmaker }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await changeRoundSettings(page);
	}

	async function changeRoundSettings(page: Page): Promise<void> {
		const targetOption = page
			.getByRole("radiogroup", { name: zhTW.matchStage.controls.targetScore })
			.getByRole("radio", { name: "15" });
		await targetOption.click();
		await expect(targetOption).toHaveAttribute("aria-checked", "true");
		await selectRallyScoring(page);
	}

	test("直接輸入網址開啟未開打的場次時採用本輪目前的設定", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		await enterThenChangeRoundSettings(page, matchId);

		await page.goto(`/scoreboard?match=${matchId}`);
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
		).toBeVisible();
		await expect(
			page.getByText(`· ${withTargetScore(zhTW.scoreboard.panel.targetScoreRally, 15)}`).first(),
		).toBeVisible();

		await expect
			.poll(() => readMatchSlot(page, matchId))
			.toMatchObject({ targetScore: 15, scoringMode: "rally", status: "setup" });
	});

	test("計分板頁重新可見時採用另一處改過的本輪設定", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		await page.getByTestId(`court-${matchId}`).getByRole("link", { name: zhTW.matchStage.court.openScoreboard }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();

		await rewriteRoundSettings(page);
		// 同一頁的寫入不觸發 storage 事件，畫面應仍為舊設定
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();
		// 畫面斷言本身立即成立，另確認分槽沒有被誤寫，之後的變化才確實來自重新可見的對齊
		const slotBefore = await readMatchSlot(page, matchId);
		expect(slotBefore).toMatchObject({ targetScore: 11, status: "setup" });
		expect(slotBefore?.scoringMode).not.toBe("rally");

		await dispatchVisibilityChange(page);
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
		).toBeVisible();
	});

	test("同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		await page.getByTestId(`court-${matchId}`).getByRole("link", { name: zhTW.matchStage.court.openScoreboard }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();

		const pageB = await page.context().newPage();
		try {
			await pageB.goto("/matchmaker");
			await changeRoundSettings(pageB);
			// 分頁 A 不做任何操作，只等 storage 事件帶來的新設定
			await expect(
				page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
			).toBeVisible();
		} finally {
			await pageB.close();
		}
	});

	test("已開打的場次在計分板頁重讀本輪設定後仍維持原設定與比分", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		await page.getByTestId(`court-${matchId}`).getByRole("link", { name: zhTW.matchStage.court.openScoreboard }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));
		await clickWin(page, "us", 1);
		await expect(page.getByLabel(usScoreLabel(1))).toBeVisible();

		await rewriteRoundSettings(page);
		await dispatchVisibilityChange(page);
		// 再得一分，確保前面的事件已被處理才斷言，不用固定等待
		await clickWin(page, "us", 1);
		await expect(page.getByLabel(usScoreLabel(2))).toBeVisible();

		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScore, 11)),
		).toBeVisible();
		await expect(
			page.getByText(withTargetScore(zhTW.scoreboard.setup.roundTargetScoreRally, 15)),
		).toHaveCount(0);

		const slot = await readMatchSlot(page, matchId);
		expect(slot?.targetScore).toBe(11);
		expect(slot?.scoringMode ?? "sideOut").toBe("sideOut");
	});

	test("手動輸入比分的路徑仍可獨立完成一場", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);

		// 不經計分板，直接於場地區塊填入兩隊比分並送出（prd.md 6.3、13.4 的 fallback）。
		await court.getByLabel("第一隊比分").fill("11");
		await court.getByLabel("第二隊比分").fill("5");
		await court.getByRole("button", { name: "送出比分" }).click();

		await expect(court.getByTestId(`court-${matchId}-score`)).toHaveText("11:5");
		await expect(court.getByTestId(`court-${matchId}-team-a`)).toHaveText("第一隊勝");

		// 評分更新並寫入歷史：手動輸入不因計分板入口存在而改變既有行為，直接讀
		// localStorage 驗證兩者皆確實發生。
		// 容器形狀為 { version, entries }（見 lib/matchmaker/round-storage.ts 的
		// writeHistory），不是裸陣列。
		const history = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			HISTORY_STORAGE_KEY,
		);
		const parsedHistory: { entries?: unknown[] } = history ? JSON.parse(history) : {};
		expect(parsedHistory.entries?.length ?? 0).toBeGreaterThan(0);
	});

	// 重排本輪會丟棄未完成場次並清除對應計分板槽，使舊的 ?match= 連結指向的槽消失，
	// 落地於 MatchBindingNotice。此測試驗收「從對戰頁實際重排」這條真實前置路徑。
	test("重設本輪後回到舊計分板連結顯示失效說明", async ({ page }) => {
		await seedRoster(page, 8);
		await generateRound(page, 2);
		const matchId2 = await courtMatchId(page, 1);
		const court2 = page.getByTestId(`court-${matchId2}`);

		await court2.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId2}$`));
		await clickWin(page, "us", 5);
		await clickWin(page, "them", 3);
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		// 重設／再排：兩場皆未完成，符合 hasIncompleteMatch，丟棄所有 pending 場次
		// 並改配出新的場次 id，matchId2 因此不再對應任何場次。
		await page.getByRole("button", { name: "重設／再排" }).click();

		// 重新開啟該場舊的 ?match= 連結。
		await page.goto(`/scoreboard?match=${matchId2}`);

		await expect(page.getByText("這場比賽目前無法計分")).toBeVisible();
		await expect(page.getByRole("link", { name: "回到對戰頁" })).toBeVisible();
		await expect(page.getByRole("link", { name: "改用獨立計分板" })).toBeVisible();
		const bodyText = await page.locator("body").innerText();
		expect(bodyText).not.toMatch(/Error/);
	});

	// golden path——此功能唯一使用者可見的
	// 最終行為，是整條資料鏈（seed → schema → reducer → 元件）真的接上的唯一證據。
	test("由對戰頁進入時面板顯示球員姓名", async ({ page }) => {
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await page.getByRole("radio", { name: "雙打" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);

		const matchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${matchId}`);
		await court.getByRole("link", { name: "進入計分板" }).click();
		await expect(page).toHaveURL(new RegExp(`/scoreboard\\?match=${matchId}$`));

		const testPlayers = [1, 2, 3, 4].map(buildTestPlayer);

		// 主斷言：四位球員的姓名皆可見，且各自的姓名色塊 background 含對應的
		// colorFrom／colorTo（見檔頭 hexToRgb 說明：瀏覽器一律把 hex 正規化為 rgb()）。
		for (const player of testPlayers) {
			const badge = page.getByText(player.name, { exact: true });
			await expect(badge).toBeVisible();
			const backgroundImage = await badge.evaluate(
				(el) => getComputedStyle(el).backgroundImage,
			);
			expect(backgroundImage).toContain(hexToRgb(player.colorFrom));
			expect(backgroundImage).toContain(hexToRgb(player.colorTo));
			// spec 明文要求「MUST 直接採用已算好的 foreground」，不得自行計算亮度或對比，
			// 故獨立以 pickTextColor 算出預期值比對，而非只確認
			// background 正確——否則「color 寫死固定色碼」這種變異測不出來。
			const color = await badge.evaluate((el) => getComputedStyle(el).color);
			expect(color).toBe(hexToRgb(pickTextColor(player.colorFrom, player.colorTo)));
		}

		// 兩隊面板各顯示兩位球員（雙打）：TeamPanel 的 DOM 順序固定為「我方」先於
		// 「對方」（Scoreboard.tsx 既有渲染順序），不受直式／橫式排版影響。
		const panels = page.locator(".\\@container-size");
		const usPanel = panels.nth(0);
		const themPanel = panels.nth(1);
		const usNameCounts = await Promise.all(
			testPlayers.map((player) => usPanel.getByText(player.name, { exact: true }).count()),
		);
		expect(usNameCounts.filter((count) => count > 0)).toHaveLength(2);
		const themNameCounts = await Promise.all(
			testPlayers.map((player) => themPanel.getByText(player.name, { exact: true }).count()),
		);
		expect(themNameCounts.filter((count) => count > 0)).toHaveLength(2);

		// 顯示位置的結構斷言（spec「顯示位置 MUST 為 TeamPanel.tsx 既有的名稱行，
		// SHALL NOT 新增獨立的列或區塊」）：頁面為 h-dvh + overflow-hidden
		// 鎖高，多一列會壓縮分數面板的高度預算，且溢出的失敗模式是靜默裁切而非出現捲軸——
		// 零捲動測試因此不保證抓得到。改以「色塊最近的祖先 div 同時含有『我方』與『分制』
		// 兩段既有文字」直接驗證色塊確實落在名稱行內；把色塊搬到名稱行之外自成一列時，
		// 該祖先 div 只會有球員姓名，本斷言即轉紅（mutation 補洞）。
		const badgeRowText = await page
			.getByText(testPlayers[0].name, { exact: true })
			.evaluate((el) => el.closest("div")?.textContent ?? "");
		expect(badgeRowText).toContain("我方");
		expect(badgeRowText).toContain("分制");
	});

	// 使用者回報的真實路徑：上一輪打到一半（槽非 setup）就直接產生下一輪，舊槽殘留在
	// LocalStorage，但不屬於新一輪任何場次，不得鎖死新一輪的設定。
	test("前一輪殘留的計分板進度不鎖定新一輪的目標分數與計時設定", async ({ page }) => {
		await seedRoster(page, 4);
		await generateRound(page, 1);
		const oldMatchId = await courtMatchId(page, 0);
		const court = page.getByTestId(`court-${oldMatchId}`);

		await court.getByRole("link", { name: "進入計分板" }).click();
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await page.getByRole("link", { name: "返回對戰" }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);

		// 前置條件：第一輪確實已鎖定，證明殘留槽非 setup。
		await expect(page.getByText("本輪已開始計分，目標分數不可更改。")).toBeVisible();

		// 不送出比分，直接產生下一輪；舊 grid 消失且網格數量為 1 才是新一輪就緒。
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId(`court-${oldMatchId}-grid`)).toHaveCount(0);
		await expect(
			page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]'),
		).toHaveCount(1);

		const targetRadios = page.getByRole("radiogroup", { name: "目標分數" }).getByRole("radio");
		await expect(targetRadios).toHaveCount(3);
		for (const radio of await targetRadios.all()) {
			await expect(radio).toBeEnabled();
		}
		const timerRadios = page.getByRole("radiogroup", { name: "計時" }).getByRole("radio");
		await expect(timerRadios).toHaveCount(4);
		for (const radio of await timerRadios.all()) {
			await expect(radio).toBeEnabled();
		}
		await expect(page.getByText("本輪已開始計分，目標分數不可更改。")).toHaveCount(0);
		await expect(page.getByText("本輪已開始計分，計時設定不可更改。")).toHaveCount(0);
	});
});
