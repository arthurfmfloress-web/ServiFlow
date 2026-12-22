import Link from "next/link";
import { Alert, Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { InlineForm } from "@/components/inline-form";
import {
  issueInvoiceAction,
  refreshInvoiceAction,
  saveFiscalSettingsAction,
} from "@/app/app/notas/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { brl, dateTimeBR } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  processando: "Processando",
  autorizada: "Autorizada",
  rejeitada: "Rejeitada",
  cancelada: "Cancelada",
};

const STATUS_TONE: Record<string, "neutral" | "brand" | "success" | "warning" | "danger"> = {
  pendente: "neutral",
  processando: "warning",
  autorizada: "success",
  rejeitada: "danger",
  cancelada: "neutral",
};

export default async function NotasFiscaisPage() {
  const session = await requireApp();
  const tenantId = session.tenant.id;
  const canManage = session.role === "owner" || session.role === "admin";

  const [tenant, clients, invoices] = await Promise.all([
    one<{
      cnpj: string | null;
      municipal_registration: string | null;
      city_code: string | null;
      service_code: string | null;
      fiscal_token: string | null;
      fiscal_env: string;
    }>(
      `select cnpj, municipal_registration, city_code, service_code, fiscal_token, fiscal_env
         from tenants where id = $1`,
      [tenantId],
    ),
    rows<{ id: string; name: string; document: string | null }>(
      "select id, name, document from clients where tenant_id = $1 order by name asc",
      [tenantId],
    ),
    rows<{
      id: string;
      reference: string;
      description: string;
      amount_cents: number;
      status: string;
      number: string | null;
      provider_message: string | null;
      pdf_url: string | null;
      xml_url: string | null;
      created_at: string;
      client_name: string;
    }>(
      `select i.id, i.reference, i.description, i.amount_cents, i.status, i.number,
              i.provider_message, i.pdf_url, i.xml_url, i.created_at, c.name as client_name
         from invoices i join clients c on c.id = i.client_id
        where i.tenant_id = $1 order by i.created_at desc limit 100`,
      [tenantId],
    ),
  ]);

  const configured = Boolean(tenant?.fiscal_token && tenant?.cnpj && tenant?.city_code && tenant?.service_code);
  const invoiceLimit = planLimits(session.tenant.plan_code).invoicesPerMonth;
  const usedRow = await one<{ total: number }>(
    `select count(*)::int as total from invoices
      where tenant_id = $1 and status not in ('rejeitada', 'cancelada')
        and created_at >= date_trunc('month', now())`,
    [tenantId],
  );
  const usedThisMonth = Number(usedRow?.total ?? 0);
  const limitReached = invoiceLimit !== null && usedThisMonth >= invoiceLimit;

  return (
    <>
      <PageHeader
        title="Notas fiscais (NFS-e)"
        description={
          invoiceLimit === null
            ? "Emita NFS-e usando a sua conta na Focus NFe. O ServiFlow envia os dados e guarda o número, o PDF e o XML. NFS-e ilimitadas no seu plano."
            : `Emita NFS-e usando a sua conta na Focus NFe. Plano ${PLAN_LABEL[session.tenant.plan_code]}: ${usedThisMonth} de ${invoiceLimit} NFS-e usadas neste mês.`
        }
      />

      {!configured ? (
        <div className="mb-4">
          <Alert tone="warning">
            Para emitir NFS-e, preencha os dados fiscais e salve o token da sua conta Focus NFe abaixo.
            O ambiente de homologação serve para testes sem valor fiscal.
          </Alert>
        </div>
      ) : null}

      {limitReached ? (
        <div className="mb-4">
          <Alert tone="warning">
            Você atingiu o limite de {invoiceLimit} NFS-e por mês do plano {PLAN_LABEL[session.tenant.plan_code]}.{" "}
            <Link href="/app/planos" className="font-medium underline">
              Ver planos para emitir mais
            </Link>
            .
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Dados fiscais e integração</h2>
          <p className="mt-1 text-xs text-muted">
            A integração usa a Focus NFe (focusnfe.com.br). Crie a sua conta, pegue o token em
            Configurações → Token e cole aqui. O token fica salvo apenas no banco da empresa.
          </p>
          {!canManage ? (
            <div className="mt-3">
              <Alert tone="brand">Somente proprietário ou administrador pode alterar os dados fiscais.</Alert>
            </div>
          ) : null}
          <div className="mt-4">
            <ActionForm action={saveFiscalSettingsAction} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="CNPJ" htmlFor="cnpj" hint="Somente números.">
                  <Input id="cnpj" name="cnpj" inputMode="numeric" defaultValue={tenant?.cnpj ?? ""} placeholder="00.000.000/0000-00" disabled={!canManage} />
                </Field>
                <Field label="Inscrição municipal" htmlFor="municipal_registration">
                  <Input id="municipal_registration" name="municipal_registration" defaultValue={tenant?.municipal_registration ?? ""} disabled={!canManage} />
                </Field>
                <Field label="Código IBGE do município" htmlFor="city_code" hint="7 dígitos. Ex.: São Paulo = 3550308.">
                  <Input id="city_code" name="city_code" inputMode="numeric" defaultValue={tenant?.city_code ?? ""} placeholder="3550308" disabled={!canManage} />
                </Field>
                <Field label="Código do serviço" htmlFor="service_code" hint="Código da lista de serviços. Ex.: 14.01.">
                  <Input id="service_code" name="service_code" defaultValue={tenant?.service_code ?? ""} placeholder="14.01" disabled={!canManage} />
                </Field>
                <Field label="Ambiente" htmlFor="fiscal_env" hint="Use homologação para testes.">
                  <Select id="fiscal_env" name="fiscal_env" defaultValue={tenant?.fiscal_env ?? "homologacao"} disabled={!canManage}>
                    <option value="homologacao">Homologação (testes)</option>
                    <option value="producao">Produção (valor fiscal)</option>
                  </Select>
                </Field>
                <Field label="Token Focus NFe" htmlFor="fiscal_token" hint={tenant?.fiscal_token ? "Já salvo. Deixe em branco para manter." : "Cole o token da sua conta."}>
                  <Input id="fiscal_token" name="fiscal_token" type="password" autoComplete="off" placeholder={tenant?.fiscal_token ? "•••••••• (salvo)" : ""} disabled={!canManage} />
                </Field>
              </div>
              {canManage ? (
                <div className="flex justify-end">
                  <SubmitButton>Salvar dados fiscais</SubmitButton>
                </div>
              ) : null}
            </ActionForm>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Emitir NFS-e</h2>
          {!canManage ? (
            <p className="mt-3 text-sm text-muted">Somente proprietário ou administrador pode emitir notas.</p>
          ) : !configured ? (
            <p className="mt-3 text-sm text-muted">Salve os dados fiscais e o token para liberar a emissão.</p>
          ) : clients.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Cadastre um cliente antes de emitir uma nota.</p>
          ) : (
            <div className="mt-4">
              <ActionForm action={issueInvoiceAction} className="space-y-3">
                <Field label="Cliente (tomador) *" htmlFor="client_id">
                  <Select id="client_id" name="client_id" required defaultValue="">
                    <option value="">Selecione o cliente</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                        {client.document ? ` · ${client.document}` : ""}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Descrição do serviço *" htmlFor="description" hint="Texto que aparece na nota.">
                  <Textarea id="description" name="description" required placeholder="Ex.: Manutenção preventiva de ar-condicionado split, conforme orçamento aprovado." />
                </Field>
                <Field label="Valor do serviço (R$) *" htmlFor="amount">
                  <Input id="amount" name="amount" required inputMode="decimal" placeholder="0,00" />
                </Field>
                <SubmitButton className="w-full">Emitir NFS-e</SubmitButton>
              </ActionForm>
              <p className="mt-3 text-xs text-muted">
                A nota é enviada para a Focus NFe com o CNPJ e o código de serviço salvos ao lado.
                Confira os dados do tomador no cadastro do cliente (documento, e-mail e endereço).
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Notas emitidas" description={`${invoices.length} nota(s)`} />
        {invoices.length === 0 ? (
          <EmptyState
            title="Nenhuma NFS-e emitida"
            description="As notas aparecem aqui com número, situação, PDF e XML."
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Cliente / descrição</th>
                  <th className="px-3 py-3 text-right font-medium">Valor</th>
                  <th className="px-3 py-3 text-left font-medium">Número</th>
                  <th className="px-3 py-3 text-left font-medium">Situação</th>
                  <th className="px-3 py-3 text-left font-medium">Criada em</th>
                  <th className="px-5 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{invoice.client_name}</p>
                      <p className="max-w-[280px] truncate text-xs text-muted">{invoice.description}</p>
                      {invoice.provider_message ? (
                        <p className="max-w-[320px] text-xs text-muted">{invoice.provider_message}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-ink">{brl(invoice.amount_cents)}</td>
                    <td className="px-3 py-3 text-muted">{invoice.number ?? "—"}</td>
                    <td className="px-3 py-3">
                      <Badge tone={STATUS_TONE[invoice.status] ?? "neutral"}>
                        {STATUS_LABEL[invoice.status] ?? invoice.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-muted">{dateTimeBR(invoice.created_at)}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {invoice.pdf_url ? (
                          <a href={invoice.pdf_url} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink hover:bg-canvas">
                            PDF
                          </a>
                        ) : null}
                        {invoice.xml_url ? (
                          <a href={invoice.xml_url} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink hover:bg-canvas">
                            XML
                          </a>
                        ) : null}
                        {canManage && (invoice.status === "processando" || invoice.status === "pendente") ? (
                          <InlineForm action={refreshInvoiceAction} fields={{ id: invoice.id }} label="Atualizar status" variant="outline" />
                        ) : null}
                      </div>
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
