import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * 由畫面上的報分與這一球的輸贏算出下一球的報分。題目為隨機產生，E2E 只能從畫面推算正解；
 * 前五題計分題不會問發球側，所以只處理報分題。
 */
function nextCall(currentCall: string, servingSideWon: boolean): string {
	const [serving, receiving, server] = currentCall.split("-").map(Number);
	const serverSuffix = server === undefined ? "" : `-${server}`;
	if (servingSideWon) return `${serving + 1}-${receiving}${serverSuffix}`;
	if (server === undefined) return `${receiving}-${serving}`;
	return server === 1 ? `${serving}-${receiving}-2` : `${receiving}-${serving}-1`;
}

/** 作答目前這一題；isCorrect 為 false 時選一個錯的選項。結束時已看得到作答結果。 */
export async function answerCurrentQuestion(page: Page, isCorrect: boolean, rallyWonText: string): Promise<void> {
	const heading = page.getByRole("heading", { level: 2 });
	await expect(heading).toHaveText(/\d+-\d+/);
	const text = (await heading.textContent()) ?? "";
	const currentCall = /\d+-\d+(?:-\d)?/.exec(text)?.[0] ?? "";
	const answer = nextCall(currentCall, text.includes(rallyWonText));

	const options = scoreOptions(page);
	await expect(options).toHaveCount(3);
	// 選項前的編號（1～3）只給看得到的人看，先移除，否則會與報分連成一個數字
	const labels = await options.evaluateAll((buttons) =>
		buttons.map((button) => {
			const clone = button.cloneNode(true) as HTMLElement;
			clone.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());
			return (clone.textContent ?? "").trim();
		}),
	);
	expect(labels, `題目「${text}」的選項應包含 ${answer}`).toContain(answer);
	const index = isCorrect ? labels.indexOf(answer) : labels.findIndex((label) => label !== answer);
	await options.nth(index).click();
	await expect(page.getByRole("status").filter({ hasText: /\S/ })).toBeVisible();
}

/** 目前這題的三個選項按鈕。 */
export function scoreOptions(page: Page) {
	return page.locator("main").getByRole("button", { name: /\d+-\d+/ });
}
