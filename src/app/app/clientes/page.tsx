import Link from "next/link";
import { Alert, Badge, ButtonLink, Card, EmptyState, Icon, PageHeader, buttonClass } from "@/components/ui";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { buildLink } from "@/lib/whatsapp";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

type Row = {
  id: string;
  name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  created_at: string;
  service_count: number;
  quote_count: number;
};

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "recorrentes", label: "Recorrentes" },
  { key: "novos", label: "Sem serviços" },
] as const;

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string; excluido?: string }>;
}) {
  const session = await requireApp("clientes");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const filtro = params.filtro ?? "todos";
  const clientLimit = planLimits(session.tenant.plan_code).clients;
  const totalRow = await one<{ total: number }>(
    "select count(*)::int as total from clients where tenant_id = $1",
    [session.tenant.id],
  );
  const totalClients = Number(totalRow?.total ?? 0);

  const having =
    filtro === "recorrentes"
      ? "having count(distinct s.id) >= 2"
      : filtro === "novos"
        ? "having count(distinct s.id) = 0"
        : "";

  const clients = await rows<Row>(
    `select c.id, c.name, c.phone, c.whatsapp, c.email, c.created_at,
            count(distinct s.id)::int as service_count,
            count(distinct q.id)::int as quote_count
       from clients c
       left join services s on s.client_id = c.id and s.tenant_id = c.tenant_id
       left join quotes q on q.client_id = c.id and q.tenant_id = c.tenant_id
      where c.tenant_id = $1
        and ($2 = '' or c.name ilike '%' || $2 || '%' or coalesce(c.email,'') ilike '%' || $2 || '%'
             or coalesce(c.phone,'') ilike '%' || $2 || '%' or coalesce(c.whatsapp,'') ilike '%' || $2 || '%')
      group by c.id
      ${having}
      order by c.name asc`,
    [session.tenant.id, q],
  );

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Cadastro, contato e histórico de cada cliente da empresa."
        actions={
          <ButtonLink href="/app/clientes/novo" size="sm">
            <Icon name="plus" className="h-4 w-4" /> Novo cliente
          </ButtonLink>
        }
      />

      {params.excluido ? (
        <div className="mb-4">
          <Alert tone="success">Cliente excluído.</Alert>
        </div>
      ) : null}

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nome, e-mail ou telefone"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <input type="hidden" name="filtro" value={filtro} />
          <button type="submit" className={buttonClass("outline", "md")}>
            Buscar
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <Link
              key={item.key}
              href={`/app/clientes?${new URLSearchParams({ q, filtro: item.key }).toString()}`}
              className={
                filtro === item.key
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
        {clients.length === 0 ? (
          <EmptyState
            title={q ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
            description={
              q
                ? "Ajuste a busca ou o filtro para ver outros resultados."
                : "Cadastre o primeiro cliente para começar a criar orçamentos e agendamentos."
            }
            action={<ButtonLink href="/app/clientes/novo" size="sm">Cadastrar cliente</ButtonLink>}
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Cliente</th>
                  <th className="px-3 py-3 text-left font-medium">Contato</th>
                  <th className="px-3 py-3 text-center font-medium">Serviços</th>
                  <th className="px-3 py-3 text-center font-medium">Orçamentos</th>
                  <th className="px-3 py-3 text-left font-medium">Desde</th>
                  <th className="px-5 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => {
                  const wa = buildLink(client.whatsapp || client.phone, `Olá, ${client.name}!`);
                  return (
                    <tr key={client.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                      <td className="px-5 py-3">
                        <Link href={`/app/clientes/${client.id}`} className="font-medium text-ink hover:text-brand">
                          {client.name}
                        </Link>
                        {client.service_count >= 2 ? (
                          <span className="ml-2 align-middle">
                            <Badge tone="brand">Recorrente</Badge>
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-muted">
                        <p>{client.phone || "—"}</p>
                        {client.email ? <p className="text-xs">{client.email}</p> : null}
                      </td>
                      <td className="px-3 py-3 text-center text-muted">{client.service_count}</td>
                      <td className="px-3 py-3 text-center text-muted">{client.quote_count}</td>
                      <td className="px-3 py-3 text-muted">{dateBR(client.created_at)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {wa ? (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonClass("ghost", "sm")}
                              title="Conversar no WhatsApp"
                            >
                              <Icon name="whatsapp" className="h-4 w-4" />
                            </a>
                          ) : null}
                          <Link href={`/app/clientes/${client.id}`} className={buttonClass("outline", "sm")}>
                            Abrir
                          </Link>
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
      <p className="mt-3 text-xs text-muted">
        {clients.length} cliente(s) listado(s){q ? ` para "${q}"` : ""}.
        {clientLimit === null
          ? " Clientes ilimitados no seu plano."
          : ` Plano ${PLAN_LABEL[session.tenant.plan_code]}: ${totalClients} de ${clientLimit} clientes usados.`}
      </p>
    </>
  );
}
