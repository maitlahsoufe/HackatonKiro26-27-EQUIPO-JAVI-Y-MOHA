import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import DonateForm from "@/components/DonateForm";

export default async function DonatePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("donate");
  return (
    <>
      <h1>{t("title")}</h1>
      <p className="page-lead">{t("lead")}</p>
      {/* useSearchParams in the form (pre-selected amount from the home page) needs a Suspense boundary. */}
      <Suspense>
        <DonateForm />
      </Suspense>
    </>
  );
}
