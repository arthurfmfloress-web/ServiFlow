"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";
import { hashPassword, requireRole } from "@/lib/auth";
import { requireApp } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { firstError, formObject, teamMemberSchema, type FormState } from "@/lib/validation";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

export async function createTeamMemberAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("equipe");
  requireRole(session, ["admin", "owner"]);
  const parsed = teamMemberSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  if (data.role === "admin" && session.tenant.plan_code !== "empresarial") {
    return {
      error: "O perfil administrador está disponível apenas no plano Empresarial. Crie o usuário como membro ou faça upgrade em Planos.",
    };
  }

  const limits = planLimits(session.tenant.plan_code);
  if (limits.users !== null) {
    const count = await one<{ total: number }>(
      "select count(*)::int as total from users where tenant_id = $1",
      [session.tenant.id],
    );
    if (Number(count?.total ?? 0) >= limits.users) {
      return {
        error: `O plano ${PLAN_LABEL[session.tenant.plan_code]} permite até ${limits.users} usuário(s). Faça upgrade em Planos para adicionar mais.`,
      };
    }
  }

  const existing = await one<{ id: string }>("select id from users where lower(email) = $1", [data.email]);
  if (existing) return { error: "Já existe um usuário com este e-mail na plataforma." };

  const id = randomUUID();
  await rows(
    `insert into users (id, tenant_id, name, email, password_hash, role)
     values ($1,$2,$3,$4,$5,$6)`,
    [id, session.tenant.id, data.name, data.email, hashPassword(data.password), data.role],
  );
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "adicionou",
    entity: "usuário",
    entityId: id,
    detail: `${data.name} (${data.role})`,
  });
  revalidatePath("/app/equipe");
  return { success: `Usuário ${data.name} criado. Passe a senha inicial para ele.` };
}

export async function updateMemberRoleAction(formData: FormData): Promise<void> {
  const session = await requireApp("equipe");
  requireRole(session, ["owner"]);
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!["admin", "member"].includes(role)) return;
  if (role === "admin" && session.tenant.plan_code !== "empresarial") return;

  const member = await one<{ name: string; role: string }>(
    "select name, role from users where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!member || member.role === "owner") return;
  if (id === session.id) return;

  await rows("update users set role = $1 where id = $2 and tenant_id = $3", [
    role,
    id,
    session.tenant.id,
  ]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "alterou permissão de",
    entity: "usuário",
    entityId: id,
    detail: `${member.name}: ${role}`,
  });
  revalidatePath("/app/equipe");
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const session = await requireApp("equipe");
  requireRole(session, ["owner"]);
  const id = String(formData.get("id") ?? "");
  if (id === session.id) return;

  const member = await one<{ name: string; role: string }>(
    "select name, role from users where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!member || member.role === "owner") return;

  await rows("delete from users where id = $1 and tenant_id = $2", [id, session.tenant.id]);
  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "removeu",
    entity: "usuário",
    entityId: id,
    detail: member.name,
  });
  revalidatePath("/app/equipe");
}
