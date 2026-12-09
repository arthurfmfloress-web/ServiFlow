/** Date helpers that work on plain calendar days, independent of server timezone. */

/** Today as YYYY-MM-DD in the business timezone (America/Sao_Paulo). */
export function businessToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function parseDay(value: string | undefined): Date {
  const key = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : businessToday();
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86400000);
}

export function addMonths(date: Date, months: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, date.getUTCDate(), 12));
}

export function startOfWeek(date: Date): Date {
  const weekday = (date.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(date, -weekday);
}

export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
}

export function endOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 12));
}

export function monthGrid(date: Date): Date[] {
  const first = startOfWeek(startOfMonth(date));
  return Array.from({ length: 42 }, (_, index) => addDays(first, index));
}

/** Local (America/Sao_Paulo) midnight boundaries for a calendar day, as ISO strings. */
export function dayRange(date: Date): { start: string; end: string } {
  const key = dayKey(date);
  return { start: `${key}T00:00:00-03:00`, end: `${dayKey(addDays(date, 1))}T00:00:00-03:00` };
}

export function labelDay(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function labelShort(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function weekdayShort(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" })
    .format(date)
    .replace(".", "");
}

export function monthName(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}

export function sameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b);
}
