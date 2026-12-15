import { getTranslations } from "next-intl/server";
import { LEGAL_VERSION } from "@/server/donations";

export default async function LegalPage({ doc }: { doc: "notice" | "privacy" | "cookies" }) {
  const t = await getTranslations("legal");
  const sections = t.raw(`${doc}.sections`) as { h: string; p: string }[];
  return (
    <article>
      <h1>{t(`${doc}.title`)}</h1>
      <p className="alert" role="note">{t("draftNotice")}</p>
      <p className="small">{t("updated")}: {LEGAL_VERSION}</p>
      {sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          <p>{s.p}</p>
        </section>
      ))}
    </article>
  );
}
