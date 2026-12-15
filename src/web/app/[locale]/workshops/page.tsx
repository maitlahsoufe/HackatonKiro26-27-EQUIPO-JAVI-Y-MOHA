import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitWorkshop } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";

type Workshop = { id: string; title: string; text: string; audience: string; when: string; where: string; seats: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "workshops" });
  return { title: t("title") };
}

export default async function WorkshopsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("workshops");
  const c = await getTranslations("common");
  const tp = await getTranslations("photos");
  const items = t.raw("items") as Workshop[];

  const fields: FieldDef[] = [
    {
      name: "workshop",
      label: t("fields.workshop"),
      type: "select",
      required: true,
      options: items.map((w) => ({ value: w.id, label: w.title })),
    },
    { name: "guardianName", label: t("fields.guardianName"), required: true, autoComplete: "name" },
    { name: "email", label: t("fields.email"), type: "email", required: true, autoComplete: "email" },
    { name: "phone", label: t("fields.phone"), type: "tel", autoComplete: "tel" },
    { name: "childAge", label: t("fields.childAge"), type: "number", required: true, help: t("fields.childAgeHelp") },
  ];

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
          alt={tp("streetFootball")}
          width={657}
          height={456}
          sizes="(min-width: 52rem) 28rem, 90vw"
          priority
        />
      </div>
      <div className="workshops">
        {items.map((w) => (
          <article className="workshop" key={w.id} id={w.id}>
            <h2>{w.title}</h2>
            <p>{w.text}</p>
            <dl className="facts">
              <div><dt>{t("audience")}</dt><dd>{w.audience}</dd></div>
              <div><dt>{t("when")}</dt><dd>{w.when}</dd></div>
              <div><dt>{t("where")}</dt><dd>{w.where}</dd></div>
              <div><dt>{t("seats")}</dt><dd>{w.seats}</dd></div>
            </dl>
          </article>
        ))}
      </div>
      <h2>{t("signupTitle")}</h2>
      <p>{t("signupLead")}</p>
      <SimpleForm action={submitWorkshop} fields={fields} submitLabel={c("send")} successMessage={t("success")} />
    </>
  );
}
