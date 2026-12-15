"use client";
import { useActionState, useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { submitDonation } from "@/app/actions/public";
import { DONATION_PURPOSES } from "@/server/constants";
import { PROVINCES } from "@/server/provinces";
import type { FormState } from "@/server/validation/schemas";
import { ConsentField, ErrorSummary, Honeypot } from "./SimpleForm";

const PRESETS = ["10", "25", "50", "100"];
const METHODS = ["BIZUM", "GOOGLE_PAY", "APPLE_PAY", "TRANSFER"] as const;
const FREQUENCIES = [
  ["MONTHLY", "monthly"],
  ["QUARTERLY", "quarterly"],
  ["YEARLY", "yearly"],
] as const;

type ErrorKey = "taxId" | "email" | "required" | "amount" | "province" | "postalCode";

export default function DonateForm() {
  const t = useTranslations("donate");
  const c = useTranslations("common");
  const locale = useLocale();
  const id = useId();
  const params = useSearchParams();
  const requested = params.get("amount") ?? "";
  const requestedPurpose = params.get("purpose") ?? "";
  const [state, formAction, pending] = useActionState<FormState, FormData>(submitDonation, {});
  const v = state.values ?? {};
  const err = state.errors ?? {};
  const [kind, setKind] = useState<string>(v.kind ?? "PERSON");
  const [preset, setPreset] = useState<string>(PRESETS.includes(requested) ? requested : "25");
  const [temporary, setTemporary] = useState<boolean>((v.recurrence ?? "NONE") !== "NONE");
  const [frequency, setFrequency] = useState<string>(
    v.recurrence && v.recurrence !== "NONE" ? v.recurrence : "MONTHLY",
  );

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    defaultValue: v[name],
    "aria-invalid": err[name] || undefined,
    "aria-describedby": err[name] ? `${id}-${name}-err` : undefined,
  });
  const { defaultValue: _unused, ...amountProps } = field("amount");
  void _unused;

  const fieldError = (name: string, key: ErrorKey) =>
    err[name] ? (
      <p className="error" id={`${id}-${name}-err`} role="alert">{t(`invalid.${key}`)}</p>
    ) : null;

  const person = kind === "PERSON";
  const purposeDefault = (DONATION_PURPOSES as readonly string[]).includes(requestedPurpose)
    ? requestedPurpose
    : (v.purpose ?? "GENERAL");

  return (
    <form
      className="donate-form"
      action={formAction}
      aria-describedby={state.errors || state.error ? `${id}-err` : undefined}
    >
      <ErrorSummary state={state} id={`${id}-err`} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="recurrence" value={temporary ? frequency : "NONE"} />
      <Honeypot />

      <fieldset>
        <legend>{t("sections.donation")}</legend>

        <div className="field">
          <span className="label" id={`${id}-mode`}>{t("fields.mode")}</span>
          <div className="segmented" role="radiogroup" aria-labelledby={`${id}-mode`}>
            <label className={`segment${!temporary ? " is-active" : ""}`}>
              <input type="radio" name="mode" value="ONCE" checked={!temporary} onChange={() => setTemporary(false)} />
              <span className="segment-title">{t("fields.modeOnce")}</span>
              <span className="segment-help">{t("fields.modeOnceHelp")}</span>
            </label>
            <label className={`segment${temporary ? " is-active" : ""}`}>
              <input type="radio" name="mode" value="TEMPORARY" checked={temporary} onChange={() => setTemporary(true)} />
              <span className="segment-title">{t("fields.modeTemporary")}</span>
              <span className="segment-help">{t("fields.modeTemporaryHelp")}</span>
            </label>
          </div>
        </div>

        <div className={`reveal${temporary ? " is-open" : ""}`} aria-hidden={!temporary}>
          <div className="reveal-inner">
            <div className="field" role="radiogroup" aria-labelledby={`${id}-freq`}>
              <span className="label" id={`${id}-freq`}>{t("fields.frequency")}</span>
              <div className="pills">
                {FREQUENCIES.map(([value, key]) => (
                  <label className={`pill${frequency === value ? " is-active" : ""}`} key={value}>
                    <input
                      type="radio"
                      name="frequency"
                      value={value}
                      checked={frequency === value}
                      onChange={() => setFrequency(value)}
                      disabled={!temporary}
                    />
                    {t(`fields.${key}`)}
                  </label>
                ))}
              </div>
              <p className="hint">{t("fields.frequencyHelp")}</p>
            </div>
          </div>
        </div>

        <div className="field" role="radiogroup" aria-labelledby={`${id}-quick`}>
          <span className="label" id={`${id}-quick`}>{t("fields.quickAmount")}</span>
          <div className="pills">
            {PRESETS.map((p) => (
              <label className={`pill${preset === p ? " is-active" : ""}`} key={p}>
                <input type="radio" name="preset" value={p} checked={preset === p} onChange={() => setPreset(p)} />
                {p} €
              </label>
            ))}
            <label className={`pill${preset === "other" ? " is-active" : ""}`}>
              <input type="radio" name="preset" value="other" checked={preset === "other"} onChange={() => setPreset("other")} />
              {t("fields.other")}
            </label>
          </div>
        </div>
        <div className="field">
          <label htmlFor={`${id}-amount`}>{t("fields.amount")} *</label>
          <input
            type="number"
            inputMode="decimal"
            min={1}
            max={100000}
            step="0.01"
            required
            {...amountProps}
            {...(preset === "other" ? { defaultValue: v.amount } : { value: preset, readOnly: true })}
          />
          {fieldError("amount", "amount")}
        </div>
        <div className="field">
          <label htmlFor={`${id}-purpose`}>{t("fields.purpose")}</label>
          <select key={`purpose-${v.purpose ?? ""}`} id={`${id}-purpose`} name="purpose" defaultValue={purposeDefault}>
            {DONATION_PURPOSES.map((p) => (
              <option key={p} value={p}>{t(`purposes.${p}`)}</option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t("sections.contact")}</legend>
        <div className="field">
          <label htmlFor={`${id}-email`}>{t("fields.email")} *</label>
          <input type="email" required autoComplete="email" {...field("email")} />
          {fieldError("email", "email")}
        </div>
      </fieldset>

      <details className="fiscal" open>
        <summary>
          <span className="fiscal-title">{t("sections.fiscal")}</span>
          <span className="badge badge-amber">{t("sections.fiscalBadge")}</span>
        </summary>
        <div className="fiscal-body">
          <p className="legal-note" id={`${id}-law`}>{t("fiscal.law")}</p>
          <ul className="legal-list">
            <li>{t("fiscal.person")}</li>
            <li>{t("fiscal.company")}</li>
            <li>{t("fiscal.foreign")}</li>
          </ul>

          <div className="field" role="radiogroup" aria-labelledby={`${id}-kind`}>
            <span className="label" id={`${id}-kind`}>{t("fields.kind")}</span>
            <div className="choices two">
              {(["PERSON", "COMPANY"] as const).map((k) => (
                <label className="choice" key={k}>
                  <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                  {k === "PERSON" ? t("fields.kindPerson") : t("fields.kindCompany")}
                </label>
              ))}
            </div>
          </div>

          {person ? (
            <>
              <div className="field">
                <label htmlFor={`${id}-givenName`}>{t("fields.givenName")} *</label>
                <input type="text" required autoComplete="given-name" {...field("givenName")} />
                {fieldError("givenName", "required")}
              </div>
              <div className="field">
                <label htmlFor={`${id}-surname1`}>{t("fields.surname1")} *</label>
                <input type="text" required autoComplete="family-name" {...field("surname1")} />
                {fieldError("surname1", "required")}
              </div>
              <div className="field">
                <label htmlFor={`${id}-surname2`}>{t("fields.surname2")}</label>
                <input type="text" autoComplete="additional-name" {...field("surname2")} />
              </div>
            </>
          ) : (
            <div className="field">
              <label htmlFor={`${id}-fullName`}>{t("fields.fullNameCompany")} *</label>
              <input type="text" required autoComplete="organization" {...field("fullName")} />
              {fieldError("fullName", "required")}
            </div>
          )}

          <div className="field">
            <label htmlFor={`${id}-taxId`}>{person ? t("fields.taxIdPerson") : t("fields.taxIdCompany")} *</label>
            <input
              type="text"
              required
              autoComplete="off"
              spellCheck={false}
              {...field("taxId")}
              aria-describedby={[`${id}-taxId-help`, err.taxId ? `${id}-taxId-err` : ""].join(" ").trim()}
            />
            <p className="hint" id={`${id}-taxId-help`}>{person ? t("fields.taxIdPersonHelp") : t("fields.taxIdCompanyHelp")}</p>
            {fieldError("taxId", "taxId")}
          </div>
          <div className="field">
            <label htmlFor={`${id}-address`}>{t("fields.address")} *</label>
            <input type="text" required autoComplete="street-address" {...field("address")} />
            {fieldError("address", "required")}
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor={`${id}-postalCode`}>{t("fields.postalCode")} *</label>
              <input
                type="text"
                required
                inputMode="numeric"
                pattern="\d{5}"
                maxLength={5}
                autoComplete="postal-code"
                {...field("postalCode")}
              />
              {fieldError("postalCode", "postalCode")}
            </div>
            <div className="field">
              <label htmlFor={`${id}-province`}>{t("fields.province")} *</label>
              {/* key: React does not re-apply defaultValue of a <select> after the action resets the form */}
              <select key={`province-${v.province ?? ""}`} required autoComplete="address-level1" {...field("province")} defaultValue={v.province ?? ""}>
                <option value="" disabled>{t("fields.provincePlaceholder")}</option>
                {PROVINCES.map((p) => (
                  <option key={p.code} value={p.code}>{p.name}</option>
                ))}
              </select>
              {fieldError("province", "province")}
            </div>
          </div>
          <p className="hint">{t("fields.provinceHelp")}</p>
        </div>
      </details>

      <fieldset>
        <legend>{t("sections.method")}</legend>
        <div className="choices two">
          {METHODS.map((m, i) => (
            <label className="choice" key={m}>
              <input type="radio" name="method" value={m} defaultChecked={(v.method ?? "BIZUM") === m} required={i === 0} />
              {t(`methods.${m}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <ConsentField id={id} invalid={err.consent} />
      <div className="field">
        <div className="choice">
          <input type="checkbox" id={`${id}-share`} name="shareData" defaultChecked={v.shareData === "on"} aria-describedby={`${id}-share-help`} />
          <label htmlFor={`${id}-share`} style={{ fontWeight: 400 }}>{c("shareLabel")}</label>
        </div>
        <p className="hint" id={`${id}-share-help`}>{c("shareHelp")}</p>
      </div>
      <button className="btn cta big" type="submit" disabled={pending}>{t("submit")}</button>
    </form>
  );
}
