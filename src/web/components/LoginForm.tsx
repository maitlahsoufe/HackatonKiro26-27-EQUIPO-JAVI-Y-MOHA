"use client";

import { useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { adminLogin } from "@/app/actions/admin";
import type { FormState } from "@/server/validation/schemas";

export default function LoginForm() {
  const t = useTranslations("admin");
  const c = useTranslations("common");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState<FormState, FormData>(adminLogin, {});

  return (
    <>
      <h1>{t("login")}</h1>
      <form action={action}>
        {state.error && (
          <div className="alert" role="alert">
            {state.error === "rate" ? c("errorRate") : t("badCredentials")}
          </div>
        )}
        <input type="hidden" name="locale" value={locale} />
        <div className="field">
          <label htmlFor={`${id}-email`}>{t("email")}</label>
          <input id={`${id}-email`} name="email" type="email" required autoComplete="username" defaultValue={state.values?.email} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-pw`}>{t("password")}</label>
          <input id={`${id}-pw`} name="password" type="password" required autoComplete="current-password" />
        </div>
        <button className="btn" type="submit" disabled={pending}>{t("enter")}</button>
      </form>
    </>
  );
}
