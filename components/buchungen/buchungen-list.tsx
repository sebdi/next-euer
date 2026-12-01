"use client";

import { useContext } from "react";
import { MissingCategoryButton } from "@/components/buchungen/missing-category-button";
import { MoveBuchungMenu } from "@/components/buchungen/move-buchung-menu";
import { artLabel } from "@/lib/categories";
import { formatDatum, formatEuro, formatEuroSigned } from "@/lib/format";
import type { Betrieb, Buchung } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CategoryContext } from "./category-context";

/** Kompakte Buchungsliste für kleine Bildschirme */
export function BuchungenList({
  buchungen,
  onEdit,
  betriebe = [],
  betriebId = "",
  onMove,
  onAssignCategory,
}: {
  buchungen: Buchung[];
  onEdit: (buchung: Buchung) => void;
  betriebe?: Betrieb[];
  betriebId?: string;
  onMove?: (buchung: Buchung, betriebId: string) => void;
  onAssignCategory?: (buchung: Buchung, kategorieId: string) => void;
}) {
  const categories = useContext(CategoryContext);

  return (
    <ul className="divide-y">
      {buchungen.map((b) => {
        const einnahme = b.typ === "einnahme";
        const ohneKategorie = !einnahme && !b.kategorieId;
        return (
          <li key={b.id} className="flex items-center">
            <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onEdit(b)}
                  className="block max-w-full truncate text-left text-sm font-medium"
                >
                  <span data-privacy>{b.bezeichnung}</span>
                </button>
                <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => onEdit(b)}
                    className="num shrink-0"
                  >
                    {formatDatum(b.datum)}
                  </button>
                  <span aria-hidden className="text-border-strong">·</span>
                  {ohneKategorie && onAssignCategory ? (
                    <MissingCategoryButton
                      buchung={b}
                      onAssign={onAssignCategory}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEdit(b)}
                      data-privacy
                      className="min-w-0 truncate text-left"
                    >
                      {einnahme ? b.rechnungsnummer || artLabel(b, categories) : artLabel(b, categories)}
                    </button>
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onEdit(b)}
                data-privacy="strong"
                title={
                  !einnahme && b.bruttoCent != null
                    ? `70 % von ${formatEuro(b.bruttoCent)}`
                    : undefined
                }
                className={cn(
                  "num shrink-0 text-sm",
                  einnahme ? "font-medium" : "text-muted-foreground",
                )}
              >
                <span className="sr-only">{einnahme ? "Einnahme" : "Ausgabe"} </span>
                {formatEuroSigned(einnahme ? b.betragCent : -b.betragCent)}
              </button>
            </div>
            {onMove && (
              <div className="pr-2">
                <MoveBuchungMenu
                  buchung={b}
                  betriebe={betriebe}
                  currentId={betriebId}
                  size="icon"
                  onMove={onMove}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
