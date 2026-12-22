"use client";

import { useState } from "react";
import { cn } from "@/components/ui";

function isoToBr(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Converts a dd/mm/aaaa text into an ISO date, or returns "" when invalid. */
export function brToIso(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length !== 8) return "";
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function mask(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Brazilian date field (dd/mm/aaaa) that always submits an ISO date (aaaa-mm-dd)
 * through a hidden input. The browser locale can never change the visible format.
 */
export function DateInput({
  id,
  name,
  defaultValue,
  required,
  className,
  compact,
}: {
  id?: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const initial = isoToBr(defaultValue ?? "");
  const [text, setText] = useState(initial);
  const iso = brToIso(text);

  return (
    <>
      <input type="hidden" name={name} value={iso} />
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        required={required}
        value={text}
        onChange={(event) => setText(mask(event.target.value))}
        onBlur={(event) => setText(mask(event.target.value))}
        className={cn(
          compact
            ? "mt-1 block w-[8.5rem] rounded-lg border border-line px-2.5 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            : "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 transition focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none",
          className,
        )}
      />
    </>
  );
}
