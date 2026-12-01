import { KATEGORIEN } from "./categories";
import { getPrisma } from "./prisma";
import type { Kategorie } from "./types";

export function categoryNameKey(name: string): string {
  return name.normalize("NFC").toLocaleLowerCase("de");
}

export async function listCategories(): Promise<Kategorie[]> {
  const custom = await getPrisma().customCategory.findMany({
    orderBy: { nameKey: "asc" },
    select: { name: true },
  });
  return [
    ...KATEGORIEN,
    ...custom.map(({ name }): Kategorie => ({ id: name, name, konto: "", typ: "ausgabe" })),
  ];
}
