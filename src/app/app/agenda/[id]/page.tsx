import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, Icon, PageHeader, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import {
  deleteAppointmentAction,
  setAppointmentStatusAction,
} from "@/app/app/agenda/actions";
import { requireApp } from "@/lib/access";
import { one } from "@/lib/db";
import { dateTimeBR } from "@/lib/format";
import { STATUS_TONE, planLimits } from "@/lib/permissions";
import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from "@/lib/types";
import { buildLink, templateMessage, whatsappApiConfigured } from "@/lib/whatsapp";
import { WhatsAppSend } from "@/components/whatsapp-send";

export default async function AgendamentoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireApp("agenda");
  const { id } = await params;

  const appointment = await one<{
    id: string;
    title: string;
    address: string | null;
    starts_at: string;
    ends_at: string;
    status: AppointmentStatus;
    notes: string | null;
    client_id: string;
    client_name: string;
    client_phone: string | null;
    client_whatsapp: string | null;
    service_id: string | null;
    service_name: string | null;
    assigned_name: string | null;
  }>(
    `select a.*, c.name as client_name, c.phone as client_phone, c.whatsapp as client_whatsapp,
            s.name as service_name, u.name as assigned_name
       from appointments a
       join clients c on c.id = a.client_id
       left join services s on s.id = a.service_id
       left join users u on u.id = a.assigned_to
      where a.id = $1 and a.tenant_id = $2`,
    [id, session.tenant.id],
  );
  if (!appointment) notFound();

  const message = templateMessage("appointment", {
    client: appointment.client_name,
    service: appointment.service_name ?? appointment.title,
    when: dateTimeBR(appointment.starts_at),
    address: appointment.address ?? "a combinar",
  });
  const wa = buildLink(appointment.client_whatsapp || appointment.client_phone, message);

  return (
    <>
      <PageHeader
        title={appointment.title}
        description={`${appointment.client_name} · ${dateTimeBR(appointment.starts_at)}`}
        actions={
          <>
            {wa ? (
              <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm")}>
                <Icon name="whatsapp" className="h-4 w-4" /> Confirmar no WhatsApp
              </a>
            ) : null}
            <ButtonLink href={`/app/agenda/${appointment.id}/editar`} size="sm">
              <Icon name="edit" className="h-4 w-4" /> Editar
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Detalhes</h2>
            <Badge tone={STATUS_TONE[appointment.status] ?? "neutral"}>
              {APPOINTMENT_STATUS_LABEL[appointment.status]}
            </Badge>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ["Data e hora", `${dateTimeBR(appointment.starts_at)} até ${dateTimeBR(appointment.ends_at)}`],
              ["Cliente", appointment.client_name],
              ["Serviço", appointment.service_name],
              ["Responsável", appointment.assigned_name],
              ["Endereço", appointment.address],
            ].map(([label, value]) => (
              <div key={label as string} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                <dt className="text-muted">{label}</dt>
                <dd className="text-ink sm:text-right">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          {appointment.notes ? (
            <p className="mt-4 whitespace-pre-line rounded-xl bg-canvas p-3 text-sm text-muted">
              {appointment.notes}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href={`/app/clientes/${appointment.client_id}`} className="text-brand hover:underline">
              Abrir cliente
            </Link>
            {appointment.service_id ? (
              <Link href={`/app/servicos/${appointment.service_id}`} className="text-brand hover:underline">
                Abrir serviço
              </Link>
            ) : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Atualizar status</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <InlineForm
                action={setAppointmentStatusAction}
                fields={{ id: appointment.id, status: "confirmado" }}
                label="Confirmar"
                icon="check"
                variant="outline"
              />
              <InlineForm
                action={setAppointmentStatusAction}
                fields={{ id: appointment.id, status: "concluido" }}
                label="Concluir"
                icon="check"
                variant="primary"
                confirm="Concluir este atendimento? O serviço vinculado também será concluído."
              />
              <InlineForm
                action={setAppointmentStatusAction}
                fields={{ id: appointment.id, status: "cancelado" }}
                label="Cancelar"
                icon="x"
                variant="danger"
                confirm="Cancelar este agendamento?"
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Mensagem para o cliente</h2>
            <p className="mt-2 rounded-xl bg-canvas p-3 text-xs text-muted">{message}</p>
            <WhatsAppSend
              phone={appointment.client_whatsapp || appointment.client_phone}
              message={message}
              apiEnabled={whatsappApiConfigured() && planLimits(session.tenant.plan_code).whatsappApi}
            />
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink">Excluir agendamento</h2>
            <p className="mt-1 text-xs text-muted">A ação remove o registro da agenda.</p>
            <div className="mt-3">
              <InlineForm
                action={deleteAppointmentAction}
                fields={{ id: appointment.id }}
                label="Excluir"
                icon="trash"
                variant="danger"
                confirm="Excluir este agendamento?"
              />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
