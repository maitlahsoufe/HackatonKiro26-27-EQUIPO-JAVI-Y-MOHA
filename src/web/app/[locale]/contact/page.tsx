import { getTranslations, setRequestLocale } from "next-intl/server";
import { submitContact } from "@/app/actions/public";
import SimpleForm, { type FieldDef } from "@/components/SimpleForm";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const c = await getTranslations("common");

  const fields: FieldDef[] = [
    { name: "fullName", label: t("fields.fullName"), required: true, autoComplete: "name" },
    { name: "email", label: t("fields.email"), type: "email", required: true, autoComplete: "email" },
    { name: "subject", label: t("fields.subject"), required: true },
    { name: "message", label: t("fields.message"), type: "textarea", required: true },
  ];

  return (
    <>
      <h1>{t("title")}</h1>
      <p>{t("lead")}</p>
      <SimpleForm action={submitContact} fields={fields} submitLabel={c("send")} successMessage={t("success")} />
    </>
  );
}
