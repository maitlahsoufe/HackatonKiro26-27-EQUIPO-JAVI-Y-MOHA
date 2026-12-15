import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitDataRequest } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";

export default async function RightsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rights");
  const c = await getTranslations("common");

  const fields: FieldDef[] = [
    { name: "email", label: t("email"), type: "email", required: true, autoComplete: "email" },
    {
      name: "type",
      label: t("type"),
      type: "select",
      required: true,
      options: [
        { value: "ACCESS", label: t("ACCESS") },
        { value: "EXPORT", label: t("EXPORT") },
        { value: "ERASE", label: t("ERASE") },
      ],
    },
  ];

  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("lead")}</p>
      <SimpleForm action={submitDataRequest} fields={fields} submitLabel={c("send")} successMessage={t("success")} />
    </>
  );
}
