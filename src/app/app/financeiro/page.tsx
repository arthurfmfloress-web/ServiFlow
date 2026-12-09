import Link from "next/link";
import { Alert, Badge, ButtonLink, Card, CardHeader, EmptyState, Icon, PageHeader, Stat, buttonClass } from "@/components/ui";
import { DualBarChart } from "@/components/charts";
import { InlineForm } from "@/components/inline-form";
import {
  deleteFinanceEntryAction,
  toggleFinanceStatusAction,
} from "@/app/app/financeiro/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { getFinanceSummary } from "@/lib/data";
import { brl, dateBR } from "@/lib/format";
import { buildLink, templateMessage } from "@/lib/whatsapp";

function firstOfMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

function lastOfMonth(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
}

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<{ de?: string; ate?: string; tipo?: string; status?: string; criado?: string }>;
}) {
  const session = await requireApp("financeiro");
  const params = await searchParams;
  const from = params.de || firstOfMonth();
  const to = params.ate || lastOfMonth();
  const tipo = params.tipo ?? "todos";
  const status = params.status ?? "todos";

  const summary = await getFinanceSummary(session.tenant.id, from, to);

  const entries = await rows<{
    id: string;
    type: "receita" | "despesa";
    category: string;
    description: string;
    amount_cents: number;
    due_date: string | null;
    paid_at: string | null;
    status: string;
    client_id: string | null;
    client_name: string | null;
    client_whatsapp: string | null;
    client_phone: string | null;
  }>(
    `select f.*, c.name as client_name, c.whatsapp as client_whatsapp, c.phone as client_phone
       from finance_entries f left join clients c on c.id = f.client_id
      where f.tenant_id = $1
        and coalesce(f.paid_at, f.created_at) >= $2::date
        and coalesce(f.paid_at, f.created_at) < ($3::date + interval '1 day')
        and ($4 = 'todos' or f.type = $4)
        and ($5 = 'todos' or f.status = $5)
      order by coalesce(f.paid_at, f.created_at) desc`,
    [session.tenant.id, from, to, tipo, status],
  );

  const categoryTotals = await rows<{ category: string; type: string; total: number }>(
    `select category, type, coalesce(sum(amount_cents),0)::int as total
       from finance_entries
      where tenant_id = $1 and status = 'pago'
        and coalesce(paid_at, created_at) >= $2::date
        and coalesce(paid_at, created_at) < ($3::date + interval '1 day')
      group by category, type order by total desc limit 8`,
    [session.tenant.id, from, to],
  );

  return (
    <>
      <PageHeader
        title="Financeiro"
        description="Receitas e despesas registradas manualmente. Receita só conta quando o pagamento acontece."
        actions={
          <>
            <a href={`/api/relatorios/export?tipo=financeiro&de=${from}&ate=${to}`} className={buttonClass("outline", "sm")}>
              <Icon name="download" className="h-4 w-4" /> Exportar CSV
            </a>
            <ButtonLink href="/app/financeiro/novo" size="sm">
              <Icon name="plus" className="h-4 w-4" /> Novo lançamento
            </ButtonLink>
          </>
        }
      />

      {params.criado ? (
        <div className="mb-4">
          <Alert tone="success">Lançamento registrado.</Alert>
        </div>
      ) : null}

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
          <label className="text-xs text-muted">
            Tipo
            <select
              name="tipo"
              defaultValue={tipo}
              className="mt-1 block rounded-lg border border-line px-2.5 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="todos">Todos</option>
              <option value="receita">Receitas</option>
              <option value="despesa">Despesas</option>
            </select>
          </label>
          <label className="text-xs text-muted">
            Status
            <select
              name="status"
              defaultValue={status}
              className="mt-1 block rounded-lg border border-line px-2.5 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="todos">Todos</option>
              <option value="pendente">Pendentes</option>
              <option value="pago">Pagos</option>
            </select>
          </label>
          <button type="submit" className={buttonClass("outline", "sm")}>
            Aplicar filtro
          </button>
        </form>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Receitas recebidas" value={brl(summary.received)} hint="Pagamentos confirmados" icon="trend" tone="success" />
        <Stat label="Despesas pagas" value={brl(summary.paidExpenses)} hint="Saídas confirmadas" icon="finance" tone="warning" />
        <Stat
          label="Lucro do período"
          value={brl(summary.profit)}
          hint={summary.profit >= 0 ? "Resultado positivo" : "Resultado negativo"}
          icon="reports"
          tone={summary.profit >= 0 ? "success" : "danger"}
        />
        <Stat label="A receber" value={brl(summary.receivable)} hint={`A pagar: ${brl(summary.payable)}`} icon="clock" tone="brand" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Receitas x Despesas" description="Pagamentos confirmados nos últimos 6 meses" />
          <div className="p-5">
            {summary.series.every((item) => item.income === 0 && item.expense === 0) ? (
              <div className="grid h-40 place-items-center text-center text-sm text-muted">
                Nenhum pagamento confirmado ainda.
              </div>
            ) : (
              <DualBarChart data={summary.series} />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Categorias" description="Totais pagos no período" />
          {categoryTotals.length === 0 ? (
            <p className="px-5 py-6 text-sm text-muted">Sem dados no período.</p>
          ) : (
            <ul className="divide-y divide-line">
              {categoryTotals.map((row) => (
                <li key={`${row.category}-${row.type}`} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <div>
                    <p className="text-ink">{row.category}</p>
                    <p className="text-xs text-muted">{row.type === "receita" ? "Receita" : "Despesa"}</p>
                  </div>
                  <span className={row.type === "receita" ? "text-success" : "text-danger"}>
                    {row.type === "receita" ? "+" : "-"} {brl(row.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Lançamentos do período" description={`${dateBR(from)} a ${dateBR(to)}`} />
        {entries.length === 0 ? (
          <EmptyState
            title="Nenhum lançamento"
            description="Registre pagamentos e despesas para acompanhar o resultado real."
            action={<ButtonLink href="/app/financeiro/novo" size="sm">Novo lançamento</ButtonLink>}
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Descrição</th>
                  <th className="px-3 py-3 text-left font-medium">Categoria</th>
                  <th className="px-3 py-3 text-left font-medium">Cliente</th>
                  <th className="px-3 py-3 text-left font-medium">Vencimento</th>
                  <th className="px-3 py-3 text-right font-medium">Valor</th>
                  <th className="px-3 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const charge = buildLink(
                    entry.client_whatsapp || entry.client_phone,
                    templateMessage("payment", {
                      client: entry.client_name ?? "cliente",
                      amount: brl(entry.amount_cents),
                      service: entry.description,
                    }),
                  );
                  return (
                    <tr key={entry.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{entry.description}</p>
                        <p className="text-xs text-muted">
                          {entry.type === "receita" ? "Receita" : "Despesa"}
                          {entry.paid_at ? ` · pago em ${dateBR(entry.paid_at)}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-muted">{entry.category}</td>
                      <td className="px-3 py-3 text-muted">
                        {entry.client_id ? (
                          <Link href={`/app/clientes/${entry.client_id}`} className="hover:text-ink">
                            {entry.client_name}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted">{entry.due_date ? dateBR(entry.due_date) : "—"}</td>
                      <td className={`px-3 py-3 text-right font-medium ${entry.type === "receita" ? "text-success" : "text-danger"}`}>
                        {entry.type === "receita" ? "+" : "-"} {brl(entry.amount_cents)}
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={entry.status === "pago" ? "success" : "warning"}>
                          {entry.status === "pago" ? "Pago" : "Pendente"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {charge && entry.status === "pendente" && entry.type === "receita" ? (
                            <a href={charge} target="_blank" rel="noreferrer" className={buttonClass("ghost", "sm")} title="Cobrar no WhatsApp">
                              <Icon name="whatsapp" className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                          <InlineForm
                            action={toggleFinanceStatusAction}
                            fields={{ id: entry.id }}
                            label={entry.status === "pago" ? "Reabrir" : "Marcar pago"}
                            variant={entry.status === "pago" ? "ghost" : "outline"}
                          />
                          <InlineForm
                            action={deleteFinanceEntryAction}
                            fields={{ id: entry.id }}
                            label="Excluir"
                            variant="danger"
                            confirm="Excluir este lançamento?"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
