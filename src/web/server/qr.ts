import QRCode from "qrcode";

/** Public URL that checks a certificate. The QR of the certificate encodes exactly this. */
export function verifyUrl(origin: string, locale: string, code: string): string {
  return `${origin.replace(/\/$/, "")}/${locale}/verify?code=${encodeURIComponent(code)}`;
}

// Dark brand purple on white keeps the contrast scanners need.
const OPTIONS = { margin: 1, errorCorrectionLevel: "M" as const, color: { dark: "#4A148C", light: "#FFFFFF" } };

export function qrDataUrl(text: string, width = 240): Promise<string> {
  return QRCode.toDataURL(text, { ...OPTIONS, width });
}

export function qrPng(text: string, width = 300): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...OPTIONS, width, type: "png" });
}
