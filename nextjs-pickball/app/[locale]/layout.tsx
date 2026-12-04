import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { robotsForLocale } from "@/i18n/seo";
import { SiteDocument } from "../site-document";

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

// 帶副檔名的網址（如 /foo.txt）不經中間件，會直接成為 locale 參數；
// 在路由層就判為未匹配，才會交給 global-not-found 回完整 404，而不是進 layout 後退化成錯誤外殼
export const dynamicParams = false;

// 預產每個語系，頁面才能維持靜態輸出
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Pick<LocaleLayoutProps, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  const t = await getTranslations({ locale, namespace: "site" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    icons: {
      icon: "/icon.svg",
    },
    robots: robotsForLocale(locale),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<LocaleLayoutProps>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  return <SiteDocument locale={locale}>{children}</SiteDocument>;
}
