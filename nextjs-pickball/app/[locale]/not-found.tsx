import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

import { Button } from "@/components/ui/button";
import zhTW from "@/messages/zh-TW.json";

export const metadata: Metadata = {
	title: zhTW.notFound.metaTitle,
};

export default function NotFound() {
	const t = useTranslations("notFound");

	return (
		<main className="min-h-screen bg-background pt-(--site-nav-h)">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<p className="font-outfit text-sm font-bold tracking-[2px] text-muted-foreground">
					404
				</p>
				<h1 className="font-outfit mt-2 text-3xl font-bold tracking-tight">
					{t("title")}
				</h1>
				<p className="mt-2 text-muted-foreground">
					{t("description")}
				</p>
				<div className="mt-8 flex flex-wrap gap-3">
					<Button asChild>
						<Link href="/" transitionTypes={["nav-back"]}>
							{t("backHome")}
						</Link>
					</Button>
					<Button asChild variant="outline">
						<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
							{t("goMatchmaker")}
						</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
