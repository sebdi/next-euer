import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { credential, digest, resource } from "@/lib/mcp/auth";
import { getPrisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { TokenForm } from "./token-form";

async function createToken(
  _previous: { token?: string; error?: string },
  form: FormData,
) {
  "use server";
  const { githubId } = await requireUser();
  const name = String(form.get("name") ?? "").trim();
  const days = Number(form.get("days"));
  if (
    !name ||
    name.length > 100 ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 365
  )
    return { error: "Bitte Namen und Laufzeit prüfen." };
  const token = credential("pat");
  const expiresAt = new Date(Date.now() + days * 86400000);
  await getPrisma().mcpGrant.create({
    data: {
      githubId,
      name,
      resource: resource(),
      readOnly: form.get("write") !== "on",
      accessHash: digest(token),
      accessUntil: expiresAt,
      expiresAt,
    },
  });
  revalidatePath("/mcp");
  return { token };
}

async function revoke(id: string) {
  "use server";
  const { githubId } = await requireUser();
  await getPrisma().mcpGrant.deleteMany({ where: { githubId, id } });
  revalidatePath("/mcp");
}

export default async function Connections() {
  const { githubId } = await requireUser();
  const grants = await getPrisma().mcpGrant.findMany({
    where: { githubId, expiresAt: { gt: new Date() }, codeHash: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      expiresAt: true,
      readOnly: true,
      redirectUri: true,
    },
  });
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-12 text-sm">
      <Link href="/" className="text-muted-foreground">
        ← Zurück zu Next EÜR
      </Link>
      <h1 className="text-2xl font-semibold">MCP & API-Tokens</h1>
      <p>Verbinde deinen MCP-Client über GitHub mit dieser Adresse.</p>
      <code className="block break-all rounded bg-muted p-3">{resource()}</code>
      <h2 className="text-lg font-medium">Persönliches API-Token</h2>
      <p>
        Für Clients ohne OAuth. Tokens bleiben auch nach der Abmeldung gültig
        und gelten für alle Betriebe.
      </p>
      <TokenForm create={createToken} />
      <h2 className="text-lg font-medium">Aktive Verbindungen</h2>
      {!grants.length && <p>Keine aktiven Verbindungen.</p>}
      {grants.map((g) => (
        <form
          key={g.id}
          action={revoke.bind(null, g.id)}
          className="flex items-center justify-between gap-3 border-t pt-4"
        >
          <div className="min-w-0 break-words">
            <strong>{g.name}</strong> · {g.redirectUri ? "OAuth" : "API-Token"}
            {g.redirectUri && <div className="break-all">{g.redirectUri}</div>}
            <p className="text-muted-foreground">
              {g.readOnly ? "Nur lesen" : "Lesen und buchen"} · bis{" "}
              {g.expiresAt.toLocaleDateString("de-DE")}
            </p>
          </div>
          <Button variant="destructive">Widerrufen</Button>
        </form>
      ))}
    </main>
  );
}
