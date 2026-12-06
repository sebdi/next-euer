"use client";

import { useState, useTransition } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { deleteReceiptAction } from "@/app/actions/receipts";
import { Button } from "@/components/ui/button";
import type { ReceiptSummary } from "@/lib/types";

export function ReceiptList({ bookingId, receipts, disabled }: {
  bookingId: string;
  receipts: ReceiptSummary[];
  disabled?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const visible = receipts.filter((receipt) => !deletedIds.includes(receipt.id));

  if (!visible.length) return null;

  function remove(receiptId: string) {
    if (pending || disabled) return;
    startTransition(async () => {
      try {
        const result = await deleteReceiptAction(bookingId, receiptId);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setDeletedIds((ids) => [...ids, receiptId]);
        setSelectedId(null);
        toast.success("Beleg gelöscht");
      } catch {
        toast.error("Der Beleg konnte nicht gelöscht werden.");
      }
    });
  }

  return (
    <ul aria-label="Gespeicherte Belege" className="space-y-2">
      {visible.map((receipt) => (
        <li key={receipt.id} className="rounded-md border px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <a
              href={`/api/receipts/${receipt.id}`}
              data-privacy
              className="inline-flex min-w-0 items-center gap-2 text-sm underline"
            >
              <Download aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{receipt.filename}</span>
            </a>
            {selectedId !== receipt.id && (
              <Button
                type="button"
                variant="ghost"
                aria-label={`Beleg ${receipt.filename} löschen`}
                disabled={disabled || pending}
                onClick={() => setSelectedId(receipt.id)}
              >
                Löschen
              </Button>
            )}
          </div>
          {selectedId === receipt.id && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm" role="status">Beleg endgültig löschen?</p>
              <div className="flex gap-2">
                <Button type="button" disabled={pending} onClick={() => setSelectedId(null)}>
                  Abbrechen
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={disabled || pending}
                  onClick={() => remove(receipt.id)}
                >
                  {pending ? "Löschen…" : "Beleg löschen"}
                </Button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
