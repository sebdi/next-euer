"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, type ActionResult } from "@/lib/action-result";
import { getAuthorizedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/prisma";
import { transactionIdSchema, USER_ERROR } from "@/lib/validation";

export async function deleteReceiptAction(
  buchungId: string,
  receiptId: string,
): Promise<ActionResult> {
  if (!(await getAuthorizedUser())) return actionError(USER_ERROR.unauthorized);

  const booking = transactionIdSchema.safeParse(buchungId);
  const receipt = z.uuid().safeParse(receiptId);
  if (!booking.success || !receipt.success) return actionError("Beleg nicht gefunden.");

  try {
    await getPrisma().receipt.deleteMany({
      where: { id: receipt.data, transactionId: booking.data },
    });
    revalidatePath("/");
    return { ok: true };
  } catch {
    return actionError("Der Beleg konnte nicht gelöscht werden.");
  }
}
