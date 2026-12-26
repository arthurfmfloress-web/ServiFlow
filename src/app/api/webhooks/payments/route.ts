import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { one, rows } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { planPriceCents, recordReferralCommission } from "@/lib/referrals";

type WebhookBody = {
  event_id?: string;
  tenant_id?: string;
  plan_code?: string;
  status?: "active" | "past_due" | "canceled" | "suspended" | "trialing";
  current_period_end?: string;
};

function verify(raw: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Pagamentos não configurados. Defina PAYMENT_WEBHOOK_SECRET." },
      { status: 503 },
    );
  }

  const raw = await request.text();
  if (!verify(raw, request.headers.get("x-signature"), secret)) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw) as WebhookBody;
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  if (!body.event_id || !body.tenant_id || !body.status) {
    return NextResponse.json({ error: "Campos obrigatórios ausentes." }, { status: 400 });
  }

  const duplicate = await one("select id from webhook_events where id = $1", [body.event_id]);
  if (duplicate) return NextResponse.json({ received: true, duplicated: true });

  const tenant = await one<{ name: string; plan_code: string }>(
    "select name, plan_code from tenants where id = $1",
    [body.tenant_id],
  );
  if (!tenant) return NextResponse.json({ error: "Empresa não encontrada." }, { status: 404 });

  await rows(
    `update tenants set subscription_status = $1,
            plan_code = coalesce($2, plan_code),
            current_period_end = coalesce($3::timestamptz, current_period_end),
            suspended_at = case when $1 = 'suspended' then now() else null end
      where id = $4`,
    [body.status, body.plan_code ?? null, body.current_period_end ?? null, body.tenant_id],
  );
  await rows("insert into webhook_events (id, provider) values ($1,'payments')", [body.event_id]);
  await rows(
    `insert into subscription_events (id, tenant_id, kind, plan_code, status, provider_ref, payload)
     values ($6, $1, 'webhook', $2, $3, $4, $5::jsonb)`,
    [body.tenant_id, body.plan_code ?? null, body.status, body.event_id, raw, randomUUID()],
  );
  await logActivity({
    tenantId: body.tenant_id,
    userId: null,
    action: "recebeu confirmação de",
    entity: "assinatura",
    entityId: body.tenant_id,
    detail: `${tenant.name}: ${body.status}`,
  });

  // Referral commission when a payment becomes active (15% of the monthly fee).
  if (body.status === "active") {
    const planCode = body.plan_code ?? tenant.plan_code;
    const baseCents = await planPriceCents(planCode);
    await recordReferralCommission({
      referredTenantId: body.tenant_id,
      planCode,
      baseCents,
      providerRef: `payments:${body.event_id}`,
    }).catch((error) => console.error("[payments] falha ao registrar comissão", error));
  }

  return NextResponse.json({ received: true });
}
