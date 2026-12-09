"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { appointmentSchema, firstError, formObject, type FormState } from "@/lib/validation";
import type { AppointmentStatus } from "@/lib/types";

const TZ_OFFSET = "-03:00";

function toInstant(date: string, time: string): string {
  return `${date}T${time}:00${TZ_OFFSET}`;
}

async function hasConflict(
  tenantId: string,
  startsAt: string,
  endsAt: string,
  ignoreId?: string,
): Promise<boolean> {
  const conflict = await one<{ id: string }>(
    `select id from appointments
      where tenant_id = $1 and status <> 'cancelado'
        and starts_at < $3::timestamptz and ends_at > $2::timestamptz
        and ($4::uuid is null or id <> $4::uuid)
      limit 1`,
    [tenantId, startsAt, endsAt, ignoreId ?? null],
  );
  return Boolean(conflict);
}

function readForm(formData: FormData) {
  return {
    client_id: String(formData.get("client_id") ?? ""),
    service_id: String(formData.get("service_id") ?? ""),
    title: String(formData.get("title") ?? ""),
    address: String(formData.get("address") ?? ""),
    assigned_to: String(formData.get("assigned_to") ?? ""),
    date: String(formData.get("date") ?? ""),
    start_time: String(formData.get("start_time") ?? ""),
    end_time: String(formData.get("end_time") ?? ""),
    status: String(formData.get("status") ?? "agendado"),
    notes: String(formData.get("notes") ?? ""),
  };
}

export async function createAppointmentAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("agenda");
  const parsed = appointmentSchema.safeParse(readForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  if (data.end_time <= data.start_time) return { error: "O horário final deve ser depois do início." };

  const client = await one<{ id: string; address: string | null }>(
    "select id, address from clients where id = $1 and tenant_id = $2",
    [data.client_id, session.tenant.id],
  );
  if (!client) return { error: "Cliente não encontrado." };

  const startsAt = toInstant(data.date, data.start_time);
  const endsAt = toInstant(data.date, data.end_time);
  if (await hasConflict(session.tenant.id, startsAt, endsAt)) {
    return { error: "Já existe um agendamento neste horário. Escolha outro horário." };
  }

  const id = randomUUID();
  await rows(
    `insert into appointments (id, tenant_id, client_id, service_id, title, address, assigned_to,
                               starts_at, ends_at, status, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      id,
      session.tenant.id,
      data.client_id,
      data.service_id || null,
      data.title,
      data.address || client.address,
      data.assigned_to || null,
      startsAt,
      endsAt,
      data.status,
      data.notes || null,
    ],
  );

  if (data.service_id) {
    await rows(
      `update services set status = 'agendado', appointment_id = $1
        where id = $2 and tenant_id = $3 and status in ('solicitado','orcamento_enviado','aprovado')`,
      [id, data.service_id, session.tenant.id],
    );
    await rows(
      `insert into service_events (id, tenant_id, service_id, from_status, to_status, note)
       values ($1,$2,$3,'aprovado','agendado',$4)`,
      [randomUUID(), session.tenant.id, data.service_id, `Agendado para ${data.date} ${data.start_time}`],
    );
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "agendou",
    entity: "serviço",
    entityId: id,
    detail: `${data.title} em ${data.date} ${data.start_time}`,
  });

  revalidatePath("/app/agenda");
  revalidatePath("/app/servicos");
  redirect(`/app/agenda/${id}`);
}

export async function updateAppointmentAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("agenda");
  const parsed = appointmentSchema.safeParse(readForm(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  if (data.end_time <= data.start_time) return { error: "O horário final deve ser depois do início." };

  const current = await one<{ id: string }>(
    "select id from appointments where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!current) return { error: "Agendamento não encontrado." };

  const startsAt = toInstant(data.date, data.start_time);
  const endsAt = toInstant(data.date, data.end_time);
  if (await hasConflict(session.tenant.id, startsAt, endsAt, id)) {
    return { error: "Já existe um agendamento neste horário. Escolha outro horário." };
  }

  await rows(
    `update appointments set client_id=$1, service_id=$2, title=$3, address=$4, assigned_to=$5,
            starts_at=$6, ends_at=$7, status=$8, notes=$9
      where id=$10 and tenant_id=$11`,
    [
      data.client_id,
      data.service_id || null,
      data.title,
      data.address || null,
      data.assigned_to || null,
      startsAt,
      endsAt,
      data.status,
      data.notes || null,
      id,
      session.tenant.id,
    ],
  );

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "agendamento",
    entityId: id,
    detail: `${data.title} em ${data.date} ${data.start_time}`,
  });

  revalidatePath("/app/agenda");
  redirect(`/app/agenda/${id}`);
}

export async function setAppointmentStatusAction(formData: FormData): Promise<void> {
  const session = await requireApp("agenda");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as AppointmentStatus;
  if (!["agendado", "confirmado", "concluido", "cancelado"].includes(status)) return;

  const appointment = await one<{ service_id: string | null; title: string }>(
    "select service_id, title from appointments where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!appointment) return;

  await rows("update appointments set status = $1 where id = $2 and tenant_id = $3", [
    status,
    id,
    session.tenant.id,
  ]);

  if (appointment.service_id) {
    if (status === "concluido") {
      await rows(
        `update services set status = 'concluido', completed_at = now()
          where id = $1 and tenant_id = $2`,
        [appointment.service_id, session.tenant.id],
      );
      await rows(
        `insert into service_events (id, tenant_id, service_id, from_status, to_status, note)
         values ($1,$2,$3,'em_andamento','concluido',$4)`,
        [randomUUID(), session.tenant.id, appointment.service_id, "Concluído pelo agendamento"],
      );
    }
    if (status === "cancelado") {
      await rows(
        `update services set status = 'aprovado' where id = $1 and tenant_id = $2 and status = 'agendado'`,
        [appointment.service_id, session.tenant.id],
      );
      await rows(
        `insert into service_events (id, tenant_id, service_id, from_status, to_status, note)
         values ($1,$2,$3,'agendado','aprovado',$4)`,
        [randomUUID(), session.tenant.id, appointment.service_id, "Agendamento cancelado"],
      );
    }
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "alterou status do",
    entity: "agendamento",
    entityId: id,
    detail: `${appointment.title}: ${status}`,
  });
  revalidatePath(`/app/agenda/${id}`);
  revalidatePath("/app/agenda");
  revalidatePath("/app/servicos");
}

export async function deleteAppointmentAction(formData: FormData): Promise<void> {
  const session = await requireApp("agenda");
  const id = String(formData.get("id") ?? "");
  const appointment = await one<{ title: string }>(
    "select title from appointments where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!appointment) return;
  await rows("delete from appointments where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "excluiu",
    entity: "agendamento",
    entityId: id,
    detail: appointment.title,
  });
  revalidatePath("/app/agenda");
  redirect("/app/agenda");
}
