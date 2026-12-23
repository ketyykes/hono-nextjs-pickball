import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import zh from "@/messages/zh-TW.json";

// /scoreboard 計分器頁的 E2E 驗收
// 對應 plan Task 26：navbar 進入、完整比賽到結束、Undo、二次確認重置、持久化、直式提示橫幅
//
// 注意 side-out 規則：我方先發、連續贏 11 球的劇本下接發方無法得分，
// 比分會直接從 0-0 跑到 11-0 觸發 GameOverDialog。
//
// 為避免 localStorage 跨測試污染，beforeEach 會清除 storage 與重新進入頁面。

const LS_KEY = "scoreboard:current:v1";

test.describe("/scoreboard 計分器", () => {
	test.beforeEach(async ({ page }) => {
		// 先到任一同 origin 的頁面，才能操作 localStorage（避免 about:blank）
		await page.goto("/");
		await page.evaluate(() => {
			window.localStorage.clear();
		});
	});

	test("從首頁 Navbar 可進入 /scoreboard 並顯示雙方面板", async ({ page }) => {
		await page.goto("/");
		await page.getByRole("link", { name: "計分板", exact: true }).click();
		await expect(page).toHaveURL(/\/scoreboard$/);
		await expect(page.getByText("我方", { exact: true })).toBeVisible();
		await expect(page.getByText("對方", { exact: true })).toBeVisible();
	});

	test("我方連贏 11 球觸發 GameOverDialog 顯示「我方獲勝」與「11 – 0」", async ({
		page,
	}) => {
		await page.goto("/scoreboard");
		const usButton = page.getByRole("button", { name: /我方贏這一球/ });

		// 按 11 次。每次按下後 aria-label 會更新，因此用 role+name 正則重新查詢
		for (let i = 0; i < 11; i++) {
			await usButton.click();
		}

		const dialog = page.getByRole("dialog", { name: /我方獲勝/ });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText("11 – 0")).toBeVisible();
	});

	test("Undo 可退回一分（按兩次得 2 → 撤銷後為 1）", async ({ page }) => {
		await page.goto("/scoreboard");
		const usButton = page.getByRole("button", { name: /我方贏這一球/ });

		await usButton.click();
		await usButton.click();
		await expect(page.getByLabel(/我方目前 2 分/)).toBeVisible();

		await page.getByRole("button", { name: "撤銷上一分" }).click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();
	});

	test("重置含二次確認；確認後 mode toggle 解鎖（enabled）", async ({ page }) => {
		await page.goto("/scoreboard");
		const usButton = page.getByRole("button", { name: /我方贏這一球/ });

		// 開賽得 1 分，確認 mode toggle 已 lock
		await usButton.click();
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeDisabled();

		// 按重置 → 跳出 AlertDialog
		await page.getByRole("button", { name: "重置比賽" }).click();
		const alert = page.getByRole("alertdialog", { name: /確定要重置比賽/ });
		await expect(alert).toBeVisible();

		// 按「確定重置」→ dialog 關閉 + mode toggle 解鎖
		await alert.getByRole("button", { name: "確定重置" }).click();
		await expect(alert).toBeHidden();
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeEnabled();
		await expect(page.getByLabel(/我方目前 0 分/)).toBeVisible();
	});

	test("localStorage 持久化：reload 後分數保留", async ({ page }) => {
			await page.goto("/scoreboard");
			const usButton = page.getByRole("button", { name: /我方贏這一球/ });
			await usButton.click();
			await usButton.click();
			await expect(page.getByLabel(/我方目前 2 分/)).toBeVisible();

			// 確認已寫進 localStorage
			const stored = await page.evaluate(
				(key) => window.localStorage.getItem(key),
				LS_KEY,
			);
			expect(stored).toContain('"us":2');

			await page.reload();
			await expect(page.getByLabel(/我方目前 2 分/)).toBeVisible();
		},
	);

	test("多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見", async ({
		page,
	}) => {
		// overflow-hidden 讓排版錯誤的失敗模式從「可捲動」變成「內容被裁切」，
		// 一般的 toBeVisible 斷言抓不到，此測試是唯一防線。
		const viewports = [
			{ width: 390, height: 844 }, // 手機直向
			{ width: 844, height: 390 }, // 手機橫向
			{ width: 768, height: 1024 }, // 平板直向
			{ width: 1024, height: 600 }, // 桌機臨界（修正前恰在此高度開始溢出）
		];
		for (const vp of viewports) {
			await page.setViewportSize(vp);
			await page.goto("/scoreboard");
			await expect(page.getByText("我方", { exact: true })).toBeVisible();

			// 橫式 viewport（width > height）與 SSR 預設的 portrait 不同，需等
			// hydration 完成後 client orientation 才會切換；OrientationHint 的
			// visible prop 與下方面板的 flex-row/flex-col 共用同一個 isLandscape
			// 變數（見 Scoreboard.tsx），等待它確實隱藏即可確認版面已穩定，避免
			// 量測落在切換前的過渡態（同「橫式 viewport 兩隊面板左右並排」test）
			if (vp.width > vp.height) {
				await expect(
					page.getByRole("status").filter({ hasText: "建議橫向使用" }),
				).toBeHidden();
			}

			// 整頁不可垂直捲動（容許 1px 次像素誤差）
			const { scrollHeight, clientHeight } = await page.evaluate(() => ({
				scrollHeight: document.scrollingElement!.scrollHeight,
				clientHeight: document.scrollingElement!.clientHeight,
			}));
			expect(
				scrollHeight,
				`${vp.width}x${vp.height} 不應有垂直捲動`,
			).toBeLessThanOrEqual(clientHeight + 1);

			// 核心按鈕 boundingBox 完整落在 viewport 內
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

	test("專注模式：進入後隱藏 navbar 與設定列、退出後恢復", async ({ page }) => {
		await page.goto("/scoreboard");
		await expect(page.getByRole("link", { name: "計分板" })).toBeVisible();

		// 進入專注模式：navbar 與設定列消失，浮動退出鈕出現
		await page.getByRole("button", { name: "進入專注模式" }).click();
		await expect(page.getByRole("link", { name: "計分板" })).toBeHidden();
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeHidden();
		const exitButton = page.getByRole("button", { name: "退出專注模式" });
		await expect(exitButton).toBeVisible();

		// 專注模式中計分照常運作
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();

		// 退出後 navbar 與設定列恢復
		await exitButton.click();
		await expect(page.getByRole("link", { name: "計分板" })).toBeVisible();
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeVisible();
	});

	test("直式 viewport 顯示「建議橫向使用」提示橫幅", async ({ page }) => {
		// 進頁前先清 sessionStorage 避免「關閉提示」狀態殘留
		await page.addInitScript(() => {
			window.sessionStorage.clear();
		});
		await page.setViewportSize({ width: 400, height: 800 });
		await page.goto("/scoreboard");
		const hint = page.getByRole("status").filter({ hasText: "建議橫向使用" });
		await expect(hint).toBeVisible();
	});

	// scoreboard-target-score change：15 分制下 11-0 不該判勝（舊的 11 分制寫死門檻已移除）
	test("15 分制下連贏 11 球不觸發 GameOverDialog", async ({ page }) => {
		page.on("console", (msg) => {
			if (msg.type() === "error")
				console.error("Browser console error:", msg.text());
		});
		page.on("pageerror", (error) => console.error("Page error:", error.message));

		await page.goto("/scoreboard");
		await page.getByRole("radio", { name: "15" }).click();

		// 按 11 次。aria-label 會隨分數更新，因此用 role+name 正則重新查詢
		for (let i = 0; i < 11; i++) {
			await page.getByRole("button", { name: /我方贏這一球/ }).click();
		}

		await expect(page.getByLabel(/我方目前 11 分/)).toBeVisible();
		await expect(page.getByLabel(/對方目前 0 分/)).toBeVisible();
		await expect(page.getByRole("dialog", { name: /我方獲勝/ })).toBeHidden();
		await expect(
			page.getByRole("button", { name: /我方贏這一球/ }),
		).toBeEnabled();
	});

	// scoreboard-target-score change：目標分數與比賽形式、先發球方同屬賽前設定，開賽後三者一律鎖定
	test("比賽開始後三個賽前設定控制項皆為 disabled", async ({ page }) => {
		page.on("console", (msg) => {
			if (msg.type() === "error")
				console.error("Browser console error:", msg.text());
		});
		page.on("pageerror", (error) => console.error("Page error:", error.message));

		await page.goto("/scoreboard");

		// 開賽前三者皆為 enabled
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeEnabled();
		await expect(page.getByRole("combobox", { name: "先發球方" })).toBeEnabled();
		for (const score of ["11", "15", "21"] as const) {
			await expect(page.getByRole("radio", { name: score })).toBeEnabled();
		}

		// 按一次「贏這球+」使 status 進入 playing
		await page.getByRole("button", { name: /我方贏這一球/ }).click();

		// 開賽後三者全數 disabled
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeDisabled();
		await expect(page.getByRole("combobox", { name: "先發球方" })).toBeDisabled();
		for (const score of ["11", "15", "21"] as const) {
			await expect(page.getByRole("radio", { name: score })).toBeDisabled();
		}
	});

	// scoreboard-target-score change：專注模式不渲染設定列，分制須改由隊伍面板顯示，否則使用者無從得知比賽何時結束
	test("專注模式下隊伍面板仍顯示目標分數", async ({ page }) => {
		page.on("console", (msg) => {
			if (msg.type() === "error")
				console.error("Browser console error:", msg.text());
		});
		page.on("pageerror", (error) => console.error("Page error:", error.message));

		await page.goto("/scoreboard");
		await page.getByRole("radio", { name: "21" }).click();
		await page.getByRole("button", { name: "進入專注模式" }).click();

		// 設定列已隱藏
		await expect(page.getByRole("combobox", { name: "比賽形式" })).toBeHidden();

		// 兩個隊伍面板皆顯示分制；strict mode 下需用 toHaveCount(2) 而非 toBeVisible()
		await expect(page.getByText(/21 分制/)).toHaveCount(2);
	});

	// scoreboard-target-score change：面板流體間距重新調校後的餘量迴歸防線。
	// 過去的教訓（commit 1cba147 review）：只驗證「boundingBox 落在 viewport
	// 內」與「可點擊」驗不出餘量被壓縮到只剩不到 1px——外層又有
	// overflow-hidden，未來若 clamp 參數被再次壓縮，失敗模式會是靜默裁切，
	// 不會有任何既有斷言變紅。此測試直接斷言頂部／底部餘量的絕對值。
	test("面板內容不得貼齊邊界：底部餘量須保留安全值", async ({ page }) => {
		// 固定量測 390x664：這是 mobile-safari project 的預設 viewport
		// （devices["iPhone 12"] 的 viewport 是 390x664，非 844），也是本
		// change 調校前 review 實測餘量僅 0.94px 的臨界尺寸。顯式設定可讓
		// 全部 5 個 browser project 都在同一個已知最脆弱的尺寸下驗證，
		// 不受各 project 各自的預設 viewport 影響。
		await page.setViewportSize({ width: 390, height: 664 });
		await page.goto("/scoreboard");
		await expect(page.getByText("我方", { exact: true })).toBeVisible();

		// 調校後於 chromium/firefox/webkit 三種引擎現場實測皆為 ~12–13px，
		// 這裡斷言 4px（對應本次調校「目標 1：底部餘量 ≥ 4px」的必達門檻），
		// 保留約 3 倍緩衝：clamp 參數若被調整到只剩個位數 px 級的餘量會直接
		// 紅燈，但不會對日後合理的微調反應過敏。
		const SAFE_MARGIN_PX = 4;

		// 抽成函式讓 expect.poll 每次重試都重新讀取 DOM，而非用同一份快照反覆
		// 斷言——此頁面雖無 orientation 切換（390x664 為直式，與 SSR 預設一致，
		// 不需切換），但量測手法仍是「切換 viewport 後一次性 evaluate」的同一類
		// 脆弱寫法，故比照橫式排版 test 補上重試防線。
		const measureMargins = () =>
			page.evaluate(() => {
				const panels = Array.from(document.querySelectorAll(".\\@container-size"));
				return panels.map((panel) => {
					const wrapper = panel.firstElementChild as HTMLElement;
					const labelRow = wrapper.firstElementChild as HTMLElement;
					const button = panel.querySelector("button") as HTMLElement;
					const panelBox = panel.getBoundingClientRect();
					const labelBox = labelRow.getBoundingClientRect();
					const buttonBox = button.getBoundingClientRect();
					return {
						topMargin: labelBox.top - panelBox.top,
						bottomMargin: panelBox.bottom - buttonBox.bottom,
					};
				});
			});

		// 面板本身的存在不受版面時序影響，不需重試
		const initialMargins = await measureMargins();
		expect(initialMargins, "應找到兩個 TeamPanel 容器").toHaveLength(2);

		for (let i = 0; i < initialMargins.length; i++) {
			await expect
				.poll(async () => (await measureMargins())[i].topMargin, {
					message: "label 行與面板頂部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
			await expect
				.poll(async () => (await measureMargins())[i].bottomMargin, {
					message: "按鈕與面板底部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
		}
	});

	// scoreboard-target-score change：code review 指出目標分數 radiogroup 缺少 WAI-ARIA
	// APG 慣用的方向鍵導覽，補上 roving tabindex + 方向鍵移動即選取（見
	// lib/scoreboard/radio-navigation.ts 的純函式與 ScoreboardSetup.tsx 的 onKeyDown）。
	test("目標分數 radiogroup 支援方向鍵導覽與 roving tabindex", async ({ page }) => {
		await page.goto("/scoreboard");

		const radio11 = page.getByRole("radio", { name: "11" });
		const radio15 = page.getByRole("radio", { name: "15" });
		const radio21 = page.getByRole("radio", { name: "21" });

		// 初始只有選中項（11）的 tabIndex 為 0，另兩顆為 -1
		await expect(radio11).toHaveAttribute("tabindex", "0");
		await expect(radio15).toHaveAttribute("tabindex", "-1");
		await expect(radio21).toHaveAttribute("tabindex", "-1");

		// 聚焦 11 後按 ArrowRight → 15 被選中且取得焦點
		await radio11.focus();
		await page.keyboard.press("ArrowRight");
		await expect(radio15).toHaveAttribute("aria-checked", "true");
		await expect(radio15).toBeFocused();
		await expect(radio15).toHaveAttribute("tabindex", "0");
		await expect(radio11).toHaveAttribute("tabindex", "-1");

		// 再按 ArrowRight → 21
		await page.keyboard.press("ArrowRight");
		await expect(radio21).toHaveAttribute("aria-checked", "true");
		await expect(radio21).toBeFocused();

		// 再按一次 → 循環回 11
		await page.keyboard.press("ArrowRight");
		await expect(radio11).toHaveAttribute("aria-checked", "true");
		await expect(radio11).toBeFocused();

		// 按 ArrowLeft → 循環回 21
		await page.keyboard.press("ArrowLeft");
		await expect(radio21).toHaveAttribute("aria-checked", "true");
		await expect(radio21).toBeFocused();

		// 比賽開始（按一次「贏這球+」）後按方向鍵 → 選取不變（仍鎖定）。
		// 按鈕開賽後為原生 disabled，無法真正取得鍵盤焦點（瀏覽器會直接拒絕聚焦），
		// 因此改用 dispatchEvent 讓 keydown 確實冒泡到掛在容器上的 onKeyDown，
		// 藉此驗證 handleTargetScoreKeyDown 內的 locked guard 本身有效，
		// 而不是只仰賴原生 disabled 順帶擋掉（原生 disabled 已由另一測試驗證）。
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await expect(radio21).toBeDisabled();
		await radio21.evaluate((el) => {
			el.dispatchEvent(
				new KeyboardEvent("keydown", {
					key: "ArrowLeft",
					bubbles: true,
					cancelable: true,
				}),
			);
		});
		await expect(radio21).toHaveAttribute("aria-checked", "true");
	});

	// scoreboard-target-score change：spec「目標分數可見性」Requirement 的「名稱行顯示
	// 目標分數」Scenario 目前只被「專注模式下隊伍面板仍顯示目標分數」間接覆蓋，
	// 補上對稱的一般模式版本。
	test("一般模式下隊伍面板顯示目標分數", async ({ page }) => {
		await page.goto("/scoreboard");
		await page.getByRole("radio", { name: "15" }).click();

		// 兩個隊伍面板皆顯示分制；strict mode 下需用 toHaveCount(2) 而非 toBeVisible()
		await expect(page.getByText(/15 分制/)).toHaveCount(2);
	});

	// scoreboard-target-score change：spec「橫直式排版」Requirement 的「橫式排版
	// （landscape）」Scenario 要求「兩隊面板左右並排（flex-row）」，但先前只有零捲動
	// 測試涵蓋此尺寸，沒有斷言排列方向——即使排版誤植成 flex-col，零捲動測試仍可能通過。
	test("橫式 viewport 兩隊面板左右並排", async ({ page }) => {
		await page.setViewportSize({ width: 844, height: 390 });
		await page.goto("/scoreboard");
		await expect(page.getByText("我方", { exact: true })).toBeVisible();

		// 橫式 viewport 與 SSR 預設的 portrait 不同，需等 hydration 完成後
		// client orientation 才會切到 landscape；OrientationHint 的 visible
		// prop 與下方面板的 flex-row/flex-col 共用同一個 isLandscape 變數
		// （見 Scoreboard.tsx），等待它確實隱藏即可確認版面已切換為橫式，
		// 避免量測落在切換前、面板仍上下堆疊的過渡態。
		await expect(
			page.getByRole("status").filter({ hasText: "建議橫向使用" }),
		).toBeHidden();

		// 沿用「面板內容不得貼齊邊界」test 的 selector 手法取得兩個 TeamPanel 容器；
		// 抽成函式讓 expect.poll 每次重試都重新讀取 DOM
		const measurePositions = () =>
			page.evaluate(() => {
				const panels = Array.from(document.querySelectorAll(".\\@container-size"));
				return panels.map((panel) => {
					const rect = panel.getBoundingClientRect();
					return { x: rect.x, y: rect.y };
				});
			});

		// 面板本身的存在不受版面時序影響，不需重試
		const initialBoxes = await measurePositions();
		expect(initialBoxes, "應找到兩個 TeamPanel 容器").toHaveLength(2);

		// 並排（flex-row）：兩面板應落在同一水平帶，y 座標相近。改用
		// expect.poll 重試量測本身（而非只等 OrientationHint 消失），涵蓋 hint
		// 消失後版面仍可能還在收斂的其他過渡狀態。
		await expect
			.poll(
				async () => {
					const [first, second] = await measurePositions();
					return Math.abs(first.y - second.y);
				},
				{ message: "橫式排版下兩面板應在同一水平帶（並排而非上下堆疊）" },
			)
			.toBeLessThan(5);
		// 並排（flex-row）：兩面板應左右分開，x 座標須有明顯差距
		await expect
			.poll(
				async () => {
					const [first, second] = await measurePositions();
					return Math.abs(first.x - second.x);
				},
				{ message: "橫式排版下兩面板應左右分開排列" },
			)
			.toBeGreaterThan(100);
	});

	// scoreboard-target-score change：spec「橫直式排版」Requirement 的「提示橫幅可關閉」
	// Scenario 先前完全沒有驗收，既有的「直式 viewport 顯示提示橫幅」test 只驗證顯示。
	test("直式提示橫幅可關閉並記入 sessionStorage", async ({ page }) => {
		// beforeEach 已 goto("/")；在此清 sessionStorage 而非用 addInitScript——
		// addInitScript 會在每次 navigation（含本測試稍後的 reload）前重新執行，
		// 若用它清 sessionStorage 會在 reload 時把剛寫入的 dismissed flag 也清掉，
		// 讓「reload 後仍不顯示」的持久化驗證失去意義。
		await page.evaluate(() => {
			window.sessionStorage.clear();
		});
		await page.setViewportSize({ width: 400, height: 800 });
		await page.goto("/scoreboard");

		const hint = page.getByRole("status").filter({ hasText: "建議橫向使用" });
		await expect(hint).toBeVisible();

		await page.getByRole("button", { name: "關閉提示" }).click();
		await expect(hint).toBeHidden();

		const dismissed = await page.evaluate(() =>
			window.sessionStorage.getItem("scoreboard:hint-dismissed"),
		);
		expect(dismissed).toBe("1");

		// reload 後（分頁存活期間）橫幅仍不再顯示
		await page.reload();
		await expect(
			page.getByRole("status").filter({ hasText: "建議橫向使用" }),
		).toBeHidden();
	});

	// scoreboard-select-popper change：SelectContent 預設 position="item-aligned" 會讓
	// 選中第二個選項時面板上移、壓進 navbar 範圍（實測面板 top 33.8 < navbar bottom
	// 56），但選項仍可點擊，既有的 80 個功能測試因此完全無感（.click() 只在 pointer
	// events 真被攔截時才失敗）。此測試直接比較幾何座標，是唯一能抓到此類純視覺
	// 遮擋的防線，不可退回「點得到就算過」的驗證方式。
	test("下拉選單展開時不被 navbar 遮擋", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/scoreboard");

		const navbar = page.locator("header").first();
		const listbox = page.getByRole("listbox");

		// 先選第二個選項使面板重現「選中項對齊觸發器」的上移條件，再次展開後量測
		// 面板與 navbar 的幾何關係。面板有進場動畫（zoom-in-95），改用 expect.poll
		// 讓每次重試都重新讀取 boundingBox，避免像本檔案先前的教訓一樣量到動畫過
		// 渡中的座標（見「橫式 viewport 兩隊面板左右並排」test 的同一手法）。
		async function assertPanelBelowNavbar(
			comboboxName: string,
			secondOptionName: string,
		) {
			const combobox = page.getByRole("combobox", { name: comboboxName });

			await combobox.click();
			await page.getByRole("option", { name: secondOptionName }).click();

			await combobox.click();
			await expect(listbox).toBeVisible();

			await expect
				.poll(
					async () => {
						const [panelBox, navBox] = await Promise.all([
							listbox.boundingBox(),
							navbar.boundingBox(),
						]);
						if (!panelBox || !navBox) return null;
						return panelBox.y - (navBox.y + navBox.height);
					},
					{ message: `${comboboxName} 下拉面板的 top 不得小於 navbar 的 bottom` },
				)
				.toBeGreaterThanOrEqual(0);

			await page.keyboard.press("Escape");
			await expect(listbox).toBeHidden();
		}

		await assertPanelBelowNavbar("比賽形式", "單打");
		await assertPanelBelowNavbar("先發球方", "先發：對方");
	});

	// 落地得分制（scoringMode === "rally"）的 E2E 驗收：計分方式在賽前選擇，
	// 文案一律取自翻譯檔，避免字面量與翻譯檔漂移。
	const setup = zh.scoreboard.setup;

	async function selectRallyScoring(page: Page): Promise<void> {
		const combobox = page.getByRole("combobox", {
			name: setup.scoringModeLabel,
		});
		await combobox.click();
		await page.getByRole("option", { name: setup.scoringRally }).click();
		await expect(combobox).toHaveText(setup.scoringRally);
	}

	// 帶發球標示的面板恰為一個，且屬於指定的隊伍
	async function expectServingPanel(page: Page, team: string): Promise<void> {
		const servingPanel = page.locator("[data-serving]");
		await expect(servingPanel).toHaveCount(1);
		await expect(servingPanel).toContainText(team);
	}

	test("落地得分制下接發方贏球直接得分並取得發球權", async ({ page }) => {
		await page.goto("/scoreboard");
		await selectRallyScoring(page);

		// 我方先發；對方（接發方）贏球
		await page.getByRole("button", { name: /對方贏這一球/ }).click();

		// 對方直接得分，且發球指示（面板標示）移到對方面板
		await expect(page.getByLabel(/對方目前 1 分/)).toBeVisible();
		await expect(page.getByLabel(/我方目前 0 分/)).toBeVisible();
		await expectServingPanel(page, zh.scoreboard.teams.them);

		// 落地得分制每球都改變分數，不顯示換發提示
		const sideOutText = zh.scoreboard.feedback.sideOut.split(" · ")[0];
		const serverSwitchText = zh.scoreboard.feedback.serverSwitch.split("#")[0].trim();
		await expect(page.getByText(sideOutText)).toHaveCount(0);
		await expect(page.getByText(serverSwitchText)).toHaveCount(0);
	});

	test("計分方式在比賽開始後鎖定且重置後保留", async ({ page }) => {
		await page.goto("/scoreboard");
		await selectRallyScoring(page);
		const scoringCombobox = page.getByRole("combobox", {
			name: setup.scoringModeLabel,
		});

		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await expect(scoringCombobox).toBeDisabled();

		await page.getByRole("button", { name: zh.scoreboard.actions.resetLabel }).click();
		const alert = page.getByRole("alertdialog");
		await expect(alert).toBeVisible();
		await alert.getByRole("button", { name: zh.scoreboard.resetDialog.confirm }).click();
		await expect(alert).toBeHidden();

		await expect(scoringCombobox).toBeEnabled();
		await expect(scoringCombobox).toHaveText(setup.scoringRally);
	});

	// 計分方式是第三個下拉，同樣必須以 popper 展開：選中第二項時 item-aligned
	// 會把面板上移壓進 navbar，但點擊仍會通過，只能比較幾何座標。
	// 面板有進場動畫，以 expect.poll 讓每次重試都重新讀取 boundingBox。
	test("計分方式下拉展開時不被 navbar 遮擋", async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/scoreboard");

		const navbar = page.locator("header").first();
		const listbox = page.getByRole("listbox");

		// 先選第二個選項（落地得分）再重新展開，重現選中項對齊觸發器的上移條件
		await selectRallyScoring(page);
		await page
			.getByRole("combobox", { name: setup.scoringModeLabel })
			.click();
		await expect(listbox).toBeVisible();

		await expect
			.poll(
				async () => {
					const [panelBox, navBox] = await Promise.all([
						listbox.boundingBox(),
						navbar.boundingBox(),
					]);
					if (!panelBox || !navBox) return null;
					return panelBox.y - (navBox.y + navBox.height);
				},
				{
					message: `${setup.scoringModeLabel} 下拉面板的 top 不得小於 navbar 的 bottom`,
				},
			)
			.toBeGreaterThanOrEqual(0);

		await page.keyboard.press("Escape");
		await expect(listbox).toBeHidden();
	});

	test("重新整理後保留落地得分制", async ({ page }) => {
		await page.goto("/scoreboard");
		await selectRallyScoring(page);

		// 我方得 1 分後，對方贏球取得發球權並得 1 分
		await page.getByRole("button", { name: /我方贏這一球/ }).click();
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();
		await page.getByRole("button", { name: /對方贏這一球/ }).click();
		await expect(page.getByLabel(/對方目前 1 分/)).toBeVisible();

		// 確認已寫進 localStorage
		const stored = await page.evaluate(
			(key) => window.localStorage.getItem(key),
			LS_KEY,
		);
		expect(stored).toContain('"scoringMode":"rally"');

		await page.reload();

		await expect(
			page.getByRole("combobox", { name: setup.scoringModeLabel }),
		).toHaveText(setup.scoringRally);
		await expect(page.getByLabel(/我方目前 1 分/)).toBeVisible();
		await expect(page.getByLabel(/對方目前 1 分/)).toBeVisible();
		await expectServingPanel(page, zh.scoreboard.teams.them);
	});

	test("專注模式下名稱行仍顯示落地得分制", async ({ page }) => {
		await page.goto("/scoreboard");
		await selectRallyScoring(page);
		await page.getByRole("radio", { name: "21" }).click();
		await page.getByRole("button", { name: zh.scoreboard.focus.enter }).click();

		// 設定列已隱藏
		await expect(page.getByRole("combobox", { name: setup.modeLabel })).toBeHidden();

		const rallyText = zh.scoreboard.panel.targetScoreRally.replace(
			"{targetScore}",
			"21",
		);
		await expect(page.getByText(rallyText)).toHaveCount(2);
	});

	test("加入計分方式後 390 寬設定列仍為兩列", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/scoreboard");
		await expect(page.getByText(zh.scoreboard.teams.us, { exact: true })).toBeVisible();

		// 抽成函式讓 expect.poll 每次重試都重新讀取版面
		const measureRows = async () => {
			const [mode, scoring, target, focus] = await Promise.all([
				page.getByRole("combobox", { name: setup.modeLabel }).boundingBox(),
				page.getByRole("combobox", { name: setup.scoringModeLabel }).boundingBox(),
				page.getByRole("radiogroup", { name: setup.targetScoreLabel }).boundingBox(),
				page.getByRole("button", { name: zh.scoreboard.focus.enter }).boundingBox(),
			]);
			if (!mode || !scoring || !target || !focus) return null;
			const overlaps = (
				a: { y: number; height: number },
				b: { y: number; height: number },
			) => a.y < b.y + b.height && b.y < a.y + a.height;
			const modeBottom = mode.y + mode.height;
			return {
				scoringTarget: overlaps(scoring, target),
				scoringFocus: overlaps(scoring, focus),
				targetFocus: overlaps(target, focus),
				belowMode: [scoring, target, focus].every((box) => box.y > modeBottom - 1),
			};
		};

		await expect
			.poll(async () => (await measureRows())?.scoringTarget, {
				message: "計分方式與目標分數應在同一列",
			})
			.toBe(true);
		await expect
			.poll(async () => (await measureRows())?.scoringFocus, {
				message: "計分方式與專注模式按鈕應在同一列",
			})
			.toBe(true);
		await expect
			.poll(async () => (await measureRows())?.targetFocus, {
				message: "目標分數與專注模式按鈕應在同一列",
			})
			.toBe(true);
		await expect
			.poll(async () => (await measureRows())?.belowMode, {
				message: "三者應位於比賽形式下拉的下方",
			})
			.toBe(true);
	});

	test("落地得分制在 390x664 面板內容保留邊界餘量", async ({ page }) => {
		const SAFE_MARGIN_PX = 4;
		await page.setViewportSize({ width: 390, height: 664 });
		await page.goto("/scoreboard");
		await expect(page.getByText(zh.scoreboard.teams.us, { exact: true })).toBeVisible();
		await selectRallyScoring(page);

		// 抽成函式讓 expect.poll 每次重試都重新讀取 DOM
		const measureMargins = () =>
			page.evaluate(() => {
				const panels = Array.from(document.querySelectorAll(".\\@container-size"));
				return panels.map((panel) => {
					const wrapper = panel.firstElementChild as HTMLElement;
					const labelRow = wrapper.firstElementChild as HTMLElement;
					const button = panel.querySelector("button") as HTMLElement;
					const panelBox = panel.getBoundingClientRect();
					return {
						topMargin: labelRow.getBoundingClientRect().top - panelBox.top,
						bottomMargin: panelBox.bottom - button.getBoundingClientRect().bottom,
					};
				});
			});

		const initial = await measureMargins();
		expect(initial, "應找到兩個 TeamPanel 容器").toHaveLength(2);

		for (let i = 0; i < initial.length; i++) {
			await expect
				.poll(async () => (await measureMargins())[i].topMargin, {
					message: "名稱行與面板頂部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
			await expect
				.poll(async () => (await measureMargins())[i].bottomMargin, {
					message: "贏球鈕與面板底部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
		}

		const { scrollHeight, clientHeight } = await page.evaluate(() => ({
			scrollHeight: document.scrollingElement!.scrollHeight,
			clientHeight: document.scrollingElement!.clientHeight,
		}));
		expect(scrollHeight, "不應有垂直捲動").toBeLessThanOrEqual(clientHeight + 1);
	});

	test("減少動態時換發提示只淡入淡出且維持置中", async ({ page }) => {
		const TOLERANCE_PX = 1;
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/scoreboard");
		// 我方先發，接發方贏球必定出現換發提示
		await page.getByRole("button", { name: /對方贏這一球/ }).click();

		// 暫停動畫後指定時間點取樣（起點、停留、終點），結果不受執行快慢影響
		const sample = await page.locator(".animate-rally-feedback").evaluate((element) => {
			const animation = element.getAnimations()[0];
			animation.pause();
			const frames = [0, 800, 1600].map((time) => {
				animation.currentTime = time;
				const box = element.getBoundingClientRect();
				return {
					top: box.top,
					centerX: box.left + box.width / 2,
					opacity: Number(getComputedStyle(element).opacity),
				};
			});
			return { frames, viewportCenter: document.documentElement.clientWidth / 2 };
		});

		const expectedOpacities = [0, 1, 0];
		for (const [index, frame] of sample.frames.entries()) {
			expect(frame.opacity, `第 ${index + 1} 個時間點的不透明度`).toBeCloseTo(expectedOpacities[index]);
			expect(
				Math.abs(frame.top - sample.frames[0].top),
				`第 ${index + 1} 個時間點的上緣位移`,
			).toBeLessThanOrEqual(TOLERANCE_PX);
			expect(
				Math.abs(frame.centerX - sample.viewportCenter),
				`第 ${index + 1} 個時間點與視窗中心的距離`,
			).toBeLessThanOrEqual(TOLERANCE_PX);
		}
	});

	test("直向專注模式可以關閉轉向提示", async ({ page }) => {
		// 比照不支援全螢幕的 iPhone Safari，專注模式只切版面。
		// 支援時會進全螢幕，Firefox 的視窗因此變成橫向，提示橫幅不渲染。
		await page.addInitScript(() => {
			Object.defineProperty(document, "fullscreenEnabled", { get: () => false });
		});

		for (const viewport of [
			{ width: 375, height: 667 },
			{ width: 320, height: 568 },
		]) {
			const tag = `${viewport.width}x${viewport.height}`;
			// 前一輪已關閉提示，清掉紀錄後重新載入才會再顯示
			await page.evaluate(() => window.sessionStorage.clear());
			await page.setViewportSize(viewport);
			await page.goto("/scoreboard");

			const enterButton = page.getByRole("button", { name: zh.scoreboard.focus.enter });
			await enterButton.click();
			const exitButton = page.getByRole("button", { name: zh.scoreboard.focus.exit });
			const dismissButton = page.getByRole("button", { name: zh.scoreboard.orientationHint.dismiss });
			await expect(exitButton).toBeVisible();
			await expect(dismissButton, `${tag} 專注模式仍應顯示提示`).toBeVisible();

			const exitBox = await exitButton.boundingBox();
			const dismissBox = await dismissButton.boundingBox();
			if (!exitBox || !dismissBox) throw new Error(`${tag} 兩顆按鈕都應可見`);
			const overlaps =
				dismissBox.x < exitBox.x + exitBox.width &&
				exitBox.x < dismissBox.x + dismissBox.width &&
				dismissBox.y < exitBox.y + exitBox.height &&
				exitBox.y < dismissBox.y + dismissBox.height;
			expect(overlaps, `${tag} 關閉提示不應與退出鈕重疊`).toBe(false);

			await dismissButton.click();
			await expect(
				page.getByRole("status").filter({ hasText: zh.scoreboard.orientationHint.message }),
			).toBeHidden();
			await expect(exitButton).toBeVisible();

			await exitButton.click();
			await expect(enterButton).toBeVisible();
		}
	});
});
