import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AccessibilityPanel from "@/components/AccessibilityPanel";
import CookieBanner from "@/components/CookieBanner";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { LOCALES, isLocale } from "@/i18n/region";
import "../globals.css";

const A11Y_BOOT = `try{var s=JSON.parse(localStorage.getItem("fpk-a11y")||"{}"),d=document.documentElement;["epilepsy","adhd","easy","contrast","large"].forEach(function(k){if(s[k])d.setAttribute("data-"+k,"")})}catch(e){}`;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: { default: t("title"), template: `%s | ${t("title")}` }, description: t("description") };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "common" });

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Applies the saved accessibility modes before the first paint (no flash of animated content). */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <a className="skip-link" href="#main">{t("skip")}</a>
          <Header />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer />
          <AccessibilityPanel />
          <CookieBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
