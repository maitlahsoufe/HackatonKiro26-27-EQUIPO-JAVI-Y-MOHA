"use client";

import { useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { saveEntity } from "@/app/actions/admin";
import type { EntityRow } from "@/server/queries";
import type { FormState } from "@/server/validation/schemas";

export default function EntityForm({ entity }: { entity?: EntityRow }) {
  const t = useTranslations("admin");
  const c = useTranslations("common");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntity, {});
  const err = state.errors ?? {};

  const text = (name: string, label: string, value: string | undefined, type = "text", required = true) => (
    <div className="field">
      <label htmlFor={`${id}-${name}`}>{label}{required ? " *" : ""}</label>
      <input
        id={`${id}-${name}`}
        name={name}
        type={type}
        required={required}
        defaultValue={value ?? ""}
        aria-invalid={err[name] || undefined}
      />
      {err[name] && <p className="error" role="alert">{c("required")}</p>}
    </div>
  );

  return (
    <form action={action}>
      {state.ok && <div className="success" role="status">{t("saved")}</div>}
      {state.errors && <div className="alert" role="alert">{c("errorSummary")}</div>}
      <input type="hidden" name="locale" value={locale} />
      {text("name", t("name"), entity?.name)}
      {text("taxId", t("taxId"), entity?.tax_id)}
      {text("address", t("address"), entity?.address)}
      {text("iban", t("iban"), entity?.iban)}
      {text("bizumPhone", t("bizum"), entity?.bizum_phone ?? "", "tel", false)}
      {text("contactEmail", t("contactEmail"), entity?.contact_email, "email")}
      {text("contactPerson", t("contactPerson"), entity?.contact_person ?? "", "text", false)}
      {text("contactPhone", t("contactPhone"), entity?.contact_phone ?? "", "tel", false)}
      <p className="hint">{t("model182Hint")}</p>
      <div className="choice">
        <input type="checkbox" id={`${id}-law49`} name="law49" defaultChecked={entity ? entity.law49_regime === 1 : true} />
        <label htmlFor={`${id}-law49`}>{t("law49")}</label>
      </div>
      <p><button className="btn" type="submit" disabled={pending}>{t("save")}</button></p>
    </form>
  );
}
