"use client";

import "./fonts";
import "./globals.css";

import { ErrorPanel } from "@/components/layout/ErrorPanel";
import { htmlLangOf } from "@/i18n/html-lang";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import copies from "./global-error-messages.json";

interface GlobalErrorProps {
	unstable_retry: () => void;
}

// 文件外殼（含導覽列與翻譯 provider）自己出錯時的最後一道畫面，會取代整份文件。
// 此時拿不到翻譯與語系，所以兩個語系都列出；文案放在獨立的小檔，
// 因為這個元件隨每一頁送出，匯入整份翻譯檔會讓每一頁都多背兩份翻譯。
export default function GlobalError({ unstable_retry }: GlobalErrorProps) {
	return (
		<html lang={htmlLangOf(routing.defaultLocale)} className="antialiased">
			<body>
				<title>{`${copies["zh-TW"].title} | ${copies.en.title}`}</title>
				<main className="mx-auto flex min-h-screen max-w-[640px] flex-col justify-center gap-12 px-6 py-12">
					{routing.locales.map((locale, index) => (
						<section key={locale} lang={htmlLangOf(locale)}>
							<ErrorPanel
								title={copies[locale].title}
								description={copies[locale].description}
								retryLabel={copies[locale].retry}
								backHomeLabel={copies[locale].backHome}
								homeHref={getPathname({ locale, href: "/" })}
								heading={index === 0 ? "h1" : "h2"}
								onRetry={unstable_retry}
							/>
						</section>
					))}
				</main>
			</body>
		</html>
	);
}
