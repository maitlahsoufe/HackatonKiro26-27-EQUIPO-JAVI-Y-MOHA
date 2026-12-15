import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitScholarship } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";
import { SCHOLARSHIP_KINDS } from "@/server/validation/schemas";

type CenterName = { id: string; name: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "scholarships" });
  return { title: t("title") };
}

export default async function ScholarshipsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("scholarships");
  const centers = await getTranslations("centers");
  const p = await getTranslations("photos");
  const centerNames = centers.raw("items") as CenterName[];

  const fields: FieldDef[] = [
    { name: "childName", label: t("fields.childName"), required: true },
    {
      name: "childBirthDate",
      label: t("fields.childBirthDate"),
      type: "date",
      required: true,
      help: t("fields.childBirthDateHelp"),
    },
    { name: "sport", label: t("fields.sport"), required: true },
    {
      name: "center",
      label: t("fields.center"),
      type: "select",
      options: [
        { value: "", label: t("fields.centerNone") },
        ...centerNames.map((n) => ({ value: n.name, label: n.name })),
      ],
    },
    {
      name: "kind",
      label: t("fields.kind"),
      type: "select",
      required: true,
      options: SCHOLARSHIP_KINDS.map((k) => ({ value: k, label: t(`types.${k}.name`) })),
    },
    { name: "motivation", label: t("fields.motivation"), type: "textarea", required: true, help: t("fields.motivationHelp") },
    { name: "guardianName", label: t("fields.guardianName"), required: true, autoComplete: "name" },
    { name: "guardianTaxId", label: t("fields.guardianTaxId"), required: true, help: t("fields.guardianTaxIdHelp") },
    { name: "guardianEmail", label: t("fields.guardianEmail"), type: "email", required: true, autoComplete: "email" },
    { name: "guardianPhone", label: t("fields.guardianPhone"), type: "tel", autoComplete: "tel" },
    { name: "guardianAuthorization", label: t("fields.guardianAuthorization"), type: "checkbox", required: true },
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
          src="/img/photo-kid-football.jpg"
          alt={p("kidFootball")}
          width={495}
          height={620}
          sizes="(min-width: 52rem) 22rem, 70vw"
          priority
        />
      </div>

      <section aria-labelledby="types-h">
        <h2 id="types-h">{t("typesTitle")}</h2>
        <ul className="scholar-types">
          {SCHOLARSHIP_KINDS.map((k) => (
            <li key={k} className="card">
              <h3>{t(`types.${k}.name`)}</h3>
              <p>{t(`types.${k}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="requirements" aria-labelledby="req-h">
        <h2 id="req-h">{t("requirementsTitle")}</h2>
        <ul>
          {(t.raw("requirements") as string[]).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="form-h">
        <h2 id="form-h">{t("formTitle")}</h2>
        <SimpleForm
          action={submitScholarship}
          fields={fields}
          submitLabel={t("submit")}
          successMessage={t("success")}
        />
      </section>
    </>
  );
}
