import type { Metadata } from "next";
import { Separator } from "@/components/ui/separator";
import { BrandsSection } from "@/components/guide/BrandsSection";
import { Conclusion } from "@/components/guide/Conclusion";
import { CourtSection } from "@/components/guide/CourtSection";
import { FoulsSection } from "@/components/guide/FoulsSection";
import { Hero } from "@/components/guide/Hero";
import { KitchenSection } from "@/components/guide/KitchenSection";
import { MaterialsSection } from "@/components/guide/MaterialsSection";
import { PartDivider } from "@/components/guide/PartDivider";
import { PlayHabitsSection } from "@/components/guide/PlayHabitsSection";
import { ScoringSection } from "@/components/guide/ScoringSection";
import { ServeSection } from "@/components/guide/ServeSection";
import { ShotTermsSection } from "@/components/guide/ShotTermsSection";
import { SkillLevelsSection } from "@/components/guide/SkillLevelsSection";
import { SpecsSection } from "@/components/guide/SpecsSection";
import { StarterSection } from "@/components/guide/StarterSection";
import { TocBar } from "@/components/guide/TocBar";
import { TwMarketSection } from "@/components/guide/TwMarketSection";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { Link } from "@/i18n/navigation";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";

interface HomePageProps {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  // 標題與描述沿用 layout，這裡只補首頁自己的主要網址
  return { alternates: canonicalFor(locale, "/") };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations("guide");
  const tCheatsheet = await getTranslations("cheatsheet");
  const tTools = await getTranslations("tools");
  const tFaq = await getTranslations("faq");
  return (
    <main data-print="guide" className="min-h-screen bg-background text-foreground">
      {/* 巢狀 provider 整包取代上層，只傳 home 範圍，指南散文由 server 元件渲染 */}
      <NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.home)}>
        <Hero />
        <TocBar />

        <PartDivider num="01" title={t("part01Title")} />

        <div className="mx-auto max-w-[860px] px-8">
          <div data-print="hide" className="flex flex-col items-start gap-2 pt-10">
            <Link
              href="/faq"
              transitionTypes={["nav-forward"]}
              className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              {tFaq("entryLink")}
            </Link>
            <Link
              href="/cheatsheet"
              transitionTypes={["nav-forward"]}
              className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              {tCheatsheet("entryLink")}
            </Link>
            <Link
              href="/tools"
              transitionTypes={["nav-forward"]}
              className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
            >
              {tTools("entryLink")}
            </Link>
          </div>
          <CourtSection />
          <Separator />
          <ServeSection />
          <Separator />
          <ScoringSection />
          <Separator />
          <FoulsSection />
          <Separator />
          <KitchenSection />
        </div>

        <PartDivider num="02" title={t("part02Title")} />

        <div className="mx-auto max-w-[860px] px-8">
          <MaterialsSection />
          <Separator />
          <SpecsSection />
          <Separator />
          <BrandsSection />
          <Separator />
          <TwMarketSection />
          <Separator />
          <StarterSection />
        </div>

        <PartDivider num="03" title={t("part03Title")} />

        <div className="mx-auto max-w-[860px] px-8">
          <ShotTermsSection />
          <Separator />
          <PlayHabitsSection />
          <Separator />
          <SkillLevelsSection />
        </div>

        <Conclusion />

        <footer className="border-t border-border px-8 py-8 text-center text-xs text-muted-foreground">
          {t("footer")}
        </footer>
      </NextIntlClientProvider>
    </main>
  );
}
