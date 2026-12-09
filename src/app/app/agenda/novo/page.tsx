import Link from "next/link";
import { Alert, PageHeader } from "@/components/ui";
import { AppointmentForm } from "@/components/appointment-form";
import { createAppointmentAction } from "@/app/app/agenda/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { addDays, dayKey, parseDay } from "@/lib/calendar";

export default async function NovoAgendamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string; data?: string }>;
}) {
  const session = await requireApp("agenda");
  const params = await searchParams;
  const day = dayKey(parseDay(params.data));

  const [clients, services, users] = await Promise.all([
    rows<{ id: string; name: string }>(
      "select id, name from clients where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
    rows<{ id: string; name: string; client_id: string }>(
      `select id, name, client_id from services where tenant_id = $1
        and status in ('solicitado','orcamento_enviado','aprovado') order by created_at desc`,
      [session.tenant.id],
    ),
    rows<{ id: string; name: string }>(
      "select id, name from users where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
  ]);

  return (
    <>
      <PageHeader
        title="Novo agendamento"
        description="O horário é validado para evitar conflitos."
        actions={
          <Link href="/app/agenda" className="text-sm text-muted hover:text-ink">
            Voltar para a agenda
          </Link>
        }
      />
      {clients.length === 0 ? (
        <div className="mb-4">
          <Alert tone="warning">
            Cadastre um cliente antes de agendar.{" "}
            <Link href="/app/clientes/novo" className="font-medium underline">
              Cadastrar cliente
            </Link>
          </Alert>
        </div>
      ) : null}
      <AppointmentForm
        action={createAppointmentAction}
        clients={clients}
        services={services}
        users={users}
        defaults={{
          client_id: params.cliente,
          starts_at: `${day}T12:00:00.000Z`,
          ends_at: `${dayKey(addDays(parseDay(params.data), 0))}T13:00:00.000Z`,
        }}
        submitLabel="Criar agendamento"
      />
    </>
  );
}
