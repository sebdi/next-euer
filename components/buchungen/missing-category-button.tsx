"use client";

import { useContext, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { config } from "@/config";
import type { Buchung } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CategoryContext } from "./category-context";

export function MissingCategoryButton({
  buchung,
  onAssign,
  className,
}: {
  buchung: Buchung;
  onAssign: (buchung: Buchung, kategorieId: string) => void;
  className?: string;
}) {
  const categories = useContext(CategoryContext);
  const [open, setOpen] = useState(false);
  const label = config.appearance.missingCategory.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        data-privacy
        aria-label={`${label} für ${buchung.bezeichnung} wählen`}
        className={cn(
          "inline-block max-w-full truncate rounded-sm border border-missing-category/40 bg-missing-category/15 px-1.5 py-px align-middle text-xs text-missing-category hover:bg-missing-category/25",
          className,
        )}
      >
        {label}
      </PopoverTrigger>
      <PopoverContent className="w-64 p-1">
        <ul className="max-h-64 overflow-y-auto">
          {categories.map((kategorie) => (
            <li key={kategorie.id}>
              <button
                type="button"
                className="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-[13px] hover:bg-accent"
                onClick={() => {
                  setOpen(false);
                  onAssign(buchung, kategorie.id);
                }}
              >
                <span className="min-w-0 flex-1 truncate">{kategorie.name}</span>
                <span className="num shrink-0 text-xs text-subtle-foreground">
                  {kategorie.konto}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
