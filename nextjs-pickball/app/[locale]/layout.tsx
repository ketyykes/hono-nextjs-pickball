import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { openGraphFor } from "@/i18n/seo";
import { SITE_ORIGIN } from "@/lib/site-origin";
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
  const tNavbar = await getTranslations({ locale, namespace: "navbar" });

  return {
    // 只給相對路徑的分享預覽圖用；主要網址不能放在這裡，沒有自行宣告的頁面會繼承它
    metadataBase: new URL(SITE_ORIGIN),
    title: t("metaTitle"),
    description: t("metaDescription"),
    icons: {
      icon: "/icon.svg",
      apple: "/apple-touch-icon.png",
    },
    // 主畫面名稱：Android 取 applicationName，iPhone 取 appleWebApp.title。
    // capable 省略時 Next 預設為 true，會要求以網頁 App 開啟；iPhone 的網頁 App 資料與 Safari 分開保存，
    // 訪客看不到原本的名單（iOS 26 起使用者照預設加入仍是網頁 App，網站無法關閉）
    applicationName: t("homeScreenName"),
    appleWebApp: { title: t("homeScreenName"), capable: false },
    openGraph: openGraphFor(locale, {
      siteName: tNavbar("brand"),
      imageAlt: t("shareImageAlt"),
    }),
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
