import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Story = { name: string; age: number; now: string; from: string; text: string };
const COLORS = ["#6a1b9a", "#00695c", "#4a148c", "#00897b", "#8e24aa", "#004d40"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "stories" });
  return { title: t("title") };
}

export default async function StoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("stories");
  const p = await getTranslations("photos");
  const items = t.raw("items") as Story[];

  return (
    <>
      <div className="page-hero">
        <div>
          <h1>{t("title")}</h1>
          <p className="page-lead">{t("lead")}</p>
        </div>
        <Image
          className="photo-frame"
          src="/img/photo-street-football.jpg"
          alt={p("streetFootball")}
          width={657}
          height={456}
          sizes="(min-width: 52rem) 28rem, 90vw"
          priority
        />
      </div>

      <ul className="story-grid">
        {items.map((s, i) => (
          <li key={s.name}>
            <article className="story-card">
              <header>
                <span className="avatar" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true">
                  {s.name.charAt(0)}
                </span>
                <div>
                  <h2>{s.name}, {s.age}</h2>
                  <p className="badge badge-teal">{s.now}</p>
                </div>
              </header>
              <p>{s.text}</p>
              <p className="small">{t("from")} {s.from}</p>
            </article>
          </li>
        ))}
      </ul>

      <p className="cta-row">
        <Link className="btn cta big" href="/donate">{t("cta")}</Link>
      </p>
    </>
  );
}
