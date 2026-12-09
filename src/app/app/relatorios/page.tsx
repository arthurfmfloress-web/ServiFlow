import Link from "next/link";
import { Card, CardHeader, Icon, PageHeader, Stat, buttonClass } from "@/components/ui";
import { BarChart, DualBarChart } from "@/components/charts";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { getFinanceSummary } from "@/lib/data";
import { brl, dateBR } from "@/lib/format";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/lib/types";

function defaultFrom(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function defaultTo(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
}

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ de?: string; ate?: string }>;
}) {
  const session = await requireApp("relatorios");
  const params = await searchParams;
  const from = params.de || defaultFrom();
  const to = params.ate || defaultTo();
  const tenantId = session.tenant.id;

  const [summary, topServices, recurring, quoteStats, monthly] = await Promise.all([
    getFinanceSummary(tenantId, from, to),
    rows<{ name: string; total: number; revenue: number }>(
      `select s.name, count(*)::int as total, coalesce(sum(s.value_cents),0)::int as revenue
         from services s
        where s.tenant_id = $1 and s.status = 'concluido'
          and s.completed_at >= $2::date and s.completed_at < ($3::date + interval '1 day')
        group by s.name order by total desc, revenue desc limit 8`,
      [tenantId, from, to],
    ),
    rows<{ id: string; name: string; total: number; revenue: number; last_service: string | null }>(
      `select c.id, c.name, count(s.id)::int as total,
              coalesce(sum(case when s.status = 'concluido' then s.value_cents else 0 end),0)::int as revenue,
              max(s.created_at) as last_service
         from clients c join services s on s.client_id = c.id
        where c.tenant_id = $1
        group by c.id having count(s.id) >= 2
        order by total desc limit 8`,
      [tenantId],
    ),
    rows<{ status: QuoteStatus; total: number; amount: number }>(
      `select status, count(*)::int as total, coalesce(sum(total_cents),0)::int as amount
         from quotes where tenant_id = $1 group by status`,
      [tenantId],
    ),
    rows<{ month: string; received: number; expenses: number }>(
      `select to_char(coalesce(paid_at, created_at) at time zone 'America/Sao_Paulo','YYYY-MM') as month,
              coalesce(sum(case when type='receita' then amount_cents else 0 end),0)::int as received,
              coalesce(sum(case when type='despesa' then amount_cents else 0 end),0)::int as expenses
         from finance_entries
        where tenant_id = $1 and status = 'pago'
          and coalesce(paid_at, created_at) >= date_trunc('month', now()) - interval '5 months'
        group by 1 order by 1`,
      [tenantId],
    ),
  ]);

  const quoteMap = new Map(quoteStats.map((row) => [row.status, row]));
  const approved = quoteMap.get("aprovado")?.total ?? 0;
  const rejected = quoteMap.get("recusado")?.total ?? 0;
  const expired = quoteMap.get("expirado")?.total ?? 0;
  const decided = approved + rejected + expired;
  const conversion = decided > 0 ? Math.round((approved / decided) * 100) : 0;
  const financialSeries = summary.series.map((item) => ({ key: item.key, income: item.income, expense: item.expense }));

  return (
    <>
      <PageHeader
        title="Relatórios"
        description="Indicadores calculados com os dados registrados pela sua empresa."
        actions={
          <a
            href={`/api/relatorios/export?tipo=financeiro&de=${from}&ate=${to}`}
            className={buttonClass("outline", "sm")}
          >
            <Icon name="download" className="h-4 w-4" /> Exportar financeiro
          </a>
        }
      />

      <Card className="mb-4 p-3">
        <form className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-muted">
            De
            <input
              type="date"
              name="de"
              defaultValue={from}
              className="mt-1 block rounded-lg border border-line px-2.5 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </label>
          <label className="text-xs text-muted">
            Até
            <input
              type="date"
              name="ate"
              defaultValue={to}
              className="mt-1 block rounded-lg border border-line px-2.5 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </label>
          <button type="submit" className={buttonClass("outline", "sm")}>Aplicar período</button>
          <span className="text-xs text-muted">Período: {dateBR(from)} a {dateBR(to)}</span>
        </form>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Faturamento no período" value={brl(summary.received)} hint="Receitas recebidas" icon="trend" tone="success" />
        <Stat label="Despesas pagas" value={brl(summary.paidExpenses)} hint="Saídas confirmadas" icon="finance" tone="warning" />
        <Stat label="Lucro" value={brl(summary.profit)} hint="Receitas menos despesas" icon="reports" tone={summary.profit >= 0 ? "success" : "danger"} />
        <Stat label="Conversão de orçamentos" value={`${conversion}%`} hint={`${approved} aprovados · ${rejected} recusados`} icon="quotes" tone="brand" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Desempenho financeiro" description="Receitas e despesas pagas por mês" />
          <div className="p-5">
            {financialSeries.every((item) => item.income === 0 && item.expense === 0) ? (
              <div className="grid h-40 place-items-center text-sm text-muted">Sem pagamentos confirmados.</div>
            ) : (
              <DualBarChart data={financialSeries} />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Serviços mais vendidos" description="Serviços concluídos no período" />
          <div className="p-5">
            {topServices.length === 0 ? (
              <div className="grid h-40 place-items-center text-sm text-muted">Nenhum serviço concluído no período.</div>
            ) : (
              <BarChart data={topServices.map((row, index) => ({ key: String(index), value: row.total }))} />
            )}
            {topServices.length > 0 ? (
              <ul className="mt-4 space-y-1.5 text-sm">
                {topServices.slice(0, 4).map((row) => (
                  <li key={row.name} className="flex justify-between gap-3">
                    <span className="truncate text-muted">{row.name}</span>
                    <span className="text-ink">{row.total} · {brl(row.revenue)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Clientes recorrentes"
            description="Clientes com dois ou mais serviços"
            action={
              <a href={`/api/relatorios/export?tipo=clientes&de=${from}&ate=${to}`} className="text-xs text-brand hover:underline">
                Exportar
              </a>
            }
          />
          {recurring.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Nenhum cliente recorrente ainda.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recurring.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/app/clientes/${row.id}`} className="truncate text-sm font-medium text-ink hover:text-brand">
                      {row.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {row.total} serviços · último em {dateBR(row.last_service)}
                    </p>
                  </div>
                  <span className="text-sm text-ink">{brl(row.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Orçamentos por status" description="Base para a taxa de conversão" />
          <ul className="divide-y divide-line">
            {(Object.keys(QUOTE_STATUS_LABEL) as QuoteStatus[]).map((status) => {
              const row = quoteMap.get(status);
              return (
                <li key={status} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span className="text-muted">{QUOTE_STATUS_LABEL[status]}</span>
                  <span className="text-ink">
                    {row?.total ?? 0} · {brl(row?.amount ?? 0)}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
            <a href={`/api/relatorios/export?tipo=orcamentos&de=${from}&ate=${to}`} className={buttonClass("outline", "sm")}>
              <Icon name="download" className="h-3.5 w-3.5" /> Orçamentos
            </a>
            <a href={`/api/relatorios/export?tipo=servicos&de=${from}&ate=${to}`} className={buttonClass("outline", "sm")}>
              <Icon name="download" className="h-3.5 w-3.5" /> Serviços
            </a>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Resumo mensal" description="Últimos seis meses com pagamentos confirmados" />
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-2.5 text-left font-medium">Mês</th>
                <th className="px-3 py-2.5 text-right font-medium">Receitas</th>
                <th className="px-3 py-2.5 text-right font-medium">Despesas</th>
                <th className="px-5 py-2.5 text-right font-medium">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {monthly.map((row) => (
                <tr key={row.month} className="border-b border-line/70 last:border-0">
                  <td className="px-5 py-2.5 text-ink">{row.month}</td>
                  <td className="px-3 py-2.5 text-right text-success">{brl(row.received)}</td>
                  <td className="px-3 py-2.5 text-right text-danger">{brl(row.expenses)}</td>
                  <td className="px-5 py-2.5 text-right font-medium text-ink">{brl(row.received - row.expenses)}</td>
                </tr>
              ))}
              {monthly.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-muted">Sem lançamentos pagos.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
