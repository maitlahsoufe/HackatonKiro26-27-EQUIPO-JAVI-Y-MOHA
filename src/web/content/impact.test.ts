import { describe, expect, it } from "vitest";
import { BY_PURPOSE, MONTHLY, REGIONS, level, total } from "./impact";

describe("demo impact data", () => {
  it("adds up to the same total by month, purpose and region", () => {
    const byMonth = total(MONTHLY);
    expect(MONTHLY).toHaveLength(12);
    expect(total(BY_PURPOSE.map((p) => p.amount))).toBe(byMonth);
    expect(total(REGIONS.map((r) => r.amount))).toBe(byMonth);
  });
  it("places every region on its own tile of the 7x5 grid", () => {
    const cells = REGIONS.map((r) => `${r.col},${r.row}`);
    expect(new Set(cells).size).toBe(REGIONS.length);
    expect(REGIONS.every((r) => r.col >= 0 && r.col < 7 && r.row >= 0 && r.row < 5)).toBe(true);
  });
  it("maps values to five intensity levels", () => {
    expect(level(100, 100)).toBe(4);
    expect(level(60, 100)).toBe(3);
    expect(level(30, 100)).toBe(2);
    expect(level(15, 100)).toBe(1);
    expect(level(2, 100)).toBe(0);
  });
});
