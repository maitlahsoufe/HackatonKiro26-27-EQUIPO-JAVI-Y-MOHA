const DNI_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";
const CIF_CONTROL_LETTERS = "JABCDEFGHI";

export type TaxIdKind = "DNI" | "NIE" | "CIF";

export function normalizeTaxId(value: string): string {
  return value.replace(/[\s.-]/g, "").toUpperCase();
}

function dniLetter(digits: string): string {
  return DNI_LETTERS[Number(digits) % 23];
}

/** Returns the kind of a valid Spanish tax id (DNI, NIE or CIF) or null if invalid. */
export function taxIdKind(raw: string): TaxIdKind | null {
  const id = normalizeTaxId(raw);

  if (/^\d{8}[A-Z]$/.test(id)) {
    return dniLetter(id.slice(0, 8)) === id[8] ? "DNI" : null;
  }

  if (/^[XYZ]\d{7}[A-Z]$/.test(id)) {
    const digits = ("XYZ".indexOf(id[0]) + id.slice(1, 8));
    return dniLetter(digits) === id[8] ? "NIE" : null;
  }

  if (/^[ABCDEFGHJKLMNPQRSUVW]\d{7}[0-9A-J]$/.test(id)) {
    const digits = id.slice(1, 8);
    let sum = 0;
    for (let i = 0; i < 7; i++) {
      const d = Number(digits[i]);
      if (i % 2 === 0) {
        const doubled = d * 2;
        sum += Math.floor(doubled / 10) + (doubled % 10);
      } else {
        sum += d;
      }
    }
    const control = (10 - (sum % 10)) % 10;
    const letter = CIF_CONTROL_LETTERS[control];
    const mustBeLetter = /[KPQRSNW]/.test(id[0]);
    const mustBeDigit = /[ABEH]/.test(id[0]);
    const last = id[8];
    const ok =
      (!mustBeLetter && last === String(control)) || (!mustBeDigit && last === letter);
    return ok ? "CIF" : null;
  }

  return null;
}

export function isValidTaxId(raw: string): boolean {
  return taxIdKind(raw) !== null;
}

/** Shows only the last 3 characters: ****123A style masking for lists. */
export function maskTaxId(taxId: string): string {
  const id = normalizeTaxId(taxId);
  return id.length <= 4 ? "****" : `****${id.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 1)}***@${domain}`;
}
