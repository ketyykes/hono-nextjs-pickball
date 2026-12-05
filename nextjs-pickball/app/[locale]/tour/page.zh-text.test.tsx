import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";

import { setTestLocale } from "@/tests/i18n-mock";
import TourPage from "./page";

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	usePathname: () => "/tour",
}));

describe("互動體驗頁（中文語系逐字守門）", () => {
	it("中文互動體驗頁的文字與無障礙名稱與變更前逐字相同", async () => {
		setTestLocale("zh-TW");
		const { container } = render(await TourPage({ params: Promise.resolve({ locale: "zh-TW" }) }));

		const text = container.textContent;
		const ariaLabels = Array.from(container.querySelectorAll("[aria-label]")).map((element) =>
			element.getAttribute("aria-label"),
		);
		// textContent 看不出強調標籤是否移位或被換成別的標籤，
		// 所以逐一記錄這些元素的標籤名與各自包住的文字
		const emphasis = Array.from(container.querySelectorAll("strong, h1 span, h2 span, p span")).map(
			(element) => `${element.tagName.toLowerCase()}:${element.textContent}`,
		);
		// 整頁 text 一旦不同，快照差異只會是一大段字串；分段記錄能直接看出是哪一塊不同
		const blocks = Array.from(container.children)
			.flatMap((element) => (element.tagName === "MAIN" ? Array.from(element.children) : [element]))
			.map((element) => element.textContent);
		// 分段必須完整涵蓋整頁文字，否則 blocks 會漏掉變動
		expect(blocks.join("")).toBe(text);

		expect({ text, ariaLabels, emphasis, blocks }).toMatchSnapshot();
	});
});
