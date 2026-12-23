import { test, expect } from "@playwright/test";
import type { Page, Locator } from "@playwright/test";
import { isBrowserNoise } from "../helpers/browser-noise";

// /matchmaker 對戰頁（場次舞台）的 E2E 驗收。
// 驗收範圍：路由與區段動線、
// 空白球場、單打色塊排列、完成一輪、RWD 三斷點、鍵盤導覽與無障礙名稱、navbar 進入。
//
// 種資料格式沿用既有 player-roster.spec.ts 的做法：寫 matchmaker:roster:v1
// （{ version: 1, players: [...] }，見 lib/matchmaker/storage.ts）。本檔全部
// test 皆不需要種入 matchmaker:round:v1——所有需要「已有回合」的情境都改由 UI
// 操作（點「產生本輪對戰」）達成，理由是「能用 UI
// 操作產生的狀態優先用 UI 操作」；為何用 addInitScript 種 roster 見 seedRoster()。
//
// 為避免 localStorage 跨測試污染，beforeEach 只清除本 capability 的三個 key，
// 刻意不用 localStorage.clear()（會誤傷 scoreboard:current:v1）。

const ROSTER_STORAGE_KEY = "matchmaker:roster:v1";
const ROUND_STORAGE_KEY = "matchmaker:round:v1";
const HISTORY_STORAGE_KEY = "matchmaker:history:v1";

// 已知的 dev-only 噪音，不視為本測試的失敗（沿用 player-roster.spec.ts 的既有記憶：
// Turbopack 的 HMR client 與 Next 內建 global-error boundary 是背景延遲載入的 chunk，
// 高並發 E2E 下偶爾被下一次 page.goto() 中斷，已證實 100% 只在 WebKit engine 出現、
// production 下重現 0 次，與頁面本身的產品邏輯無關）。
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

// 種入測試用參賽者的最小合法欄位（見 lib/matchmaker/types.ts 的 PlayerSchema）。
// rating 固定 5（合法範圍 1～8 內的中間值，本組不測強度分佈與配對細節）。
function buildTestPlayer(index: number) {
	return {
		id: `e2e-player-${index}`,
		name: `測試員${index}`,
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

// 用 addInitScript 而非 goto+evaluate：本組多個 test 需要在「第一次載入
// /matchmaker 就看到資料」（例如空白狀態分流、鎖定情境），addInitScript 保證在
// 頁面任何 script 執行前就已寫入 localStorage，不需要先 goto("/") 佔一次導覽再
// 寫入，也不會有 hydration 前資料尚未就緒的競態。player-roster.spec.ts 的
// goto+evaluate 模式只用於「清除」，本檔的 beforeEach 已採同模式清除；「種入」
// 則改用 addInitScript（先例：scoreboard.spec.ts:177）。
async function seedRoster(page: Page, count: number): Promise<void> {
	const players = Array.from({ length: count }, (_, i) => buildTestPlayer(i + 1));
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

// 從目前焦點位置起，逐次按 Tab 直到指定 locator 取得焦點為止；不假設固定的
// Tab 次數（navbar／區段導覽的連結數量是實作細節，硬編碼次數會讓測試在無關
// 改動下變脆）。逾時未聚焦到目標視為失敗，拋出明確錯誤而非讓後續斷言失敗於
// 無關的逾時訊息。
async function tabUntilFocused(page: Page, locator: Locator, maxPresses = 40): Promise<void> {
	for (let i = 0; i < maxPresses; i++) {
		const isFocused = await locator.evaluate((el) => el === document.activeElement);
		if (isFocused) return;
		await page.keyboard.press("Tab");
	}
	throw new Error(`Tab 導覽在 ${maxPresses} 次按鍵內未能聚焦到目標元素`);
}

test.describe("/matchmaker 對戰頁", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.evaluate(
			(keys) => {
				for (const key of keys) window.localStorage.removeItem(key);
			},
			[ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY, HISTORY_STORAGE_KEY],
		);
	});

	test("對戰頁可經 /matchmaker 開啟並顯示場次舞台", async ({ page }) => {
		const consoleIssues = trackConsoleIssues(page);

		const response = await page.goto("/matchmaker");
		expect(response?.status()).toBe(200);
		await expect(page.getByTestId("match-stage-region")).toBeVisible();

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("區段導覽可在對戰頁與參賽者名單頁之間來回切換", async ({ page }) => {
		await page.goto("/matchmaker");
		const nav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		await expect(nav).toBeVisible();
		// 目前頁（對戰）帶 aria-current="page"，另一頁（參賽者）不帶——正反都驗，
		// 不只驗「有標到」，也驗「沒標到的那頁真的沒有」。
		await expect(nav.getByRole("link", { name: "對戰", exact: true })).toHaveAttribute(
			"aria-current",
			"page",
		);
		await expect(nav.getByRole("link", { name: "參賽者", exact: true })).not.toHaveAttribute(
			"aria-current",
		);

		await nav.getByRole("link", { name: "參賽者", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
		const playersNav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		await expect(playersNav).toBeVisible();
		await expect(playersNav.getByRole("link", { name: "參賽者", exact: true })).toHaveAttribute(
			"aria-current",
			"page",
		);
		await expect(playersNav.getByRole("link", { name: "對戰", exact: true })).not.toHaveAttribute(
			"aria-current",
		);

		await playersNav.getByRole("link", { name: "對戰", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await expect(page.getByRole("navigation", { name: "對戰分配區段導覽" })).toBeVisible();
		await expect(page.getByTestId("match-stage-region")).toBeVisible();
	});

	// 第五個分頁「統計」是否真的接上路由，而不只是
	// 分頁清單多一筆資料。一併驗「對戰」在統計頁沒有 aria-current——/matchmaker/stats
	// 以 /matchmaker 為前綴，active 判定若退化成前綴比對，兩個分頁會同時亮起。
	test("可由對戰頁的區段導覽點擊進入統計頁", async ({ page }) => {
		await page.goto("/matchmaker");
		const nav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		const statsTab = nav.getByRole("link", { name: "統計", exact: true });
		await expect(statsTab).toBeVisible();
		await expect(statsTab).not.toHaveAttribute("aria-current");

		await statsTab.click();
		await expect(page).toHaveURL(/\/matchmaker\/stats$/);
		// 真的渲染出統計頁，而非僅網址列變了
		await expect(page.getByRole("heading", { name: "球員統計" })).toBeVisible();

		const statsNav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		await expect(statsNav.getByRole("link", { name: "統計", exact: true })).toHaveAttribute(
			"aria-current",
			"page",
		);
		await expect(statsNav.getByRole("link", { name: "對戰", exact: true })).not.toHaveAttribute(
			"aria-current",
		);
	});

	test("從首頁點擊 Navbar 的對戰分配連結進入對戰頁", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("link", { name: "對戰分配", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await expect(page.getByTestId("match-stage-region")).toBeVisible();
	});

	test("有可出場參賽者但尚無回合時顯示空白球場與建立第一輪入口", async ({ page }) => {
		// 種了 roster 但 SSR 首次輸出仍是空名單，CSR hydrate 後才補上——這條路徑
		// 最容易踩到 hydration mismatch，追蹤 console 才抓得到。
		const consoleIssues = trackConsoleIssues(page);

		await seedRoster(page, 4);
		await page.goto("/matchmaker");

		await expect(page.getByTestId("empty-stage")).toBeVisible();
		const generateButton = page.getByRole("button", { name: "建立第一輪" });
		await expect(generateButton).toBeVisible();
		// 不分流出「加入參賽者」入口——已有可出場參賽者時只給產生本輪的入口
		await expect(page.getByRole("link", { name: "加入參賽者" })).toHaveCount(0);

		// 「建立第一輪」MUST 等同「產生本輪對戰」：點下去後空白狀態應消失、
		// 場地內容區出現，且真的產生了場次（不是接錯或誤接成 no-op）。
		await generateButton.click();
		await expect(page.getByTestId("empty-stage")).toHaveCount(0);
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();
		await expect(page.locator('[data-testid^="player-tile-"]')).toHaveCount(2);

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	test("名單為空時空白狀態提供前往參賽者名單的入口", async ({ page }) => {
		await page.goto("/matchmaker");

		await expect(page.getByTestId("empty-stage")).toBeVisible();
		const joinLink = page.getByRole("link", { name: "加入參賽者" });
		await expect(joinLink).toBeVisible();
		// 不給一顆按不動的「建立第一輪」——名單為空時那是死路
		await expect(page.getByRole("button", { name: "建立第一輪" })).toHaveCount(0);

		await joinLink.click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
	});

	test("空白狀態不顯示任何球員色塊或比分欄位", async ({ page }) => {
		await page.goto("/matchmaker");

		await expect(page.getByTestId("empty-stage")).toBeVisible();
		await expect(page.locator('[data-testid^="player-tile-"]')).toHaveCount(0);
		await expect(page.getByLabel("第一隊比分")).toHaveCount(0);
		await expect(page.getByLabel("第二隊比分")).toHaveCount(0);
		await expect(page.getByRole("button", { name: "送出比分" })).toHaveCount(0);
		await expect(page.getByTestId("match-stage-courts")).toHaveCount(0);
	});

	test("單打場地為兩個接近正方形的色塊且左右排列", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const tiles = page.locator('[data-testid^="player-tile-"]');
		await expect(tiles).toHaveCount(2);

		const boxA = await tiles.nth(0).boundingBox();
		const boxB = await tiles.nth(1).boundingBox();
		expect(boxA).not.toBeNull();
		expect(boxB).not.toBeNull();
		if (boxA === null || boxB === null) return;

		// 兩格的寬高比接近 1（容許 ±0.15）——不是傳統垂直卡片列表
		const ratioA = boxA.width / boxA.height;
		const ratioB = boxB.width / boxB.height;
		expect(ratioA).toBeGreaterThanOrEqual(0.85);
		expect(ratioA).toBeLessThanOrEqual(1.15);
		expect(ratioB).toBeGreaterThanOrEqual(0.85);
		expect(ratioB).toBeLessThanOrEqual(1.15);

		// 垂直中心相同（容許 1px 次像素誤差）、水平位置相異——左右排列而非上下堆疊
		const centerA = boxA.y + boxA.height / 2;
		const centerB = boxB.y + boxB.height / 2;
		expect(Math.abs(centerA - centerB)).toBeLessThanOrEqual(1);
		expect(Math.abs(boxA.x - boxB.x)).toBeGreaterThan(boxA.width / 2);
	});

	test("完成一輪：產生本輪對戰後手動輸入比分並送出使場次進入完成狀態", async ({ page }) => {
		// 種了 roster 但 SSR 首次輸出仍是空名單，CSR hydrate 後才補上——這條路徑
		// 最容易踩到 hydration mismatch，追蹤 console 才抓得到。
		const consoleIssues = trackConsoleIssues(page);

		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		await expect(page.getByLabel("第一隊比分")).toBeVisible();
		await page.getByLabel("第一隊比分").fill("11");
		await page.getByLabel("第二隊比分").fill("7");
		await page.getByRole("button", { name: "送出比分" }).click();

		// 場次呈現已完成樣式：比分欄位／送出鈕停用、顯示最終比分與勝方文字標籤
		await expect(page.getByLabel("第一隊比分")).toBeDisabled();
		await expect(page.getByLabel("第二隊比分")).toBeDisabled();
		await expect(page.getByRole("button", { name: "送出比分" })).toBeDisabled();
		const scoreRegion = page.locator('[data-testid$="-score"]');
		await expect(scoreRegion).toHaveText("11:7");
		await expect(page.getByText("勝", { exact: true })).toBeVisible();

		// 送出 MUST 委派回合 capability 的送出 pipeline：驗證 history 與 roster 的
		// LocalStorage 確實由該 pipeline 寫入，而非 UI 層自行更新（spec「手動輸入
		// 比分與送出」，SHALL NOT 在 UI 層自行更新任何評分或歷史資料）。
		const historyRaw = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			HISTORY_STORAGE_KEY,
		);
		expect(historyRaw).toContain('"scoreA":11');
		expect(historyRaw).toContain('"scoreB":7');
		expect(historyRaw).toContain('"winner":"teamA"');
		// 恰好一筆歷史（不多不少）——證明是「附加」而非重複寫入或完全沒寫。
		const history = JSON.parse(historyRaw ?? "{}") as { entries: unknown[] };
		expect(history.entries).toHaveLength(1);

		const rosterRaw = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			ROSTER_STORAGE_KEY,
		);
		const roster = JSON.parse(rosterRaw ?? "{}") as { players: { id: string; rating: number; gamesPlayed: number }[] };
		const [playerA, playerB] = roster.players;
		expect(playerA.gamesPlayed).toBe(1);
		expect(playerB.gamesPlayed).toBe(1);
		// 方向斷言而非只驗「與初始值不同」：勝方（第一隊，playerA，11:7）評分應上升，
		// 敗方應下降——這是評分引擎的既定語意，仍在契約內，不是重新實作評分公式。
		expect(playerA.rating).toBeGreaterThan(5);
		expect(playerB.rating).toBeLessThan(5);

		expect(
			consoleIssues,
			`不應有 console error/warning：\n${consoleIssues.join("\n")}`,
		).toEqual([]);
	});

	// P5：送出比分失敗時的錯誤提示是否正確綁定到「送出的那一場地」，而不是
	// submitError.message ?? null 這種「所有場地一起亮紅字」的錯誤接法——
	// 單場地情境測不出這個綁定，需要至少 2 場地才能觀察到「另一場地沒有」。
	test("送出比分失敗時 role=alert 只出現在對應的場地卡片，不會擴散到其他場地", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "增加場地數" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(2);
		const firstCourt = courtGrids.nth(0);
		const secondCourt = courtGrids.nth(1);

		// 只在第一場地送出比分：第一隊填 11、第二隊留空，觸發 EMPTY_FIELD 驗證失敗。
		await firstCourt.getByLabel("第一隊比分").fill("11");
		await firstCourt.getByRole("button", { name: "送出比分" }).click();

		// 整個場地區塊只出現 1 個 alert（不是每張卡片都亮紅字），且確實落在第一場地，
		// 第二場地查無——這是唯一能證明綁定用了 matchId 而非全域顯示的斷言方式。
		await expect(page.getByTestId("match-stage-courts").getByRole("alert")).toHaveCount(1);
		await expect(firstCourt.getByRole("alert")).toHaveCount(1);
		await expect(secondCourt.getByRole("alert")).toHaveCount(0);
	});

	test("多場地時可依場地群組定位比分欄位並以 Enter 送出", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "增加場地數" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(2);

		const secondGroup = page.getByRole("group", { name: "第 2 場地比分" });
		const firstGroup = page.getByRole("group", { name: "第 1 場地比分" });
		await secondGroup.getByLabel("第一隊比分").fill("11");
		const secondTeamB = secondGroup.getByLabel("第二隊比分");
		await secondTeamB.fill("7");
		await secondTeamB.press("Enter");

		await expect(secondGroup.getByLabel("第一隊比分")).toBeDisabled();
		await expect(secondGroup.getByLabel("第二隊比分")).toBeDisabled();
		await expect(secondGroup.getByRole("button", { name: "送出比分" })).toBeDisabled();
		await expect(firstGroup.getByLabel("第一隊比分")).toBeEnabled();
		// 未發生原生表單送出導覽
		await expect(page).toHaveURL(/\/matchmaker$/);
	});

	test("桌面斷點場地內容與休息名單左右並排", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "增加場地數" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();

		const courts = await page.getByTestId("match-stage-courts").boundingBox();
		const resting = await page.getByTestId("match-stage-resting").boundingBox();
		expect(courts).not.toBeNull();
		expect(resting).not.toBeNull();
		if (courts === null || resting === null) return;

		// 左右並排：休息名單的左緣不小於場地內容的右緣
		expect(resting.x).toBeGreaterThanOrEqual(courts.x + courts.width);
	});

	test("平板斷點休息名單移至場地內容下方", async ({ page }) => {
		await page.setViewportSize({ width: 768, height: 1024 });
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();

		const courts = await page.getByTestId("match-stage-courts").boundingBox();
		const resting = await page.getByTestId("match-stage-resting").boundingBox();
		expect(courts).not.toBeNull();
		expect(resting).not.toBeNull();
		if (courts === null || resting === null) return;

		// 下移：休息名單的上緣不小於場地內容的下緣（與桌面斷點方向相反的不等式）
		expect(resting.y).toBeGreaterThanOrEqual(courts.y + courts.height);
	});

	test("手機斷點觸控目標不小於 44px 且不橫向溢出", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		// 「產生本輪對戰」「重設／再排」是 spec 明訂的主要操作入口，
		// 一併納入手機觸控目標量測（次要控制項如場地數加減、radio 不在量測範圍）。
		const controls = [
			page.getByLabel("第一隊比分"),
			page.getByLabel("第二隊比分"),
			page.getByRole("button", { name: "送出比分" }),
			page.getByRole("button", { name: "產生本輪對戰" }),
			page.getByRole("button", { name: "重設／再排" }),
		];
		for (const control of controls) {
			const box = await control.boundingBox();
			expect(box).not.toBeNull();
			if (box === null) continue;
			expect(box.width).toBeGreaterThanOrEqual(44);
			expect(box.height).toBeGreaterThanOrEqual(44);
		}

		const { scrollWidth, clientWidth } = await page.evaluate(() => ({
			scrollWidth: document.scrollingElement!.scrollWidth,
			clientWidth: document.scrollingElement!.clientWidth,
		}));
		expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
	});

	test("目標分數 radiogroup 支援方向鍵導覽與 roving tabindex", async ({ page }) => {
		await seedRoster(page, 2);
		await page.goto("/matchmaker");

		const radio11 = page.getByRole("radio", { name: "11", exact: true });
		const radio15 = page.getByRole("radio", { name: "15", exact: true });
		const radio21 = page.getByRole("radio", { name: "21", exact: true });

		// Tab 進入群組後落在選中項（11）：roving tabindex 下只有選中項可被 Tab 到
		await tabUntilFocused(page, radio11);
		await expect(radio11).toBeFocused();
		await expect(radio11).toHaveAttribute("tabindex", "0");
		// 僅選中項 tabIndex 為 0，其餘為 -1（不是只驗選中項為 0）
		await expect(radio15).toHaveAttribute("tabindex", "-1");
		await expect(radio21).toHaveAttribute("tabindex", "-1");

		await page.keyboard.press("ArrowRight");

		// 移動即選取：選取移到 15
		await expect(radio15).toHaveAttribute("aria-checked", "true");
		await expect(radio11).toHaveAttribute("aria-checked", "false");
		await expect(radio21).toHaveAttribute("aria-checked", "false");
		// roving tabindex 隨選取移動：15 變 0，其餘變 -1
		await expect(radio15).toHaveAttribute("tabindex", "0");
		await expect(radio11).toHaveAttribute("tabindex", "-1");
		await expect(radio21).toHaveAttribute("tabindex", "-1");
		await expect(radio15).toBeFocused();

		// 鎖定情境：此處只驗 disabled 與 aria-checked——鎖定時三顆 radio 皆 disabled，
		// 鍵盤無法把焦點放進容器，方向鍵在真實鍵盤路徑上不可達 handleTargetScoreKeyDown
		// 內的 if (locked) return;，該防線改由 RoundControls.test.tsx 的 integration
		// 測試以 fireEvent.keyDown 直接對容器派發事件覆蓋。
		//
		// 鎖定情境的建立方式：鎖定條件為「本輪已開始計分才鎖」（非「有回合就鎖」），
		// 剛產生的本輪所有場次皆為 pending、尚無任何計分板槽，不再滿足鎖定條件——
		// 若只點「產生本輪對戰」就斷言 disabled 會轉紅。改為完成該場（手動輸入比分）
		// 讓本輪確實「已開始計分」，維持這條 it 原本要驗證的「鎖定時三顆 radio 皆
		// disabled」意圖不變。
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await page.getByLabel("第一隊比分").fill("11");
		await page.getByLabel("第二隊比分").fill("5");
		await page.getByRole("button", { name: "送出比分" }).click();
		await expect(radio15).toBeDisabled();
		await expect(radio11).toBeDisabled();
		await expect(radio21).toBeDisabled();
		await expect(radio15).toHaveAttribute("aria-checked", "true");
	});

	test("主要按鈕可由鍵盤聚焦並顯示 focus 樣式，停用者帶 disabled 屬性", async ({ page }) => {
		// 名單為空 →「產生本輪對戰」天然停用（activePlayerCount 0 < 所需人數）
		await page.goto("/matchmaker");

		const disabledButton = page.getByRole("button", { name: "產生本輪對戰" });
		await expect(disabledButton).toBeDisabled();

		// 可用按鈕（增加場地數，恆不受名單影響）能取得 focus 並顯示可見的 focus 樣式。
		// 先量聚焦「前」的基準值再比較聚焦「後」是否不同——不能只斷言「不是 none」：
		// 該按鈕是 variant="outline"，其 base class 本來就帶 shadow-xs，未聚焦時
		// boxShadow 就已經不是 "none"，「不是 none」測不出 focus-visible 樣式被砍光。
		const increaseCourt = page.getByRole("button", { name: "增加場地數" });
		const boxShadowBeforeFocus = await increaseCourt.evaluate((el) => getComputedStyle(el).boxShadow);
		await tabUntilFocused(page, increaseCourt);
		await expect(increaseCourt).toBeFocused();
		const boxShadowAfterFocus = await increaseCourt.evaluate((el) => getComputedStyle(el).boxShadow);
		expect(boxShadowAfterFocus).not.toBe(boxShadowBeforeFocus);

		// 停用按鈕不會取得 focus：從頭逐一 Tab 走過頁面所有控制項，全程都聚焦不到它
		for (let i = 0; i < 40; i++) {
			const isDisabledFocused = await disabledButton.evaluate((el) => el === document.activeElement);
			expect(isDisabledFocused).toBe(false);
			await page.keyboard.press("Tab");
		}
	});

	test("對戰頁所有互動控制皆具備可存取名稱", async ({ page }) => {
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByLabel("第一隊比分")).toBeVisible();

		// 近似的 accessible name 計算：aria-label → aria-labelledby →（input 專用）
		// 關聯的 <label for> → 一般 textContent。涵蓋本頁最容易漏標的圖示按鈕
		// （場地數加減）與 ScoreEntry 的 <Label htmlFor> 關聯。
		const items = await page.locator("button, input, a").evaluateAll((elements) =>
			elements.map((el) => {
				const ariaLabel = el.getAttribute("aria-label");
				if (ariaLabel && ariaLabel.trim() !== "") {
					return { tag: el.tagName, name: ariaLabel.trim() };
				}
				const labelledBy = el.getAttribute("aria-labelledby");
				if (labelledBy) {
					const text = labelledBy
						.split(/\s+/)
						.map((id) => document.getElementById(id)?.textContent ?? "")
						.join(" ")
						.trim();
					if (text !== "") return { tag: el.tagName, name: text };
				}
				if (el.tagName === "INPUT") {
					const id = el.getAttribute("id");
					if (id) {
						const label = document.querySelector(`label[for="${id}"]`);
						if (label && label.textContent && label.textContent.trim() !== "") {
							return { tag: el.tagName, name: label.textContent.trim() };
						}
					}
					return { tag: el.tagName, name: (el.getAttribute("placeholder") ?? "").trim() };
				}
				return { tag: el.tagName, name: (el.textContent ?? "").trim() };
			}),
		);

		expect(items.length).toBeGreaterThan(0);
		const unnamed = items.filter((item) => item.name === "");
		expect(unnamed).toEqual([]);
	});

	// round.matches 為空但 round 本身非 null 的狀態，
	// 是已由程式碼證實可達的狀態（resetIncompleteMatches 候選池計算不過濾
	// isActive）——重現方式為「產生本輪對戰後，把其中一位
	// 對戰中的球員設為暫停出場，再點重設／再排」，候選池即不足以組出任何一場。
	//
	// 頁面切換一律用區段導覽的 <Link> 點擊（client-side 軟導覽），SHALL NOT 用
	// page.goto()：seedRoster 以 addInitScript 種入，其腳本會在每次「真正的瀏覽器
	// 導覽」（含 page.goto）重新執行、把名單重設回全員出場，蓋掉本測試靠 UI 操作
	// 做出的「設為暫停」變更；client-side 路由切換不建立新 document，不會觸發它。
	test("回合存在但本輪無場次時顯示說明文字與前往參賽者名單入口", async ({ page }) => {
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();

		const nav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		await nav.getByRole("link", { name: "參賽者", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
		await page.getByRole("button", { name: "設為暫停" }).first().click();

		await page.getByRole("navigation", { name: "對戰分配區段導覽" }).getByRole("link", { name: "對戰", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await page.getByRole("button", { name: "重設／再排" }).click();

		await expect(page.getByTestId("empty-matches")).toBeVisible();
		await expect(page.getByTestId("empty-matches")).toContainText("本輪目前沒有任何場次");
		// 說明句同樣要斷言：spec 要求「SHALL NOT 只顯示技術訊息或留白」，只鎖標題的話
		// 說明句被清空仍會全綠（mutation 實測存活），等於這段文案沒有守衛。
		await expect(page.getByTestId("empty-matches")).toContainText("候選人數不足以組成任何一場比賽");
		await expect(page.getByTestId("match-stage-courts")).toHaveCount(0);
		const joinLink = page.getByRole("link", { name: "前往參賽者名單" });
		await expect(joinLink).toBeVisible();
		await joinLink.click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
	});

	// 版面 regression guard（mutation 實測補上）：把 EmptyMatches 根節點的
	// `flex-1` 拿掉，上面兩條 test 仍全綠——但說明卡片會縮成內容寬（1280 視窗下量得
	// 554px 而非 680px），休息名單跟著左移 126px，整列右緣與同頁其他區塊對不齊。
	// 改以「說明卡片與場地網格同寬」「休息名單左緣不因場次有無而位移」兩條相對關係
	// 鎖住，不寫死像素值，日後調整容器寬度或間距都不需要跟著改這條測試。
	test("桌面斷點本輪無場次時說明卡片佔滿場地欄寬度", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();

		const courts = await page.getByTestId("match-stage-courts").boundingBox();
		const restingWithCourts = await page.getByTestId("match-stage-resting").boundingBox();

		const nav = page.getByRole("navigation", { name: "對戰分配區段導覽" });
		await nav.getByRole("link", { name: "參賽者", exact: true }).click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
		await page.getByRole("button", { name: "設為暫停" }).first().click();
		await page
			.getByRole("navigation", { name: "對戰分配區段導覽" })
			.getByRole("link", { name: "對戰", exact: true })
			.click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await page.getByRole("button", { name: "重設／再排" }).click();
		await expect(page.getByTestId("empty-matches")).toBeVisible();

		const empty = await page.getByTestId("empty-matches").boundingBox();
		const resting = await page.getByTestId("match-stage-resting").boundingBox();
		expect(courts).not.toBeNull();
		expect(restingWithCourts).not.toBeNull();
		expect(empty).not.toBeNull();
		expect(resting).not.toBeNull();
		if (courts === null || restingWithCourts === null || empty === null || resting === null) return;

		expect(empty.width).toBeCloseTo(courts.width, 0);
		expect(resting.x).toBeCloseTo(restingWithCourts.x, 0);
	});

	test("回合存在且有場次時不顯示本輪場次為空的說明", async ({ page }) => {
		await seedRoster(page, 2);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId("match-stage-courts")).toBeVisible();

		await expect(page.getByTestId("empty-matches")).toHaveCount(0);
	});

	// regression guard，不對應任何 spec 驗收錨點——resetIncompleteMatches 與其 UI wiring 已由
	// lib/matchmaker/round.test.ts 與 components/matchmaker/RoundControls.test.tsx
	// 覆蓋且正確，本測試只新增一層「真實瀏覽器 + 真實 LocalStorage」的端到端證據。
	test("重設／再排後已完成場次保留、未完成場次重新分配且休息名單排除已比賽者", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedRoster(page, 6);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "增加場地數" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		// 限定範圍取第一場地：兩個場地皆有同名的比分欄位與送出鈕，直接對整頁呼叫
		// getByLabel 會觸發 Playwright strict-mode 多重命中錯誤（沿用既有 test 的作法）。
		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(2);
		const firstCourt = courtGrids.nth(0);

		await firstCourt.getByLabel("第一隊比分").fill("11");
		await firstCourt.getByLabel("第二隊比分").fill("7");
		await firstCourt.getByRole("button", { name: "送出比分" }).click();
		await expect(firstCourt.getByRole("button", { name: "送出比分" })).toBeDisabled();

		type StoredMatch = {
			id: string;
			courtNumber: number;
			status: string;
			scores: { teamA: number; teamB: number } | null;
			winner: string | null;
			completedAt: string | null;
			teams: [{ playerIds: string[] }, { playerIds: string[] }];
		};
		type StoredRound = {
			round: { matches: StoredMatch[]; restingPlayerIds: string[] } | null;
		};

		const beforeRaw = await page.evaluate((key) => window.localStorage.getItem(key), ROUND_STORAGE_KEY);
		expect(beforeRaw).not.toBeNull();
		const before = JSON.parse(beforeRaw ?? "{}") as StoredRound;
		expect(before.round).not.toBeNull();
		if (before.round === null) return;

		const completedBefore = before.round.matches.find((m) => m.status === "completed");
		const pendingBefore = before.round.matches.find((m) => m.status !== "completed");
		expect(completedBefore).toBeDefined();
		expect(pendingBefore).toBeDefined();
		if (completedBefore === undefined || pendingBefore === undefined) return;
		expect(before.round.restingPlayerIds).toHaveLength(2);
		// 先把重排前的狀態錨定到本測試實際輸入的比分：下方 scores／winner 是「重排後 === 重排前」
		// 的相對比對，若兩邊都是 null 一樣會綠，錨定後那組比對才真的代表「值被保留下來」。
		expect(completedBefore.scores).toEqual({ teamA: 11, teamB: 7 });
		expect(completedBefore.winner).toBe("teamA");

		await page.getByRole("button", { name: "重設／再排" }).click();

		const afterRaw = await page.evaluate((key) => window.localStorage.getItem(key), ROUND_STORAGE_KEY);
		expect(afterRaw).not.toBeNull();
		const after = JSON.parse(afterRaw ?? "{}") as StoredRound;
		expect(after.round).not.toBeNull();
		if (after.round === null) return;

		expect(after.round.matches).toHaveLength(2);
		const completedAfter = after.round.matches.find((m) => m.id === completedBefore.id);
		expect(completedAfter).toBeDefined();
		if (completedAfter === undefined) return;
		expect(completedAfter.scores).toEqual(completedBefore.scores);
		expect(completedAfter.winner).toBe(completedBefore.winner);
		expect(completedAfter.courtNumber).toBe(completedBefore.courtNumber);
		expect(completedAfter.completedAt).toBe(completedBefore.completedAt);

		const otherMatchAfter = after.round.matches.find((m) => m.id !== completedBefore.id);
		expect(otherMatchAfter).toBeDefined();
		if (otherMatchAfter === undefined) return;
		expect(otherMatchAfter.id).not.toBe(pendingBefore.id);
		// 新場次 MUST 避開保留場次已佔用的場地編號，否則畫面會出現兩張同時寫著「1 號場」的
		// 卡片（mutation 實測：拿掉 takeFreeCourtNumbers 的避讓後其餘斷言全綠存活）。
		expect(otherMatchAfter.courtNumber).not.toBe(completedAfter.courtNumber);

		// 休息名單排除已比賽者：完成場次那兩位球員 SHALL NOT 出現在重排後的休息名單。
		const completedPlayerIds = completedBefore.teams.flatMap((team) => team.playerIds);
		// 先鎖住筆數再進迴圈：completedPlayerIds 若為空陣列，下面的 for 一次都不會執行，
		// 「排除已比賽者」這條守衛會靜默失效而測試照樣全綠（單打一場恰為兩人）。
		expect(completedPlayerIds).toHaveLength(2);
		expect(after.round.restingPlayerIds).toHaveLength(2);
		for (const playerId of completedPlayerIds) {
			expect(after.round.restingPlayerIds).not.toContain(playerId);
		}

		// 休息名單與場上球員互斥：同一個人不可能同時在比賽又在休息。這是不變量而非演算法
		// 細節（候選排序規則調整不會使它轉紅），mutation 實測補上——把 restingPlayerIds
		// 誤接成新場次的球員時，上面「筆數為 2」與「不含已比賽者」兩組斷言全數無感而測試照樣全綠。
		const playingAfterIds = after.round.matches.flatMap((m) => m.teams.flatMap((team) => team.playerIds));
		for (const playerId of after.round.restingPlayerIds) {
			expect(playingAfterIds).not.toContain(playerId);
		}
	});

	// 換人操作是 shadcn Select 觸發器（role="combobox"），
	// 只有 spec「場地區塊的換人操作」要求的無障礙屬性——一律含所屬球員姓名的 aria-label——
	// 才能讓讀屏使用者在雙打四格之間逐一分辨。unit／integration 測試驗不到真實 Tab 走訪
	// 順序與跨元素的可存取名稱唯一性，故需要這條 E2E。
	//
	// 種 6 人：雙打 1 場地固定用 4 人，留 2 人休息，讓四個換人觸發器皆有候選人而非
	// disabled（disabled 元素不會落在 Tab 焦點序列內，會讓本測試測不到目標）。
	test("換人操作具備可存取名稱且可由鍵盤操作，並能區分不同球員", async ({ page }) => {
		await seedRoster(page, 6);
		await page.goto("/matchmaker");
		await page.getByRole("radio", { name: "雙打" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(1);
		const firstCourt = courtGrids.nth(0);

		const swapTriggers = firstCourt.getByRole("combobox");
		await expect(swapTriggers).toHaveCount(4);

		// 依序 Tab 走訪四個觸發器：每次呼叫都從上一次聚焦到的位置繼續往後找，
		// 天然符合「依序走訪」的驗收語意。
		const names: string[] = [];
		for (let i = 0; i < 4; i++) {
			await tabUntilFocused(page, swapTriggers.nth(i), 60);
			await expect(swapTriggers.nth(i)).toBeFocused();
			const ariaLabel = await swapTriggers.nth(i).getAttribute("aria-label");
			expect(ariaLabel).not.toBeNull();
			// 候選人非空時的組字模板固定為「替 ${姓名} 換人」（CourtCard.tsx
			// renderSwapTrigger），順帶驗證可存取名稱確實含所屬球員姓名。
			expect(ariaLabel).toMatch(/^替 測試員\d+ 換人$/);
			names.push(ariaLabel ?? "");
		}

		// 四者彼此不同：只有姓名不同才可能達成，因為組字模板其餘部分固定。
		expect(new Set(names).size).toBe(4);
	});

	// 封住換人整條線路完全失效（handleSwapPlayer 不呼叫 swapMatchPlayer、
	// onSwapPlayer 傳 no-op）或引數對調（outPlayerId／inPlayerId 對調）這三種變異——這些缺口在全套單元測試與 tsc 皆為綠燈的情況下完全不會被
	// 發現，因為 integration 測試只驗到 CourtCard 正確委派回呼，回呼之後的路徑
	// 無人守衛。
	//
	// 換人操作以 id（e2e-player-N）與姓名（測試員N）的索引一致這件事推導換入／換出者
	// 的期望姓名，不假設配對演算法固定挑中哪 4 人上場。
	test("換人成功後場地色塊與休息名單同步更新", async ({ page }) => {
		await seedRoster(page, 6);
		await page.goto("/matchmaker");
		await page.getByRole("radio", { name: "雙打" }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(1);
		const firstCourt = courtGrids.nth(0);
		const restingPanel = page.getByTestId("match-stage-resting");

		const courtTileIds = await firstCourt
			.locator('[data-testid^="player-tile-"]')
			.evaluateAll((elements) => elements.map((element) => element.getAttribute("data-testid") ?? ""));
		expect(courtTileIds).toHaveLength(4);
		// 休息名單以 RestingPanel 渲染，其球員項目的 data-testid 為
		// `resting-player-${id}`（見 RestingPanel.tsx），與場地卡片內 PlayerTile
		// 的 `player-tile-${id}` 是兩套不同前綴，不可混用。
		const restingIds = await restingPanel
			.locator('[data-testid^="resting-player-"]')
			.evaluateAll((elements) => elements.map((element) => element.getAttribute("data-testid") ?? ""));
		expect(restingIds.length).toBeGreaterThan(0);

		function playerIdFromCourtTestId(testId: string): string {
			return testId.replace("player-tile-", "");
		}
		function playerIdFromRestingTestId(testId: string): string {
			return testId.replace("resting-player-", "");
		}
		function nameFromPlayerId(playerId: string): string {
			const index = playerId.replace("e2e-player-", "");
			return `測試員${index}`;
		}

		const outPlayerId = playerIdFromCourtTestId(courtTileIds[0]);
		const inPlayerId = playerIdFromRestingTestId(restingIds[0]);
		const outName = nameFromPlayerId(outPlayerId);
		const inName = nameFromPlayerId(inPlayerId);

		const swapTrigger = firstCourt.getByRole("combobox", { name: `替 ${outName} 換人`, exact: true });
		await swapTrigger.click();
		await page.getByRole("option", { name: inName, exact: true }).click();

		// spec 主斷言：換入者出現在場地、換出者移到休息名單。
		await expect(firstCourt.locator(`[data-testid="player-tile-${inPlayerId}"]`)).toBeVisible();
		await expect(restingPanel.locator(`[data-testid="resting-player-${outPlayerId}"]`)).toBeVisible();
		await expect(firstCourt.locator(`[data-testid="player-tile-${outPlayerId}"]`)).toHaveCount(0);
		await expect(restingPanel.locator(`[data-testid="resting-player-${inPlayerId}"]`)).toHaveCount(0);

		// 反向護欄排最後：換人成功路徑不應觸發任何 role="alert"（swapError 為 null）。
		// 範圍限定在 match-stage-courts：page 層級查 getByRole("alert") 會連帶命中
		// Next.js App Router 內建的 AppRouterAnnouncer（route-announcer，見
		// next/dist/client/components/app-router-announcer.js）——它以 Shadow DOM
		// 掛在 document.body，永遠帶 role="alert" 供路由切換時播報用，與本頁任何
		// 換人／送出邏輯無關；不限定範圍會讓本斷言恆為「至少 1」而失去鑑別力。
		await expect(page.getByTestId("match-stage-courts").getByRole("alert")).toHaveCount(0);
	});

	// 區段導覽是 client-side 軟導覽，會卸載再重掛對戰頁；設定列必須回到目前回合的值，
	// 否則直接再按「產生本輪對戰」會靜默改掉賽制與場地數。
	test("離開對戰頁再回來時本輪設定與目前回合一致", async ({ page }) => {
		await seedRoster(page, 8);
		await page.goto("/matchmaker");
		await page.getByRole("radio", { name: "雙打", exact: true }).click();
		await page.getByRole("button", { name: "增加場地數" }).click();
		await page.getByRole("radio", { name: "15", exact: true }).click();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(2);

		await page
			.getByRole("navigation", { name: "對戰分配區段導覽" })
			.getByRole("link", { name: "參賽者", exact: true })
			.click();
		await expect(page).toHaveURL(/\/matchmaker\/players$/);
		await page
			.getByRole("navigation", { name: "對戰分配區段導覽" })
			.getByRole("link", { name: "對戰", exact: true })
			.click();
		await expect(page).toHaveURL(/\/matchmaker$/);
		await expect(page.getByTestId("match-stage-region")).toBeVisible();
		await expect(courtGrids).toHaveCount(2);

		await expect(page.getByRole("radio", { name: "雙打", exact: true })).toHaveAttribute("aria-checked", "true");
		await expect(page.getByRole("button", { name: "減少場地數" })).toBeEnabled();
		await expect(page.getByRole("radio", { name: "15", exact: true })).toHaveAttribute("aria-checked", "true");

		const oldGridTestId = await courtGrids.first().getAttribute("data-testid");
		expect(oldGridTestId).not.toBeNull();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId(oldGridTestId ?? "")).toHaveCount(0);
		await expect(courtGrids).toHaveCount(2);
	});

	test("回合存在時變更的目標分數與計時沿用到下一輪", async ({ page }) => {
		await seedRoster(page, 4);
		await page.goto("/matchmaker");
		await page.getByRole("button", { name: "產生本輪對戰" }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(1);

		const radio21 = page.getByRole("radio", { name: "21", exact: true });
		const radioTimer10 = page.getByRole("radio", { name: "10 分鐘", exact: true });
		await radio21.click();
		await expect(radio21).toHaveAttribute("aria-checked", "true");
		await radioTimer10.click();
		await expect(radioTimer10).toHaveAttribute("aria-checked", "true");

		const oldGridTestId = await courtGrids.first().getAttribute("data-testid");
		expect(oldGridTestId).not.toBeNull();
		await page.getByRole("button", { name: "產生本輪對戰" }).click();
		await expect(page.getByTestId(oldGridTestId ?? "")).toHaveCount(0);
		await expect(courtGrids).toHaveCount(1);

		await expect(radio21).toHaveAttribute("aria-checked", "true");
		await expect(radioTimer10).toHaveAttribute("aria-checked", "true");
		await expect(page.getByRole("button", { name: "開始計時" })).toBeVisible();
	});
});
