"use client";

import { ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Hint } from "@/components/ui/tooltip";
import { betriebArtLabel } from "@/lib/business-meta";
import type { Betrieb, Buchung } from "@/lib/types";

/** Verschiebt eine vorhandene Buchung in einen anderen Betrieb. */
export function MoveBuchungMenu({
  buchung,
  betriebe,
  currentId,
  disabled,
  size = "icon-sm",
  onMove,
}: {
  buchung: Buchung;
  betriebe: Betrieb[];
  currentId: string;
  disabled?: boolean;
  size?: "icon" | "icon-sm";
  onMove: (buchung: Buchung, betriebId: string) => void;
}) {
  const targets = betriebe.filter((betrieb) => betrieb.id !== currentId);
  if (targets.length === 0) return null;

  return (
    <DropdownMenu>
      <Hint label="Verschieben">
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size={size}
            aria-label={`${buchung.bezeichnung} verschieben`}
            disabled={disabled}
          >
            <ArrowRightLeft className="size-3.5!" />
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Verschieben nach</DropdownMenuLabel>
        {targets.map((betrieb) => (
          <DropdownMenuItem
            key={betrieb.id}
            onSelect={() => onMove(buchung, betrieb.id)}
          >
            <span className="min-w-0 flex-1 truncate">{betrieb.name}</span>
            {betrieb.name !== betriebArtLabel(betrieb.art) && (
              <span className="text-xs text-muted-foreground">
                {betriebArtLabel(betrieb.art)}
              </span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
