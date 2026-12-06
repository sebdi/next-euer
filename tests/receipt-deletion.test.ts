import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteReceiptAction } from "@/app/actions/receipts";

const { getAuthorizedUser, deleteMany, revalidatePath } = vi.hoisted(() => ({
  getAuthorizedUser: vi.fn(),
  deleteMany: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ getAuthorizedUser }));
vi.mock("@/lib/prisma", () => ({ getPrisma: () => ({ receipt: { deleteMany } }) }));
vi.mock("next/cache", () => ({ revalidatePath }));

const bookingId = "42000000-0000-4000-8000-000000000001";
const receiptId = "42000000-0000-4000-8000-000000000002";

describe("receipt deletion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getAuthorizedUser.mockResolvedValue({ githubId: "42" });
  });

  it("deletes only the selected attachment from the specified booking and can be retried", async () => {
    deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    await expect(deleteReceiptAction(bookingId, receiptId)).resolves.toEqual({ ok: true });
    await expect(deleteReceiptAction(bookingId, receiptId)).resolves.toEqual({ ok: true });
    expect(deleteMany).toHaveBeenLastCalledWith({
      where: { id: receiptId, transactionId: bookingId },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("rejects unauthorized and malformed requests before deleting anything", async () => {
    getAuthorizedUser.mockResolvedValueOnce(null);
    await expect(deleteReceiptAction(bookingId, receiptId)).resolves.toMatchObject({ ok: false });
    await expect(deleteReceiptAction(bookingId, "not-an-id")).resolves.toMatchObject({ ok: false });
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
