import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setTestLocale } from "@/tests/i18n-mock";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("@/lib/auth/session-client", () => ({
	signInWithEmail: vi.fn(),
	signOut: vi.fn(),
	startGoogleSignIn: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

import { useSession } from "@/hooks/useSession";
import { signInWithEmail, startGoogleSignIn } from "@/lib/auth/session-client";
import { LoginForm } from "./LoginForm";

describe("LoginForm 登入後回到來源頁", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		window.history.replaceState(null, "", "/login?from=/matchmaker/players");
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: null,
			signInMethods: { google: true, emailPassword: true },
			refresh: vi.fn(async () => {}),
		});
	});
	afterEach(() => window.history.replaceState(null, "", "/"));

	it("帳密登入後回到來源頁", async () => {
		vi.mocked(signInWithEmail).mockResolvedValue({ ok: true });
		render(<LoginForm />);
		const user = userEvent.setup();
		await user.type(screen.getByLabelText("電子郵件"), "a@example.com");
		await user.type(screen.getByLabelText("密碼"), "pw");
		await user.click(screen.getByRole("button", { name: "登入" }));
		await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
		expect(replace).toHaveBeenCalledWith("/matchmaker/players");
	});

	it("Google 登入的導回網址依語系帶上來源頁", async () => {
		vi.mocked(startGoogleSignIn).mockResolvedValue({ ok: true });
		for (const [locale, prefix] of [["zh-TW", ""], ["en", "/en"]] as const) {
			setTestLocale(locale);
			render(<LoginForm />);
			await userEvent.setup().click(screen.getByRole("button", { name: /Google/ }));
			expect(vi.mocked(startGoogleSignIn).mock.lastCall?.[1], locale).toEqual({
				callbackURL: `${prefix}/matchmaker/players`,
				errorCallbackURL: `${prefix}/login?from=/matchmaker/players`,
			});
			cleanup();
		}
	});
});
