import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardHeader, Field, PageHeader, Select, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { setTenantPlanAction, setTenantStatusAction } from "@/app/admin/actions";
import { one, rows } from "@/lib/db";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { PLAN_LABEL, STATUS_TONE, SUBSCRIPTION_LABEL } from "@/lib/permissions";
import type { Plan, PlanCode } from "@/lib/types";

export default async function AdminEmpresaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tenant = await one<{
    id: string;
    name: string;
    slug: string;
    plan_code: PlanCode;
    subscription_status: string;
    created_at: string;
    trial_ends_at: string | null;
    phone: string | null;
    email: string | null;
    suspended_at: string | null;
  }>("select * from tenants where id = $1", [id]);
  if (!tenant) notFound();

  const [counts, users, plans, events, activity] = await Promise.all([
    one<{ clients: number; services: number; quotes: number; appointments: number; finance: number }>(
      `select
         (select count(*)::int from clients where tenant_id = $1) as clients,
         (select count(*)::int from services where tenant_id = $1) as services,
         (select count(*)::int from quotes where tenant_id = $1) as quotes,
         (select count(*)::int from appointments where tenant_id = $1) as appointments,
         (select count(*)::int from finance_entries where tenant_id = $1) as finance`,
      [id],
    ),
    rows<{ id: string; name: string; email: string; role: string; last_login_at: string | null }>(
      "select id, name, email, role, last_login_at from users where tenant_id = $1 order by name asc",
      [id],
    ),
    rows<Plan>("select * from plans order by sort"),
    rows<{ id: string; kind: string; plan_code: string | null; status: string | null; created_at: string; payload: unknown }>(
      "select id, kind, plan_code, status, created_at, payload from subscription_events where tenant_id = $1 order by created_at desc limit 10",
      [id],
    ),
    rows<{ id: string; action: string; entity: string; detail: string | null; created_at: string }>(
      "select id, action, entity, detail, created_at from activity_log where tenant_id = $1 order by created_at desc limit 10",
      [id],
    ),
  ]);

  return (
    <>
      <PageHeader
        title={tenant.name}
        description={`${tenant.slug} · cadastro em ${dateBR(tenant.created_at)}`}
        actions={
          <Link href="/admin/empresas" className="text-sm text-muted hover:text-ink">
            Voltar para empresas
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Assinatura</h2>
              <Badge tone={STATUS_TONE[tenant.subscription_status] ?? "neutral"}>
                {SUBSCRIPTION_LABEL[tenant.subscription_status] ?? tenant.subscription_status}
              </Badge>
            </div>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between sm:block">
                <dt className="text-muted">Plano atual</dt>
                <dd className="text-ink">{PLAN_LABEL[tenant.plan_code]}</dd>
              </div>
              <div className="flex justify-between sm:block">
                <dt className="text-muted">Teste até</dt>
                <dd className="text-ink">{tenant.trial_ends_at ? dateBR(tenant.trial_ends_at) : "—"}</dd>
              </div>
              <div className="flex justify-between sm:block">
                <dt className="text-muted">Telefone</dt>
                <dd className="text-ink">{tenant.phone || "—"}</dd>
              </div>
              <div className="flex justify-between sm:block">
                <dt className="text-muted">E-mail</dt>
                <dd className="text-ink">{tenant.email || "—"}</dd>
              </div>
            </dl>

            <form action={setTenantPlanAction} className="mt-5 flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={tenant.id} />
              <div className="min-w-[180px] flex-1">
                <Field label="Alterar plano" htmlFor="plan">
                  <Select id="plan" name="plan" defaultValue={tenant.plan_code}>
                    {plans.map((plan) => (
                      <option key={plan.code} value={plan.code}>
                        {plan.name} — {brl(plan.price_cents)}/mês
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <button type="submit" className={buttonClass("primary", "md")}>
                Salvar plano
              </button>
            </form>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              A alteração manual vale na hora. A cobrança automática continua ativa: quando um
              pagamento for confirmado, o provedor atualiza o plano de acordo com o que foi pago.
            </p>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs text-muted">Situação da conta</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <InlineForm
                  action={setTenantStatusAction}
                  fields={{ id: tenant.id, status: "active" }}
                  label="Ativar"
                  variant="primary"
                  confirm="Ativar a assinatura desta empresa?"
                />
                <InlineForm action={setTenantStatusAction} fields={{ id: tenant.id, status: "trialing" }} label="Voltar para teste" />
                <InlineForm action={setTenantStatusAction} fields={{ id: tenant.id, status: "past_due" }} label="Pagamento pendente" />
                <InlineForm action={setTenantStatusAction} fields={{ id: tenant.id, status: "canceled" }} label="Cancelar" confirm="Marcar a assinatura como cancelada?" />
                <InlineForm
                  action={setTenantStatusAction}
                  fields={{ id: tenant.id, status: "suspended" }}
                  label="Suspender acesso"
                  variant="danger"
                  confirm="Suspender o acesso desta empresa ao sistema?"
                />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Uso da plataforma" />
            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-5">
              {[
                ["Clientes", counts?.clients ?? 0],
                ["Serviços", counts?.services ?? 0],
                ["Orçamentos", counts?.quotes ?? 0],
                ["Agendamentos", counts?.appointments ?? 0],
                ["Lançamentos", counts?.finance ?? 0],
              ].map(([label, value]) => (
                <div key={label as string} className="rounded-xl bg-canvas p-3">
                  <p className="text-xs text-muted">{label}</p>
                  <p className="mt-1 font-semibold text-ink">{value}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Usuários" description={`${users.length} usuário(s)`} />
            <ul className="divide-y divide-line">
              {users.map((user) => (
                <li key={user.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-ink">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone={user.role === "owner" ? "brand" : "neutral"}>{user.role}</Badge>
                    <p className="mt-1 text-[0.7rem] text-muted">
                      {user.last_login_at ? dateTimeBR(user.last_login_at) : "nunca acessou"}
                    </p>
                  </div>
                </li>
              ))}
              {users.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted">Nenhum usuário.</li>
              ) : null}
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Histórico de assinatura" />
            <ul className="divide-y divide-line">
              {events.map((event) => (
                <li key={event.id} className="px-5 py-2.5 text-sm">
                  <p className="text-ink">
                    {event.kind === "plan_request"
                      ? "Solicitação de troca de plano"
                      : event.kind === "manual_change"
                        ? "Alteração manual de plano"
                        : event.kind}
                    {event.plan_code ? ` — ${PLAN_LABEL[event.plan_code as PlanCode] ?? event.plan_code}` : ""}
                  </p>
                  <p className="text-xs text-muted">
                    {dateTimeBR(event.created_at)} · {event.status}
                  </p>
                </li>
              ))}
              {events.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted">Sem eventos de assinatura.</li>
              ) : null}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Atividades da empresa" />
            <ul className="divide-y divide-line">
              {activity.map((item) => (
                <li key={item.id} className="px-5 py-2.5 text-sm">
                  <p className="text-ink">
                    {item.action} {item.entity}
                  </p>
                  {item.detail ? <p className="truncate text-xs text-muted">{item.detail}</p> : null}
                  <p className="text-[0.7rem] text-muted">{dateTimeBR(item.created_at)}</p>
                </li>
              ))}
              {activity.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted">Sem atividades.</li>
              ) : null}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
