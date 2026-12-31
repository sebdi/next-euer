"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";

type Result = { token?: string; error?: string };
export function TokenForm({
  create,
}: {
  create: (previous: Result, form: FormData) => Promise<Result>;
}) {
  const [result, action, pending] = useActionState(create, {});
  return (
    <form action={action} className="space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap gap-3">
        <label className="grow">
          Name
          <input
            required
            name="name"
            maxLength={100}
            className="mt-1 block w-full rounded border p-2"
          />
        </label>
        <label>
          Laufzeit in Tagen
          <input
            required
            type="number"
            min={1}
            max={365}
            defaultValue={30}
            name="days"
            className="mt-1 block w-32 rounded border p-2"
          />
        </label>
      </div>
      <label className="block">
        <input type="checkbox" name="write" /> Buchungen anlegen erlauben
      </label>
      <Button variant="primary" disabled={pending}>
        Token erstellen
      </Button>
      {result.error && <p role="alert">{result.error}</p>}
      {result.token && (
        <div role="status">
          Jetzt kopieren. Das Token wird nur einmal angezeigt.
          <code
            data-privacy
            className="mt-2 block select-all break-all bg-muted p-3"
          >
            {result.token}
          </code>
        </div>
      )}
    </form>
  );
}
