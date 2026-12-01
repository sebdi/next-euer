import { beforeEach, describe, expect, it, vi } from "vitest";
import { addAccount, listAccounts } from "@/lib/accounts";
import { listEntrySuggestions } from "@/lib/transactions";

const prisma = vi.hoisted(() => ({
  profileAccount: { findMany: vi.fn(), createMany: vi.fn() },
  transaction: { groupBy: vi.fn(), findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ getPrisma: () => prisma }));

describe("profile accounts", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    prisma.profileAccount.findMany.mockResolvedValue([{ account: "1000" }]);
    prisma.transaction.groupBy.mockResolvedValue([
      { account: " 0900 " },
      { account: "SKR 2" },
      { account: "skr 2" },
    ]);
    prisma.transaction.findMany.mockResolvedValue([]);
  });

  it("combines private saved accounts with distinct accounts from booking history", async () => {
    await expect(listAccounts("42")).resolves.toEqual(["0900", "1000", "SKR 2"]);
    expect(prisma.profileAccount.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { githubId: "42" } }),
    );
  });

  it("avoids duplicates and saves a new account under the signed-in profile", async () => {
    await expect(addAccount("42", "skr 2")).resolves.toBe(false);
    expect(prisma.profileAccount.createMany).not.toHaveBeenCalled();

    prisma.profileAccount.createMany.mockResolvedValueOnce({ count: 1 });
    await expect(addAccount("42", "0200")).resolves.toBe(true);
    expect(prisma.profileAccount.createMany).toHaveBeenCalledWith({
      data: { githubId: "42", accountKey: "0200", account: "0200" },
      skipDuplicates: true,
    });
  });

  it("offers saved accounts and accounts from older bookings for both booking types", async () => {
    const suggestions = await listEntrySuggestions("42");
    expect(suggestions.expenseAccounts).toEqual(["0900", "1000", "SKR 2"]);
    expect(suggestions.incomeAccounts).toEqual(suggestions.expenseAccounts);
  });
});
