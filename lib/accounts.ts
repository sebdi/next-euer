import { getPrisma } from "./prisma";

function accountKey(account: string): string {
  return account.trim().normalize("NFC").toLocaleLowerCase("de");
}

export function mergeAccounts(...lists: (readonly string[])[]): string[] {
  const accounts = new Map<string, string>();
  for (const account of lists.flat()) {
    const key = accountKey(account);
    if (key && !accounts.has(key)) accounts.set(key, account.trim());
  }
  return [...accounts.values()];
}

export async function listAccounts(githubId: string): Promise<string[]> {
  const prisma = getPrisma();
  const [saved, booked] = await Promise.all([
    prisma.profileAccount.findMany({
      where: { githubId },
      select: { account: true },
      orderBy: { account: "asc" },
    }),
    prisma.transaction.groupBy({
      by: ["account"],
      where: { account: { not: "" } },
      orderBy: { account: "asc" },
    }),
  ]);

  // This deployment has one authorized user. Their bookings span all businesses and years.
  return mergeAccounts(
    saved.map(({ account }) => account),
    booked.map(({ account }) => account),
  ).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
}

export async function addAccount(githubId: string, account: string): Promise<boolean> {
  const key = accountKey(account);
  if ((await listAccounts(githubId)).some((value) => accountKey(value) === key)) return false;

  const { count } = await getPrisma().profileAccount.createMany({
    data: { githubId, accountKey: key, account },
    skipDuplicates: true,
  });
  return count > 0;
}
