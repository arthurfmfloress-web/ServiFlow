import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, CardHeader, Icon, PageHeader, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { deleteQuoteAction, setQuoteStatusAction } from "@/app/app/orcamentos/actions";
import { requireApp } from "@/lib/access";
import { one } from "@/lib/db";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { STATUS_TONE, planLimits } from "@/lib/permissions";
import { QUOTE_STATUS_LABEL, type Client, type Quote } from "@/lib/types";
import { buildLink, templateMessage, whatsappApiConfigured } from "@/lib/whatsapp";
import { WhatsAppSend } from "@/components/whatsapp-send";

export default async function OrcamentoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("orcamentos");
  const { id } = await params;

  const quote = await one<Quote & { client_name: string; created_by_name: string | null }>(
    `select q.*, c.name as client_name, u.name as created_by_name
       from quotes q
       join clients c on c.id = q.client_id
       left join users u on u.id = q.created_by
      where q.id = $1 and q.tenant_id = $2`,
    [id, session.tenant.id],
  );
  if (!quote) notFound();

  const client = await one<Client>("select * from clients where id = $1 and tenant_id = $2", [
    quote.client_id,
    session.tenant.id,
  ]);
  const service = await one<{ id: string; status: string }>(
    "select id, status from services where quote_id = $1 and tenant_id = $2 limit 1",
    [quote.id, session.tenant.id],
  );

  const totalFormatted = brl(quote.total_cents);
  const message = templateMessage("quote", {
    client: quote.client_name,
    number: quote.number,
    service: quote.service_name,
    total: totalFormatted,
    validity: quote.valid_until ? dateBR(quote.valid_until) : "sem data definida",
  });
  const wa = client ? buildLink(client.whatsapp || client.phone, message) : null;

  const transitions: Array<{ status: string; label: string }> = [
    { status: "enviado", label: "Marcar enviado" },
    { status: "aguardando", label: "Aguardando aprovação" },
    { status: "aprovado", label: "Aprovar" },
    { status: "recusado", label: "Recusar" },
  ].filter((item) => item.status !== quote.status);

  return (
    <>
      <PageHeader
        title={`Orçamento ${quote.number}`}
        description={`${quote.client_name} · emitido em ${dateBR(quote.created_at)}`}
        actions={
          <>
            <a href={`/api/orcamentos/${quote.id}/pdf`} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}>
              <Icon name="pdf" className="h-4 w-4" /> PDF
            </a>
            {wa ? (
              <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}>
                <Icon name="whatsapp" className="h-4 w-4" /> Enviar no WhatsApp
              </a>
            ) : null}
            <ButtonLink href={`/app/orcamentos/${quote.id}/editar`} size="sm">
              <Icon name="edit" className="h-4 w-4" /> Editar
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Proposta</h2>
              <Badge tone={STATUS_TONE[quote.status] ?? "neutral"}>{QUOTE_STATUS_LABEL[quote.status]}</Badge>
            </div>
            <p className="mt-4 text-lg font-semibold text-ink">{quote.service_name}</p>
            {quote.description ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {quote.description}
              </p>
            ) : null}

            <div className="mt-5 grid gap-2 rounded-xl bg-canvas p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Valor do serviço</span>
                <span className="text-ink">{brl(quote.amount_cents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Desconto</span>
                <span className="text-ink">- {brl(quote.discount_cents)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-line pt-2">
                <span className="font-medium text-ink">Valor final</span>
                <span className="text-base font-semibold text-brand">{totalFormatted}</span>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Validade</dt>
                <dd className="text-ink">{quote.valid_until ? dateBR(quote.valid_until) : "Sem prazo"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Criado por</dt>
                <dd className="text-ink">{quote.created_by_name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Última atualização</dt>
                <dd className="text-ink">{dateTimeBR(quote.updated_at)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Serviço vinculado</dt>
                <dd className="text-ink">
                  {service ? (
                    <Link href={`/app/servicos/${service.id}`} className="text-brand hover:underline">
                      Abrir serviço
                    </Link>
                  ) : (
                    "Criado ao aprovar"
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          {client ? (
            <Card>
              <CardHeader title="Mensagem pronta para o WhatsApp" description="Revise antes de enviar ao cliente." />
              <div className="p-5">
                <p className="rounded-xl bg-canvas p-3 text-sm text-muted">{message}</p>
                <WhatsAppSend
                  phone={client.whatsapp || client.phone}
                  message={message}
                  apiEnabled={whatsappApiConfigured() && planLimits(session.tenant.plan_code).whatsappApi}
                />
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Cliente</h2>
            <Link href={`/app/clientes/${quote.client_id}`} className="mt-2 block font-medium text-ink hover:text-brand">
              {quote.client_name}
            </Link>
            <p className="text-sm text-muted">{client?.phone || client?.whatsapp || "Sem telefone"}</p>
            <p className="text-sm text-muted">{client?.email || "Sem e-mail"}</p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Alterar status</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {transitions.map((item) => (
                <InlineForm
                  key={item.status}
                  action={setQuoteStatusAction}
                  fields={{ id: quote.id, status: item.status }}
                  label={item.label}
                  variant={item.status === "aprovado" ? "primary" : item.status === "recusado" ? "danger" : "outline"}
                  confirm={
                    item.status === "aprovado"
                      ? "Aprovar este orçamento? Um serviço e uma conta a receber serão criados."
                      : undefined
                  }
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              A aprovação não registra receita. Registre o pagamento no módulo Financeiro.
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Excluir orçamento</h2>
            <p className="mt-1 text-xs text-muted">A ação não pode ser desfeita.</p>
            <div className="mt-3">
              <InlineForm
                action={deleteQuoteAction}
                fields={{ id: quote.id }}
                label="Excluir orçamento"
                icon="trash"
                variant="danger"
                confirm={`Excluir o orçamento ${quote.number}?`}
              />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
