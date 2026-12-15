import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export class UploadError extends Error {}

const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", ext: "pdf", test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
];

function uploadDir(): string {
  const dir = path.resolve(process.env.UPLOAD_DIR ?? "./data/uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export interface StoredUpload {
  originalName: string;
  mime: string;
  size: number;
  storedName: string;
}

/** Real files in a multipart field, ignoring the empty entry browsers send when nothing is chosen. */
export function filesOf(formData: FormData, field: string): File[] {
  return formData.getAll(field).filter((v): v is File => typeof v !== "string" && v.size > 0);
}

/** Checks type by content (not by the name or the browser's claim) and size before anything is written. */
export async function validateUpload(file: File): Promise<{ mime: string; ext: string; bytes: Buffer }> {
  if (file.size > MAX_FILE_BYTES) throw new UploadError("fileTooBig");
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = SIGNATURES.find((s) => s.test(bytes));
  if (!kind) throw new UploadError("fileType");
  return { mime: kind.mime, ext: kind.ext, bytes };
}

export function storeUpload(file: File, checked: { mime: string; ext: string; bytes: Buffer }): StoredUpload {
  const storedName = `${randomBytes(16).toString("hex")}.${checked.ext}`;
  fs.writeFileSync(path.join(uploadDir(), storedName), checked.bytes, { flag: "wx", mode: 0o600 });
  // Keep only a safe display name: the stored name never depends on user input.
  const originalName = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || `document.${checked.ext}`;
  return { originalName, mime: checked.mime, size: checked.bytes.length, storedName };
}

export function readUpload(storedName: string): Buffer | null {
  if (!/^[a-f0-9]{32}\.(pdf|jpg|png)$/.test(storedName)) return null;
  const file = path.join(uploadDir(), storedName);
  return fs.existsSync(file) ? fs.readFileSync(file) : null;
}
