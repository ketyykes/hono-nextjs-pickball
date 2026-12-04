import { createElement } from "react";
import type { ComponentType, ReactNode } from "react";
import { routing } from "@/i18n/routing";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";

// 注意：此檔不得匯入 "next-intl"。它被全域 vi.mock 的 factory 載入，
// 匯入會造成循環等待而讓 vitest 無輸出卡住；所需函式一律由 factory 以參數傳入。

type TestLocale = "zh-TW" | "en";

const DEFAULT_TEST_LOCALE: TestLocale = "zh-TW";

const messagesByLocale: Record<TestLocale, Record<string, unknown>> = {
	"zh-TW": zhMessages,
	en: enMessages,
};

let currentLocale: TestLocale = DEFAULT_TEST_LOCALE;

export function setTestLocale(locale: TestLocale): void {
	currentLocale = locale;
}

export function getTestLocale(): TestLocale {
	return currentLocale;
}

export function resetTestLocale(): void {
	currentLocale = DEFAULT_TEST_LOCALE;
}

/** next-intl 主入口中本替身會用到的函式 */
export interface ActualNextIntl {
	createTranslator: (options: {
		locale: string;
		messages: Record<string, unknown>;
		namespace?: string;
		onError?: (error: Error) => void;
	}) => unknown;
	createFormatter: (options: { locale: string }) => unknown;
}

/**
 * 缺少 key（MISSING_MESSAGE）或缺少 ICU 參數（FORMATTING_ERROR）時直接丟錯。
 * 預設行為只印 console 並回傳 key 路徑，測試會綠燈但畫面其實是 key 路徑。
 */
function throwTranslationError(error: Error): never {
	throw error;
}

export function createNextIntlMock(actual: ActualNextIntl) {
	return {
		...actual,
		useTranslations: (namespace?: string) =>
			actual.createTranslator({
				locale: currentLocale,
				messages: messagesByLocale[currentLocale],
				namespace,
				onError: throwTranslationError,
			}),
		useLocale: () => currentLocale,
		useFormatter: () => actual.createFormatter({ locale: currentLocale }),
		useMessages: () => messagesByLocale[currentLocale],
		NextIntlClientProvider: ({ children }: { children?: ReactNode }) => children,
	};
}

/** next-intl/server 的 getTranslations 參數：namespace 字串或 { locale, namespace } */
type GetTranslationsArg = string | { locale?: string; namespace?: string };

/**
 * next-intl/server 的替身。createTranslator 由 setup 的 factory 傳入
 * （此檔不得匯入 "next-intl"），其餘匯出沿用原模組。
 */
export function createNextIntlServerMock(
	actualServer: Record<string, unknown>,
	createTranslator: ActualNextIntl["createTranslator"],
) {
	return {
		...actualServer,
		getTranslations: async (arg?: GetTranslationsArg) => {
			const options = typeof arg === "string" ? { namespace: arg } : (arg ?? {});
			const locale = (options.locale ?? currentLocale) as TestLocale;
			return createTranslator({
				locale,
				messages: messagesByLocale[locale],
				namespace: options.namespace,
				onError: throwTranslationError,
			});
		},
		getLocale: async () => currentLocale,
		getMessages: async (options?: { locale?: string }) =>
			messagesByLocale[(options?.locale ?? currentLocale) as TestLocale],
		setRequestLocale: () => {},
	};
}

/** 由 factory 傳入的 next/link 與 next/navigation（見下方說明） */
interface NextModules {
	NextLink: ComponentType<Record<string, unknown>>;
	nextNavigation: {
		usePathname: () => string;
		useRouter: () => unknown;
		redirect: (...args: never[]) => unknown;
	};
}

// 轉接回 next/link、next/navigation，讓各測試檔對它們的 vi.mock 照常生效。
// 兩者由 setup.ts 的 factory 以動態 import 傳入，而不是在本檔靜態匯入：
// setup 先於測試檔執行，靜態匯入會讓測試檔稍後的 vi.mock 蓋不到這裡。
// next/navigation 的匯出也必須在呼叫時才取用，因為部分測試只 mock 其中一兩個。
// 也因此不載入真實的 @/i18n/navigation（createNavigation 建立時就會讀取
// next/navigation 的 redirect，被部分 mock 的測試檔會因缺匯出而載入失敗），
// getPathname 改依 routing 設定自行計算。
export function createNavigationMock({ NextLink, nextNavigation }: NextModules) {
	return {
		Link: (props: Record<string, unknown>) => createElement(NextLink, props),
		usePathname: () => nextNavigation.usePathname(),
		useRouter: () => nextNavigation.useRouter(),
		redirect: (...args: unknown[]) =>
			(nextNavigation.redirect as (...a: unknown[]) => unknown)(...args),
		getPathname: ({ href, locale }: { href: string; locale: string }) => {
			if (locale === routing.defaultLocale) {
				return href;
			}
			return href === "/" ? `/${locale}` : `/${locale}${href}`;
		},
	};
}
