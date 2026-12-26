import Link from "next/link";
import { Badge, Card, CardHeader, PageHeader, Stat } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { PlanSelectForm } from "@/components/admin-plan-select";
import { markCommissionPaidAction } from "@/app/admin/actions";
import { one, rows } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { PLAN_LABEL, SUBSCRIPTION_LABEL, STATUS_TONE } from "@/lib/permissions";
import type { Plan, PlanCode } from "@/lib/types";

export default async function AdminOverviewPage() {
  const [totals, planRows, statusRows, tenants, recentActivity, contactMessages, pendingCommissions, plans] = await Promise.all([
    one<{ tenants: number; users: number; clients: number; services: number }>(
      `select
         (select count(*)::int from tenants) as tenants,
         (select count(*)::int from users where tenant_id is not null) as users,
         (select count(*)::int from clients) as clients,
         (select count(*)::int from services) as services`,
    ),
    rows<{ plan_code: PlanCode; total: number; price_cents: number }>(
      `select t.plan_code, count(*)::int as total, p.price_cents
         from tenants t join plans p on p.code = t.plan_code
        where t.subscription_status in ('active','trialing')
        group by t.plan_code, p.price_cents`,
    ),
    rows<{ subscription_status: string; total: number }>(
      "select subscription_status, count(*)::int as total from tenants group by 1",
    ),
    rows<{
      id: string;
      name: string;
      plan_code: PlanCode;
      subscription_status: string;
      created_at: string;
      user_count: number;
    }>(
      `select t.id, t.name, t.plan_code, t.subscription_status, t.created_at,
              (select count(*)::int from users u where u.tenant_id = t.id) as user_count
         from tenants t order by t.created_at desc limit 8`,
    ),
    rows<{ id: string; action: string; entity: string; detail: string | null; created_at: string; tenant_name: string | null }>(
      `select al.id, al.action, al.entity, al.detail, al.created_at, t.name as tenant_name
         from activity_log al left join tenants t on t.id = al.tenant_id
        order by al.created_at desc limit 10`,
    ),
    rows<{ id: string; name: string; email: string; company: string | null; message: string; created_at: string }>(
      "select id, name, email, company, message, created_at from contact_messages order by created_at desc limit 8",
    ),
    rows<{
      id: string;
      referrer_name: string;
      referred_name: string;
      amount_cents: number;
      created_at: string;
    }>(
      `select rc.id, rt.name as referrer_name, tt.name as referred_name, rc.amount_cents, rc.created_at
         from referral_commissions rc
         join tenants rt on rt.id = rc.tenant_id
         join tenants tt on tt.id = rc.referred_tenant_id
        where rc.status = 'pendente'
        order by rc.created_at desc
        limit 20`,
    ),
    rows<Plan>("select * from plans order by sort"),
  ]);

  const mrr = planRows.reduce((sum, row) => sum + row.total * Number(row.price_cents), 0);
  const statusMap = new Map(statusRows.map((row) => [row.subscription_status, Number(row.total)]));

  return (
    <>
      <PageHeader
        title="Visão geral da plataforma"
        description="Empresas, assinaturas e indicadores gerais do ServiFlow."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Empresas cadastradas" value={String(totals?.tenants ?? 0)} hint="Todos os ambientes" icon="building" tone="brand" />
        <Stat label="Usuários ativos" value={String(totals?.users ?? 0)} hint="Vinculados a empresas" icon="team" tone="neutral" />
        <Stat
          label="Receita recorrente"
          value={brl(mrr)}
          hint="Soma dos planos ativos e em teste"
          icon="trend"
          tone="success"
        />
        <Stat
          label="Clientes finais"
          value={String(totals?.clients ?? 0)}
          hint={`${totals?.services ?? 0} serviços registrados`}
          icon="clients"
          tone="warning"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader
            title="Empresas recentes"
            action={
              <Link href="/admin/empresas" className="text-xs text-brand hover:underline">
                Ver todas
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {tenants.map((tenant) => (
              <li key={tenant.id} className="flex flex-wrap items-center gap-2 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/empresas/${tenant.id}`} className="truncate text-sm font-medium text-ink hover:text-brand">
                    {tenant.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {tenant.user_count} usuário(s) · desde {dateBR(tenant.created_at)}
                  </p>
                </div>
                <PlanSelectForm
                  tenantId={tenant.id}
                  current={tenant.plan_code}
                  plans={plans}
                />
                <Badge tone={STATUS_TONE[tenant.subscription_status] ?? "neutral"}>
                  {SUBSCRIPTION_LABEL[tenant.subscription_status] ?? tenant.subscription_status}
                </Badge>
              </li>
            ))}
            {tenants.length === 0 ? (
              <li className="px-5 py-6 text-sm text-muted">Nenhuma empresa cadastrada.</li>
            ) : null}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Assinaturas por situação" />
            <ul className="divide-y divide-line">
              {["trialing", "active", "past_due", "canceled", "suspended"].map((status) => (
                <li key={status} className="flex justify-between px-5 py-2.5 text-sm">
                  <span className="text-muted">{SUBSCRIPTION_LABEL[status]}</span>
                  <span className="text-ink">{statusMap.get(status) ?? 0}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Planos contratados" />
            <ul className="divide-y divide-line">
              {planRows.map((row) => (
                <li key={row.plan_code} className="flex justify-between px-5 py-2.5 text-sm">
                  <span className="text-muted">{PLAN_LABEL[row.plan_code]}</span>
                  <span className="text-ink">
                    {row.total} · {brl(row.total * Number(row.price_cents))}
                  </span>
                </li>
              ))}
              {planRows.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted">Nenhuma assinatura ativa.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Comissões de indicação pendentes"
          description="15% da mensalidade para quem indicou. Marque como paga após o repasse."
        />
        <ul className="divide-y divide-line">
          {pendingCommissions.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="text-ink">
                  <span className="font-medium">{item.referrer_name}</span> indicou{" "}
                  <span className="font-medium">{item.referred_name}</span>
                </p>
                <p className="text-xs text-muted">Gerada em {dateBR(item.created_at)}</p>
              </div>
              <span className="font-semibold text-brand-dark">{brl(item.amount_cents)}</span>
              <InlineForm
                action={markCommissionPaidAction}
                fields={{ id: item.id }}
                label="Marcar paga"
                variant="outline"
              />
            </li>
          ))}
          {pendingCommissions.length === 0 ? (
            <li className="px-5 py-6 text-sm text-muted">Nenhuma comissão pendente.</li>
          ) : null}
        </ul>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Mensagens do site" description="Mensagens enviadas pela página de contato" />
        <ul className="divide-y divide-line">
          {contactMessages.map((item) => (
            <li key={item.id} className="px-5 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-ink">
                  {item.name}
                  {item.company ? ` · ${item.company}` : ""}
                </p>
                <span className="text-xs text-muted">{dateBR(item.created_at)}</span>
              </div>
              <p className="text-xs text-muted">{item.email}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-ink/80">{item.message}</p>
            </li>
          ))}
          {contactMessages.length === 0 ? (
            <li className="px-5 py-6 text-sm text-muted">Nenhuma mensagem recebida.</li>
          ) : null}
        </ul>
      </Card>

      <Card className="mt-4">
        <CardHeader title="Últimas ações na plataforma" />
        <ul className="divide-y divide-line">
          {recentActivity.map((item) => (
            <li key={item.id} className="px-5 py-2.5 text-sm">
              <p className="text-ink">
                <span className="font-medium">{item.tenant_name ?? "Plataforma"}</span> · {item.action}{" "}
                {item.entity}
              </p>
              {item.detail ? <p className="truncate text-xs text-muted">{item.detail}</p> : null}
              <p className="text-[0.7rem] text-muted">{dateBR(item.created_at)}</p>
            </li>
          ))}
          {recentActivity.length === 0 ? (
            <li className="px-5 py-6 text-sm text-muted">Sem atividades registradas.</li>
          ) : null}
        </ul>
      </Card>
    </>
  );
}
