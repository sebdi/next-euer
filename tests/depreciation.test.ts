import { describe, expect, it } from "vitest";
import { lineareAfa } from "@/lib/depreciation";

describe("lineare AfA", () => {
  const maschine = {
    anschaffungsdatum: "2026-04-01",
    kostenCent: 600_000,
    nutzungsdauer: 5,
  };

  it("counts April through December in the acquisition year", () => {
    expect(lineareAfa(maschine, 2026)).toEqual({
      volljahr: 120_000,
      monat: 10_000,
      imJahr: 90_000,
      bisher: 90_000,
      restbuchwert: 510_000,
    });
  });

  it("depreciates the remaining three months in the last year", () => {
    expect(lineareAfa(maschine, 2025).bisher).toBe(0);
    expect(lineareAfa(maschine, 2027).imJahr).toBe(120_000);
    expect(lineareAfa(maschine, 2031)).toMatchObject({ imJahr: 30_000, restbuchwert: 0 });
    expect(lineareAfa(maschine, 2032).imJahr).toBe(0);
  });

  it("keeps all cents across calendar years without a negative book value", () => {
    const anlage = { anschaffungsdatum: "2026-12-31", kostenCent: 101, nutzungsdauer: 1 };
    const first = lineareAfa(anlage, 2026);
    const last = lineareAfa(anlage, 2027);
    expect(first.imJahr).toBe(8);
    expect(first.imJahr + last.imJahr).toBe(101);
    expect(last.restbuchwert).toBe(0);
  });
});
