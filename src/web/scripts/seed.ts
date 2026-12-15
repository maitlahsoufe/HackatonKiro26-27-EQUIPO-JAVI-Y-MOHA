/**
 * Loads synthetic demo data. All names, tax ids and emails are fictitious.
 * Usage: npm run seed
 * Admin password comes from ADMIN_PASSWORD; if missing, a random one is generated and printed once.
 */
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { getDb } from "../server/db";
import {
  completeDonation,
  createDonation,
  issueAnnualCertificate,
  issueCertificate,
  recordConsent,
  upsertDonor,
  type PaymentMethod,
} from "../server/donations";

const db = getDb();

if ((db.prepare("SELECT COUNT(*) c FROM donor").get() as { c: number }).c > 0) {
  console.log("Database already has data. Delete data/app.db to reseed.");
  process.exit(0);
}

db.prepare(
  `INSERT OR REPLACE INTO entity (id,name,tax_id,law49_regime,address,iban,bizum_phone,contact_email,contact_person,contact_phone)
   VALUES (1,'Fair Play Kids','G12345674',1,'Calle Demo 1, 28000 Madrid','ES9121000418450200051332','600000000','info@fairplaykids.example','GARCIA LOPEZ MARIA','910000000')`,
).run();

const adminEmail = process.env.ADMIN_EMAIL ?? "admin@fairplaykids.example";
const password = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
db.prepare("INSERT OR REPLACE INTO admin_user (email, password_hash) VALUES (?, ?)").run(
  adminEmail,
  bcrypt.hashSync(password, 12),
);

const donors = [
  { kind: "PERSON", fullName: "Lucía Ejemplo Prueba", givenName: "Lucía", surname1: "Ejemplo", surname2: "Prueba", provinceCode: "28", taxId: "12345678Z", email: "lucia@example.org", address: "Calle Ficticia 1, 28001 Madrid", locale: "es" },
  { kind: "PERSON", fullName: "Jordi Demo Test", givenName: "Jordi", surname1: "Demo", surname2: "Test", provinceCode: "08", taxId: "00000000T", email: "jordi@example.org", address: "Carrer Fictici 2, 08001 Barcelona", locale: "ca" },
  { kind: "PERSON", fullName: "Amaia Muestra Falsa", givenName: "Amaia", surname1: "Muestra", surname2: "Falsa", provinceCode: "48", taxId: "X1234567L", email: "amaia@example.org", address: "Kale Faltsua 3, 48001 Bilbao", locale: "eu" },
  { kind: "COMPANY", fullName: "Ferretería Demo S.L.", provinceCode: "46", taxId: "B12345674", email: "contacto@demo-sl.example", address: "Polígono Falso 4, 46001 Valencia", locale: "es" },
] as const;

const plan: { donor: number; cents: number; method: PaymentMethod; date: string; done: boolean }[] = [
  { donor: 0, cents: 5000, method: "BIZUM", date: "2025-03-10", done: true },
  { donor: 0, cents: 5000, method: "BIZUM", date: "2025-09-10", done: true },
  { donor: 0, cents: 10000, method: "GOOGLE_PAY", date: "2026-02-14", done: true },
  { donor: 1, cents: 2500, method: "APPLE_PAY", date: "2026-03-01", done: true },
  { donor: 2, cents: 15000, method: "TRANSFER", date: "2026-04-20", done: true },
  { donor: 3, cents: 100000, method: "TRANSFER", date: "2026-05-05", done: true },
  { donor: 1, cents: 3000, method: "TRANSFER", date: "2026-11-02", done: false },
];

const ids = donors.map((d) => {
  const id = upsertDonor(db, { ...d }, new Date("2025-01-01"));
  recordConsent(db, "donor", id, "donation", new Date("2025-01-01"));
  return id;
});

for (const p of plan) {
  const when = new Date(`${p.date}T10:00:00Z`);
  const d = createDonation(db, { donorId: ids[p.donor], amountCents: p.cents, method: p.method, recurrence: "NONE" }, when);
  if (p.done) {
    completeDonation(db, d.reference, `seed_${d.reference}`, when);
    issueCertificate(db, d.id, when);
  }
}
issueAnnualCertificate(db, ids[0], 2025, new Date("2026-01-15T10:00:00Z"));

console.log("Seed loaded.");
console.log(`Admin: ${adminEmail}`);
if (!process.env.ADMIN_PASSWORD) console.log(`Generated admin password (shown once): ${password}`);
