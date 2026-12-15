import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { adminLogout, confirmTransfer, issueAnnualAction, issueCertificateAction } from "@/app/actions/admin";
import EntityForm from "@/components/EntityForm";
import { getDb } from "@/server/db";
import { formatEuros } from "@/server/donations";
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

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getAdmin())) redirect(`/${locale}/admin/login`);

  const t = await getTranslations("admin");
  const td = await getTranslations("donate");
  const db = getDb();
  const entity = getEntity();
  const fmtDate = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));

  const donations = db
    .prepare(
      `SELECT d.id, d.reference, d.donated_at, d.amount_cents, d.method, d.status, o.full_name, o.tax_id, c.access_token AS cert_token
       FROM donation d JOIN donor o ON o.id = d.donor_id LEFT JOIN certificate c ON c.donation_id = d.id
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
  const volunteers = db.prepare("SELECT * FROM volunteer_application ORDER BY id DESC LIMIT 50").all() as Record<string, string>[];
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
        <form action="/api/admin/model182" method="get">
          <div className="field">
            <label htmlFor="m182-year">{t("year")}</label>
            <select id="m182-year" name="year" defaultValue={String(model182Years[0])}>
              {model182Years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button className="btn" type="submit">{t("exportM182")}</button>
        </form>
      </section>

      <Table
        caption={t("donations")}
        empty={t("empty")}
        head={[t("date"), "Ref.", t("donor"), t("amount"), t("method"), t("status"), t("actions")]}
      >
        {donations.map((d) => (
          <tr key={d.id}>
            <td data-label={t("date")}>{fmtDate(d.donated_at)}</td>
            <td data-label="Ref.">{d.reference}</td>
            <td data-label={t("donor")}>{d.full_name}<br /><span className="small">{maskTaxId(d.tax_id)}</span></td>
            <td data-label={t("amount")}>{formatEuros(d.amount_cents, locale)}</td>
            <td data-label={t("method")}>{td(`methods.${d.method}` as "methods.BIZUM")}</td>
            <td data-label={t("status")}>{td(`status.${d.status}` as "status.PENDING")}</td>
            <td data-label={t("actions")}>
              {d.method === "TRANSFER" && d.status === "PENDING" && (
                <form action={confirmTransfer}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="donationId" value={d.id} />
                  <button className="btn" type="submit">{t("confirm")}</button>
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

      <Table caption={t("volunteers")} empty={t("empty")} head={[t("name2"), t("email2"), t("sport"), t("city"), t("date")]}>
        {volunteers.map((v) => (
          <tr key={v.id}>
            <td data-label={t("name2")}>{v.full_name}</td>
            <td data-label={t("email2")}>{maskEmail(v.email)}</td>
            <td data-label={t("sport")}>{v.sport}</td>
            <td data-label={t("city")}>{v.city}</td>
            <td data-label={t("date")}>{fmtDate(v.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("messages")} empty={t("empty")} head={[t("name2"), t("email2"), "Asunto", t("date")]}>
        {messages.map((m) => (
          <tr key={m.id}>
            <td data-label={t("name2")}>{m.full_name}</td>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label="Asunto">{m.subject}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("teamRequests")} empty={t("empty")} head={["Equipo", t("sport"), t("city"), t("email2"), t("date")]}>
        {teams.map((m) => (
          <tr key={m.id}>
            <td data-label="Equipo">{m.team_name}</td>
            <td data-label={t("sport")}>{m.sport}</td>
            <td data-label={t("city")}>{m.city}</td>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>

      <Table caption={t("dataRequests")} empty={t("empty")} head={[t("email2"), "Tipo", t("status"), t("date")]}>
        {requests.map((m) => (
          <tr key={m.id}>
            <td data-label={t("email2")}>{maskEmail(m.email)}</td>
            <td data-label="Tipo">{m.type}</td>
            <td data-label={t("status")}>{m.status}</td>
            <td data-label={t("date")}>{fmtDate(m.created_at)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
