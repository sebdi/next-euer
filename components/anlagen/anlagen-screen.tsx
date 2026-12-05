"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { saveAssetAction } from "@/app/actions/assets";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { anlagenHref, buchungenHref, rememberBetrieb } from "@/lib/business-meta";
import { lineareAfa, type Anlage } from "@/lib/depreciation";
import { centToInput, formatDatum, formatEuro } from "@/lib/format";
import type { AppUser, Betrieb } from "@/lib/types";

export function AnlagenScreen({
  user, jahr, jahre, betrieb, betriebe, anlagen,
}: {
  user: AppUser;
  jahr: number;
  jahre: number[];
  betrieb: Betrieb;
  betriebe: Betrieb[];
  anlagen: Anlage[] | null;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<{ anlage?: Anlage } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const homeHref = buchungenHref(betrieb.id, jahr);

  function openForm(anlage?: Anlage) {
    setError(null);
    setDialog({ anlage });
  }

  return (
    <>
      <Header
        jahr={jahr}
        jahre={jahre}
        onJahrChange={(next) => router.push(anlagenHref(betrieb.id, next))}
        user={user}
        homeHref={homeHref}
      />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 md:px-6 md:pt-8">
        <Link href={homeHref} className="mb-3 inline-block text-sm underline">Buchungen</Link>
        <h1 className="text-2xl font-semibold tracking-tight">Anlagenverzeichnis</h1>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Select
            value={betrieb.id}
            onValueChange={(id) => {
              rememberBetrieb(id);
              router.push(anlagenHref(id, jahr));
            }}
          >
            <SelectTrigger aria-label="Betrieb" className="min-w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {betriebe.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="primary" onClick={() => openForm()} disabled={anlagen === null}>
            <Plus /> Anlage hinzufügen
          </Button>
        </div>

        {anlagen === null ? (
          <p role="alert" className="mt-4 text-sm">Anlagen konnten nicht geladen werden.</p>
        ) : anlagen.length === 0 ? (
          <p className="mt-4 rounded-md border p-5 text-sm text-muted-foreground">
            Zum 31.12.{jahr} sind keine Anlagen erfasst.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Anlagenverzeichnis">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-surface text-left text-xs text-muted-foreground">
                <tr>
                  {[
                    "Inventarnummer", "Bezeichnung", "Kategorie", "Anschaffungsdatum",
                    "Anschaffungskosten", "Nutzungsdauer", "Methode", "AfA volles Jahr",
                    "AfA monatlich", `AfA ${jahr}`, "Bisherige AfA", `Restbuchwert 31.12.${jahr}`,
                  ].map((label, index) => (
                    <th key={label} scope="col" className={`px-3 py-2 ${index === 4 || index >= 7 ? "text-right" : ""}`}>
                      {label}
                    </th>
                  ))}
                  <th scope="col" className="sr-only">Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {anlagen.map((anlage) => {
                  const afa = lineareAfa(anlage, jahr);
                  return (
                    <tr key={anlage.id} className="border-t">
                      <td className="px-3 py-2" data-privacy>{anlage.inventarnummer}</td>
                      <th scope="row" className="px-3 py-2 text-left font-medium" data-privacy>{anlage.bezeichnung}</th>
                      <td className="px-3 py-2" data-privacy>{anlage.kategorie}</td>
                      <td className="num px-3 py-2" data-privacy>{formatDatum(anlage.anschaffungsdatum)}</td>
                      <Money cents={anlage.kostenCent} />
                      <td className="whitespace-nowrap px-3 py-2">{anlage.nutzungsdauer} J.</td>
                      <td className="px-3 py-2">Linear</td>
                      <Money cents={afa.volljahr} />
                      <Money cents={afa.monat} />
                      <Money cents={afa.imJahr} />
                      <Money cents={afa.bisher} />
                      <Money cents={afa.restbuchwert} />
                      <td className="px-3 py-2">
                        <Button variant="ghost" onClick={() => openForm(anlage)} aria-label={`Anlage ${anlage.inventarnummer} bearbeiten`}>
                          Bearbeiten
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Dialog open={dialog !== null} onOpenChange={(open) => {
        if (!open && !pending) setDialog(null);
      }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog?.anlage ? "Anlage bearbeiten" : "Anlage hinzufügen"}</DialogTitle>
            <DialogDescription>Die lineare AfA wird aus den Anschaffungskosten und der Nutzungsdauer berechnet.</DialogDescription>
          </DialogHeader>
          {dialog && (
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (pending) return;
                const form = new FormData(event.currentTarget);
                setError(null);
                startTransition(async () => {
                  try {
                    const result = await saveAssetAction(betrieb.id, dialog.anlage?.id ?? null, form);
                    if (result) {
                      setError(result);
                      return;
                    }
                    setDialog(null);
                    toast.success("Anlage gespeichert");
                    const anschaffungsjahr = Number(String(form.get("anschaffungsdatum")).slice(0, 4));
                    if (anschaffungsjahr > jahr) router.push(anlagenHref(betrieb.id, anschaffungsjahr));
                    else router.refresh();
                  } catch {
                    setError("Die Anlage konnte nicht gespeichert werden.");
                  }
                });
              }}
            >
              <AssetField name="inventarnummer" label="Inventarnummer" maxLength={64} defaultValue={dialog.anlage?.inventarnummer} />
              <AssetField name="bezeichnung" label="Bezeichnung" maxLength={200} defaultValue={dialog.anlage?.bezeichnung} />
              <AssetField name="kategorie" label="Kategorie" maxLength={100} defaultValue={dialog.anlage?.kategorie} />
              <AssetField name="anschaffungsdatum" label="Anschaffungsdatum" type="date" min="1990-01-01" max="2100-12-31" defaultValue={dialog.anlage?.anschaffungsdatum} />
              <AssetField name="kosten" label="Anschaffungskosten (€)" inputMode="decimal" maxLength={40} defaultValue={dialog.anlage && centToInput(dialog.anlage.kostenCent)} />
              <AssetField name="nutzungsdauer" label="Nutzungsdauer (Jahre)" type="number" min={1} max={100} step={1} defaultValue={dialog.anlage?.nutzungsdauer} />
              {error && <p className="text-sm text-destructive sm:col-span-2" role="alert">{error}</p>}
              <Button variant="primary" type="submit" disabled={pending} className="justify-self-end sm:col-span-2">
                {pending ? "Speichern…" : "Speichern"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function AssetField({ name, label, ...props }: React.ComponentProps<typeof Input> & {
  name: string;
  label: string;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={`anlage-${name}`}>{label}</Label>
      <Input {...props} name={name} id={`anlage-${name}`} required data-privacy />
    </div>
  );
}

function Money({ cents }: { cents: number }) {
  return <td className="num whitespace-nowrap px-3 py-2 text-right" data-privacy="strong">{formatEuro(cents)}</td>;
}
