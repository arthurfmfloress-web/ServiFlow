import Link from "next/link";
import { Badge, Card, Icon, PageHeader, buttonClass } from "@/components/ui";
import { PlanSelectForm } from "@/components/admin-plan-select";
import { rows } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { STATUS_TONE, SUBSCRIPTION_LABEL } from "@/lib/permissions";
import type { Plan, PlanCode } from "@/lib/types";

export default async function AdminEmpresasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const status = params.status ?? "todos";

  const plans = await rows<Plan>("select * from plans order by sort");
  const tenants = await rows<{
    id: string;
    name: string;
    slug: string;
    plan_code: PlanCode;
    subscription_status: string;
    created_at: string;
    user_count: number;
    client_count: number;
    last_activity: string | null;
  }>(
    `select t.id, t.name, t.slug, t.plan_code, t.subscription_status, t.created_at,
            (select count(*)::int from users u where u.tenant_id = t.id) as user_count,
            (select count(*)::int from clients c where c.tenant_id = t.id) as client_count,
            (select max(al.created_at) from activity_log al where al.tenant_id = t.id) as last_activity
       from tenants t
      where ($1 = '' or t.name ilike '%' || $1 || '%' or t.slug ilike '%' || $1 || '%')
        and ($2 = 'todos' or t.subscription_status = $2)
      order by t.created_at desc`,
    [q, status],
  );

  return (
    <>
      <PageHeader title="Empresas" description="Todos os ambientes da plataforma." />

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nome ou identificador"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <select
            name="status"
            defaultValue={status}
            className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink"
          >
            <option value="todos">Todas as situações</option>
            <option value="trialing">Período de teste</option>
            <option value="active">Ativa</option>
            <option value="past_due">Pagamento pendente</option>
            <option value="canceled">Cancelada</option>
            <option value="suspended">Suspensa</option>
          </select>
          <button type="submit" className={buttonClass("outline", "md")}>Filtrar</button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 text-left font-medium">Empresa</th>
                <th className="px-3 py-3 text-left font-medium">Plano</th>
                <th className="px-3 py-3 text-center font-medium">Usuários</th>
                <th className="px-3 py-3 text-center font-medium">Clientes</th>
                <th className="px-3 py-3 text-left font-medium">Situação</th>
                <th className="px-3 py-3 text-left font-medium">Cadastro</th>
                <th className="px-5 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                  <td className="px-5 py-3">
                    <Link href={`/admin/empresas/${tenant.id}`} className="font-medium text-ink hover:text-brand">
                      {tenant.name}
                    </Link>
                    <p className="text-xs text-muted">{tenant.slug}</p>
                  </td>
                  <td className="px-3 py-3">
                    <PlanSelectForm
                      tenantId={tenant.id}
                      current={tenant.plan_code}
                      plans={plans}
                    />
                  </td>
                  <td className="px-3 py-3 text-center text-muted">{tenant.user_count}</td>
                  <td className="px-3 py-3 text-center text-muted">{tenant.client_count}</td>
                  <td className="px-3 py-3">
                    <Badge tone={STATUS_TONE[tenant.subscription_status] ?? "neutral"}>
                      {SUBSCRIPTION_LABEL[tenant.subscription_status] ?? tenant.subscription_status}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-muted">{dateBR(tenant.created_at)}</td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/admin/empresas/${tenant.id}`} className={buttonClass("outline", "sm")}>
                      Gerenciar
                    </Link>
                  </td>
                </tr>
              ))}
              {tenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted">
                    Nenhuma empresa encontrada.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
