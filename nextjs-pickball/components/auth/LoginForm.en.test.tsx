import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CJK_PATTERN } from "@/tests/cjk";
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
import { signInWithEmail, startGoogleSignIn } from "@/lib/auth/session-client";
import { LoginForm } from "./LoginForm";

const mockUseSession = vi.mocked(useSession);
const mockSignIn = vi.mocked(signInWithEmail);
const mockStartGoogleSignIn = vi.mocked(startGoogleSignIn);

function mockLoggedOut(signInMethods = { google: true, emailPassword: true }) {
	mockUseSession.mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: null,
		signInMethods,
		refresh: vi.fn(async () => {}),
	});
}

async function submitForm() {
	const user = userEvent.setup();
	await user.type(screen.getByLabelText("Email"), "a@example.com");
	await user.type(screen.getByLabelText("Password"), "pw");
	await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm 英文語系", () => {
	beforeEach(() => {
		setTestLocale("en");
	});

	afterEach(() => {
		vi.resetAllMocks();
	});

	it("英文語系的登入表單欄位與按鈕為英文", () => {
		mockLoggedOut();
		const { container } = render(<LoginForm />);
		expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
		expect(screen.getByLabelText("Email")).toBeTruthy();
		expect(screen.getByLabelText("Password")).toBeTruthy();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("英文語系的錯誤訊息為英文", async () => {
		mockLoggedOut();
		render(<LoginForm />);

		mockSignIn.mockResolvedValueOnce({ ok: false, reason: "invalid-credentials" });
		await submitForm();
		expect((await screen.findByRole("alert")).textContent).toBe(
			"Incorrect email or password",
		);

		mockSignIn.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
		const user = userEvent.setup();
		await user.type(screen.getByLabelText("Password"), "pw");
		await user.click(screen.getByRole("button", { name: "Sign in" }));
		await screen.findByText("Sign-in is not available in this environment");
		expect(screen.getByRole("alert").textContent).toBe(
			"Sign-in is not available in this environment",
		);

		mockSignIn.mockResolvedValueOnce({ ok: false, reason: "failed" });
		await user.type(screen.getByLabelText("Password"), "pw");
		await user.click(screen.getByRole("button", { name: "Sign in" }));
		await screen.findByText("Sign-in failed. Please try again later.");
		expect(screen.getByRole("alert").textContent).toBe(
			"Sign-in failed. Please try again later.",
		);

		mockStartGoogleSignIn.mockResolvedValueOnce({ ok: false });
		await user.click(screen.getByRole("button", { name: "Sign in with Google" }));
		await screen.findByText("Google sign-in failed. Please try again later.");
		expect(screen.getByRole("alert").textContent).toBe(
			"Google sign-in failed. Please try again later.",
		);
	});

	it("英文語系的未開放與已登入狀態為英文", () => {
		mockUseSession.mockReturnValue({
			status: "ready",
			authEnabled: false,
			user: null,
			refresh: vi.fn(),
		});
		const disabled = render(<LoginForm />);
		expect(
			screen.getByText("Sign-in is not available in this environment"),
		).toBeTruthy();
		expect(disabled.container.textContent).not.toMatch(CJK_PATTERN);
		disabled.unmount();

		mockUseSession.mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "u1", email: "t@example.com", name: "Tester" },
			refresh: vi.fn(),
		});
		const signedIn = render(<LoginForm />);
		expect(screen.getByText("Signed in as Tester")).toBeTruthy();
		expect(screen.getByRole("link", { name: "Back to home" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
		expect(signedIn.container.textContent).not.toMatch(CJK_PATTERN);
	});
});
