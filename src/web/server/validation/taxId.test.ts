import { describe, expect, it } from "vitest";
import { isValidTaxId, maskEmail, maskTaxId, taxIdKind } from "./taxId";

describe("taxIdKind", () => {
  it("accepts a valid DNI", () => {
    expect(taxIdKind("12345678Z")).toBe("DNI");
    expect(taxIdKind("12.345.678-z")).toBe("DNI");
  });
  it("rejects a DNI with the wrong letter", () => {
    expect(isValidTaxId("12345678A")).toBe(false);
  });
  it("accepts a valid NIE", () => {
    expect(taxIdKind("X1234567L")).toBe("NIE");
  });
  it("accepts valid CIFs (digit and letter control)", () => {
    expect(taxIdKind("A58818501")).toBe("CIF");
    expect(taxIdKind("Q2826000H")).toBe("CIF");
  });
  it("rejects a CIF with the wrong control", () => {
    expect(isValidTaxId("A58818502")).toBe(false);
  });
  it("rejects garbage", () => {
    expect(isValidTaxId("")).toBe(false);
    expect(isValidTaxId("hello")).toBe(false);
  });
});

describe("masking", () => {
  it("masks tax id and email", () => {
    expect(maskTaxId("12345678Z")).toBe("****678Z");
    expect(maskEmail("juan@example.org")).toBe("j***@example.org");
  });
});
