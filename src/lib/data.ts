import "server-only";
import { one, rows } from "@/lib/db";

const MONTHS_WINDOW = 6;

function monthKeys(): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = MONTHS_WINDOW - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export type DashboardData = {
  revenueCents: number;
  clientCount: number;
  pendingQuotes: number;
  scheduledServices: number;
  completedServices: number;
  conversionRate: number;
  approvedCount: number;
  decidedCount: number;
  revenueSeries: Array<{ key: string; cents: number }>;
  performanceSeries: Array<{ key: string; completed: number }>;
  upcoming: Array<{
    id: string;
    title: string;
    starts_at: string;
    status: string;
    client_name: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entity: string;
    detail: string | null;
    created_at: string;
    user_name: string | null;
  }>;
};

export async function getDashboard(tenantId: string, includeFinance = true): Promise<DashboardData> {
  const [revenue, clients, quotesPending, scheduled, completed, conversion] = await Promise.all([
    one<{ total: number }>(
      `select coalesce(sum(amount_cents),0)::int as total from finance_entries
        where tenant_id = $1 and type = 'receita' and status = 'pago'
          and paid_at >= date_trunc('month', now())`,
      [tenantId],
    ),
    one<{ total: number }>("select count(*)::int as total from clients where tenant_id = $1", [
      tenantId,
    ]),
    one<{ total: number }>(
      `select count(*)::int as total from quotes
        where tenant_id = $1 and status in ('enviado','aguardando')`,
      [tenantId],
    ),
    one<{ total: number }>(
      `select count(*)::int as total from appointments
        where tenant_id = $1 and status in ('agendado','confirmado') and starts_at >= now()`,
      [tenantId],
    ),
    one<{ total: number }>(
      `select count(*)::int as total from services
        where tenant_id = $1 and status = 'concluido'
          and completed_at >= date_trunc('month', now())`,
      [tenantId],
    ),
    one<{ approved: number; decided: number }>(
      `select
         coalesce(sum(case when status = 'aprovado' then 1 else 0 end),0)::int as approved,
         coalesce(sum(case when status in ('aprovado','recusado','expirado') then 1 else 0 end),0)::int as decided
       from quotes where tenant_id = $1`,
      [tenantId],
    ),
  ]);

  const revenueRows = includeFinance
    ? await rows<{ month: string; cents: number }>(
        `select to_char(paid_at at time zone 'America/Sao_Paulo','YYYY-MM') as month,
                coalesce(sum(amount_cents),0)::int as cents
           from finance_entries
          where tenant_id = $1 and type = 'receita' and status = 'pago'
            and paid_at >= date_trunc('month', now()) - interval '5 months'
          group by 1`,
        [tenantId],
      )
    : [];

  const performanceRows = await rows<{ month: string; completed: number }>(
    `select to_char(completed_at at time zone 'America/Sao_Paulo','YYYY-MM') as month,
            count(*)::int as completed
       from services
      where tenant_id = $1 and status = 'concluido' and completed_at is not null
        and completed_at >= date_trunc('month', now()) - interval '5 months'
      group by 1`,
    [tenantId],
  );

  const upcoming = await rows<{
    id: string;
    title: string;
    starts_at: string;
    status: string;
    client_name: string;
  }>(
    `select a.id, a.title, a.starts_at, a.status, c.name as client_name
       from appointments a join clients c on c.id = a.client_id
      where a.tenant_id = $1 and a.status in ('agendado','confirmado') and a.starts_at >= now()
      order by a.starts_at asc limit 5`,
    [tenantId],
  );

  // O funcionário vê só atividades operacionais. Financeiro, equipe, planos e
  // configurações ficam fora do feed para não vazar valores nem dados internos.
  const recentActivity = await rows<{
    id: string;
    action: string;
    entity: string;
    detail: string | null;
    created_at: string;
    user_name: string | null;
  }>(
    `select al.id, al.action, al.entity, al.detail, al.created_at, u.name as user_name
       from activity_log al left join users u on u.id = al.user_id
      where al.tenant_id = $1
        and ($2::boolean or al.entity in ('cliente','orçamento','serviço','agendamento','serviço do catálogo'))
      order by al.created_at desc limit 8`,
    [tenantId, includeFinance],
  );

  const keys = monthKeys();
  const revenueMap = new Map(revenueRows.map((r) => [r.month, Number(r.cents)]));
  const perfMap = new Map(performanceRows.map((r) => [r.month, Number(r.completed)]));

  const approved = Number(conversion?.approved ?? 0);
  const decided = Number(conversion?.decided ?? 0);

  return {
    revenueCents: includeFinance ? Number(revenue?.total ?? 0) : 0,
    clientCount: Number(clients?.total ?? 0),
    pendingQuotes: Number(quotesPending?.total ?? 0),
    scheduledServices: Number(scheduled?.total ?? 0),
    completedServices: Number(completed?.total ?? 0),
    conversionRate: decided > 0 ? Math.round((approved / decided) * 100) : 0,
    approvedCount: approved,
    decidedCount: decided,
    revenueSeries: includeFinance
      ? keys.map((key) => ({ key, cents: revenueMap.get(key) ?? 0 }))
      : [],
    performanceSeries: keys.map((key) => ({ key, completed: perfMap.get(key) ?? 0 })),
    upcoming: upcoming.map((row) => ({ ...row, starts_at: String(row.starts_at) })),
    recentActivity: recentActivity.map((row) => ({ ...row, created_at: String(row.created_at) })),
  };
}

export type FinanceSummary = {
  received: number;
  paidExpenses: number;
  profit: number;
  receivable: number;
  payable: number;
  series: Array<{ key: string; income: number; expense: number }>;
};

export async function getFinanceSummary(
  tenantId: string,
  from: string,
  to: string,
): Promise<FinanceSummary> {
  const totals = await one<{
    received: number;
    paid_expenses: number;
    receivable: number;
    payable: number;
  }>(
    `select
       coalesce(sum(case when type='receita' and status='pago' then amount_cents else 0 end),0)::int as received,
       coalesce(sum(case when type='despesa' and status='pago' then amount_cents else 0 end),0)::int as paid_expenses,
       coalesce(sum(case when type='receita' and status='pendente' then amount_cents else 0 end),0)::int as receivable,
       coalesce(sum(case when type='despesa' and status='pendente' then amount_cents else 0 end),0)::int as payable
     from finance_entries
     where tenant_id = $1
       and coalesce(paid_at, created_at) >= $2::date
       and coalesce(paid_at, created_at) < ($3::date + interval '1 day')`,
    [tenantId, from, to],
  );

  const seriesRows = await rows<{ month: string; income: number; expense: number }>(
    `select to_char(coalesce(paid_at, created_at) at time zone 'America/Sao_Paulo','YYYY-MM') as month,
            coalesce(sum(case when type='receita' then amount_cents else 0 end),0)::int as income,
            coalesce(sum(case when type='despesa' then amount_cents else 0 end),0)::int as expense
       from finance_entries
      where tenant_id = $1 and status = 'pago'
        and coalesce(paid_at, created_at) >= date_trunc('month', now()) - interval '5 months'
      group by 1`,
    [tenantId],
  );

  const map = new Map(seriesRows.map((r) => [r.month, r]));
  const keys = monthKeys();

  const received = Number(totals?.received ?? 0);
  const paidExpenses = Number(totals?.paid_expenses ?? 0);

  return {
    received,
    paidExpenses,
    profit: received - paidExpenses,
    receivable: Number(totals?.receivable ?? 0),
    payable: Number(totals?.payable ?? 0),
    series: keys.map((key) => ({
      key,
      income: Number(map.get(key)?.income ?? 0),
      expense: Number(map.get(key)?.expense ?? 0),
    })),
  };
}
