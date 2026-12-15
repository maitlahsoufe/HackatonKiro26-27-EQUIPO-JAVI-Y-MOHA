import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  adminCancelSubscription,
  adminLogout,
  confirmTransfer,
  failPendingAction,
  issueAnnualAction,
  issueCertificateAction,
  refundAction,
} from "@/app/actions/admin";
import EntityForm from "@/components/EntityForm";
import ManualDonationForm from "@/components/ManualDonationForm";
import { getDb } from "@/server/db";
import { formatEuros } from "@/server/donations";
import { donorYearRows } from "@/server/exports";
import { getEntity } from "@/server/queries";
import { getAdmin } from "@/server/session";
import { maskEmail, maskTaxId } from "@/server/validation/taxId";

export const metadata = { robots: { index: false } };
export const dynamic = "force-dynamic";

interface DonationListRow {
  id: number;
  reference: string;
  donated_at: string;
  amount_cents: number;
  method: string;
  status: string;
  recurrence: string;
  subscription_status: string | null;
  full_name: string;
  tax_id: string;
  cert_token: string | null;
}

interface DonorListRow {
  id: number;
  full_name: string;
  tax_id: string;
  email: string;
  total_cents: number;
  years: string | null;
}

function Table({ caption, head, children, empty }: { caption: string; head: string[]; children: React.ReactNode[]; empty: string }) {
  return (
    <section aria-labelledby={`h-${caption}`}>
      <h2 id={`h-${caption}`}>{caption}</h2>
      {children.length === 0 ? (
        <p>{empty}</p>
      ) : (
        <div className="table-wrap">
          <table className="stack">
            <thead>
              <tr>{head.map((h) => <th scope="col" key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  if (!(await getAdmin())) redirect(`/${locale}/admin/login`);

  const t = await getTranslations("admin");
  const td = await getTranslations("donate");
  const ts = await getTranslations("scholarships");
  const db = getDb();
  const entity = getEntity();
  const fmtDate = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));

  const donations = db
    .prepare(
      `SELECT d.id, d.reference, d.donated_at, d.amount_cents, d.method, d.status, d.recurrence, d.subscription_status, o.full_name, o.tax_id,
              (SELECT c.access_token FROM certificate c
                WHERE c.donor_id = d.donor_id
                  AND (c.donation_id = d.id OR (c.kind = 'ANNUAL' AND c.year = CAST(substr(d.donated_at,1,4) AS INTEGER)))
                ORDER BY (c.kind = 'ANNUAL') DESC LIMIT 1) AS cert_token
       FROM donation d JOIN donor o ON o.id = d.donor_id
       ORDER BY d.created_at DESC LIMIT 100`,
    )
    .all() as DonationListRow[];

  const donors = db
    .prepare(
      `SELECT o.id, o.full_name, o.tax_id, o.email,
              COALESCE(SUM(CASE WHEN d.status='COMPLETED' THEN d.amount_cents END),0) AS total_cents,
              GROUP_CONCAT(DISTINCT CASE WHEN d.status='COMPLETED' THEN substr(d.donated_at,1,4) END) AS years
       FROM donor o LEFT JOIN donation d ON d.donor_id = o.id
       WHERE o.erased_at IS NULL GROUP BY o.id ORDER BY o.id DESC LIMIT 100`,
    )
    .all() as DonorListRow[];

  const annual = db.prepare("SELECT donor_id, year, access_token FROM certificate WHERE kind='ANNUAL'").all() as {
    donor_id: number;
    year: number;
    access_token: string;
  }[];

  const model182Years = [
    ...new Set([
      new Date().getUTCFullYear(),
      ...(db.prepare("SELECT DISTINCT substr(donated_at,1,4) AS y FROM donation WHERE status='COMPLETED'").all() as { y: string }[]).map((r) => Number(r.y)),
    ]),
  ].sort((a, b) => b - a);
  const requestedYear = Number(query.year);
  const fiscalYear = model182Years.includes(requestedYear) ? requestedYear : model182Years[0];
  const fiscalRows = donorYearRows(db, fiscalYear);
  const fiscalTotal = fiscalRows.reduce((sum, r) => sum + r.totalCents, 0);
  const volunteers = db.prepare("SELECT * FROM volunteer_application ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];
  const volunteerDocs = db
    .prepare("SELECT id, volunteer_id, original_name FROM volunteer_document ORDER BY id")
    .all() as { id: number; volunteer_id: number; original_name: string }[];
  const scholarships = db.prepare("SELECT * FROM scholarship_request ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];
  const messages = db.prepare("SELECT * FROM contact_message ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];
  const teams = db.prepare("SELECT * FROM team_request ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];
  const requests = db.prepare("SELECT * FROM data_request ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];

  return (
    <>
      <div className="actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1>{t("title")}</h1>
        <form action={adminLogout}>
          <input type="hidden" name="locale" value={locale} />
          <button className="btn secondary" type="submit">{t("logout")}</button>
        </form>
      </div>
      <p className="small">{t("dataNote")}</p>

      <section aria-labelledby="entity-h">
        <h2 id="entity-h">{t("entity")}</h2>
        {!entity && <p className="alert" role="alert">{t("entityIncomplete")}</p>}
        <EntityForm entity={entity} />
      </section>
      <section aria-labelledby="m182-h">
        <h2 id="m182-h">{t("model182Title")}</h2>
        <p>{t("model182Text")}</p>
        <form method="get" className="year-filter" aria-label={t("year")}>
          <div className="field">
            <label htmlFor="m182-year">{t("year")}</label>
            <select id="m182-year" name="year" defaultValue={String(fiscalYear)}>
              {model182Years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button className="btn secondary" type="submit">{t("filter")}</button>
        </form>
        <p className="actions">
          <a className="btn" href={`/api/admin/model182?year=${fiscalYear}`}>{t("exportM182")}</a>
          <a className="btn cta" href={`/api/admin/donors-csv?year=${fiscalYear}`}>{t("exportCsv")}</a>
        </p>
        <p className="small">{t("groupedNote", { count: fiscalRows.length, total: formatEuros(fiscalTotal, locale) })}</p>
        {fiscalRows.length === 0 ? (
          <p>{t("empty")}</p>
        ) : (
          <div className="table-wrap">
            <table className="stack">
              <caption className="visually-hidden">{t("model182Title")} {fiscalYear}</caption>
              <thead>
                <tr>
                  <th scope="col">NIF</th>
                  <th scope="col">{t("name2")}</th>
                  <th scope="col">{t("postalCode")}</th>
                  <th scope="col">{t("amount")}</th>
                  <th scope="col">{t("donationKinds")}</th>
                  <th scope="col">{t("fiscalRecurrence")}</th>
                  <th scope="col">%</th>
                </tr>
              </thead>
              <tbody>
                {fiscalRows.map((r) => (
                  <tr key={r.taxId}>
                    <td data-label="NIF">{maskTaxId(r.taxId)}</td>
                    <td data-label={t("name2")}>{r.name}</td>
                    <td data-label={t("postalCode")}>{r.postalCode || "-"}</td>
                    <td data-label={t("amount")}>{formatEuros(r.totalCents, locale)}</td>
                    <td data-label={t("donationKinds")}>{r.once} {t("onceShort")} · {r.temporary} {t("temporaryShort")}</td>
                    <td data-label={t("fiscalRecurrence")}>
                      <span className={`badge ${r.recurrent ? "badge-teal" : "badge-amber"}`}>{r.recurrent ? t("yes") : t("no")}</span>
                    </td>
                    <td data-label="%">{r.percentage} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="manual-h">
        <h2 id="manual-h">{t("manualTitle")}</h2>
        <ManualDonationForm donors={donors.map((o) => ({ id: o.id, label: `${o.full_name} (${maskTaxId(o.tax_id)})` }))} />
      </section>
      <Table
        caption={t("donations")}
        empty={t("empty")}
        head={[t("date"), t("ref"), t("donor"), t("amount"), t("method"), t("status"), t("actions")]}
      >
        {donations.map((d) => (
          <tr key={d.id}>
            <td data-label={t("date")}>{fmtDate(d.donated_at)}</td>
            <td data-label={t("ref")}>{d.reference}</td>
            <td data-label={t("donor")}>{d.full_name}<br /><span className="small">{maskTaxId(d.tax_id)}</span></td>
            <td data-label={t("amount")}>{formatEuros(d.amount_cents, locale)}</td>
            <td data-label={t("method")}>{td(`methods.${d.method}` as "methods.BIZUM")}</td>
            <td data-label={t("status")}>{td(`status.${d.status}` as "status.PENDING")}</td>
            <td data-label={t("actions")}>
              {d.status === "PENDING" && (
                <>
                  <form action={confirmTransfer}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="donationId" value={d.id} />
                    <button className="btn" type="submit">{t("confirm")}</button>
                  </form>
                  <form action={failPendingAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="donationId" value={d.id} />
                    <button className="btn danger" type="submit">{t("cancelPending")}</button>
                  </form>
                </>
              )}
              {d.status === "COMPLETED" && d.recurrence !== "NONE" && d.subscription_status === "ACTIVE" && (
                <form action={adminCancelSubscription}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="donationId" value={d.id} />
                  <button className="btn secondary" type="submit">{t("cancelSub")}</button>
                </form>
              )}
              {d.status === "COMPLETED" && (
                <form action={refundAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="donationId" value={d.id} />
                  <button className="btn danger" type="submit">{t("refund")}</button>
                </form>
              )}
              {d.status === "COMPLETED" && !d.cert_token && (
                <form action={issueCertificateAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="donationId" value={d.id} />
                  <button className="btn" type="submit">{t("issue")}</button>
                </form>
              )}
              {d.cert_token && (
                <a href={`/${locale}/certificate/${d.cert_token}`}>{t("viewCertificate")}</a>
              )}
            </td>
          </tr>
        ))}
      </Table>

      <Table caption={t("donors")} empty={t("empty")} head={[t("name2"), "NIF", t("email2"), t("amount"), t("annual")]}>
        {donors.map((o) => (
          <tr key={o.id}>
            <td data-label={t("name2")}>{o.full_name}</td>
            <td data-label="NIF">{maskTaxId(o.tax_id)}</td>
            <td data-label={t("email2")}>{maskEmail(o.email)}</td>
            <td data-label={t("amount")}>{formatEuros(o.total_cents, locale)}</td>
            <td data-label={t("annual")}>
              {(o.years ?? "").split(",").filter(Boolean).map((y) => {
                const existing = annual.find((a) => a.donor_id === o.id && String(a.year) === y);
                return existing ? (
                  <div key={y}><a href={`/${locale}/certificate/${existing.access_token}`}>{y}</a></div>
                ) : (
                  <form action={issueAnnualAction} key={y}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="donorId" value={o.id} />
                    <input type="hidden" name="year" value={y} />
                    <button className="btn secondary" type="submit">{t("issue")} {y}</button>
                  </form>
                );
              })}
            </td>
          </tr>
        ))}
      </Table>

      <Table caption={t("volunteers")} empty={t("empty")} head={[t("name2"), t("email2"), t("sport"), t("city"), t("date"), t("documents")]}>
        {volunteers.map((v) => (
          <tr key={v.id}>
            <td data-label={t("name2")}>{v.full_name}</td>
            <td data-label={t("email2")}>{maskEmail(v.email)}</td>
            <td data-label={t("sport")}>{v.sport}</td>
            <td data-label={t("city")}>{v.city}</td>
            <td data-label={t("date")}>{fmtDate(v.created_at)}</td>
            <td data-label={t("documents")}>
              {volunteerDocs.filter((d) => String(d.volunteer_id) === String(v.id)).map((d) => (
                <div key={d.id}><a href={`/api/admin/volunteer-document/${d.id}`}>{d.original_name}</a></div>
              ))}
            </td>
          </tr>
        ))}
      </Table>

      <Table caption={t("scholarships")} empty={t("empty")} head={[t("childName"), t("scholarshipKind"), t("sport"), t("email2"), t("date")]}>
        {scholarships.map((s) => (
          <tr key={s.id}>
            <td data-label={t("childName")}>{s.child_name}</td>
            <td data-label={t("scholarshipKind")}>{ts(`types.${s.kind}.name` as "types.LODGING.name")}</td>
            <td data-label={t("sport")}>{s.sport}</td>
            <td data-label={t("email2")}>{maskEmail(s.guardian_email)}</td>
            <td data-label={t("date")}>{fmtDate(s.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("messages")} empty={t("empty")} head={[t("name2"), t("email2"), t("subject"), t("date")]}>
        {messages.map((m) => (
          <tr key={m.id}>
            <td data-label={t("name2")}>{m.full_name}</td>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label={t("subject")}>{m.subject}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("teamRequests")} empty={t("empty")} head={[t("team"), t("sport"), t("city"), t("email2"), t("date")]}>
        {teams.map((m) => (
          <tr key={m.id}>
            <td data-label={t("team")}>{m.team_name}</td>
            <td data-label={t("sport")}>{m.sport}</td>
            <td data-label={t("city")}>{m.city}</td>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("dataRequests")} empty={t("empty")} head={[t("email2"), t("type"), t("status"), t("date")]}>
        {requests.map((m) => (
          <tr key={m.id}>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label={t("type")}>{m.type}</td>
            <td data-label={t("status")}>{m.status}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
