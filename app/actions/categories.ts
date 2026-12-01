"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, type ActionResult } from "@/lib/action-result";
import { getAuthorizedUser } from "@/lib/auth/session";
import { ACCOUNTING_CATEGORIES } from "@/lib/categories";
import { categoryNameKey } from "@/lib/custom-categories";
import { getPrisma } from "@/lib/prisma";
import { USER_ERROR } from "@/lib/validation";

const reservedNames = [...ACCOUNTING_CATEGORIES, "Einnahme", "Nutzungseinnahme"].map(categoryNameKey);
const nameSchema = z
  .string()
  .trim()
  .min(1, "Bitte einen Namen eingeben.")
  .max(80, "Der Name darf höchstens 80 Zeichen lang sein.")
  .regex(/^[^\p{Cc}]+$/u, "Der Name enthält ungültige Zeichen.");

export async function createCategoryAction(formData: FormData): Promise<ActionResult> {
  const user = await getAuthorizedUser();
  if (!user) return actionError(USER_ERROR.unauthorized);

  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) {
    return actionError(parsed.error.issues[0]?.message ?? USER_ERROR.validation);
  }
  const name = parsed.data.normalize("NFC");
  const nameKey = categoryNameKey(name);
  if (reservedNames.includes(nameKey)) return actionError("Dieser Kategoriename ist bereits vergeben.");

  try {
    const { count } = await getPrisma().customCategory.createMany({
      data: { nameKey, name },
      skipDuplicates: true,
    });
    if (count === 0) return actionError("Dieser Kategoriename ist bereits vergeben.");
    revalidatePath("/profil");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return actionError(USER_ERROR.generic);
  }
}
