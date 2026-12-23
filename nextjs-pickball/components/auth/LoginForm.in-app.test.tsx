import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useSession } from "@/hooks/useSession";
import { startGoogleSignIn } from "@/lib/auth/session-client";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LoginForm } from "./LoginForm";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("@/lib/auth/session-client", () => ({
	signInWithEmail: vi.fn(),
	signOut: vi.fn(),
	startGoogleSignIn: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const LINE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Mobile/15E148 Safari Line/15.12.1";
const INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) Mobile/23F84 Instagram 444.0.0.31.65";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/18.6 Mobile/15E148 Safari/604.1";

interface RenderOptions {
	google?: boolean;
	user?: { id: string; email: string; name: string } | null;
}

function renderWith(userAgent: string, { google = true, user = null }: RenderOptions = {}): HTMLElement {
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user,
		signInMethods: { google, emailPassword: !google },
		refresh: vi.fn(async () => {}),
	});
	return render(<LoginForm />).container;
}

function expectGoogleUsable(name: string): void {
	expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(false);
}

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe("LoginForm 在 App 內建瀏覽器", () => {
	it("在 LINE 內提示改用瀏覽器，並提供開啟連結", () => {
		for (const { locale, messages, href } of [
			{ locale: "zh-TW", messages: zhTW.login, href: "/login?openExternalBrowser=1" },
			{ locale: "en", messages: en.login, href: "/en/login?openExternalBrowser=1" },
		] as const) {
			setTestLocale(locale);
			const container = renderWith(LINE);

			for (const text of [messages.inAppLine, messages.openInBrowserFallback, messages.inAppDataNotice]) {
				expect(screen.getByText(text)).not.toBeNull();
			}
			expect(screen.getByRole("link", { name: messages.openInBrowser }).getAttribute("href")).toBe(href);
			expect(screen.queryByText(messages.inAppOther)).toBeNull();
			expectGoogleUsable(messages.googleSignIn);
			// 說明在按鈕之前，且讀到按鈕時也會念出，才能在按下去之前引導
			const notice = screen.getByText(messages.inAppLine);
			const button = screen.getByRole("button", { name: messages.googleSignIn });
			expect(notice.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
			expect(document.getElementById(button.getAttribute("aria-describedby") ?? "")).toBe(notice);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("在其他 App 內只顯示說明，不提供開啟連結", () => {
		renderWith(INSTAGRAM);

		expect(screen.getByText(zhTW.login.inAppOther)).not.toBeNull();
		expect(screen.getByText(zhTW.login.inAppDataNotice)).not.toBeNull();
		expect(screen.queryByRole("link", { name: zhTW.login.openInBrowser })).toBeNull();
		expect(screen.queryByText(zhTW.login.inAppLine)).toBeNull();
		expectGoogleUsable(zhTW.login.googleSignIn);
	});

	it("由上一頁快取返回時，Google 按鈕恢復可用", async () => {
		vi.mocked(startGoogleSignIn).mockResolvedValue({ ok: true });
		renderWith(LINE);
		const button = screen.getByRole<HTMLButtonElement>("button", { name: zhTW.login.googleSignIn });
		await act(async () => {
			fireEvent.click(button);
		});
		expect(button.disabled).toBe(true);

		fireEvent(window, Object.assign(new Event("pageshow"), { persisted: true }));

		expect(button.disabled).toBe(false);
	});

	it("一般瀏覽器、沒有 Google 登入或已登入時不提示", () => {
		const cases: [string, RenderOptions][] = [
			[SAFARI, {}],
			[LINE, { google: false }],
			[LINE, { user: { id: "u1", email: "a@example.com", name: "A" } }],
		];
		for (const [userAgent, options] of cases) {
			const { textContent } = renderWith(userAgent, options);
			expect(textContent).not.toBe("");
			expect(textContent).not.toMatch(/LINE|App/);
			expect(screen.queryByRole("link", { name: "用瀏覽器開啟" })).toBeNull();
			cleanup();
		}
	});
});
