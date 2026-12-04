import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(),
}));

vi.mock("@/lib/auth/session-client", () => ({
	signOut: vi.fn(),
}));

vi.mock("next/link", () => ({
	default: ({
		href,
		transitionTypes,
		children,
		...rest
	}: {
		href: string;
		transitionTypes?: string[];
		children: React.ReactNode;
	}) => (
		<a href={href} data-transition-types={transitionTypes?.join(",")} {...rest}>
			{children}
		</a>
	),
}));

import { useSession } from "@/hooks/useSession";
import { AccountEntry } from "./AccountEntry";

const mockUseSession = vi.mocked(useSession);

describe("AccountEntry 語系", () => {
	afterEach(() => {
		vi.resetAllMocks();
	});

	it("英文語系的登入連結與登出按鈕可及名稱為英文且 title 含使用者名稱", () => {
		setTestLocale("en");

		mockUseSession.mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: null,
			refresh: vi.fn(async () => {}),
		});
		const loggedOut = render(<AccountEntry solid={true} />);
		// 替身的 Link 在 en 下不補 /en 前綴
		expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(
			"/login",
		);
		loggedOut.unmount();

		mockUseSession.mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "u1", email: "t@example.com", name: "Tester" },
			refresh: vi.fn(async () => {}),
		});
		render(<AccountEntry solid={true} />);
		const button = screen.getByRole("button", { name: "Sign out" });
		expect(button.getAttribute("title")).toBe("Signed in as Tester");
	});
});
