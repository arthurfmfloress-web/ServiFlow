import Link from "next/link";
import { Alert, Badge, ButtonLink, Card, EmptyState, Icon, PageHeader, buttonClass } from "@/components/ui";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { STATUS_TONE } from "@/lib/permissions";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/lib/types";
import { expireQuotes } from "@/app/app/orcamentos/actions";

const STATUSES: Array<{ key: string; label: string }> = [
  { key: "todos", label: "Todos" },
  { key: "abertos", label: "Em aberto" },
  { key: "aprovado", label: "Aprovados" },
  { key: "recusado", label: "Recusados" },
  { key: "expirado", label: "Expirados" },
];

export default async function OrcamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; excluido?: string }>;
}) {
  const session = await requireApp("orcamentos");
  await expireQuotes(session.tenant.id);
  const params = await searchParams;
  const status = params.status ?? "todos";
  const q = (params.q ?? "").trim();

  const statusFilter =
    status === "abertos" ? "and q.status in ('rascunho','enviado','aguardando')" : status === "todos" ? "" : `and q.status = '${status.replace(/[^a-z]/g, "")}'`;

  const quotes = await rows<{
    id: string;
    number: string;
    service_name: string;
    total_cents: number;
    status: QuoteStatus;
    valid_until: string | null;
    created_at: string;
    client_name: string;
  }>(
    `select q.id, q.number, q.service_name, q.total_cents, q.status, q.valid_until, q.created_at,
            c.name as client_name
       from quotes q join clients c on c.id = q.client_id
      where q.tenant_id = $1
        and ($2 = '' or c.name ilike '%' || $2 || '%' or q.number ilike '%' || $2 || '%' or q.service_name ilike '%' || $2 || '%')
        ${statusFilter}
      order by q.created_at desc`,
    [session.tenant.id, q],
  );

  const totals = await rows<{ status: QuoteStatus; total: number; amount: number }>(
    `select status, count(*)::int as total, coalesce(sum(total_cents),0)::int as amount
       from quotes where tenant_id = $1 group by status`,
    [session.tenant.id],
  );
  const byStatus = new Map(totals.map((row) => [row.status, row]));

  return (
    <>
      <PageHeader
        title="Orçamentos"
        description="Propostas com valor, desconto, validade e acompanhamento de status."
        actions={
          <ButtonLink href="/app/orcamentos/novo" size="sm">
            <Icon name="plus" className="h-4 w-4" /> Novo orçamento
          </ButtonLink>
        }
      />

      {params.excluido ? (
        <div className="mb-4">
          <Alert tone="success">Orçamento excluído.</Alert>
        </div>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["rascunho", "enviado", "aguardando", "aprovado"] as QuoteStatus[]).map((key) => {
          const row = byStatus.get(key);
          return (
            <Card key={key} className="p-4">
              <p className="text-xs text-muted">{QUOTE_STATUS_LABEL[key]}</p>
              <p className="mt-1 text-lg font-semibold text-ink">{row?.total ?? 0}</p>
              <p className="text-xs text-muted">{brl(row?.amount ?? 0)}</p>
            </Card>
          );
        })}
      </div>

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por cliente, número ou serviço"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <input type="hidden" name="status" value={status} />
          <button type="submit" className={buttonClass("outline", "md")}>Buscar</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {STATUSES.map((item) => (
            <Link
              key={item.key}
              href={`/app/orcamentos?${new URLSearchParams({ status: item.key, q }).toString()}`}
              className={
                status === item.key
                  ? "rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-white"
                  : "rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:bg-canvas"
              }
            >
              {item.label}
            </Link>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {quotes.length === 0 ? (
          <EmptyState
            title={q || status !== "todos" ? "Nenhum orçamento neste filtro" : "Nenhum orçamento criado"}
            description="Crie o primeiro orçamento e envie em PDF ou pelo WhatsApp."
            action={<ButtonLink href="/app/orcamentos/novo" size="sm">Criar orçamento</ButtonLink>}
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Número</th>
                  <th className="px-3 py-3 text-left font-medium">Cliente</th>
                  <th className="px-3 py-3 text-left font-medium">Serviço</th>
                  <th className="px-3 py-3 text-right font-medium">Valor</th>
                  <th className="px-3 py-3 text-left font-medium">Validade</th>
                  <th className="px-3 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                    <td className="px-5 py-3">
                      <Link href={`/app/orcamentos/${quote.id}`} className="font-medium text-ink hover:text-brand">
                        {quote.number}
                      </Link>
                      <p className="text-xs text-muted">{dateBR(quote.created_at)}</p>
                    </td>
                    <td className="px-3 py-3 text-ink">{quote.client_name}</td>
                    <td className="max-w-[220px] px-3 py-3">
                      <p className="truncate text-muted">{quote.service_name}</p>
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-ink">{brl(quote.total_cents)}</td>
                    <td className="px-3 py-3 text-muted">{quote.valid_until ? dateBR(quote.valid_until) : "—"}</td>
                    <td className="px-3 py-3">
                      <Badge tone={STATUS_TONE[quote.status] ?? "neutral"}>
                        {QUOTE_STATUS_LABEL[quote.status]}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/app/orcamentos/${quote.id}`} className={buttonClass("outline", "sm")}>
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
