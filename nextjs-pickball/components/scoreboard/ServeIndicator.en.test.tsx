import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ServeIndicator } from "./ServeIndicator";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

describe("ServeIndicator 英文語系", () => {
	it("英文語系的發球指示顯示發球員編號與英文場邊", () => {
		setTestLocale("en");

		// 3 分為奇數、發球在左場；4 分為偶數、發球在右場。兩種場邊都要實際渲染，才驗得到 select 的分支
		const leftWithServer = render(
			<ServeIndicator servingTeamScore={3} serverNumber={2} showServerNumber />,
		);
		expect(leftWithServer.container.textContent).toBe("Server #2 · Left court");
		leftWithServer.unmount();

		const rightWithServer = render(
			<ServeIndicator servingTeamScore={4} serverNumber={1} showServerNumber />,
		);
		expect(rightWithServer.container.textContent).toBe("Server #1 · Right court");
		rightWithServer.unmount();

		const rightOnly = render(
			<ServeIndicator servingTeamScore={4} serverNumber={2} showServerNumber={false} />,
		);
		expect(rightOnly.container.textContent).toBe("Right court");
		expect(rightOnly.container.textContent).not.toMatch(CJK_PATTERN);
		rightOnly.unmount();

		const leftOnly = render(
			<ServeIndicator servingTeamScore={3} serverNumber={2} showServerNumber={false} />,
		);
		expect(leftOnly.container.textContent).toBe("Left court");
	});

	it("中文語系的發球指示與變更前逐字相同", () => {
		const withServer = render(
			<ServeIndicator servingTeamScore={3} serverNumber={2} showServerNumber />,
		);
		expect(withServer.container.textContent).toBe("Server #2 · 左場");
		withServer.unmount();

		const sideOnly = render(
			<ServeIndicator servingTeamScore={4} serverNumber={2} showServerNumber={false} />,
		);
		expect(sideOnly.container.textContent).toBe("右場");
		sideOnly.unmount();

		// 另外兩個場邊分支也鎖住，避免只守到其中一邊
		const rightWithServer = render(
			<ServeIndicator servingTeamScore={4} serverNumber={1} showServerNumber />,
		);
		expect(rightWithServer.container.textContent).toBe("Server #1 · 右場");
		rightWithServer.unmount();

		const leftOnly = render(
			<ServeIndicator servingTeamScore={3} serverNumber={2} showServerNumber={false} />,
		);
		expect(leftOnly.container.textContent).toBe("左場");
	});
});
