import Link from "next/link";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Icon, PageHeader, Stat } from "@/components/ui";
import { BarChart } from "@/components/charts";
import { ActionCenter } from "@/components/action-center";
import { Onboarding } from "@/components/onboarding";
import { GuidedTour } from "@/components/guided-tour";
import { requireApp } from "@/lib/access";
import { getDashboard } from "@/lib/data";
import { getActionCenter, getOnboarding } from "@/lib/pendencias";
import { brl, dateTimeBR } from "@/lib/format";
import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from "@/lib/types";
import { STATUS_TONE, roleCanAccess } from "@/lib/permissions";

export default async function DashboardPage() {
  const session = await requireApp();
  const canSeeFinance = roleCanAccess(session.role, "financeiro");
  const canSeePlans = roleCanAccess(session.role, "planos");
  const [data, actions, onboarding] = await Promise.all([
    getDashboard(session.tenant.id, canSeeFinance),
    getActionCenter(session.tenant.id, canSeeFinance),
    getOnboarding(session.tenant.id, canSeeFinance),
  ]);

  const trialEnds = session.tenant.trial_ends_at ? new Date(session.tenant.trial_ends_at) : null;
  const trialDays = trialEnds
    ? Math.ceil((trialEnds.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;

  const firstName = session.name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Olá, ${firstName}`}
        description={`Visão geral de ${session.tenant.name} em ${new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date())}.`}
        actions={
          <>
            <ButtonLink href="/app/orcamentos/novo" variant="outline" size="sm">
              <Icon name="quotes" className="h-4 w-4" /> Novo orçamento
            </ButtonLink>
            <ButtonLink href="/app/agenda/novo" size="sm">
              <Icon name="plus" className="h-4 w-4" /> Agendar serviço
            </ButtonLink>
          </>
        }
      />

      {session.tenant.subscription_status === "trialing" && trialDays !== null ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand/20 bg-brand-soft px-4 py-3">
          <p className="text-sm text-brand-dark">
            Período de teste: {trialDays > 0 ? `${trialDays} dia(s) restante(s)` : "encerrado"} no plano{" "}
            {session.tenant.plan_code}. Ative uma assinatura para manter todos os recursos.
          </p>
          {canSeePlans ? (
            <Link href="/app/planos" className="text-sm font-medium text-brand-dark hover:underline">
              Ver planos
            </Link>
          ) : null}
        </div>
      ) : null}

      {onboarding.done < onboarding.total ? (
        <>
          <GuidedTour />
          <Onboarding steps={onboarding.steps} done={onboarding.done} total={onboarding.total} />
        </>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {canSeeFinance ? (
          <Stat
            label="Faturamento do mês"
            value={brl(data.revenueCents)}
            hint="Somente receitas efetivamente recebidas"
            icon="finance"
            tone="success"
          />
        ) : null}
        <Stat label="Clientes cadastrados" value={String(data.clientCount)} hint="Base total da empresa" icon="clients" tone="brand" />
        <Stat label="Orçamentos pendentes" value={String(data.pendingQuotes)} hint="Enviados ou aguardando resposta" icon="quotes" tone="warning" />
        <Stat label="Serviços agendados" value={String(data.scheduledServices)} hint="Agendamentos futuros ativos" icon="calendar" tone="brand" />
        <Stat label="Serviços concluídos no mês" value={String(data.completedServices)} hint="Finalizados no mês atual" icon="services" tone="success" />
        <Stat
          label="Taxa de conversão"
          value={`${data.conversionRate}%`}
          hint={`${data.approvedCount} aprovados de ${data.decidedCount} decididos`}
          icon="trend"
          tone={data.conversionRate >= 50 ? "success" : "warning"}
        />
      </div>

      <ActionCenter data={actions} />

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {canSeeFinance ? (
          <Card>
            <CardHeader title="Faturamento" description="Receitas recebidas nos últimos 6 meses" />
            <div className="p-5">
              {data.revenueSeries.every((item) => item.cents === 0) ? (
                <div className="grid h-44 place-items-center text-center text-sm text-muted">
                  Nenhuma receita recebida. Registre pagamentos no módulo Financeiro.
                </div>
              ) : (
                <BarChart format="money" data={data.revenueSeries.map((item) => ({ key: item.key, value: item.cents }))} />
              )}
            </div>
          </Card>
        ) : null}

        <Card>
          <CardHeader title="Desempenho mensal" description="Serviços concluídos por mês" />
          <div className="p-5">
            {data.performanceSeries.every((item) => item.completed === 0) ? (
              <div className="grid h-44 place-items-center text-center text-sm text-muted">
                Nenhum serviço concluído ainda. Conclua serviços para acompanhar o desempenho.
              </div>
            ) : (
              <BarChart data={data.performanceSeries.map((item) => ({ key: item.key, value: item.completed }))} />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card>
          <CardHeader
            title="Próximos agendamentos"
            action={
              <Link href="/app/agenda" className="text-xs font-medium text-brand hover:underline">
                Ver agenda
              </Link>
            }
          />
          {data.upcoming.length === 0 ? (
            <EmptyState
              title="Nenhum agendamento futuro"
              description="Crie um agendamento para organizar a próxima visita."
              action={<ButtonLink href="/app/agenda/novo" size="sm">Novo agendamento</ButtonLink>}
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.upcoming.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-canvas text-ink">
                    <Icon name="calendar" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <p className="truncate text-xs text-muted">
                      {item.client_name} · {dateTimeBR(item.starts_at)}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[item.status] ?? "neutral"}>
                    {APPOINTMENT_STATUS_LABEL[item.status as AppointmentStatus] ?? item.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Atividades recentes" description="Registro das últimas ações" />
          {data.recentActivity.length === 0 ? (
            <EmptyState title="Sem atividades" description="As ações da equipe aparecem aqui." />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentActivity.map((item) => (
                <li key={item.id} className="px-5 py-3">
                  <p className="text-sm text-ink">
                    <span className="font-medium capitalize">{item.user_name ?? "Sistema"}</span>{" "}
                    {item.action} {item.entity}
                  </p>
                  {item.detail ? <p className="truncate text-xs text-muted">{item.detail}</p> : null}
                  <p className="mt-0.5 text-[0.7rem] text-muted">{dateTimeBR(item.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
