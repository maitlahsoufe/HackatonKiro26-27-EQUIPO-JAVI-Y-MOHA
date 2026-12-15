import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Foundation = { name: string; focus: string; text: string; city: string; email: string; phone: string; web: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "foundations" });
  return { title: t("title") };
}

export default async function FoundationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("foundations");
  const items = t.raw("items") as Foundation[];
  return (
    <>
      <h1>{t("title")}</h1>
      <p className="page-lead">{t("lead")}</p>
      <p className="demo-badge">{t("demo")}</p>
      <ul className="foundations">
        {items.map((f) => (
          <li key={f.name} className="foundation">
            <h2>{f.name}</h2>
            <p className="chip">{f.focus}</p>
            <p>{f.text}</p>
            <address>
              <span className="muted">{f.city}</span>
              <a href={`mailto:${f.email}`}>{f.email}</a>
              <a href={`tel:${f.phone.replace(/\s/g, "")}`}>{f.phone}</a>
              <span className="muted">{f.web}</span>
            </address>
          </li>
        ))}
      </ul>
      <p>{t("shareNote")} <Link href="/privacy">{t("privacyLink")}</Link></p>
    </>
  );
}
