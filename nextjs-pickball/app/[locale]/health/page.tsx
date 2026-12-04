import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { checkHonoHealth } from "@/lib/health";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/i18n/page-metadata";

// 每次 request 都即時檢查；不可於 build 期預渲染（屆時無 binding 的 runtime context）。
export const dynamic = "force-dynamic";

// 內部診斷路由：不進搜尋索引。noindex 只對 /health 成立，
// /quiz、/scoreboard、/tour 是公開內容頁不得比照。
export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "health", { robots: { index: false, follow: false } });
}

interface HealthPageProps {
	params: Promise<{ locale: Locale }>;
}

export default async function HealthPage({ params }: HealthPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "health" });
	const { env } = getCloudflareContext();
	const result = await checkHonoHealth(env.HONO_API);

	return (
		<main className="mx-auto flex min-h-screen max-w-xl items-center justify-center p-6">
			<Card
				className="w-full"
				data-testid="health-status"
				data-status={result.ok ? "ok" : "fail"}
			>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						{t("title")}
						{result.ok ? (
							<Badge className="bg-green-600 text-white dark:bg-green-500">
								ok
							</Badge>
						) : (
							<Badge variant="destructive">fail</Badge>
						)}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-1 text-sm">
					{result.ok ? (
						<>
							<p>{t("service", { service: result.service })}</p>
							<p>{t("timestamp", { timestamp: result.timestamp })}</p>
							<p className="break-all">
								{t("requestUrl", { requestUrl: result.requestUrl })}
							</p>
							<p>{t("latency", { latencyMs: result.latencyMs })}</p>
						</>
					) : (
						<p className="break-all text-destructive">
							{t("error", { error: result.error })}
						</p>
					)}
				</CardContent>
			</Card>
		</main>
	);
}
