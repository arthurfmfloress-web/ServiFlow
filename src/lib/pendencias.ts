import "server-only";
import { rows } from "@/lib/db";
import { businessToday, dayRange, parseDay } from "@/lib/calendar";
import { brl, dateBR, timeBR } from "@/lib/format";
import { buildLink, templateMessage } from "@/lib/whatsapp";

export type ActionItem = {
  id: string;
  kind: "orcamento" | "cobranca" | "agenda" | "servico";
  title: string;
  subtitle: string;
  meta: string;
  tone: "warning" | "danger" | "brand" | "success";
  href: string;
  whatsapp: string | null;
};

export type ActionCenter = {
  items: ActionItem[];
  counts: {
    quotes: number;
    overdue: number;
    today: number;
    unassigned: number;
  };
};

type ReceivableRow = {
  id: string;
  description: string;
  amount_cents: number;
  due_date: string | null;
  days_late: number;
  client_id: string | null;
  client_name: string | null;
  phone: string | null;
  whatsapp: string | null;
};

/** Builds the actionable list shown on the dashboard, straight from the database. */
export async function getActionCenter(
  tenantId: string,
  includeFinance = true,
): Promise<ActionCenter> {
  const todayRange = dayRange(parseDay(undefined));
  const todayDate = businessToday();

  const [quotes, receivables, today, unassigned] = await Promise.all([
    rows<{
      id: string;
      number: string;
      service_name: string;
      total_cents: number;
      valid_until: string | null;
      days_left: number | null;
      client_id: string;
      client_name: string;
      phone: string | null;
      whatsapp: string | null;
    }>(
      `select q.id, q.number, q.service_name, q.total_cents, q.valid_until,
              case when q.valid_until is null then null else (q.valid_until - $2::date) end as days_left,
              c.id as client_id, c.name as client_name, c.phone, c.whatsapp
         from quotes q join clients c on c.id = q.client_id
        where q.tenant_id = $1 and q.status in ('enviado','aguardando')
          and (q.valid_until is null or q.valid_until <= $2::date + 3)
        order by q.valid_until nulls last, q.created_at asc
        limit 6`,
      [tenantId, todayDate],
    ),
    // Sem acesso ao financeiro, nenhuma cobrança é consultada nem devolvida.
    includeFinance
      ? rows<ReceivableRow>(
          `select f.id, f.description, f.amount_cents, f.due_date,
                  ($2::date - coalesce(f.due_date, $2::date))::int as days_late,
                  c.id as client_id, c.name as client_name, c.phone, c.whatsapp
             from finance_entries f left join clients c on c.id = f.client_id
            where f.tenant_id = $1 and f.type = 'receita' and f.status = 'pendente'
              and f.due_date is not null and f.due_date <= $2::date + 7
            order by f.due_date asc
            limit 6`,
          [tenantId, todayDate],
        )
      : Promise.resolve([] as ReceivableRow[]),
    rows<{
      id: string;
      title: string;
      starts_at: string;
      address: string | null;
      client_name: string;
      phone: string | null;
      whatsapp: string | null;
      service_name: string | null;
    }>(
      `select a.id, a.title, a.starts_at, a.address, c.name as client_name,
              c.phone, c.whatsapp, s.name as service_name
         from appointments a
         join clients c on c.id = a.client_id
         left join services s on s.id = a.service_id
        where a.tenant_id = $1 and a.status in ('agendado','confirmado')
          and a.starts_at >= $2::timestamptz and a.starts_at < $3::timestamptz
        order by a.starts_at asc
        limit 6`,
      [tenantId, todayRange.start, todayRange.end],
    ),
    rows<{
      id: string;
      name: string;
      value_cents: number;
      client_name: string;
      phone: string | null;
      whatsapp: string | null;
    }>(
      `select s.id, s.name, s.value_cents, c.name as client_name, c.phone, c.whatsapp
         from services s join clients c on c.id = s.client_id
        where s.tenant_id = $1 and s.status = 'aprovado' and s.appointment_id is null
        order by s.created_at asc
        limit 6`,
      [tenantId],
    ),
  ]);

  const items: ActionItem[] = [];

  for (const quote of quotes) {
    const days = quote.days_left === null ? null : Number(quote.days_left);
    const meta =
      days === null
        ? "Sem prazo definido"
        : days < 0
          ? `Venceu há ${Math.abs(days)} dia(s)`
          : days === 0
            ? "Vence hoje"
            : `Vence em ${days} dia(s)`;
    items.push({
      id: `quote-${quote.id}`,
      kind: "orcamento",
      title: `${quote.number} · ${quote.client_name}`,
      subtitle: `${quote.service_name} — ${brl(quote.total_cents)}`,
      meta,
      tone: days !== null && days < 0 ? "danger" : "warning",
      href: `/app/orcamentos/${quote.id}`,
      whatsapp: buildLink(
        quote.whatsapp || quote.phone,
        templateMessage("quote", {
          client: quote.client_name,
          number: quote.number,
          service: quote.service_name,
          total: brl(quote.total_cents),
          validity: quote.valid_until ? dateBR(quote.valid_until) : "sem data definida",
        }),
      ),
    });
  }

  for (const entry of receivables) {
    const late = Number(entry.days_late);
    items.push({
      id: `finance-${entry.id}`,
      kind: "cobranca",
      title: entry.client_name ?? "Cobrança sem cliente",
      subtitle: `${entry.description} — ${brl(entry.amount_cents)}`,
      meta: late > 0 ? `Em atraso há ${late} dia(s)` : late === 0 ? "Vence hoje" : `Vence em ${Math.abs(late)} dia(s)`,
      tone: late > 0 ? "danger" : "warning",
      href: "/app/financeiro",
      whatsapp: buildLink(
        entry.whatsapp || entry.phone,
        templateMessage("payment", {
          client: entry.client_name ?? "cliente",
          amount: brl(entry.amount_cents),
          service: entry.description,
        }),
      ),
    });
  }

  for (const appointment of today) {
    items.push({
      id: `appointment-${appointment.id}`,
      kind: "agenda",
      title: `${timeBR(appointment.starts_at)} · ${appointment.client_name}`,
      subtitle: appointment.title,
      meta: "Hoje",
      tone: "brand",
      href: `/app/agenda/${appointment.id}`,
      whatsapp: buildLink(
        appointment.whatsapp || appointment.phone,
        templateMessage("appointment", {
          client: appointment.client_name,
          service: appointment.service_name ?? appointment.title,
          when: `${timeBR(appointment.starts_at)} de hoje`,
          address: appointment.address ?? "a combinar",
        }),
      ),
    });
  }

  for (const service of unassigned) {
    items.push({
      id: `service-${service.id}`,
      kind: "servico",
      title: service.client_name,
      subtitle: `${service.name} — ${brl(service.value_cents)}`,
      meta: "Aprovado sem agenda",
      tone: "warning",
      href: `/app/servicos/${service.id}`,
      whatsapp: buildLink(
        service.whatsapp || service.phone,
        templateMessage("appointment", {
          client: service.client_name,
          service: service.name,
          when: "um horário a combinar",
          address: "a combinar",
        }),
      ),
    });
  }

  const order: Record<ActionItem["tone"], number> = { danger: 0, warning: 1, brand: 2, success: 3 };
  items.sort((a, b) => order[a.tone] - order[b.tone]);

  return {
    items,
    counts: {
      quotes: quotes.length,
      overdue: receivables.filter((entry) => Number(entry.days_late) > 0).length,
      today: today.length,
      unassigned: unassigned.length,
    },
  };
}

export type OnboardingStep = {
  key: string;
  label: string;
  description: string;
  href: string;
  cta: string;
  done: boolean;
};

/** First-run checklist driven by real records, not by a stored flag. */
export async function getOnboarding(
  tenantId: string,
  includeFinance = true,
): Promise<{
  steps: OnboardingStep[];
  done: number;
  total: number;
}> {
  const counts = await rows<{
    clients: number;
    quotes: number;
    appointments: number;
    paid: number;
  }>(
    `select
       (select count(*)::int from clients where tenant_id = $1) as clients,
       (select count(*)::int from quotes where tenant_id = $1) as quotes,
       (select count(*)::int from appointments where tenant_id = $1) as appointments,
       (select count(*)::int from finance_entries where tenant_id = $1 and status = 'pago') as paid`,
    [tenantId],
  );

  const row = counts[0] ?? { clients: 0, quotes: 0, appointments: 0, paid: 0 };

  const steps: OnboardingStep[] = [
    {
      key: "clients",
      label: "Cadastre seu primeiro cliente",
      description: "Os dados do cliente ficam disponíveis em todos os módulos.",
      href: "/app/clientes/novo",
      cta: "Cadastrar cliente",
      done: Number(row.clients) > 0,
    },
    {
      key: "quotes",
      label: "Crie um orçamento",
      description: "Envie em PDF ou pelo WhatsApp e acompanhe a resposta.",
      href: "/app/orcamentos/novo",
      cta: "Criar orçamento",
      done: Number(row.quotes) > 0,
    },
    {
      key: "appointments",
      label: "Agende um atendimento",
      description: "A agenda mostra horários livres e evita conflito.",
      href: "/app/agenda/novo",
      cta: "Agendar",
      done: Number(row.appointments) > 0,
    },
    ...(includeFinance
      ? [
          {
            key: "finance",
            label: "Registre o primeiro pagamento",
            description: "Só aqui a receita entra no faturamento.",
            href: "/app/financeiro/novo",
            cta: "Registrar pagamento",
            done: Number(row.paid) > 0,
          },
        ]
      : []),
  ];

  return { steps, done: steps.filter((step) => step.done).length, total: steps.length };
}
