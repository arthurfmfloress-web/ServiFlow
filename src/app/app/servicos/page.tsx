import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState, Icon, PageHeader, buttonClass } from "@/components/ui";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { STATUS_TONE } from "@/lib/permissions";
import { SERVICE_STATUS_LABEL, type ServiceStatus } from "@/lib/types";

const FILTERS: Array<{ key: string; label: string; statuses: ServiceStatus[] }> = [
  { key: "todos", label: "Todos", statuses: [] },
  { key: "andamento", label: "Em aberto", statuses: ["solicitado", "orcamento_enviado", "aprovado", "agendado", "em_andamento"] },
  { key: "concluido", label: "Concluídos", statuses: ["concluido"] },
  { key: "cancelado", label: "Cancelados", statuses: ["cancelado"] },
];

export default async function ServicosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; cliente?: string }>;
}) {
  const session = await requireApp("servicos");
  const params = await searchParams;
  const filter = FILTERS.find((item) => item.key === (params.status ?? "todos")) ?? FILTERS[0];
  const q = (params.q ?? "").trim();
  const clientFilter = params.cliente ?? "";

  const statusClause =
    filter.statuses.length > 0
      ? `and s.status in (${filter.statuses.map((_, index) => `$${index + 4}`).join(",")})`
      : "";

  const services = await rows<{
    id: string;
    name: string;
    status: ServiceStatus;
    value_cents: number;
    created_at: string;
    completed_at: string | null;
    client_id: string;
    client_name: string;
  }>(
    `select s.id, s.name, s.status, s.value_cents, s.created_at, s.completed_at,
            c.id as client_id, c.name as client_name
       from services s join clients c on c.id = s.client_id
      where s.tenant_id = $1
        and ($2 = '' or c.name ilike '%' || $2 || '%' or s.name ilike '%' || $2 || '%')
        and ($3 = '' or c.id = $3::uuid)
        ${statusClause}
      order by s.created_at desc`,
    [session.tenant.id, q, clientFilter, ...filter.statuses],
  );

  const counts = await rows<{ status: ServiceStatus; total: number }>(
    "select status, count(*)::int as total from services where tenant_id = $1 group by status",
    [session.tenant.id],
  );
  const countMap = new Map(counts.map((row) => [row.status, Number(row.total)]));

  return (
    <>
      <PageHeader
        title="Serviços"
        description="Ciclo completo de cada atendimento, com histórico."
        actions={
          <ButtonLink href="/app/servicos/novo" size="sm">
            <Icon name="plus" className="h-4 w-4" /> Novo serviço
          </ButtonLink>
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-7">
        {(["solicitado", "orcamento_enviado", "aprovado", "agendado", "em_andamento", "concluido", "cancelado"] as ServiceStatus[]).map(
          (status) => (
            <Card key={status} className="p-3">
              <p className="text-[0.68rem] leading-tight text-muted">{SERVICE_STATUS_LABEL[status]}</p>
              <p className="mt-1 text-lg font-semibold text-ink">{countMap.get(status) ?? 0}</p>
            </Card>
          ),
        )}
      </div>

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por cliente ou serviço"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <input type="hidden" name="status" value={filter.key} />
          {clientFilter ? <input type="hidden" name="cliente" value={clientFilter} /> : null}
          <button type="submit" className={buttonClass("outline", "md")}>Buscar</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <Link
              key={item.key}
              href={`/app/servicos?${new URLSearchParams({ status: item.key, q, cliente: clientFilter }).toString()}`}
              className={
                filter.key === item.key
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
        {services.length === 0 ? (
          <EmptyState
            title="Nenhum serviço"
            description="Crie um serviço ou aprove um orçamento para gerar um automaticamente."
            action={<ButtonLink href="/app/servicos/novo" size="sm">Criar serviço</ButtonLink>}
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Serviço</th>
                  <th className="px-3 py-3 text-left font-medium">Cliente</th>
                  <th className="px-3 py-3 text-right font-medium">Valor</th>
                  <th className="px-3 py-3 text-left font-medium">Aberto em</th>
                  <th className="px-3 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                    <td className="px-5 py-3">
                      <Link href={`/app/servicos/${service.id}`} className="font-medium text-ink hover:text-brand">
                        {service.name}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link href={`/app/clientes/${service.client_id}`} className="text-muted hover:text-ink">
                        {service.client_name}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right text-ink">{brl(service.value_cents)}</td>
                    <td className="px-3 py-3 text-muted">{dateBR(service.created_at)}</td>
                    <td className="px-3 py-3">
                      <Badge tone={STATUS_TONE[service.status] ?? "neutral"}>
                        {SERVICE_STATUS_LABEL[service.status]}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/app/servicos/${service.id}`} className={buttonClass("outline", "sm")}>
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
