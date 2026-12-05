export type Anlage = {
  id: string;
  inventarnummer: string;
  bezeichnung: string;
  kategorie: string;
  anschaffungsdatum: string;
  kostenCent: number;
  nutzungsdauer: number;
};

export function lineareAfa(
  anlage: Pick<Anlage, "anschaffungsdatum" | "kostenCent" | "nutzungsdauer">,
  jahr: number,
) {
  const { anschaffungsdatum, kostenCent, nutzungsdauer } = anlage;
  const [anschaffungsjahr, monat] = anschaffungsdatum.split("-").map(Number);
  const nutzungsmonate = nutzungsdauer * 12;
  const monateBis = (bisJahr: number) =>
    Math.min(nutzungsmonate, Math.max(0, (bisJahr - anschaffungsjahr) * 12 + 13 - monat));
  const anteil = (monate: number) => {
    const nenner = BigInt(nutzungsmonate);
    return Number((BigInt(kostenCent) * BigInt(monate) + nenner / 2n) / nenner);
  };

  const bisher = anteil(monateBis(jahr));
  return {
    volljahr: anteil(12),
    monat: anteil(1),
    imJahr: bisher - anteil(monateBis(jahr - 1)),
    bisher,
    restbuchwert: kostenCent - bisher,
  };
}
