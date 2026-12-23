import { expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

/** 等 React 接管元素：React 處理到元素時會在上面掛自己的屬性。 */
export async function waitForHydration(element: Locator): Promise<void> {
	await expect(element).toHaveCount(1);
	await expect
		.poll(() => element.evaluate((node) => Object.keys(node).some((key) => key.startsWith("__reactProps"))))
		.toBe(true);
}
