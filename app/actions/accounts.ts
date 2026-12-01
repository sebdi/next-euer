"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addAccount } from "@/lib/accounts";
import { actionError, type ActionResult } from "@/lib/action-result";
import { getAuthorizedUser } from "@/lib/auth/session";
import { USER_ERROR } from "@/lib/validation";

const accountSchema = z
  .string()
  .trim()
  .min(1, "Bitte eine Kontonummer eingeben.")
  .max(32, "Das Konto darf höchstens 32 Zeichen lang sein.")
  .regex(/^[^\p{Cc}]+$/u, "Das Konto enthält ungültige Zeichen.");

export async function createAccountAction(formData: FormData): Promise<ActionResult> {
  const user = await getAuthorizedUser();
  if (!user) return actionError(USER_ERROR.unauthorized);

  const parsed = accountSchema.safeParse(formData.get("account"));
  if (!parsed.success) {
    return actionError(parsed.error.issues[0]?.message ?? USER_ERROR.validation);
  }

  try {
    if (!(await addAccount(user.githubId, parsed.data.normalize("NFC")))) {
      return actionError("Dieses Konto ist bereits vorhanden.");
    }
    revalidatePath("/profil");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return actionError(USER_ERROR.generic);
  }
}
