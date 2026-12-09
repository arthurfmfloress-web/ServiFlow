import Link from "next/link";
import { Alert, Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { updateSettingsAction } from "@/app/app/configuracoes/actions";
import { requireApp } from "@/lib/access";
import { brl, dateBR } from "@/lib/format";
import { PLAN_LABEL, SUBSCRIPTION_LABEL, planHasFeature } from "@/lib/permissions";

export default async function ConfiguracoesPage() {
  const session = await requireApp();
  const tenant = session.tenant;
  const canEdit = session.role === "owner" || session.role === "admin";

  return (
    <>
      <PageHeader
        title="Configurações"
        description="Dados da empresa usados em orçamentos, PDFs e mensagens."
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Dados da empresa</h2>
            {!canEdit ? (
              <div className="mt-3">
                <Alert tone="brand">
                  Seu perfil pode visualizar, mas não alterar. Fale com o proprietário da conta.
                </Alert>
              </div>
            ) : null}
            <div className="mt-4">
              <ActionForm action={updateSettingsAction} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Nome da empresa *" htmlFor="name">
                      <Input id="name" name="name" required defaultValue={tenant.name} disabled={!canEdit} />
                    </Field>
                  </div>
                  <Field label="Telefone" htmlFor="phone">
                    <Input id="phone" name="phone" defaultValue={tenant.phone ?? ""} disabled={!canEdit} />
                  </Field>
                  <Field label="E-mail comercial" htmlFor="email">
                    <Input id="email" name="email" type="email" defaultValue={tenant.email ?? ""} disabled={!canEdit} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Endereço" htmlFor="address">
                      <Input id="address" name="address" defaultValue={tenant.address ?? ""} disabled={!canEdit} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Horário de funcionamento" htmlFor="business_hours" hint="Ex.: Segunda a sexta, 08h às 18h.">
                      <Input
                        id="business_hours"
                        name="business_hours"
                        defaultValue={tenant.business_hours ?? ""}
                        disabled={!canEdit}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field
                      label="Logotipo (URL)"
                      htmlFor="logo_url"
                      hint="Cole o endereço público da imagem. Upload depende de um serviço de armazenamento configurado."
                    >
                      <Input
                        id="logo_url"
                        name="logo_url"
                        type="url"
                        defaultValue={tenant.logo_url ?? ""}
                        placeholder="https://..."
                        disabled={!canEdit}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Dados comerciais" htmlFor="business_info" hint="CNPJ, inscrição municipal, termos do orçamento.">
                      <Textarea
                        id="business_info"
                        name="business_info"
                        defaultValue={tenant.business_info ?? ""}
                        disabled={!canEdit}
                      />
                    </Field>
                  </div>
                </div>
                {canEdit ? (
                  <div className="flex justify-end">
                    <SubmitButton>Salvar configurações</SubmitButton>
                  </div>
                ) : null}
              </ActionForm>
            </div>
          </Card>

          <Card>
            <CardHeader title="Preferências do sistema" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Fuso horário</span>
                <span className="text-ink">America/Sao_Paulo (GMT-3)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Moeda</span>
                <span className="text-ink">Real brasileiro (BRL)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Formato de data</span>
                <span className="text-ink">dd/mm/aaaa</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Integração WhatsApp</span>
                <span className="text-ink">Links oficiais (wa.me)</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Assinatura</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Plano</dt>
                <dd className="text-ink">{PLAN_LABEL[tenant.plan_code]}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Situação</dt>
                <dd className="text-ink">{SUBSCRIPTION_LABEL[tenant.subscription_status]}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Empresa desde</dt>
                <dd className="text-ink">{dateBR(tenant.created_at)}</dd>
              </div>
              {tenant.trial_ends_at ? (
                <div className="flex justify-between">
                  <dt className="text-muted">Teste até</dt>
                  <dd className="text-ink">{dateBR(tenant.trial_ends_at)}</dd>
                </div>
              ) : null}
            </dl>
            <Link href="/app/planos" className="mt-4 inline-block text-sm text-brand hover:underline">
              Ver planos e assinatura
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Sua conta</h2>
            <p className="mt-2 text-sm text-ink">{session.name}</p>
            <p className="text-sm text-muted">{session.email}</p>
            <p className="mt-1 text-xs text-muted">Perfil: {session.role}</p>
            {planHasFeature(tenant.plan_code, "equipe") ? (
              <Link href="/app/equipe" className="mt-3 inline-block text-sm text-brand hover:underline">
                Gerenciar equipe
              </Link>
            ) : (
              <p className="mt-3 text-xs text-muted">
                Gestão de equipe está disponível no plano Empresarial ({brl(9990)}/mês).
              </p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
