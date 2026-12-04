import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(),
}));

vi.mock("@/lib/auth/session-client", () => ({
	signInWithEmail: vi.fn(),
	signOut: vi.fn(),
	startGoogleSignIn: vi.fn(),
}));

vi.mock("next/navigation", () => ({
	useRouter: () => ({ replace: vi.fn() }),
}));

import { useSession } from "@/hooks/useSession";
import { startGoogleSignIn } from "@/lib/auth/session-client";
import { LoginForm } from "./LoginForm";

const mockUseSession = vi.mocked(useSession);
const mockStartGoogleSignIn = vi.mocked(startGoogleSignIn);

async function clickGoogleButton() {
	mockUseSession.mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: null,
		signInMethods: { google: true, emailPassword: false },
		refresh: vi.fn(async () => {}),
	});
	mockStartGoogleSignIn.mockResolvedValue({ ok: true });
	render(<LoginForm />);
	await userEvent.setup().click(screen.getByRole("button", { name: "使用 Google 登入" }));
}

describe("LoginForm 的 Google 登入導回網址", () => {
	beforeEach(() => {
		mockStartGoogleSignIn.mockClear();
	});

	it("中文語系下 Google 登入的導回網址為 / 與 /login", async () => {
		await clickGoogleButton();

		expect(mockStartGoogleSignIn).toHaveBeenCalledTimes(1);
		expect(mockStartGoogleSignIn.mock.calls[0][1]).toEqual({
			callbackURL: "/",
			errorCallbackURL: "/login",
		});
	});

	it("英文語系下 Google 登入的導回網址帶 /en 前綴", async () => {
		setTestLocale("en");
		await clickGoogleButton();

		expect(mockStartGoogleSignIn).toHaveBeenCalledTimes(1);
		expect(mockStartGoogleSignIn.mock.calls[0][1]).toEqual({
			callbackURL: "/en",
			errorCallbackURL: "/en/login",
		});
	});
});
