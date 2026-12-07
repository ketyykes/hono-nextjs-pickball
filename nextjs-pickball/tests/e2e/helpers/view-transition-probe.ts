import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// 換頁過場（View Transition）的量測探針，兩個 route-view-transition spec 共用。
// 做法：在頁面載入前包裝 Document.prototype.startViewTransition，每次呼叫記一筆紀錄，
// 內容含 React 傳入的 transition types，以及過場就緒後 ::view-transition-* 動畫的位移與時長。
// 只用 startViewTransition 包裝加 getAnimations()，不依賴 CDP，五個瀏覽器 project 都能用。
// 不使用 waitForTimeout：等待一律靠網址、可見性、屬性狀態或 expect.poll。

// dev server 下，導覽的 transition types 偶爾會被 Next 內部另一次 commit 領走，
// 導致該次導覽沒有啟動過場（正式站的 production 模式不會）。
// 因此「沒有啟動」允許重試，「方向錯誤」不重試，一律立即失敗。
export const MAX_ATTEMPTS = 3;

export type TransitionDirection = "nav-forward" | "nav-back";

// globals.css 的 ::view-transition-new／old 在各方向的 --slide-offset
const SLIDE_OFFSETS: Record<TransitionDirection, { entering: string; leaving: string }> = {
	"nav-forward": { entering: "60px", leaving: "-60px" },
	"nav-back": { entering: "-60px", leaving: "60px" },
};

const SETTLE_TIMEOUT_MS = 5_000;
const HYDRATION_TIMEOUT_MS = 15_000;
const TOUR_STAGE_COUNT = 6;

interface SlideRecord {
	pseudoElement: string;
	offset: string;
}

interface TimingRecord {
	duration: number;
	delay: number;
}

interface TransitionRecord {
	types: string[];
	slides: SlideRecord[];
	timings: TimingRecord[];
	settled: boolean;
	error: string | null;
}

interface ProbeState {
	supported: boolean;
	records: TransitionRecord[];
}

// 「這次導覽沒有啟動預期的過場」：可重試，與「方向錯誤」的一般錯誤區分
class MissedTransitionError extends Error {}

// 必須在 page.goto 之前呼叫；之後每次整頁載入都會重新安裝
export async function installViewTransitionProbe(page: Page): Promise<void> {
	await page.addInitScript(() => {
		interface ViewTransitionLike {
			ready: Promise<unknown>;
		}
		type StartViewTransition = (this: Document, arg?: unknown) => ViewTransitionLike;
		interface RecordLike {
			types: string[];
			slides: { pseudoElement: string; offset: string }[];
			timings: { duration: number; delay: number }[];
			settled: boolean;
			error: string | null;
		}

		const probe: { supported: boolean; records: RecordLike[] } = { supported: false, records: [] };
		(window as unknown as { __vtProbe: typeof probe }).__vtProbe = probe;

		const proto = Document.prototype as unknown as { startViewTransition?: StartViewTransition };
		const original = proto.startViewTransition;
		if (typeof original !== "function") return;
		probe.supported = true;

		proto.startViewTransition = function (this: Document, arg?: unknown): ViewTransitionLike {
			const rawTypes = (arg as { types?: Iterable<string> } | null | undefined)?.types;
			const record: RecordLike = {
				types: rawTypes ? Array.from(rawTypes) : [],
				slides: [],
				timings: [],
				settled: false,
				error: null,
			};
			probe.records.push(record);

			let transition: ViewTransitionLike;
			try {
				transition = original.call(this, arg);
			} catch (error) {
				// 原生呼叫同步丟例外時不會有 ready；標記完成，避免測試白等到逾時
				record.error = String(error);
				record.settled = true;
				throw error;
			}
			transition.ready.then(
				() => {
					for (const animation of document.getAnimations()) {
						const effect = animation.effect as KeyframeEffect | null;
						const pseudoElement = effect?.pseudoElement;
						if (!effect || !pseudoElement || !pseudoElement.startsWith("::view-transition")) continue;
						record.timings.push({
							duration: Number(effect.getComputedTiming().duration),
							delay: Number(effect.getTiming().delay),
						});
						if ((animation as CSSAnimation).animationName === "vt-slide") {
							const offset = getComputedStyle(document.documentElement, pseudoElement)
								.getPropertyValue("--slide-offset")
								.trim();
							record.slides.push({ pseudoElement, offset });
						}
					}
					record.settled = true;
				},
				(error: unknown) => {
					record.error = String(error);
					record.settled = true;
				},
			);
			return transition;
		};
	});
}

// 探針沒安裝（頁面上沒有 __vtProbe）是測試寫錯，直接丟錯；與「瀏覽器不支援」（supported 為 false）區分
async function readProbe(page: Page): Promise<ProbeState> {
	const probe = await page.evaluate(() => {
		const state = (window as unknown as { __vtProbe?: ProbeState }).__vtProbe;
		return state ? { supported: state.supported, records: state.records } : null;
	});
	if (!probe) throw new Error("頁面上沒有 __vtProbe：請在 page.goto 之前呼叫 installViewTransitionProbe");
	return probe;
}

export async function clearRecords(page: Page): Promise<void> {
	await page.evaluate(() => {
		const probe = (window as unknown as { __vtProbe?: ProbeState }).__vtProbe;
		if (probe) probe.records.length = 0;
	});
}

// 已啟動的過場都要等到就緒（或被跳過）才讀動畫；沒有任何紀錄時直接成立
async function waitForRecordsSettled(page: Page): Promise<void> {
	await expect
		.poll(async () => (await readProbe(page)).records.every((record) => record.settled), {
			message: "view transition 應在時限內就緒",
			timeout: SETTLE_TIMEOUT_MS,
		})
		.toBe(true);
}

// 每次嘗試的起點：整頁載入、等 App Router hydration、確認瀏覽器支援，並清空紀錄。
// hydration 前點擊會變成整頁導覽，那種情況根本不會有過場。
export async function beginAttempt(page: Page, startUrl: string): Promise<void> {
	await page.goto(startUrl);
	// App Router hydration 後會在 history.state 寫入內部旗標 __NA
	await page.waitForFunction(
		() => (window.history.state as { __NA?: boolean } | null)?.__NA === true,
		undefined,
		{ timeout: HYDRATION_TIMEOUT_MS },
	);
	const { supported } = await readProbe(page);
	test.skip(!supported, "此瀏覽器不支援 View Transition API");
	await clearRecords(page);
}

// 進度條的 aria-valuenow 由 IntersectionObserver 在 hydration 後更新，
// 捲到最後一個 stage 並等到它等於 stage 數，代表 /tour 的按鈕已可操作
export async function waitForTourHydrated(page: Page): Promise<void> {
	await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
	await expect(page.locator('[role="progressbar"]')).toHaveAttribute(
		"aria-valuenow",
		String(TOUR_STAGE_COUNT),
		{ timeout: HYDRATION_TIMEOUT_MS },
	);
}

// 從首頁經 CTA 進入 /tour，等到 /tour 可操作且前一個過場結束後清空紀錄。
// 這一步只是前置動作，不判定它自己的過場。
export async function enterTourViaCta(page: Page, ctaName: string, tourUrl: RegExp): Promise<void> {
	await page.getByRole("link", { name: ctaName }).click();
	await expect(page).toHaveURL(tourUrl);
	await waitForTourHydrated(page);
	await waitForRecordsSettled(page);
	await clearRecords(page);
}

interface ExpectTransitionOptions {
	// reduced motion：不比對位移，改驗所有 ::view-transition-* 動畫的時長與延遲皆為 0
	zeroDuration?: boolean;
}

function describeRecords(records: TransitionRecord[]): string {
	return records.length === 0 ? "（無紀錄）" : JSON.stringify(records);
}

// 呼叫前，目的頁內容須已可見：React 在提交 DOM 之前就呼叫 startViewTransition，
// 內容可見時仍沒有紀錄就是這次導覽沒有啟動過場
export async function expectTransition(
	page: Page,
	direction: TransitionDirection,
	options: ExpectTransitionOptions = {},
): Promise<void> {
	const opposite: TransitionDirection = direction === "nav-forward" ? "nav-back" : "nav-forward";

	if ((await readProbe(page)).records.length === 0) {
		throw new MissedTransitionError(`沒有任何 view transition 紀錄（預期 ${direction}）`);
	}
	await waitForRecordsSettled(page);
	const { records } = await readProbe(page);

	const reversed = records.find(
		(record) => record.types.includes(opposite) && !record.types.includes(direction),
	);
	if (reversed) {
		throw new Error(`過場方向錯誤：預期 ${direction}，實際 ${describeRecords(records)}`);
	}

	const matched = records.find((record) => record.types.includes(direction));
	if (!matched) {
		throw new MissedTransitionError(`沒有 types 含 ${direction} 的紀錄：${describeRecords(records)}`);
	}
	if (matched.error !== null) {
		throw new MissedTransitionError(`過場被跳過（ready 被拒絕）：${describeRecords(records)}`);
	}

	if (options.zeroDuration) {
		expect(matched.timings.length, "reduced motion 下仍應有 ::view-transition-* 動畫可量測").toBeGreaterThan(0);
		for (const timing of matched.timings) {
			expect(timing.duration, "動畫時長應為 0").toBe(0);
			expect(timing.delay, "動畫延遲應為 0").toBe(0);
		}
		return;
	}

	if (matched.slides.length === 0) {
		throw new MissedTransitionError(`沒有量到 vt-slide 動畫：${describeRecords(records)}`);
	}
	const expected = SLIDE_OFFSETS[direction];
	let compared = 0;
	for (const slide of matched.slides) {
		if (slide.pseudoElement.startsWith("::view-transition-new(")) {
			expect(slide.offset, `${slide.pseudoElement} 的 --slide-offset（${direction}）`).toBe(expected.entering);
			compared += 1;
		}
		if (slide.pseudoElement.startsWith("::view-transition-old(")) {
			expect(slide.offset, `${slide.pseudoElement} 的 --slide-offset（${direction}）`).toBe(expected.leaving);
			compared += 1;
		}
	}
	// vt-slide 動畫存在但沒有任何 new／old 偽元素可比對，代表量測前提不成立，不能零比對就通過
	if (compared === 0) {
		throw new Error(`vt-slide 動畫沒有可比對的 ::view-transition-new／old：${describeRecords(records)}`);
	}
}

// 最多嘗試 MAX_ATTEMPTS 次：只有「沒有啟動預期過場」會重試，其他錯誤（含方向錯誤）立即失敗。
// 實際嘗試次數以 vt-attempts annotation 記下，讓 dev server 的漏播看得見。
export async function runWithRetries(attempt: () => Promise<void>): Promise<void> {
	const misses: string[] = [];
	let attempts = 0;
	try {
		for (let index = 1; index <= MAX_ATTEMPTS; index += 1) {
			attempts = index;
			try {
				await attempt();
				return;
			} catch (error) {
				if (!(error instanceof MissedTransitionError)) throw error;
				misses.push(`第 ${index} 次：${error.message}`);
			}
		}
		throw new Error(`${MAX_ATTEMPTS} 次嘗試皆未量到預期的過場：\n${misses.join("\n")}`);
	} finally {
		test.info().annotations.push({ type: "vt-attempts", description: String(attempts) });
	}
}

// 瀏覽器上一頁這類「不該有過場」的情境用：回傳目前累計的紀錄筆數
export async function countRecords(page: Page): Promise<number> {
	return (await readProbe(page)).records.length;
}
