import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AnlagenScreen } from "@/components/anlagen/anlagen-screen";
import { requireUser } from "@/lib/auth/session";
import { BETRIEB_COOKIE, listBusinesses, resolveBusiness } from "@/lib/businesses";
import { currentYear, parseYearParam, utcDateToIso } from "@/lib/dates";
import type { Anlage } from "@/lib/depreciation";
import { getPrisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Anlagenverzeichnis – NextEÜR" };

export default async function AnlagenPage({
  searchParams,
}: {
  searchParams: Promise<{ jahr?: string; betrieb?: string }>;
}) {
  const user = await requireUser();
  const [params, cookieStore] = await Promise.all([searchParams, cookies()]);
  const jahr = parseYearParam(params.jahr);
  const betriebe = await listBusinesses();
  const betrieb = resolveBusiness(betriebe, params.betrieb, cookieStore.get(BETRIEB_COOKIE)?.value);
  let anlagen: Anlage[] | null = null;
  try {
    const rows = await getPrisma().asset.findMany({
      where: { businessId: betrieb.id },
      orderBy: { inventoryNumber: "asc" },
    });
    anlagen = rows.map((row) => ({
      id: row.id,
      inventarnummer: row.inventoryNumber,
      bezeichnung: row.description,
      kategorie: row.category,
      anschaffungsdatum: utcDateToIso(row.acquiredOn),
      kostenCent: Number(row.costCents),
      nutzungsdauer: row.usefulLifeYears,
    }));
  } catch {
    // The register can render an error independently of the business selector.
  }

  let erstesJahr = Math.min(jahr, currentYear());
  let letztesJahr = Math.max(jahr, currentYear());
  for (const anlage of anlagen ?? []) {
    const [anschaffungsjahr, monat] = anlage.anschaffungsdatum.split("-").map(Number);
    erstesJahr = Math.min(erstesJahr, anschaffungsjahr);
    const ende = anschaffungsjahr + anlage.nutzungsdauer - (monat === 1 ? 1 : 0);
    letztesJahr = Math.max(letztesJahr, ende);
  }
  const jahre = Array.from(
    { length: Math.min(letztesJahr, 2100) - erstesJahr + 1 },
    (_, index) => Math.min(letztesJahr, 2100) - index,
  );

  return (
    <AnlagenScreen
      key={`${betrieb.id}-${jahr}`}
      user={{ name: user.name, login: user.login, avatarUrl: user.avatarUrl }}
      jahr={jahr}
      jahre={jahre}
      betrieb={betrieb}
      betriebe={betriebe}
      anlagen={anlagen?.filter((anlage) => Number(anlage.anschaffungsdatum.slice(0, 4)) <= jahr) ?? null}
    />
  );
}
