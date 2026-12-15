import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitVolunteer } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";
import { QUALIFICATIONS } from "@/server/validation/schemas";

export default async function VolunteerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("volunteer");
  const c = await getTranslations("common");
  const tp = await getTranslations("photos");
  const fields: FieldDef[] = [
    { name: "fullName", label: t("fields.fullName"), required: true, autoComplete: "name" },
    { name: "taxId", label: t("fields.taxId"), required: true, help: t("fields.taxIdHelp") },
    { name: "birthDate", label: t("fields.birthDate"), type: "date", required: true, autoComplete: "bday", help: t("fields.birthDateHelp") },
    { name: "email", label: t("fields.email"), type: "email", required: true, autoComplete: "email" },
    { name: "phone", label: t("fields.phone"), type: "tel", autoComplete: "tel" },
    { name: "sport", label: t("fields.sport"), required: true },
    { name: "city", label: t("fields.city"), required: true },
    {
      name: "qualification",
      label: t("fields.qualification"),
      type: "select",
      required: true,
      options: QUALIFICATIONS.map((q) => ({ value: q, label: t(`qualifications.${q}`) })),
    },
    { name: "qualificationDetail", label: t("fields.qualificationDetail"), required: true, help: t("fields.qualificationDetailHelp") },
    { name: "availability", label: t("fields.availability"), required: true },
    { name: "experience", label: t("fields.experience"), type: "textarea" },
    {
      name: "documents",
      label: t("fields.documents"),
      type: "file",
      accept: "image/jpeg,image/png,application/pdf",
      multiple: true,
      help: t("fields.documentsHelp"),
      errorText: t("fields.documentsError"),
    },
    { name: "confirmAdult", label: t("fields.confirmAdult"), type: "checkbox", required: true },
    { name: "confirmDegree", label: t("fields.confirmDegree"), type: "checkbox", required: true },
    { name: "confirmClearance", label: t("fields.confirmClearance"), type: "checkbox", required: true },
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
          src="/img/photo-coach.jpg"
          alt={tp("coach")}
          width={576}
          height={384}
          sizes="(min-width: 52rem) 28rem, 90vw"
          priority
        />
      </div>
      <section className="requirements" aria-labelledby="req-h">
        <h2 id="req-h">{t("requirementsTitle")}</h2>
        <ul>
          {(t.raw("requirements") as string[]).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
      <SimpleForm
        action={submitVolunteer}
        fields={fields}
        submitLabel={c("send")}
        successMessage={t("success")}
        shareOption
      />
    </>
  );
}
