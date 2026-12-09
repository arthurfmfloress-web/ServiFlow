import { Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { updatePlanAction } from "@/app/admin/actions";
import { rows } from "@/lib/db";
import { brl, centsToInput } from "@/lib/format";
import type { Plan } from "@/lib/types";

export default async function AdminPlanosPage() {
  const plans = await rows<Plan>("select * from plans order by sort");

  return (
    <>
      <PageHeader
        title="Planos da plataforma"
        description="Nome, preço e recursos de cada plano. As mudanças aparecem no site e na área do cliente."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.code} className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">{plan.name}</h2>
              <span className="text-xs text-muted">{brl(plan.price_cents)}/mês</span>
            </div>
            <div className="mt-4">
              <ActionForm action={updatePlanAction} className="space-y-3">
                <input type="hidden" name="code" value={plan.code} />
                <Field label="Nome do plano" htmlFor={`name-${plan.code}`}>
                  <Input id={`name-${plan.code}`} name="name" defaultValue={plan.name} required />
                </Field>
                <Field label="Preço mensal (R$)" htmlFor={`price-${plan.code}`}>
                  <Input id={`price-${plan.code}`} name="price" defaultValue={centsToInput(plan.price_cents)} required />
                </Field>
                <Field
                  label="Recursos"
                  htmlFor={`features-${plan.code}`}
                  hint="Um recurso por linha."
                >
                  <Textarea
                    id={`features-${plan.code}`}
                    name="features"
                    defaultValue={plan.features.join("\n")}
                    className="min-h-[132px]"
                  />
                </Field>
                <SubmitButton size="sm" className="w-full">Salvar plano</SubmitButton>
              </ActionForm>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Como a assinatura é ativada"
          description="Fluxo de cobrança e confirmação"
        />
        <ol className="list-decimal space-y-2 px-9 py-5 text-sm text-muted">
          <li>O cliente escolhe o plano em Planos e assinatura. A solicitação fica registrada.</li>
          <li>O pagamento é feito no provedor configurado (variável PAYMENT_WEBHOOK_SECRET).</li>
          <li>O webhook assinado em /api/webhooks/payments atualiza plano e situação da empresa.</li>
          <li>Sem provedor configurado, o administrador da plataforma ativa o plano manualmente aqui.</li>
        </ol>
      </Card>
    </>
  );
}
