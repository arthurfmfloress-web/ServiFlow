import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { rows } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { digitsOnly, sendWhatsAppMessage, whatsappApiConfigured } from "@/lib/whatsapp";
import { planLimits } from "@/lib/permissions";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.tenant) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  if (!planLimits(session.tenant.plan_code).whatsappApi) {
    return NextResponse.json(
      {
        ok: false,
        error: "O envio pela API do WhatsApp Business está disponível a partir do plano Profissional.",
      },
      { status: 403 },
    );
  }
  if (!whatsappApiConfigured()) {
    return NextResponse.json(
      { ok: false, error: "A API do WhatsApp Business não está configurada no servidor." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as { phone?: string; message?: string } | null;
  const phone = String(body?.phone ?? "").trim();
  const message = String(body?.message ?? "").trim();
  if (!phone || !message) {
    return NextResponse.json({ ok: false, error: "Informe o telefone e a mensagem." }, { status: 400 });
  }
  if (message.length > 4000) {
    return NextResponse.json({ ok: false, error: "A mensagem passa de 4000 caracteres." }, { status: 400 });
  }

  // Only send to phones that belong to a client of this company.
  const clients = await rows<{ name: string; phone: string | null; whatsapp: string | null }>(
    "select name, phone, whatsapp from clients where tenant_id = $1",
    [session.tenant.id],
  );
  const target = digitsOnly(phone);
  const client = clients.find(
    (item) =>
      (item.whatsapp && digitsOnly(item.whatsapp).endsWith(target.slice(-8))) ||
      (item.phone && digitsOnly(item.phone).endsWith(target.slice(-8))),
  );
  if (!client) {
    return NextResponse.json(
      { ok: false, error: "Este telefone não pertence a um cliente da empresa." },
      { status: 403 },
    );
  }

  const result = await sendWhatsAppMessage(phone, message);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error ?? "Falha no envio." }, { status: 502 });
  }

  await logActivity({
    tenantId: session.tenant.id,
    userId: session.id,
    action: "enviou WhatsApp para",
    entity: "cliente",
    detail: client.name,
  }).catch(() => undefined);

  return NextResponse.json({ ok: true });
}
