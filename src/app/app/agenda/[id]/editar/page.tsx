import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { AppointmentForm } from "@/components/appointment-form";
import { updateAppointmentAction } from "@/app/app/agenda/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import type { Appointment } from "@/lib/types";

export default async function EditarAgendamentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireApp("agenda");
  const { id } = await params;

  const appointment = await one<Appointment>(
    "select * from appointments where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!appointment) notFound();

  const [clients, services, users] = await Promise.all([
    rows<{ id: string; name: string }>(
      "select id, name from clients where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
    rows<{ id: string; name: string; client_id: string }>(
      "select id, name, client_id from services where tenant_id = $1 order by created_at desc",
      [session.tenant.id],
    ),
    rows<{ id: string; name: string }>(
      "select id, name from users where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
  ]);

  const action = updateAppointmentAction.bind(null, appointment.id);

  return (
    <>
      <PageHeader
        title="Editar agendamento"
        description={appointment.title}
        actions={
          <Link href={`/app/agenda/${appointment.id}`} className="text-sm text-muted hover:text-ink">
            Cancelar
          </Link>
        }
      />
      <AppointmentForm
        action={action}
        clients={clients}
        services={services}
        users={users}
        defaults={appointment}
        submitLabel="Salvar alterações"
      />
    </>
  );
}
