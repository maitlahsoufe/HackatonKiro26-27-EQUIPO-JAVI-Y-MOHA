import fs from "node:fs";
import path from "node:path";
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";
import type { CertificateRow, HistoryRow } from "../donations";
import { PROVINCES } from "../provinces";

const PURPLE = rgb(0x6a / 255, 0x1b / 255, 0x9a / 255);
const TEAL = rgb(0x00 / 255, 0x89 / 255, 0x7b / 255);
const TEXT = rgb(0.12, 0.1, 0.29);
const MUTED = rgb(0.29, 0.27, 0.41);
const LINE = rgb(0.9, 0.88, 0.93);
const WHITE = rgb(1, 1, 1);

const PAGE = { w: 595.28, h: 841.89 };
const MARGIN = 48;
const MOTTO = "DEPORTE \u2022 IGUALDAD \u2022 INCLUSI\u00d3N";

export interface CertificatePdfInput {
  certificate: CertificateRow;
  entity: { name: string; tax_id: string; address: string };
  donor: { full_name: string; tax_id: string; address: string; postal_code: string | null; province_code: string | null };
  /** Donations covered by this certificate (one for a single certificate, a year for an annual one). */
  certified: { amount_cents: number; donated_at: string }[];
  history: { rows: HistoryRow[]; totalCents: number };
  verifyUrl: string;
}

const euros = (cents: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100).replace(/\u00a0/g, " ");

const date = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" }).format(new Date(iso));

const FREQUENCY: Record<string, string> = {
  NONE: "\u00danica",
  MONTHLY: "Temporal (mensual)",
  QUARTERLY: "Temporal (trimestral)",
  YEARLY: "Temporal (anual)",
};

/** The standard PDF fonts only cover Latin-1: anything else is replaced so drawing never throws. */
function safe(font: PDFFont, text: string): string {
  let out = "";
  for (const ch of text.replace(/\s+/g, " ")) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += "?";
    }
  }
  return out;
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of safe(font, text).split(" ")) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) > width && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadLogo(): Buffer | null {
  const file = path.join(process.cwd(), "public", "img", "fpk-logo.jpg");
  return fs.existsSync(file) ? fs.readFileSync(file) : null;
}

export async function buildCertificatePdf(input: CertificatePdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { certificate: cert, entity, donor } = input;
  pdf.setTitle(`${cert.number} - Certificado de donaci\u00f3n`);
  pdf.setAuthor(entity.name);
  pdf.setSubject("Certificado de donaci\u00f3n. Ley 49/2002");

  let page: PDFPage = pdf.addPage([PAGE.w, PAGE.h]);
  let y = PAGE.h;

  // Brand header (purple) with the logo on a white tile.
  const headerH = 118;
  page.drawRectangle({ x: 0, y: PAGE.h - headerH, width: PAGE.w, height: headerH, color: PURPLE });
  const logoBytes = loadLogo();
  if (logoBytes) {
    const logo = await pdf.embedJpg(logoBytes);
    page.drawRectangle({ x: MARGIN, y: PAGE.h - headerH + 11, width: 96, height: 96, color: WHITE, borderColor: WHITE });
    page.drawImage(logo, { x: MARGIN + 4, y: PAGE.h - headerH + 15, width: 88, height: 88 });
  }
  const textX = MARGIN + 116;
  page.drawText(cert.kind === "ANNUAL" ? "CERTIFICADO ANUAL DE DONACIONES" : "CERTIFICADO DE DONACI\u00d3N", {
    x: textX, y: PAGE.h - 52, size: 17, font: bold, color: WHITE,
  });
  page.drawText(safe(bold, entity.name), { x: textX, y: PAGE.h - 74, size: 12, font: regular, color: WHITE });
  page.drawText(`N.\u00ba ${cert.number}  |  Emitido el ${date(cert.issued_at)}`, {
    x: textX, y: PAGE.h - 94, size: 9.5, font: regular, color: WHITE,
  });
  // Motto strip (teal).
  page.drawRectangle({ x: 0, y: PAGE.h - headerH - 24, width: PAGE.w, height: 24, color: TEAL });
  const mottoW = bold.widthOfTextAtSize(MOTTO, 10);
  page.drawText(MOTTO, { x: (PAGE.w - mottoW) / 2, y: PAGE.h - headerH - 16, size: 10, font: bold, color: WHITE });
  y = PAGE.h - headerH - 24 - 28;

  const contentW = PAGE.w - MARGIN * 2;
  const newPage = () => {
    page = pdf.addPage([PAGE.w, PAGE.h]);
    page.drawRectangle({ x: 0, y: PAGE.h - 14, width: PAGE.w, height: 14, color: PURPLE });
    y = PAGE.h - 48;
  };
  const ensure = (needed: number) => {
    if (y - needed < 70) newPage();
  };
  const heading = (label: string) => {
    ensure(40);
    page.drawText(label.toUpperCase(), { x: MARGIN, y, size: 9.5, font: bold, color: PURPLE });
    y -= 6;
    page.drawLine({ start: { x: MARGIN, y }, end: { x: MARGIN + contentW, y }, thickness: 0.8, color: LINE });
    y -= 15;
  };
  const paragraph = (text: string, size = 10, font = regular, color = TEXT) => {
    for (const line of wrap(font, text, size, contentW)) {
      ensure(size + 6);
      page.drawText(line, { x: MARGIN, y, size, font, color });
      y -= size + 4;
    }
    y -= 4;
  };

  const province = PROVINCES.find((p) => p.code === donor.province_code)?.name;
  heading("Entidad beneficiaria");
  paragraph(`${entity.name}. NIF: ${entity.tax_id}. ${entity.address}`);
  heading("Persona donante");
  paragraph(`${donor.full_name}. NIF: ${donor.tax_id}.`, 10, bold);
  paragraph(
    `Domicilio fiscal: ${donor.address}. C\u00f3digo postal: ${donor.postal_code ?? "no consta"}${province ? `. Provincia: ${province}` : ""}.`,
  );

  heading("Certificaci\u00f3n");
  const certifiedTotal = input.certified.reduce((sum, d) => sum + d.amount_cents, 0);
  paragraph(
    cert.kind === "ANNUAL"
      ? `${entity.name}, con NIF ${entity.tax_id}, certifica que ha recibido de la persona donante donaciones por un importe total de ${euros(certifiedTotal)} durante el ejercicio ${cert.year}.`
      : `${entity.name}, con NIF ${entity.tax_id}, certifica que ha recibido de la persona donante una donaci\u00f3n de ${euros(certifiedTotal)} el ${date(input.certified[0].donated_at)}.`,
  );
  paragraph(
    "La entidad certificante est\u00e1 incluida entre las entidades beneficiarias del mecenazgo reguladas en el t\u00edtulo III de la Ley 49/2002, de 23 de diciembre, de r\u00e9gimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.",
  );
  paragraph("La donaci\u00f3n es de car\u00e1cter irrevocable, de acuerdo con el art\u00edculo 24 de la Ley 49/2002.");

  // Cumulative history table.
  heading("Hist\u00f3rico de donaciones");
  const cols = [
    { label: "Fecha", x: MARGIN + 8, w: 120 },
    { label: "Referencia", x: MARGIN + 130, w: 120 },
    { label: "Tipo", x: MARGIN + 250, w: 130 },
    { label: "Importe", x: MARGIN + contentW - 8, w: 0, right: true },
  ];
  const drawHead = () => {
    ensure(40);
    page.drawRectangle({ x: MARGIN, y: y - 6, width: contentW, height: 20, color: TEAL });
    for (const c of cols) {
      const label = c.label;
      const x = c.right ? c.x - bold.widthOfTextAtSize(label, 9.5) : c.x;
      page.drawText(label, { x, y: y, size: 9.5, font: bold, color: WHITE });
    }
    y -= 24;
  };
  drawHead();
  input.history.rows.forEach((row, i) => {
    if (y - 20 < 70) {
      newPage();
      drawHead();
    }
    if (i % 2 === 1) page.drawRectangle({ x: MARGIN, y: y - 6, width: contentW, height: 18, color: rgb(0.97, 0.96, 0.99) });
    const amount = euros(row.amount_cents);
    page.drawText(new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeZone: "Europe/Madrid" }).format(new Date(row.donated_at)), {
      x: cols[0].x, y, size: 9.5, font: regular, color: TEXT,
    });
    page.drawText(row.reference, { x: cols[1].x, y, size: 9.5, font: regular, color: TEXT });
    page.drawText(FREQUENCY[row.recurrence] ?? row.recurrence, {
      x: cols[2].x, y, size: 9.5, font: row.recurrence === "NONE" ? regular : bold, color: row.recurrence === "NONE" ? TEXT : TEAL,
    });
    page.drawText(amount, { x: cols[3].x - regular.widthOfTextAtSize(amount, 9.5), y, size: 9.5, font: regular, color: TEXT });
    y -= 18;
  });
  if (input.history.rows.length === 0) paragraph("Sin donaciones completadas.");

  ensure(40);
  page.drawLine({ start: { x: MARGIN, y: y + 8 }, end: { x: MARGIN + contentW, y: y + 8 }, thickness: 1.2, color: PURPLE });
  y -= 8;
  page.drawText("IMPORTE TOTAL ACUMULADO", { x: MARGIN + 8, y, size: 11, font: bold, color: PURPLE });
  const total = euros(input.history.totalCents);
  page.drawText(total, { x: MARGIN + contentW - 8 - bold.widthOfTextAtSize(total, 13), y: y - 1, size: 13, font: bold, color: PURPLE });
  y -= 34;

  ensure(60);
  paragraph(`C\u00f3digo de verificaci\u00f3n: ${cert.verify_code}. Puedes comprobar su autenticidad en ${input.verifyUrl}`, 9, regular, MUTED);

  // Footer on every page.
  pdf.getPages().forEach((p, i, all) => {
    p.drawLine({ start: { x: MARGIN, y: 44 }, end: { x: PAGE.w - MARGIN, y: 44 }, thickness: 0.6, color: LINE });
    p.drawText(`${safe(regular, entity.name)}  |  NIF ${entity.tax_id}  |  ${MOTTO}`, { x: MARGIN, y: 30, size: 8, font: regular, color: MUTED });
    const label = `P\u00e1gina ${i + 1} de ${all.length}`;
    p.drawText(label, { x: PAGE.w - MARGIN - regular.widthOfTextAtSize(label, 8), y: 30, size: 8, font: regular, color: MUTED });
  });

  return pdf.save();
}
