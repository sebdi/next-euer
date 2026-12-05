"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { EntrySuggestions } from "@/lib/suggestions";
import type { Betrieb, Buchung, BuchungInput } from "@/lib/types";
import { BuchungForm } from "./buchung-form";

/** Dialog auf dem Desktop, Drawer auf kleinen Bildschirmen */
export function BuchungDialog({
  open,
  pending,
  onOpenChange,
  buchung,
  onSubmit,
  onDelete,
  homeAddress,
  suggestions,
  betriebe,
  betriebId,
}: {
  open: boolean;
  pending?: boolean;
  onOpenChange: (open: boolean) => void;
  buchung?: Buchung;
  onSubmit: (
    input: BuchungInput,
    betriebId: string,
    attachment?: FormData,
  ) => Promise<Record<string, string> | null>;
  onDelete?: () => void;
  homeAddress?: string | null;
  suggestions: EntrySuggestions;
  betriebe?: Betrieb[];
  betriebId?: string;
}) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const title = buchung ? "Buchung bearbeiten" : "Neue Buchung";
  const description = buchung
    ? (betriebe?.length ?? 0) > 1
      ? "Angaben ändern oder die Buchung in einen anderen Betrieb verschieben."
      : "Angaben der Buchung ändern."
    : "Einnahme oder Ausgabe erfassen.";

  const form = (
    <BuchungForm
      key={`${buchung?.id ?? "neu"}-${betriebId ?? ""}`}
      buchung={buchung}
      pending={pending}
      homeAddress={homeAddress}
      suggestions={suggestions}
      betriebe={betriebe}
      betriebId={betriebId}
      onSubmit={onSubmit}
      onCancel={() => onOpenChange(false)}
      onDelete={onDelete}
    />
  );

  if (desktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {form}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} fixed>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        {form}
      </DrawerContent>
    </Drawer>
  );
}
