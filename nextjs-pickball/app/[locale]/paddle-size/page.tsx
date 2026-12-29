import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { GripSizeHelper } from "@/components/paddle-size/GripSizeHelper";
import { WeightConverter } from "@/components/paddle-size/WeightConverter";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { GRIP_SIZES } from "@/lib/paddle-size/grip";

interface PaddleSizePageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: PaddleSizePageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "paddleSize", { alternates: canonicalFor(locale, "/paddle-size") });
}

export default async function PaddleSizePage({ params }: PaddleSizePageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "paddleSize" });
	const messages = await getMessages();
	const [small, medium, large] = GRIP_SIZES;
	// 量到小數一位，上一個尺寸的範圍到下一個尺寸的前一格為止
	const rows = [
		{ size: small, hand: t("handUnder", { to: String(medium.cm) }), height: t("heightSmall") },
		{
			size: medium,
			hand: t("handRange", { from: String(medium.cm), to: (large.cm - 0.1).toFixed(1) }),
			height: t("heightMedium"),
		},
		{ size: large, hand: t("handOver", { from: String(large.cm) }), height: t("heightLarge") },
	];

	return (
		<main className="min-h-screen bg-background pt-14">
			<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.paddleSize)}>
				<div className="mx-auto max-w-[720px] px-6 py-12">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>

					<section className="mt-10">
						<h2 className="text-xl font-bold">{t("gripTitle")}</h2>
						<p className="mt-2 leading-relaxed">{t("gripHow")}</p>
						<GripSizeHelper />
						<table className="mt-4 w-full table-fixed border-collapse text-left text-sm">
							<caption className="pb-2 text-left font-bold">{t("gripTable")}</caption>
							<thead>
								<tr className="border-b-2 align-bottom">
									<th scope="col" className="w-1/4 py-2 pr-3">
										{t("sizeHeader")}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t("handHeader")}
									</th>
									<th scope="col" className="py-2">
										{t("heightHeader")}
									</th>
								</tr>
							</thead>
							<tbody>
								{rows.map(({ size, hand, height }) => (
									<tr key={size.inches} className="border-b align-top">
										<th scope="row" className="py-2 pr-3 font-medium">
											{t("inchValue", { inches: String(size.inches) })}
										</th>
										<td className="py-2 pr-3">{hand}</td>
										<td className="py-2">{height}</td>
									</tr>
								))}
							</tbody>
						</table>
						<p className="mt-2 text-sm text-muted-foreground">{t("heightNote")}</p>
					</section>

					<section className="mt-10">
						<h2 className="text-xl font-bold">{t("weightTitle")}</h2>
						<p className="mt-2 leading-relaxed">{t("weightHow")}</p>
						<WeightConverter />
					</section>

					<p className="mt-8">
						<Link
							href="/#specs"
							transitionTypes={["nav-back"]}
							className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
						>
							{t("specsLink")}
						</Link>
					</p>
				</div>
			</NextIntlClientProvider>
		</main>
	);
}
