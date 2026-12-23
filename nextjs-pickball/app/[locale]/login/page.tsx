import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pickMessages } from "@/i18n/pick-messages";
import { pageMetadata } from "@/i18n/page-metadata";

// 登入頁：依後端回報顯示 Google 登入與本機開發用的測試帳號登入，不進搜尋索引，也不列入 NAV_LINKS。
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "login", { robots: { index: false, follow: false } });
}

// pt-14 對齊全站固定 navbar 高度（--site-nav-h），沿用 matchmaker layout 的做法。
interface LoginPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function LoginPage({ params }: LoginPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const messages = await getMessages();
	const t = await getTranslations("account");
	return (
		<main className="min-h-screen bg-background pt-14">
			<h1 className="sr-only">{t("signIn")}</h1>
			<div className="mx-auto flex max-w-sm flex-col gap-4 p-6">
				<NextIntlClientProvider
					messages={pickMessages(messages, CLIENT_NAMESPACES.login)}
				>
					<LoginForm />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
