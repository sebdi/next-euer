"use client";

import { useActionState, useId, useState } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileListSettings({
  title,
  items,
  field,
  label,
  maxLength,
  buttonLabel,
  successMessage,
  description,
  onAdd,
}: {
  title: string;
  items: readonly string[] | null;
  field: string;
  label: string;
  maxLength: number;
  buttonLabel: string;
  successMessage: string;
  description?: string;
  onAdd: (formData: FormData) => Promise<ActionResult>;
}) {
  const inputId = useId();
  const [value, setValue] = useState("");
  const [error, addItem, pending] = useActionState(
    async (_previous: string | null, formData: FormData) => {
      const result = await onAdd(formData);
      if (!result.ok) return result.error;
      setValue("");
      toast.success(successMessage);
      return null;
    },
    null,
  );

  return (
    <section aria-label={title} className="mt-6 rounded-md border">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {items === null ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">
          {title} konnten nicht geladen werden.
        </p>
      ) : (
        <>
          <form action={addItem} className="border-b px-4 py-3">
            <Label htmlFor={inputId}>{label}</Label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Input
                id={inputId}
                name={field}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                maxLength={maxLength}
                data-privacy
                required
                readOnly={pending}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${inputId}-error` : undefined}
                className="flex-1 basis-40 sm:max-w-xs"
              />
              <Button type="submit" disabled={pending}>
                {pending ? "Wird hinzugefügt…" : buttonLabel}
              </Button>
            </div>
            {error && (
              <p id={`${inputId}-error`} role="alert" className="mt-2 text-sm text-destructive">
                {error}
              </p>
            )}
          </form>
          {items.length > 0 && (
            <ul className="flex flex-wrap gap-2 px-4 py-3">
              {items.map((item) => (
                <li key={item} data-privacy className="break-words rounded-md border px-2 py-1 text-xs">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
