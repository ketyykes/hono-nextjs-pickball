import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";

import { setTestLocale } from "@/tests/i18n-mock";
import HomePage from "./page";

describe("首頁（中文語系逐字守門）", () => {
	it("中文首頁的文字與無障礙名稱與變更前逐字相同", async () => {
		setTestLocale("zh-TW");
		const { container } = render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }));

		const text = container.textContent;
		const ariaLabels = Array.from(container.querySelectorAll("[aria-label]")).map((element) =>
			element.getAttribute("aria-label"),
		);
		// textContent 看不出強調標籤是否移位，所以另外逐一記錄這些元素各自包住的文字
		const emphasis = Array.from(container.querySelectorAll("strong, h1 span, h2 span, p span")).map(
			(element) => element.textContent,
		);

		expect({ text, ariaLabels, emphasis }).toMatchSnapshot();
	});
});
