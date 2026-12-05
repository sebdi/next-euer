"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthorizedUser } from "@/lib/auth/session";
import { isValidIsoDate, isoDateToUtc } from "@/lib/dates";
import { parseBetrag } from "@/lib/money";
import { getPrisma } from "@/lib/prisma";
import { businessIdSchema, USER_ERROR } from "@/lib/validation";

const inputSchema = z.object({
  inventarnummer: z.string().trim().min(1).max(64),
  bezeichnung: z.string().trim().min(1).max(200),
  kategorie: z.string().trim().min(1).max(100),
  anschaffungsdatum: z.string().refine(isValidIsoDate).refine(
    (date) => date >= "1990-01-01" && date <= "2100-12-31",
  ),
  kosten: z.string().max(40),
  nutzungsdauer: z.coerce.number().int().min(1).max(100),
});

export async function saveAssetAction(
  betriebId: string,
  anlageId: string | null,
  form: FormData,
): Promise<string | null> {
  if (!(await getAuthorizedUser())) return USER_ERROR.unauthorized;
  if (!businessIdSchema.safeParse(betriebId).success) return USER_ERROR.businessNotFound;
  if (anlageId !== null && !z.uuid().safeParse(anlageId).success) return "Anlage nicht gefunden.";

  const parsed = inputSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Bitte alle Felder prüfen. Die Nutzungsdauer muss zwischen 1 und 100 Jahren liegen.";

  const { inventarnummer, bezeichnung, kategorie, anschaffungsdatum, kosten, nutzungsdauer } = parsed.data;
  const cent = parseBetrag(kosten);
  if (cent === null || cent <= 0) return "Bitte gültige Anschaffungskosten größer als 0 € eingeben.";
  const data = {
    inventoryNumber: inventarnummer,
    description: bezeichnung,
    category: kategorie,
    acquiredOn: isoDateToUtc(anschaffungsdatum),
    costCents: BigInt(cent),
    usefulLifeYears: nutzungsdauer,
  };

  try {
    const prisma = getPrisma();
    if (anlageId === null) {
      await prisma.asset.create({ data: { ...data, businessId: betriebId } });
    } else {
      const { count } = await prisma.asset.updateMany({
        where: { id: anlageId, businessId: betriebId },
        data,
      });
      if (count === 0) return "Anlage nicht gefunden.";
    }
    revalidatePath("/anlagen");
    return null;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return "Diese Inventarnummer ist in diesem Betrieb bereits vergeben.";
    }
    return USER_ERROR.generic;
  }
}
