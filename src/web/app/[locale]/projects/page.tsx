import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitTeamRequest } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("projects");
  const c = await getTranslations("common");
  const items = t.raw("items") as { title: string; text: string }[];

  const fields: FieldDef[] = [
    { name: "teamName", label: t("fields.teamName"), required: true },
    { name: "contactName", label: t("fields.contactName"), required: true, autoComplete: "name" },
    { name: "email", label: t("fields.email"), type: "email", required: true, autoComplete: "email" },
    { name: "sport", label: t("fields.sport"), required: true },
    { name: "city", label: t("fields.city"), required: true },
    { name: "need", label: t("fields.need"), type: "textarea", required: true },
    { name: "amount", label: t("fields.amount"), type: "number" },
  ];

  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("lead")}</p>
      <div className="grid cols-2">
        {items.map((i) => (
          <article className="card" key={i.title}>
            <h2 style={{ fontSize: "1.15rem", marginTop: 0 }}>{i.title}</h2>
            <p>{i.text}</p>
          </article>
        ))}
      </div>
      <h2>{t("requestTitle")}</h2>
      <p>{t("requestLead")}</p>
      <SimpleForm action={submitTeamRequest} fields={fields} submitLabel={c("send")} successMessage={t("success")} />
    </>
  );
}

