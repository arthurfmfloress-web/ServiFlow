import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, CardHeader, Icon, PageHeader, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { setServiceStatusAction } from "@/app/app/servicos/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { brl, dateBR, dateTimeBR } from "@/lib/format";
import { STATUS_TONE } from "@/lib/permissions";
import {
  SERVICE_FLOW,
  SERVICE_STATUS_LABEL,
  type ServiceStatus,
} from "@/lib/types";
import { buildLink, templateMessage } from "@/lib/whatsapp";

const NEXT_LABEL: Partial<Record<ServiceStatus, string>> = {
  solicitado: "Enviar orçamento",
  orcamento_enviado: "Marcar aprovado",
  aprovado: "Agendar",
  agendado: "Iniciar atendimento",
  em_andamento: "Concluir",
};

export default async function ServicoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("servicos");
  const { id } = await params;

  const service = await one<{
    id: string;
    name: string;
    description: string | null;
    status: ServiceStatus;
    value_cents: number;
    created_at: string;
    completed_at: string | null;
    client_id: string;
    client_name: string;
    client_whatsapp: string | null;
    client_phone: string | null;
    client_address: string | null;
    quote_id: string | null;
    quote_number: string | null;
    appointment_id: string | null;
    appointment_start: string | null;
  }>(
    `select s.*, c.name as client_name, c.whatsapp as client_whatsapp, c.phone as client_phone,
            c.address as client_address, q.number as quote_number,
            a.id as appointment_id, a.starts_at as appointment_start
       from services s
       join clients c on c.id = s.client_id
       left join quotes q on q.id = s.quote_id
       left join appointments a on a.id = s.appointment_id
      where s.id = $1 and s.tenant_id = $2`,
    [id, session.tenant.id],
  );
  if (!service) notFound();

  const [events, finance] = await Promise.all([
    rows<{ id: string; from_status: string | null; to_status: string; note: string | null; created_at: string; user_name: string | null }>(
      `select e.id, e.from_status, e.to_status, e.note, e.created_at, u.name as user_name
         from service_events e left join users u on u.id = e.created_by
        where e.service_id = $1 and e.tenant_id = $2 order by e.created_at asc`,
      [id, session.tenant.id],
    ),
    rows<{ id: string; description: string; amount_cents: number; status: string; due_date: string | null }>(
      `select id, description, amount_cents, status, due_date from finance_entries
        where service_id = $1 and tenant_id = $2 order by created_at desc`,
      [id, session.tenant.id],
    ),
  ]);

  const nextStatus = NEXT_LABEL[service.status];
  const message = templateMessage("followup", {
    client: service.client_name,
    service: service.name,
  });
  const wa = buildLink(service.client_whatsapp || service.client_phone, message);
  const currentIndex = SERVICE_FLOW.indexOf(service.status);

  return (
    <>
      <PageHeader
        title={service.name}
        description={`${service.client_name} · aberto em ${dateBR(service.created_at)}`}
        actions={
          <>
            {wa ? (
              <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}>
                <Icon name="whatsapp" className="h-4 w-4" /> Mensagem
              </a>
            ) : null}
            {service.appointment_id ? (
              <ButtonLink href={`/app/agenda/${service.appointment_id}`} variant="outline" size="sm">
                <Icon name="calendar" className="h-4 w-4" /> Agendamento
              </ButtonLink>
            ) : (
              <ButtonLink href={`/app/agenda/novo?cliente=${service.client_id}`} variant="outline" size="sm">
                <Icon name="calendar" className="h-4 w-4" /> Agendar
              </ButtonLink>
            )}
            <ButtonLink href={`/app/financeiro/novo?cliente=${service.client_id}`} size="sm">
              <Icon name="finance" className="h-4 w-4" /> Lançar receita
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Ciclo do serviço</h2>
              <Badge tone={STATUS_TONE[service.status] ?? "neutral"}>
                {SERVICE_STATUS_LABEL[service.status]}
              </Badge>
            </div>

            <ol className="mt-4 space-y-2">
              {SERVICE_FLOW.map((step, index) => {
                const done = currentIndex >= index && service.status !== "cancelado";
                return (
                  <li key={step} className="flex items-center gap-2.5 text-sm">
                    <span
                      className={
                        done
                          ? "grid h-6 w-6 place-items-center rounded-full bg-brand text-white"
                          : "grid h-6 w-6 place-items-center rounded-full border border-line text-muted"
                      }
                    >
                      {done ? <Icon name="check" className="h-3.5 w-3.5" /> : index + 1}
                    </span>
                    <span className={done ? "text-ink" : "text-muted"}>{SERVICE_STATUS_LABEL[step]}</span>
                  </li>
                );
              })}
            </ol>

            {service.description ? (
              <p className="mt-4 whitespace-pre-line rounded-xl bg-canvas p-3 text-sm text-muted">
                {service.description}
              </p>
            ) : null}

            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted">Valor</p>
                <p className="font-semibold text-ink">{brl(service.value_cents)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Concluído em</p>
                <p className="text-ink">{service.completed_at ? dateTimeBR(service.completed_at) : "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Orçamento</p>
                <p className="text-ink">
                  {service.quote_id ? (
                    <Link href={`/app/orcamentos/${service.quote_id}`} className="text-brand hover:underline">
                      {service.quote_number}
                    </Link>
                  ) : (
                    "Sem orçamento"
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Próximo agendamento</p>
                <p className="text-ink">
                  {service.appointment_start ? dateTimeBR(service.appointment_start) : "—"}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {nextStatus ? (
                <InlineForm
                  action={setServiceStatusAction}
                  fields={{ id: service.id, status: SERVICE_FLOW[currentIndex + 1] }}
                  label={nextStatus}
                  icon="arrow"
                  variant="primary"
                  confirm={
                    SERVICE_FLOW[currentIndex + 1] === "concluido"
                      ? "Concluir este serviço? O agendamento vinculado também será concluído."
                      : undefined
                  }
                />
              ) : null}
              {service.status !== "cancelado" ? (
                <InlineForm
                  action={setServiceStatusAction}
                  fields={{ id: service.id, status: "cancelado" }}
                  label="Cancelar serviço"
                  icon="x"
                  variant="danger"
                  confirm="Cancelar este serviço?"
                />
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader title="Histórico" description="Cada mudança de status é registrada." />
            {events.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">Sem registros.</p>
            ) : (
              <ul className="divide-y divide-line">
                {events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand" />
                    <div>
                      <p className="text-sm text-ink">
                        {event.from_status ? `${SERVICE_STATUS_LABEL[event.from_status as ServiceStatus]} → ` : ""}
                        <span className="font-medium">{SERVICE_STATUS_LABEL[event.to_status as ServiceStatus]}</span>
                      </p>
                      {event.note ? <p className="text-xs text-muted">{event.note}</p> : null}
                      <p className="text-[0.7rem] text-muted">
                        {dateTimeBR(event.created_at)} · {event.user_name ?? "Sistema"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Cliente</h2>
            <Link href={`/app/clientes/${service.client_id}`} className="mt-2 block font-medium text-ink hover:text-brand">
              {service.client_name}
            </Link>
            <p className="text-sm text-muted">{service.client_phone || "Sem telefone"}</p>
            <p className="mt-1 text-sm text-muted">{service.client_address || "Sem endereço"}</p>
          </Card>

          <Card>
            <CardHeader title="Financeiro do serviço" />
            {finance.length === 0 ? (
              <div className="px-5 py-5">
                <p className="text-sm text-muted">Nenhum lançamento financeiro vinculado.</p>
                <ButtonLink
                  href={`/app/financeiro/novo?cliente=${service.client_id}`}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  Registrar receita
                </ButtonLink>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {finance.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-ink">{entry.description}</p>
                      <p className="text-xs text-muted">
                        Vencimento {entry.due_date ? dateBR(entry.due_date) : "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-ink">{brl(entry.amount_cents)}</p>
                      <Badge tone={entry.status === "pago" ? "success" : "warning"}>
                        {entry.status === "pago" ? "Pago" : "Pendente"}
                      </Badge>
                    </div>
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
