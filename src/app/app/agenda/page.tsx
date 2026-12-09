import Link from "next/link";
import { Badge, ButtonLink, Card, Icon, PageHeader, cn } from "@/components/ui";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { timeBR } from "@/lib/format";
import { STATUS_TONE } from "@/lib/permissions";
import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from "@/lib/types";
import {
  addDays,
  addMonths,
  dayKey,
  dayRange,
  endOfMonth,
  labelDay,
  labelShort,
  monthGrid,
  monthName,
  parseDay,
  sameDay,
  startOfMonth,
  startOfWeek,
  weekdayShort,
} from "@/lib/calendar";

type Event = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  client_name: string;
  assigned_name: string | null;
};

const VIEWS = [
  { key: "dia", label: "Dia" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mês" },
] as const;

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; date?: string }>;
}) {
  const session = await requireApp("agenda");
  const params = await searchParams;
  const view = (params.view ?? "semana") as "dia" | "semana" | "mes";
  const anchor = parseDay(params.date);

  const range =
    view === "dia"
      ? dayRange(anchor)
      : view === "semana"
        ? { start: dayRange(startOfWeek(anchor)).start, end: dayRange(addDays(startOfWeek(anchor), 7)).end }
        : {
            start: dayRange(startOfMonth(anchor)).start,
            end: dayRange(addDays(endOfMonth(anchor), 1)).end,
          };

  const events = await rows<Event>(
    `select a.id, a.title, a.starts_at, a.ends_at, a.status, c.name as client_name,
            u.name as assigned_name
       from appointments a
       join clients c on c.id = a.client_id
       left join users u on u.id = a.assigned_to
      where a.tenant_id = $1 and a.starts_at >= $2::timestamptz and a.starts_at < $3::timestamptz
      order by a.starts_at asc`,
    [session.tenant.id, range.start, range.end],
  );

  const byDay = new Map<string, Event[]>();
  for (const event of events) {
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(event.starts_at));
    const list = byDay.get(key) ?? [];
    list.push(event);
    byDay.set(key, list);
  }

  const prev =
    view === "dia" ? addDays(anchor, -1) : view === "semana" ? addDays(anchor, -7) : addMonths(anchor, -1);
  const next =
    view === "dia" ? addDays(anchor, 1) : view === "semana" ? addDays(anchor, 7) : addMonths(anchor, 1);

  const label =
    view === "dia"
      ? labelDay(anchor)
      : view === "semana"
        ? `${labelShort(startOfWeek(anchor))} a ${labelShort(addDays(startOfWeek(anchor), 6))}`
        : monthName(anchor);

  const buildHref = (overrides: Record<string, string>) =>
    `/app/agenda?${new URLSearchParams({ view, date: dayKey(anchor), ...overrides }).toString()}`;

  return (
    <>
      <PageHeader
        title="Agenda"
        description="Horários, responsáveis e endereço de cada atendimento."
        actions={
          <ButtonLink href={`/app/agenda/novo?data=${dayKey(anchor)}`} size="sm">
            <Icon name="plus" className="h-4 w-4" /> Novo agendamento
          </ButtonLink>
        }
      />

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-1.5">
          <Link href={buildHref({ date: dayKey(prev) })} className="rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted hover:bg-canvas" aria-label="Anterior">
            ←
          </Link>
          <Link href={buildHref({ date: dayKey(parseDay(undefined)) })} className="rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted hover:bg-canvas">
            Hoje
          </Link>
          <Link href={buildHref({ date: dayKey(next) })} className="rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted hover:bg-canvas" aria-label="Próximo">
            →
          </Link>
          <span className="ml-1.5 text-sm font-medium capitalize text-ink">{label}</span>
        </div>
        <div className="flex gap-1 rounded-xl bg-canvas p-1">
          {VIEWS.map((item) => (
            <Link
              key={item.key}
              href={`/app/agenda?${new URLSearchParams({ view: item.key, date: dayKey(anchor) }).toString()}`}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                view === item.key ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </Card>

      {view === "dia" ? (
        <Card className="overflow-hidden">
          <div className="divide-y divide-line">
            {Array.from({ length: 13 }, (_, index) => 7 + index).map((hour) => {
              const slotStart = `${dayKey(anchor)}T${String(hour).padStart(2, "0")}:00:00-03:00`;
              const slotEnd = `${dayKey(anchor)}T${String(hour + 1).padStart(2, "0")}:00:00-03:00`;
              const slotEvents = events.filter(
                (event) =>
                  new Date(event.starts_at) < new Date(slotEnd) && new Date(event.ends_at) > new Date(slotStart),
              );
              return (
                <div key={hour} className="flex gap-4 px-4 py-2.5">
                  <div className="w-14 shrink-0 pt-1 text-xs text-muted">{String(hour).padStart(2, "0")}:00</div>
                  <div className="flex-1 space-y-1.5">
                    {slotEvents.length === 0 ? (
                      <p className="py-1 text-xs text-muted/70">Horário disponível</p>
                    ) : (
                      slotEvents.map((event) => (
                        <Link
                          key={event.id}
                          href={`/app/agenda/${event.id}`}
                          className="flex flex-wrap items-center gap-2 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2 text-sm hover:border-brand/40"
                        >
                          <span className="font-medium text-ink">{event.title}</span>
                          <span className="text-xs text-muted">
                            {timeBR(event.starts_at)} – {timeBR(event.ends_at)} · {event.client_name}
                          </span>
                          <span className="ml-auto">
                            <Badge tone={STATUS_TONE[event.status] ?? "neutral"}>
                              {APPOINTMENT_STATUS_LABEL[event.status]}
                            </Badge>
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {view === "semana" ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {Array.from({ length: 7 }, (_, index) => {
            const day = addDays(startOfWeek(anchor), index);
            const key = dayKey(day);
            const dayEvents = byDay.get(key) ?? [];
            const isToday = sameDay(day, parseDay(undefined));
            return (
              <div
                key={key}
                className={cn(
                  "card min-h-[170px] p-3",
                  isToday && "ring-1 ring-brand/40",
                )}
              >
                <div className="mb-2 flex items-baseline justify-between">
                  <div>
                    <p className="text-[0.7rem] uppercase text-muted">{weekdayShort(day)}</p>
                    <Link href={buildHref({ view: "dia", date: key })} className="text-sm font-semibold text-ink hover:text-brand">
                      {labelShort(day)}
                    </Link>
                  </div>
                  {dayEvents.length > 0 ? (
                    <span className="rounded-full bg-canvas px-1.5 py-0.5 text-[0.65rem] text-muted">
                      {dayEvents.length}
                    </span>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  {dayEvents.length === 0 ? (
                    <p className="text-[0.7rem] text-muted/70">Sem agendamentos</p>
                  ) : (
                    dayEvents.map((event) => (
                      <Link
                        key={event.id}
                        href={`/app/agenda/${event.id}`}
                        className="block rounded-lg border-l-2 border-brand bg-canvas px-2 py-1.5 text-[0.72rem] hover:bg-brand-soft"
                      >
                        <p className="font-medium text-ink">{timeBR(event.starts_at)}</p>
                        <p className="truncate text-muted">{event.title}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {view === "mes" ? (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-canvas/60 text-center text-[0.7rem] uppercase text-muted">
            {Array.from({ length: 7 }, (_, index) => (
              <div key={index} className="py-2">
                {weekdayShort(addDays(startOfWeek(anchor), index))}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid(anchor).map((day) => {
              const key = dayKey(day);
              const dayEvents = byDay.get(key) ?? [];
              const outside = day.getUTCMonth() !== anchor.getUTCMonth();
              const isToday = sameDay(day, parseDay(undefined));
              return (
                <Link
                  key={key}
                  href={buildHref({ view: "dia", date: key })}
                  className={cn(
                    "min-h-[92px] border-b border-r border-line/70 p-1.5 transition hover:bg-canvas",
                    outside && "bg-canvas/40",
                  )}
                >
                  <span
                    className={cn(
                      "inline-grid h-6 w-6 place-items-center rounded-full text-xs",
                      isToday ? "bg-brand text-white" : outside ? "text-muted/60" : "text-ink",
                    )}
                  >
                    {day.getUTCDate()}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <p key={event.id} className="truncate rounded bg-brand-soft px-1 text-[0.62rem] text-brand-dark">
                        {timeBR(event.starts_at)} {event.title}
                      </p>
                    ))}
                    {dayEvents.length > 2 ? (
                      <p className="text-[0.62rem] text-muted">+{dayEvents.length - 2} mais</p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      ) : null}

      <p className="mt-3 text-xs text-muted">
        {events.length} agendamento(s) no período. Horários disponíveis aparecem na visão diária.
      </p>
    </>
  );
}
