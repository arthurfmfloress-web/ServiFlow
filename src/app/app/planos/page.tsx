import { Alert, Badge, ButtonLink, Card, Icon, PageHeader } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { requestPlanChangeAction, startCheckoutAction } from "@/app/app/planos/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { asaasConfigured, webhookSecretConfigured } from "@/lib/asaas";
import { REFERRAL_PERCENT } from "@/lib/referrals";
import { FEATURE_LABEL, PLAN_LABEL, SUBSCRIPTION_LABEL, type Feature } from "@/lib/permissions";
import type { Plan, PlanCode } from "@/lib/types";

export default async function PlanosAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{
    recurso?: string;
    solicitado?: string;
    pagamento?: string;
    erro?: string;
  }>;
}) {
  const session = await requireApp();
  const params = await searchParams;
  const plans = await rows<Plan>("select * from plans order by sort");
  const pending = await one<{ plan_code: string; created_at: string }>(
    `select plan_code, created_at from subscription_events
      where tenant_id = $1 and kind = 'plan_request' and status = 'pending'
      order by created_at desc limit 1`,
    [session.tenant.id],
  );

  const checkoutReady = asaasConfigured() && webhookSecretConfigured();

  return (
    <>
      <PageHeader
        title="Planos e assinatura"
        description={`Plano atual: ${PLAN_LABEL[session.tenant.plan_code]} · ${SUBSCRIPTION_LABEL[session.tenant.subscription_status]}`}
      />

      {params.recurso ? (
        <div className="mb-4">
          <Alert tone="warning">
            O módulo <strong>{FEATURE_LABEL[params.recurso as Feature] ?? params.recurso}</strong> não
            está incluído no seu plano atual. Compare os planos abaixo.
          </Alert>
        </div>
      ) : null}

      {params.pagamento === "sucesso" ? (
        <div className="mb-4">
          <Alert tone="success">
            Pagamento iniciado no Asaas. A liberação do plano acontece em alguns segundos,
            quando a confirmação chega. Recarregue esta página se o plano ainda não mudou.
          </Alert>
        </div>
      ) : null}

      {params.pagamento === "pendente" ? (
        <div className="mb-4">
          <Alert tone="warning">
            Pagamento pendente. O plano é liberado quando o Asaas confirmar o pagamento.
          </Alert>
        </div>
      ) : null}

      {params.pagamento === "falha" ? (
        <div className="mb-4">
          <Alert tone="danger">
            O pagamento não foi concluído. Nenhuma cobrança foi feita. Você pode tentar de novo.
          </Alert>
        </div>
      ) : null}

      {params.erro === "config" ? (
        <div className="mb-4">
          <Alert tone="warning">
            O pagamento online ainda não está configurado. Use a solicitação de plano abaixo.
          </Alert>
        </div>
      ) : null}

      {params.erro === "provedor" ? (
        <div className="mb-4">
          <Alert tone="danger">
            O Asaas não respondeu. Tente de novo em alguns minutos. Se o erro continuar, fale
            com o suporte.
          </Alert>
        </div>
      ) : null}

      {params.solicitado ? (
        <div className="mb-4">
          <Alert tone="success">
            Solicitação registrada. A ativação acontece após a confirmação do pagamento pelo
            provedor.
          </Alert>
        </div>
      ) : null}

      {pending ? (
        <div className="mb-4">
          <Alert tone="brand">
            Solicitação para o plano {PLAN_LABEL[pending.plan_code as PlanCode]} registrada em{" "}
            {dateBR(pending.created_at)} e aguardando ativação.
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const current = plan.code === session.tenant.plan_code;
          return (
            <Card
              key={plan.code}
              className={current ? "p-6 ring-2 ring-brand/40" : "p-6"}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">{plan.name}</h2>
                {current ? <Badge tone="brand">Plano atual</Badge> : null}
              </div>
              <p className="mt-2 text-2xl font-semibold text-ink">
                {brl(plan.price_cents)}
                <span className="text-sm font-normal text-muted">/mês</span>
              </p>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                {current ? (
                  <p className="rounded-xl bg-canvas px-3 py-2 text-center text-xs text-muted">
                    Você já usa este plano.
                  </p>
                ) : session.role !== "owner" ? (
                  <p className="rounded-xl bg-canvas px-3 py-2 text-center text-xs text-muted">
                    Somente o proprietário pode solicitar a troca.
                  </p>
                ) : checkoutReady ? (
                  <InlineForm
                    action={startCheckoutAction}
                    fields={{ plan: plan.code }}
                    label={`Assinar ${plan.name} · ${brl(plan.price_cents)}`}
                    variant="primary"
                    size="md"
                    className="w-full [&>*]:w-full"
                  />
                ) : (
                  <InlineForm
                    action={requestPlanChangeAction}
                    fields={{ plan: plan.code }}
                    label={`Solicitar plano ${plan.name}`}
                    variant="primary"
                    size="md"
                    className="w-full [&>*]:w-full"
                    confirm={`Solicitar a troca para o plano ${plan.name} (${brl(plan.price_cents)}/mês)?`}
                  />
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name="shield" className="h-4 w-4 text-brand" /> Como funciona a cobrança
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          <li>
            O pagamento é feito no Asaas, com Pix, cartão ou boleto. O ServiFlow não guarda
            dados do seu cartão.
          </li>
          <li>
            O plano é liberado automaticamente quando o Asaas confirma o pagamento.
          </li>
          <li>
            Situação do provedor:{" "}
            {checkoutReady ? (
              <span className="text-success">Asaas configurado</span>
            ) : (
              <span className="text-warning">
                Asaas não configurado (variáveis ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN ausentes)
              </span>
            )}
            .
          </li>
          <li>
            A vigência mostrada abaixo é a do pagamento confirmado mais recente.
            {session.tenant.current_period_end
              ? ` Ativo até ${dateBR(session.tenant.current_period_end)}.`
              : " Nenhum pagamento confirmado ainda."}
          </li>
        </ul>
      </Card>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/15 bg-brand-soft/60 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-soft">
            <Icon name="gift" className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-sm font-semibold text-ink">
              Indique e ganhe {REFERRAL_PERCENT}%
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Gere seu link de divulgação e receba comissão por cada mensalidade paga por quem você
              indicar.
            </p>
          </div>
        </div>
        <ButtonLink href="/app/divulgacao" variant="outline" size="sm">
          Gerar meu link
        </ButtonLink>
      </div>
    </>
  );
}
