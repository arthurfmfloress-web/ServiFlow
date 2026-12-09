import "server-only";
import { randomUUID } from "node:crypto";
import { rows } from "@/lib/db";

export async function logActivity(input: {
  tenantId: string | null;
  userId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: string | null;
}): Promise<void> {
  await rows(
    `insert into activity_log (id, tenant_id, user_id, action, entity, entity_id, detail)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      randomUUID(),
      input.tenantId,
      input.userId,
      input.action,
      input.entity,
      input.entityId ?? null,
      input.detail ?? null,
    ],
  );
}
