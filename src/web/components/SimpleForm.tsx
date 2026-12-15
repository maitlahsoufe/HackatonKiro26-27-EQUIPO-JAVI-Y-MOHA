"use client";

import { useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { FormState } from "@/server/validation/schemas";

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "textarea" | "select" | "date" | "checkbox" | "file";
  required?: boolean;
  autoComplete?: string;
  options?: { value: string; label: string }[];
  help?: string;
  /** Overrides the generic "required" message when the field is invalid. */
  errorText?: string;
  /** For type "file". */
  accept?: string;
  multiple?: boolean;
}

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function ErrorSummary({ state, id }: { state: FormState; id: string }) {
  const t = useTranslations("common");
  const message =
    state.error === "rate" ? t("errorRate") : state.error === "server" ? t("errorServer") : state.errors ? t("errorSummary") : null;
  if (!message) return null;
  return (
    <div className="alert" role="alert" id={id} tabIndex={-1}>
      {message}
    </div>
  );
}

export function ConsentField({ invalid, id }: { invalid?: boolean; id: string }) {
  const t = useTranslations("common");
  return (
    <div className="field">
      <p className="hint" id={`${id}-first`}>{t("firstLayer")}</p>
      <div className="choice">
        <input
          type="checkbox"
          id={`${id}-consent`}
          name="consent"
          required
          aria-describedby={`${id}-first`}
          aria-invalid={invalid || undefined}
        />
        <label htmlFor={`${id}-consent`} style={{ fontWeight: 400 }}>
          {t.rich("consentLabel", { link: (chunks) => <Link href="/privacy">{chunks}</Link> })}
        </label>
      </div>
      {invalid && <p className="error" role="alert">{t("required")}</p>}
    </div>
  );
}

export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

export default function SimpleForm({
  action,
  fields,
  submitLabel,
  successMessage,
  extraHidden,
  shareOption,
}: {
  action: Action;
  fields: FieldDef[];
  submitLabel: string;
  successMessage: string;
  extraHidden?: Record<string, string>;
  /** Adds the optional, unticked consent to share data with partner foundations. */
  shareOption?: boolean;
}) {
  const t = useTranslations("common");
  const locale = useLocale();
  const id = useId();
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});

  if (state.ok) {
    return (
      <div className="success" role="status">
        {successMessage}
      </div>
    );
  }

  return (
    <form action={formAction} noValidate={false} aria-describedby={state.errors || state.error ? `${id}-err` : undefined}>
      <ErrorSummary state={state} id={`${id}-err`} />
      <input type="hidden" name="locale" value={locale} />
      {Object.entries(extraHidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Honeypot />
      {fields.map((f) => {
        const fid = `${id}-${f.name}`;
        const invalid = state.errors?.[f.name];
        const common = {
          id: fid,
          name: f.name,
          required: f.required,
          defaultValue: state.values?.[f.name],
          autoComplete: f.autoComplete,
          "aria-invalid": invalid || undefined,
          "aria-describedby": [f.help ? `${fid}-help` : "", invalid ? `${fid}-err` : ""].join(" ").trim() || undefined,
        };
        if (f.type === "checkbox") {
          return (
            <div className="field" key={f.name}>
              <div className="choice">
                <input
                  type="checkbox"
                  id={fid}
                  name={f.name}
                  required={f.required}
                  defaultChecked={state.values?.[f.name] === "on"}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? `${fid}-err` : undefined}
                />
                <label htmlFor={fid} style={{ fontWeight: 400 }}>{f.label}{f.required ? <span aria-hidden="true"> *</span> : null}</label>
              </div>
              {invalid && <p className="error" id={`${fid}-err`} role="alert">{t("required")}</p>}
            </div>
          );
        }
        return (
          <div className="field" key={f.name}>
            <label htmlFor={fid}>
              {f.label}
              {f.required ? <span aria-hidden="true"> *</span> : null}
            </label>
            {f.type === "textarea" ? (
              <textarea {...common} />
            ) : f.type === "select" ? (
              <select {...common}>
                {f.options?.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.type === "file" ? (
              <input
                id={fid}
                name={f.name}
                type="file"
                accept={f.accept}
                multiple={f.multiple}
                aria-invalid={invalid || undefined}
                aria-describedby={common["aria-describedby"]}
              />
            ) : (
              <input {...common} type={f.type ?? "text"} {...(f.type === "number" ? { min: 0, step: "0.01" } : {})} />
            )}
            {f.help && <p className="hint" id={`${fid}-help`}>{f.help}</p>}
            {invalid && <p className="error" id={`${fid}-err`} role="alert">{f.errorText ?? t("required")}</p>}
          </div>
        );
      })}
      <ConsentField id={id} invalid={state.errors?.consent} />
      {shareOption && (
        <div className="field">
          <div className="choice">
            <input type="checkbox" id={`${id}-share`} name="shareData" aria-describedby={`${id}-share-help`} />
            <label htmlFor={`${id}-share`} style={{ fontWeight: 400 }}>{t("shareLabel")}</label>
          </div>
          <p className="hint" id={`${id}-share-help`}>{t("shareHelp")}</p>
        </div>
      )}
      <button className="btn cta big" type="submit" disabled={pending}>{submitLabel}</button>
    </form>
  );
}
