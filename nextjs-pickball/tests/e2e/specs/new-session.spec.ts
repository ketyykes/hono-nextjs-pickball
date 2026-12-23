import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 開新球聚與恢復出場的休息次數基準。種資料沿用 match-stage.spec.ts 的做法：以 addInitScript
// 在頁面 script 執行前寫入 localStorage（init script 每次導覽都會重跑，所以每個 test 只導覽一次）。
// 球員姓名一律用英文字母，文案一律取自 messages/zh-TW.json，不寫死字面量；
// 等待一律以可見性斷言或 expect.poll 讀 localStorage，不使用固定延遲。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const COURT_GRIDS = '[data-testid="match-stage-courts"] [data-testid$="-grid"]';

// 已知的 dev-only 噪音，不視為本測試的失敗（理由同 match-stage.spec.ts：
// Turbopack 的 HMR client 與 global-error 是延遲載入的 chunk，被下一次導覽中斷時只在 WebKit 出現）。
const KNOWN_DEV_ONLY_NOISE = /ChunkLoadError.*(hmr-client|global-error)/;

function trackConsoleIssues(page: Page): string[] {
	const issues: string[] = [];
	page.on("console", (msg) => {
		if (isBrowserNoise(msg.text())) return;
		if (msg.type() === "error" || msg.type() === "warning") {
			issues.push(`[console.${msg.type()}] ${msg.text()}`);
		}
	});
	page.on("pageerror", (error) => {
		if (KNOWN_DEV_ONLY_NOISE.test(error.message)) return;
		issues.push(`[pageerror] ${error.message}`);
	});
	return issues;
}

interface SeedPlayer {
	id: string;
	name: string;
	gender: "male" | "female" | "other";
	colorFrom: string;
	colorTo: string;
	rating: number;
	restCount: number;
	gamesPlayed: number;
	isActive: boolean;
	createdAt: string;
}

function buildPlayer(
	index: number,
	name: string,
	overrides: Partial<Pick<SeedPlayer, "rating" | "restCount" | "isActive">> = {},
): SeedPlayer {
	return {
		id: `e2e-ns-player-${index}`,
		name,
		gender: "other",
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: CREATED_AT,
		...overrides,
	};
}

async function seedRoster(page: Page, players: readonly SeedPlayer[]): Promise<void> {
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

// 6 位參賽者：一位暫停出場且 restCount 為 2，其餘各有不同的強度分數，
// 讓「強度分數保留」的比對不會被全部相同的值蒙混過去
function buildSixPlayersWithOneSittingOut(): SeedPlayer[] {
	return [
		buildPlayer(1, "Amy", { rating: 3 }),
		buildPlayer(2, "Ben", { rating: 4 }),
		buildPlayer(3, "Cara", { rating: 5 }),
		buildPlayer(4, "Dan", { rating: 6 }),
		buildPlayer(5, "Eve", { rating: 7 }),
		buildPlayer(6, "Finn", { rating: 5.5, isActive: false, restCount: 2 }),
	];
}

async function readStorage(page: Page, key: string): Promise<string | null> {
	return page.evaluate((storageKey) => window.localStorage.getItem(storageKey), key);
}

async function readRosterPlayers(page: Page): Promise<SeedPlayer[]> {
	const raw = await readStorage(page, ROSTER_STORAGE_KEY);
	if (raw === null) return [];
	return (JSON.parse(raw) as { players: SeedPlayer[] }).players;
}

async function readRestCountSum(page: Page): Promise<number> {
	const players = await readRosterPlayers(page);
	return players.reduce((sum, player) => sum + player.restCount, 0);
}

// 設定 1 場地雙打並產生兩輪。休息次數在「產生下一輪」時才結算，所以產生兩輪後
// 結算結果會寫入名單；以名單的 restCount 總和超過種入值作為結算完成的同步點。
// 場次 id 每輪重新產生，舊場地網格的 testid 消失即代表下一輪已取代上一輪。
async function setDoublesAndGenerateTwoRounds(page: Page, seededRestSum: number): Promise<void> {
	await page.goto("/matchmaker");
	const formatGroup = page.getByRole("radiogroup", { name: zhTW.matchStage.controls.format });
	const doubles = formatGroup.getByRole("radio", { name: zhTW.matchmakerLabels.format.doubles });
	await doubles.click();
	await expect(doubles).toHaveAttribute("aria-checked", "true");

	const generate = page.getByRole("button", { name: zhTW.matchStage.controls.generate });
	await generate.click();
	await expect(page.locator(COURT_GRIDS)).toHaveCount(1);
	const firstGridTestId = await page.locator(COURT_GRIDS).first().getAttribute("data-testid");
	expect(firstGridTestId).not.toBeNull();

	await generate.click();
	await expect(page.getByTestId(firstGridTestId ?? "")).toHaveCount(0);
	await expect(page.locator(COURT_GRIDS)).toHaveCount(1);
	await expect.poll(() => readRestCountSum(page)).toBeGreaterThan(seededRestSum);
}

function courtCountValue(page: Page) {
	return page
		.getByRole("button", { name: zhTW.matchStage.controls.decreaseCourts })
		.locator("xpath=following-sibling::span[1]");
}

function trigger(page: Page) {
	return page.getByRole("button", { name: zhTW.matchStage.newSession.trigger, exact: true });
}

test.describe("開新球聚與休息次數基準", () => {
	test("開新球聚後回到空舞台、休息次數歸零且強度分數保留", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await seedRoster(page, buildSixPlayersWithOneSittingOut());
		await setDoublesAndGenerateTwoRounds(page, 2);
		await expect(courtCountValue(page)).toHaveText("1");

		const before = await readRosterPlayers(page);
		expect(before.some((player) => player.restCount > 0)).toBe(true);

		await trigger(page).click();
		const dialog = page.getByRole("alertdialog");
		await expect(dialog).toBeVisible();
		await dialog
			.getByRole("button", { name: zhTW.matchStage.newSession.confirm, exact: true })
			.click();

		await expect(dialog).toHaveCount(0);
		await expect(
			page.getByTestId("match-stage-region").getByText(zhTW.matchStage.emptyStage.readyTitle),
		).toBeVisible();
		await expect(page.locator(COURT_GRIDS)).toHaveCount(0);

		await expect
			.poll(async () => (await readRosterPlayers(page)).map((player) => player.restCount))
			.toEqual(before.map(() => 0));
		const after = await readRosterPlayers(page);
		const keep = (players: SeedPlayer[]) =>
			players.map(({ id, name, rating, gamesPlayed, isActive }) => ({
				id,
				name,
				rating,
				gamesPlayed,
				isActive,
			}));
		expect(keep(after)).toEqual(keep(before));

		await expect
			.poll(async () => {
				const raw = await readStorage(page, ROUND_STORAGE_KEY);
				return raw === null ? "missing" : (JSON.parse(raw) as { round: unknown }).round;
			})
			.toBeNull();

		// 設定區沿用開新球聚前的場地數與對戰方式，不退回預設值
		await expect(courtCountValue(page)).toHaveText("1");
		await expect(
			page
				.getByRole("radiogroup", { name: zhTW.matchStage.controls.format })
				.getByRole("radio", { name: zhTW.matchmakerLabels.format.doubles }),
		).toHaveAttribute("aria-checked", "true");

		expect(
			consoleIssues,
			`unexpected console issues:\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("取消開新球聚時目前回合與休息次數不變", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		await seedRoster(page, buildSixPlayersWithOneSittingOut());
		await setDoublesAndGenerateTwoRounds(page, 2);

		const rosterBefore = await readStorage(page, ROSTER_STORAGE_KEY);
		const roundBefore = await readStorage(page, ROUND_STORAGE_KEY);
		expect(rosterBefore).not.toBeNull();
		expect(roundBefore).not.toBeNull();

		await trigger(page).click();
		const dialog = page.getByRole("alertdialog");
		await expect(dialog).toBeVisible();
		await dialog
			.getByRole("button", { name: zhTW.matchStage.newSession.cancel, exact: true })
			.click();

		await expect(dialog).toHaveCount(0);
		await expect(page.locator(COURT_GRIDS)).toHaveCount(1);
		await expect(
			page.getByTestId("match-stage-region").getByText(zhTW.matchStage.emptyStage.readyTitle),
		).toHaveCount(0);
		expect(await readStorage(page, ROSTER_STORAGE_KEY)).toBe(rosterBefore);
		expect(await readStorage(page, ROUND_STORAGE_KEY)).toBe(roundBefore);

		expect(
			consoleIssues,
			`unexpected console issues:\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("恢復出場的參賽者休息次數取出場中參賽者的最小值", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);
		const [amy, ben, cara, dan] = [
			buildPlayer(1, "Amy", { restCount: 3 }),
			buildPlayer(2, "Ben", { restCount: 5 }),
			buildPlayer(3, "Cara", { restCount: 0, isActive: false }),
			buildPlayer(4, "Dan", { restCount: 4 }),
		];
		await seedRoster(page, [amy, ben, cara, dan]);
		await page.goto("/matchmaker/players");

		const caraCard = page.locator('[data-slot="card"]').filter({ hasText: cara.name });
		await expect(caraCard.getByText(zhTW.players.card.sittingOut)).toBeVisible();
		await caraCard.getByRole("button", { name: zhTW.players.card.bringBack }).click();

		await expect(caraCard.getByText(zhTW.players.card.sittingOut)).toHaveCount(0);
		await expect(caraCard.getByRole("button", { name: zhTW.players.card.sitOut })).toBeVisible();

		await expect
			.poll(async () =>
				(await readRosterPlayers(page)).map(({ id, isActive, restCount }) => ({
					id,
					isActive,
					restCount,
				})),
			)
			.toEqual([
				{ id: amy.id, isActive: true, restCount: 3 },
				{ id: ben.id, isActive: true, restCount: 5 },
				{ id: cara.id, isActive: true, restCount: 3 },
				{ id: dan.id, isActive: true, restCount: 4 },
			]);

		expect(
			consoleIssues,
			`unexpected console issues:\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});
});
