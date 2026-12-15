import { describe, expect, it } from "vitest";
import { fromAcceptLanguage, localeFromRegion } from "./region";

describe("localeFromRegion", () => {
  it("uses Spanish for Spain by default", () => {
    expect(localeFromRegion("ES", "es-ES,es;q=0.9")).toBe("es");
  });
  it("uses Catalan for Spain when the browser prefers it", () => {
    expect(localeFromRegion("ES", "ca-ES,ca;q=0.9,es;q=0.8")).toBe("ca");
  });
  it("uses Catalan in Andorra", () => {
    expect(localeFromRegion("AD", null)).toBe("ca");
  });
  it("uses English in the United Kingdom", () => {
    expect(localeFromRegion("GB", "en-GB")).toBe("en");
  });
  it("uses Spanish in Mexico", () => {
    expect(localeFromRegion("mx", "en-US")).toBe("es");
  });
  it("falls back to Accept-Language when the country is unknown", () => {
    expect(localeFromRegion(null, "gl-ES,gl;q=0.9")).toBe("gl");
    expect(localeFromRegion("FR", "en;q=0.8")).toBe("en");
  });
  it("falls back to Spanish when nothing matches", () => {
    expect(localeFromRegion(undefined, "fr-FR")).toBe("es");
    expect(localeFromRegion(undefined, undefined)).toBe("es");
  });
});

describe("fromAcceptLanguage", () => {
  it("respects quality order", () => {
    expect(fromAcceptLanguage("fr;q=0.9,eu;q=0.8,en;q=0.5")).toBe("eu");
  });
  it("ignores q=0", () => {
    expect(fromAcceptLanguage("ca;q=0,en;q=0.5")).toBe("en");
  });
});
