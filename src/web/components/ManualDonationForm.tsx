"use client";

import { useActionState, useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { registerManualDonation } from "@/app/actions/admin";
import { DONATION_PURPOSES } from "@/server/constants";
import type { FormState } from "@/server/validation/schemas";

const METHODS = ["TRANSFER", "BIZUM", "GOOGLE_PAY", "APPLE_PAY"] as const;

export default function ManualDonationForm({ donors }: { donors: { id: number; label: string }[] }) {
  const t = useTranslations("admin");
  const td = useTranslations("donate");
  const c = useTranslations("common");
  const locale = useLocale();
  const id = useId();
  const [state, action, pending] = useActionState<FormState, FormData>(registerManualDonation, {});
  const err = state.errors ?? {};
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={action}>
      {state.ok && <div className="success" role="status">{t("manualSaved")}</div>}
      {state.errors && <div className="alert" role="alert">{c("errorSummary")}</div>}
      <input type="hidden" name="locale" value={locale} />
      <div className="field">
        <label htmlFor={`${id}-donor`}>{t("donor")} *</label>
        <select id={`${id}-donor`} name="donorId" required defaultValue="" aria-invalid={err.donorId || undefined}>
          <option value="" disabled>{t("chooseDonor")}</option>
          {donors.map((d) => (
            <option key={d.id} value={d.id}>{d.label}</option>
          ))}
        </select>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${id}-amount`}>{td("fields.amount")} *</label>
          <input id={`${id}-amount`} name="amount" type="number" min={1} max={100000} step="0.01" required aria-invalid={err.amount || undefined} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-date`}>{t("date")} *</label>
          <input id={`${id}-date`} name="date" type="date" required max={today} defaultValue={today} aria-invalid={err.date || undefined} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor={`${id}-method`}>{t("method")} *</label>
          <select id={`${id}-method`} name="method" defaultValue="TRANSFER">
            {METHODS.map((m) => (
              <option key={m} value={m}>{td(`methods.${m}`)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-purpose`}>{td("fields.purpose")}</label>
          <select id={`${id}-purpose`} name="purpose" defaultValue="GENERAL">
            {DONATION_PURPOSES.map((p) => (
              <option key={p} value={p}>{td(`purposes.${p}`)}</option>
            ))}
          </select>
        </div>
      </div>
      <p className="hint">{t("manualHint")}</p>
      <p><button className="btn" type="submit" disabled={pending}>{t("manualSubmit")}</button></p>
    </form>
  );
}
