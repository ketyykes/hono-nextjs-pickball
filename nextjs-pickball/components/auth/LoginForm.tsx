"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, getPathname, useRouter } from "@/i18n/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useSession";
import { loginHref, loginReturnPath } from "@/lib/auth/login-return";
import {
	signInWithEmail,
	signOut,
	startGoogleSignIn,
	type SignInMethods,
} from "@/lib/auth/session-client";
import { detectInAppBrowser } from "@/lib/in-app-browser";
import { InAppBrowserNotice } from "./InAppBrowserNotice";

// 快照不含 signInMethods 代表 Google 登入上線前的後端，當時只有測試帳號登入。
const LEGACY_SIGN_IN_METHODS: SignInMethods = {
	google: false,
	emailPassword: true,
};

export function LoginForm() {
	const t = useTranslations("login");
	const tAccount = useTranslations("account");
	const session = useSession();
	const router = useRouter();
	const locale = useLocale();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [pending, setPending] = useState(false);
	const [googlePending, setGooglePending] = useState(false);
	const inAppNoticeId = useId();

	// 導向 Google 後按鈕維持停用；從 Google 按上一頁由快取還原時，要讓使用者能再試一次
	useEffect(() => {
		function handlePageShow({ persisted }: PageTransitionEvent) {
			if (persisted) setGooglePending(false);
		}
		window.addEventListener("pageshow", handlePageShow);
		return () => window.removeEventListener("pageshow", handlePageShow);
	}, []);

	// 載入中不渲染任何內容，避免閃現表單或未開放訊息。
	if (session.status === "loading") {
		return null;
	}

	if (!session.authEnabled) {
		return <p>{t("unavailable")}</p>;
	}

	if (session.user !== null) {
		// navbar 與本頁皆可登出；停留原頁，refresh 後自然回到表單。
		async function handleSignOut() {
			await signOut();
			await session.refresh();
		}

		return (
			<div className="flex flex-col items-start gap-4">
				<p>
					{tAccount("signedInAs", { name: session.user.name })}{" "}
					<Link href="/" className="underline">
						{t("backHome")}
					</Link>
				</p>
				<Button type="button" variant="outline" onClick={handleSignOut}>
					{tAccount("signOut")}
				</Button>
			</div>
		);
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setErrorMessage(null);
		const result = await signInWithEmail(email, password);
		if (result.ok) {
			await session.refresh();
			// replace 而非 push：返回鍵不該回到登入表單。
			router.replace(loginReturnPath(window.location.search));
			return;
		}
		if (result.reason === "invalid-credentials") {
			setErrorMessage(t("invalidCredentials"));
			setPassword("");
		} else if (result.reason === "unavailable") {
			setErrorMessage(t("unavailable"));
		} else {
			setErrorMessage(t("failed"));
		}
		setPending(false);
	}

	async function handleGoogleSignIn() {
		setGooglePending(true);
		setErrorMessage(null);
		// 導回網址由這裡依目前語系算好，session-client 不讀語系
		const returnPath = loginReturnPath(window.location.search);
		const result = await startGoogleSignIn(undefined, {
			callbackURL: getPathname({ href: returnPath, locale }),
			// 失敗後再試一次也要回到原頁
			errorCallbackURL: getPathname({ href: loginHref(returnPath), locale }),
		});
		// ok 時頁面即將導向 Google，按鈕維持 disabled，避免重複送出。
		if (!result.ok) {
			setErrorMessage(t("googleFailed"));
			setGooglePending(false);
		}
	}

	const methods = session.signInMethods ?? LEGACY_SIGN_IN_METHODS;
	const showGoogle = methods.google;
	const showEmailPassword = methods.emailPassword;

	if (!showGoogle && !showEmailPassword) {
		return <p>{t("unavailable")}</p>;
	}

	const errorAlert = errorMessage !== null && (
		<p role="alert" className="text-sm text-destructive">
			{errorMessage}
		</p>
	);

	// 載入中不會走到這裡，所以只在瀏覽器執行，沒有 hydration 不一致的問題
	const inAppBrowser = detectInAppBrowser(navigator.userAgent);
	const googleButton = (
		<>
			{inAppBrowser !== null && <InAppBrowserNotice browser={inAppBrowser} descriptionId={inAppNoticeId} />}
			<Button
				type="button"
				variant="outline"
				disabled={googlePending}
				aria-describedby={inAppBrowser === null ? undefined : inAppNoticeId}
				onClick={handleGoogleSignIn}
			>
				{t("googleSignIn")}
			</Button>
		</>
	);

	if (!showEmailPassword) {
		return (
			<div className="flex flex-col gap-4">
				{googleButton}
				{errorAlert}
			</div>
		);
	}

	const emailForm = (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<div className="flex flex-col gap-2">
				<Label htmlFor="login-email">{t("email")}</Label>
				<Input
					id="login-email"
					name="email"
					type="email"
					autoComplete="email"
					required
					value={email}
					onChange={(event) => setEmail(event.target.value)}
				/>
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="login-password">{t("password")}</Label>
				<Input
					id="login-password"
					name="password"
					type="password"
					autoComplete="current-password"
					required
					value={password}
					onChange={(event) => setPassword(event.target.value)}
				/>
			</div>
			{errorAlert}
			<Button type="submit" disabled={pending}>
				{tAccount("signIn")}
			</Button>
		</form>
	);

	if (!showGoogle) {
		return emailForm;
	}

	return (
		<div className="flex flex-col gap-4">
			{googleButton}
			{emailForm}
		</div>
	);
}
