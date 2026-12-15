import fs from "node:fs";
import path from "node:path";
import Image from "next/image";

/**
 * The official logo is a square PNG with the symbol in the centre and the name underneath. If
 * public/img/logo.png exists it is used (cropped to the symbol in the header, whole in the footer).
 * Otherwise the vector stand-in public/img/logo.svg is shown.
 */
function hasOfficialLogo(): boolean {
  return fs.existsSync(path.join(process.cwd(), "public", "img", "logo.png"));
}

/** Round symbol only. Decorative: the brand name is written next to it. */
export function LogoMark() {
  if (hasOfficialLogo()) return <span className="logo-mark" aria-hidden="true" />;
  return <Image src="/img/logo.svg" alt="" width={44} height={44} unoptimized priority />;
}

/** Whole logo on a white tile (for dark backgrounds). */
export function LogoFull({ alt }: { alt: string }) {
  if (hasOfficialLogo()) {
    return (
      <span className="logo-tile">
        <Image src="/img/logo.png" alt={alt} width={160} height={160} unoptimized />
      </span>
    );
  }
  return (
    <span className="logo-tile">
      <Image src="/img/logo-full.svg" alt={alt} width={160} height={194} unoptimized />
    </span>
  );
}
