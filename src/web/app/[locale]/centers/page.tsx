import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Center = {
  id: string;
  continent: string;
  name: string;
  city: string;
  woman: string;
  story: string;
  address: string;
  phone: string;
  email: string;
  sports: string[];
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "centers" });
  return { title: t("title") };
}

export default async function CentersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("centers");
  const p = await getTranslations("photos");
  const items = t.raw("items") as Center[];

  return (
    <>
      <div className="page-hero">
        <div>
          <h1>{t("title")}</h1>
          <p className="page-lead">{t("lead")}</p>
        </div>
        <Image
          className="photo-frame"
          src="/img/photo-coach.jpg"
          alt={p("coach")}
          width={576}
          height={384}
          sizes="(min-width: 52rem) 28rem, 90vw"
          priority
        />
      </div>

      <ul className="centers">
        {items.map((c) => (
          <li key={c.id} className="center-card" id={c.id}>
            <p className="chip">{c.continent}</p>
            <h2>{c.name}</h2>
            <p className="center-city">{c.city}</p>
            <p>
              <strong>{t("inHonour")} {c.woman}.</strong> {c.story}
            </p>

            <h3>{t("sports")}</h3>
            <ul className="chip-list">
              {c.sports.map((s) => (
                <li key={s}><span className="chip chip-teal">{s}</span></li>
              ))}
            </ul>

            <h3>{t("contact")}</h3>
            <address>
              <dl className="facts">
                <div><dt>{t("address")}</dt><dd>{c.address}</dd></div>
                <div><dt>{t("phone")}</dt><dd><a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a></dd></div>
                <div><dt>{t("email")}</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></div>
              </dl>
            </address>
            <Link className="btn secondary small-btn" href="/scholarships">
              {t("scholarshipCta")}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
