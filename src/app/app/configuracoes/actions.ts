"use server";

import { revalidatePath } from "next/cache";
import { rows } from "@/lib/db";
import { requireApp } from "@/lib/access";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { firstError, formObject, settingsSchema, type FormState } from "@/lib/validation";

export async function updateSettingsAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireApp("configuracoes");
  requireRole(session, ["owner"]);

  const parsed = settingsSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  await rows(
    `update tenants set name=$1, phone=$2, email=$3, address=$4, logo_url=$5,
            business_hours=$6, business_info=$7
      where id=$8`,
    [
      data.name,
      data.phone || null,
      data.email || null,
      data.address || null,
      data.logo_url || null,
      data.business_hours || null,
      data.business_info || null,
      session.tenant.id,
    ],
  );

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "atualizou",
    entity: "configurações da empresa",
    entityId: session.tenant.id,
    detail: data.name,
  });

  revalidatePath("/app/configuracoes");
  revalidatePath("/app", "layout");
  return { success: "Configurações salvas." };
}
