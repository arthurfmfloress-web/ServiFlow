import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, Icon, PageHeader, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { deleteClientAction } from "@/app/app/clientes/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { STATUS_TONE } from "@/lib/permissions";
import { buildLink } from "@/lib/whatsapp";
import {
  APPOINTMENT_STATUS_LABEL,
  QUOTE_STATUS_LABEL,
  SERVICE_STATUS_LABEL,
  type AppointmentStatus,
  type Client,
  type QuoteStatus,
  type ServiceStatus,
} from "@/lib/types";

export default async function ClienteDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("clientes");
  const { id } = await params;

  const client = await one<Client & { total_paid: number; total_quoted: number }>(
    `select c.*,
       coalesce((select sum(f.amount_cents) from finance_entries f
                  where f.client_id = c.id and f.tenant_id = c.tenant_id
                    and f.type = 'receita' and f.status = 'pago'),0)::int as total_paid,
       coalesce((select sum(q2.total_cents) from quotes q2
                  where q2.client_id = c.id and q2.tenant_id = c.tenant_id
                    and q2.status = 'aprovado'),0)::int as total_quoted
       from clients c where c.id = $1 and c.tenant_id = $2`,
    [id, session.tenant.id],
  );
  if (!client) notFound();

  const [services, quotes, appointments] = await Promise.all([
    rows<{ id: string; name: string; status: ServiceStatus; value_cents: number; created_at: string }>(
      `select id, name, status, value_cents, created_at from services
        where tenant_id = $1 and client_id = $2 order by created_at desc limit 20`,
      [session.tenant.id, id],
    ),
    rows<{ id: string; number: string; service_name: string; total_cents: number; status: QuoteStatus; created_at: string }>(
      `select id, number, service_name, total_cents, status, created_at from quotes
        where tenant_id = $1 and client_id = $2 order by created_at desc limit 20`,
      [session.tenant.id, id],
    ),
    rows<{ id: string; title: string; starts_at: string; status: AppointmentStatus }>(
      `select id, title, starts_at, status from appointments
        where tenant_id = $1 and client_id = $2 order by starts_at desc limit 10`,
      [session.tenant.id, id],
    ),
  ]);

  const wa = buildLink(
    client.whatsapp || client.phone,
    `Olá, ${client.name}! Aqui é da ${session.tenant.name}.`,
  );

  return (
    <>
      <PageHeader
        title={client.name}
        description={`Cliente desde ${dateBR(client.created_at)}`}
        actions={
          <>
            {wa ? (
              <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}>
                <Icon name="whatsapp" className="h-4 w-4" /> WhatsApp
              </a>
            ) : null}
            <ButtonLink href={`/app/orcamentos/novo?cliente=${client.id}`} variant="outline" size="sm">
              Novo orçamento
            </ButtonLink>
            <ButtonLink href={`/app/clientes/${client.id}/editar`} size="sm">
              <Icon name="edit" className="h-4 w-4" /> Editar
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Dados de contato</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              {[
                ["Telefone", client.phone],
                ["WhatsApp", client.whatsapp],
                ["E-mail", client.email],
                ["CPF/CNPJ", client.document],
                ["Endereço", client.address],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right text-ink">{value || "—"}</dd>
                </div>
              ))}
            </dl>
            {client.notes ? (
              <div className="mt-4 rounded-xl bg-canvas p-3 text-sm text-muted">{client.notes}</div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Resumo financeiro</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs text-muted">Recebido</p>
                <p className="mt-1 font-semibold text-ink">{brl(client.total_paid)}</p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs text-muted">Orçamentos aprovados</p>
                <p className="mt-1 font-semibold text-ink">{brl(client.total_quoted)}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink href={`/app/agenda/novo?cliente=${client.id}`} variant="outline" size="sm">
                Agendar
              </ButtonLink>
              <ButtonLink href={`/app/financeiro/novo?cliente=${client.id}`} variant="outline" size="sm">
                Lançar pagamento
              </ButtonLink>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Excluir cliente</h2>
            <p className="mt-1 text-xs text-muted">
              A exclusão remove também orçamentos, serviços e agendamentos deste cliente.
            </p>
            <div className="mt-3">
              <InlineForm
                action={deleteClientAction}
                fields={{ id: client.id }}
                label="Excluir cliente"
                icon="trash"
                variant="danger"
                confirm={`Excluir ${client.name}? Esta ação não pode ser desfeita.`}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Histórico de serviços"
              action={
                <Link href={`/app/servicos?cliente=${client.id}`} className="text-xs text-brand hover:underline">
                  Ver todos
                </Link>
              }
            />
            {services.length === 0 ? (
              <EmptyState title="Nenhum serviço registrado" description="Os serviços aparecem aqui quando forem criados." />
            ) : (
              <ul className="divide-y divide-line">
                {services.map((service) => (
                  <li key={service.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <Link href={`/app/servicos/${service.id}`} className="truncate text-sm font-medium text-ink hover:text-brand">
                        {service.name}
                      </Link>
                      <p className="text-xs text-muted">{dateBR(service.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted">{brl(service.value_cents)}</span>
                      <Badge tone={STATUS_TONE[service.status] ?? "neutral"}>
                        {SERVICE_STATUS_LABEL[service.status]}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Histórico de orçamentos" />
            {quotes.length === 0 ? (
              <EmptyState title="Nenhum orçamento" description="Crie um orçamento para este cliente." />
            ) : (
              <ul className="divide-y divide-line">
                {quotes.map((quote) => (
                  <li key={quote.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <Link href={`/app/orcamentos/${quote.id}`} className="truncate text-sm font-medium text-ink hover:text-brand">
                        {quote.number} · {quote.service_name}
                      </Link>
                      <p className="text-xs text-muted">{dateBR(quote.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted">{brl(quote.total_cents)}</span>
                      <Badge tone={STATUS_TONE[quote.status] ?? "neutral"}>{QUOTE_STATUS_LABEL[quote.status]}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Agendamentos" />
            {appointments.length === 0 ? (
              <EmptyState title="Nenhum agendamento" description="Agende a próxima visita deste cliente." />
            ) : (
              <ul className="divide-y divide-line">
                {appointments.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <Link href={`/app/agenda/${item.id}`} className="text-sm font-medium text-ink hover:text-brand">
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted">{dateTimeBR(item.starts_at)}</p>
                    </div>
                    <Badge tone={STATUS_TONE[item.status] ?? "neutral"}>
                      {APPOINTMENT_STATUS_LABEL[item.status]}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
