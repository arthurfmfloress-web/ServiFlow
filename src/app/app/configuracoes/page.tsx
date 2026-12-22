import Link from "next/link";
import { Alert, Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { LogoUpload } from "@/components/logo-upload";
import { InstallAppButton } from "@/components/pwa";
import { updateSettingsAction } from "@/app/app/configuracoes/actions";
import { requireApp } from "@/lib/access";
import { brl, dateBR } from "@/lib/format";
import { PLAN_LABEL, SUBSCRIPTION_LABEL, planHasFeature, planLimits } from "@/lib/permissions";
import { ensureCalendarToken } from "@/lib/ics";
import { SITE_URL } from "@/lib/site";
import { whatsappApiConfigured } from "@/lib/whatsapp";

export default async function ConfiguracoesPage() {
  const session = await requireApp();
  const tenant = session.tenant;
  const canEdit = session.role === "owner" || session.role === "admin";
  const limits = planLimits(tenant.plan_code);
  const calendarAllowed = limits.calendarSync;
  const calendarToken = calendarAllowed ? await ensureCalendarToken(tenant.id) : null;
  const feedUrl = calendarToken ? `${SITE_URL}/api/calendar/${calendarToken}.ics` : "";
  const googleUrl = `https://calendar.google.com/calendar/r/settings/addbyurl?cid=${encodeURIComponent(feedUrl)}`;
  const outlookUrl = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=${encodeURIComponent(`ServiFlow — ${tenant.name}`)}`;
  const whatsappReady = whatsappApiConfigured();
  const whatsappAllowed = limits.whatsappApi;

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
                    <Field label="Logotipo da empresa" hint="Envie a imagem direto do seu aparelho. Ela aparece no painel e nos PDFs.">
                      <LogoUpload initial={tenant.logo_url} disabled={!canEdit} />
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

          {calendarAllowed && calendarToken ? (
            <Card>
              <CardHeader
                title="Sincronizar agenda com Google Calendar e Outlook"
                description="Assine o calendário uma vez e os agendamentos aparecem no seu calendário."
              />
              <div className="space-y-3 p-5">
                <Field
                  label="Endereço do calendário (ICS)"
                  htmlFor="calendar_feed"
                  hint="Este endereço é privado. Quem tiver o link consegue ler os agendamentos da empresa."
                >
                  <Input id="calendar_feed" readOnly value={feedUrl} onFocus={undefined} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={googleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3 text-sm text-ink hover:bg-canvas"
                  >
                    Adicionar ao Google Calendar
                  </a>
                  <a
                    href={outlookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center rounded-xl border border-line bg-surface px-3 text-sm text-ink hover:bg-canvas"
                  >
                    Adicionar ao Outlook
                  </a>
                </div>
                <p className="text-xs text-muted">
                  A sincronização é de mão única: o ServiFlow envia os agendamentos para o calendário.
                  O Google e o Outlook atualizam o calendário automaticamente de tempos em tempos.
                </p>
              </div>
            </Card>
          ) : (
            <Card>
              <CardHeader
                title="Sincronizar agenda com Google Calendar e Outlook"
                description="Disponível a partir do plano Profissional."
              />
              <div className="p-5 text-sm text-muted">
                <p>O plano {PLAN_LABEL[tenant.plan_code]} não inclui a sincronização de calendário.</p>
                <Link href="/app/planos" className="mt-3 inline-block text-sm text-brand hover:underline">
                  Ver planos para liberar
                </Link>
              </div>
            </Card>
          )}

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
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">WhatsApp Business API</span>
                <span className={whatsappReady && whatsappAllowed ? "text-success" : "text-warning"}>
                  {!whatsappAllowed
                    ? "Disponível a partir do plano Profissional"
                    : whatsappReady
                      ? "Configurado"
                      : "Não configurado (usa link wa.me)"}
                </span>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Aplicativo no celular</h2>
            <p className="mt-2 text-sm text-muted">
              O ServiFlow é um aplicativo web instalável (PWA). Instale no celular ou no computador
              para abrir em tela cheia, como um app.
            </p>
            <div className="mt-3">
              <InstallAppButton />
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-muted">
              <li>Android (Chrome): menu ⋮ → “Instalar aplicativo” ou “Adicionar à tela inicial”.</li>
              <li>iPhone (Safari): botão Compartilhar → “Adicionar à Tela de Início”.</li>
              <li>Computador (Chrome/Edge): ícone de instalar na barra de endereço.</li>
            </ul>
          </Card>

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
                Gestão de equipe está disponível a partir do plano Profissional ({brl(5990)}/mês).
              </p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
