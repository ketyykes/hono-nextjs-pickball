import type { ReactNode } from "react";
import { ViewTransition } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { SkipToContentLink } from "@/components/layout/SkipToContentLink";
import { CONTENT_ANCHOR_ID } from "@/components/layout/content-anchor";
import { LocalFallbackBanner } from "@/components/sync/LocalFallbackBanner";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { htmlLangOf } from "@/i18n/html-lang";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { preloadFonts } from "./fonts";
import "./globals.css";

interface SiteDocumentProps {
  locale: Locale;
  children: ReactNode;
}

// 全站文件外殼。[locale]/layout.tsx 與 global-not-found.tsx 都必須自行輸出
// <html>／<body>，共用這個元件才能保證兩邊的字型、導覽列與樣式完全一致。
export async function SiteDocument({ locale, children }: SiteDocumentProps) {
  preloadFonts();
  const messages = await getMessages();

  return (
    <html lang={htmlLangOf(locale)} className="antialiased">
      <body>
        <NextIntlClientProvider
          messages={pickMessages(messages, CLIENT_NAMESPACES.shell)}
        >
          <SkipToContentLink />
          <SiteNavbar />
          <LocalFallbackBanner />
          <div id={CONTENT_ANCHOR_ID} />
          {/*
            以 React 19 <ViewTransition> 包住路由內容。外殼跨導覽保留，換頁對它是 update；
            enter / exit 保留給邊界本身掛載或卸載的情況。三者都依 transition type
            對應到 globals.css 的 nav-forward / nav-back 動畫。
            無 type 的 transition（例如初次載入、瀏覽器返回）一律 none，避免不必要的閃動。
          */}
          <ViewTransition
            enter={{
              "nav-forward": "nav-forward",
              "nav-back": "nav-back",
              default: "none",
            }}
            exit={{
              "nav-forward": "nav-forward",
              "nav-back": "nav-back",
              default: "none",
            }}
            update={{
              "nav-forward": "nav-forward",
              "nav-back": "nav-back",
              default: "none",
            }}
            default="none"
          >
            {children}
          </ViewTransition>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
