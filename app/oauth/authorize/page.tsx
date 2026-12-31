import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { getAuthorizedUser, requireUser } from "@/lib/auth/session";
import { authorize, consentRedirect } from "@/lib/mcp/oauth";

export default async function Consent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const request = await authorize(params);
  if (!request) return <main className="p-8">Ungültige MCP-Anfrage.</main>;
  const user = await getAuthorizedUser();
  const readOnly = !request.scope.includes("euer:write");
  const returnTo =
    "/oauth/authorize?" +
    new URLSearchParams(
      Object.entries(params).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  const decide = async (form: FormData) => {
    "use server";
    const current = await requireUser();
    redirect(
      await consentRedirect(
        request,
        current.githubId,
        form.get("decision") === "allow",
      ),
    );
  };

  return (
    <main className="mx-auto max-w-lg space-y-5 px-5 py-20 text-sm">
      <h1 className="text-xl font-semibold">Next EÜR mit MCP verbinden</h1>
      <p>
        <strong>{request.name}</strong> möchte die Buchungen aller Betriebe
        lesen{readOnly ? "" : " und neue Buchungen anlegen"}.
      </p>
      <p className="break-all">
        Weiterleitung an <strong>{request.redirect_uri}</strong>
      </p>
      <p className="text-muted-foreground">
        Prüfe die Adresse. Der Name wird von der Anwendung selbst angegeben. Die
        Verbindung gilt bis zu{" "}
        {request.scope.includes("offline_access") ? "30 Tage" : "einer Stunde"}{" "}
        und kann im Benutzermenü widerrufen werden.
      </p>
      {user ? (
        <form action={decide} className="flex gap-2">
          <Button name="decision" value="deny">
            Ablehnen
          </Button>
          <Button name="decision" value="allow" variant="primary">
            Zugriff erlauben
          </Button>
        </form>
      ) : (
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: returnTo });
          }}
        >
          <Button variant="primary">Mit GitHub anmelden</Button>
        </form>
      )}
    </main>
  );
}
