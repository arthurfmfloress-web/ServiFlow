import "server-only";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";

export type CalendarAppointment = {
  id: string;
  title: string;
  address: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  client_name: string;
  notes: string | null;
};

function toIcsDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** Returns the tenant calendar token, creating it on first use. */
export async function ensureCalendarToken(tenantId: string): Promise<string> {
  const existing = await one<{ calendar_token: string | null }>(
    "select calendar_token from tenants where id = $1",
    [tenantId],
  );
  if (existing?.calendar_token) return existing.calendar_token;
  const token = randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, "").slice(0, 16);
  await rows("update tenants set calendar_token = $1 where id = $2", [token, tenantId]);
  return token;
}

export async function buildTenantIcs(tenantId: string, calendarName: string): Promise<string | null> {
  const tenant = await one<{ calendar_token: string | null }>(
    "select calendar_token from tenants where id = $1",
    [tenantId],
  );
  if (!tenant) return null;

  const events = await rows<CalendarAppointment>(
    `select a.id, a.title, a.address, a.starts_at, a.ends_at, a.status, a.notes, c.name as client_name
       from appointments a join clients c on c.id = a.client_id
      where a.tenant_id = $1 and a.status <> 'cancelado'
        and a.starts_at >= now() - interval '60 days'
        and a.starts_at <= now() + interval '180 days'
      order by a.starts_at asc`,
    [tenantId],
  );

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ServiFlow//Agenda//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(`ServiFlow — ${calendarName}`)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];

  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:appointment-${event.id}@serviflow`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(event.starts_at)}`,
      `DTEND:${toIcsDate(event.ends_at)}`,
      `SUMMARY:${escapeIcs(`${event.title} — ${event.client_name}`)}`,
      `DESCRIPTION:${escapeIcs([event.client_name, event.notes].filter(Boolean).join(" · "))}`,
      ...(event.address ? [`LOCATION:${escapeIcs(event.address)}`] : []),
      `STATUS:${event.status === "confirmado" ? "CONFIRMED" : "TENTATIVE"}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
