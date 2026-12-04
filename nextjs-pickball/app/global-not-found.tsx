import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { ReloadOnPathnameChange } from "@/components/layout/ReloadOnPathnameChange";
import NotFound from "./[locale]/not-found";
import { SiteDocument } from "./site-document";

// 未匹配任何路由的網址由這裡渲染完整文件；語系由 next-intl 中間件標記，
// 不合法時 request config 會退回預設語系。
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "notFound" });

  return {
    title: t("metaTitle"),
    icons: {
      icon: "/icon.svg",
    },
  };
}

export default async function GlobalNotFound() {
  const locale = await getLocale();
  setRequestLocale(locale);

  return (
    <SiteDocument locale={locale}>
      <ReloadOnPathnameChange />
      <NotFound />
    </SiteDocument>
  );
}
