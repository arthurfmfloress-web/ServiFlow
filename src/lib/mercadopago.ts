import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Mercado Pago Checkout Pro (one payment per billing period).
 * Docs: https://www.mercadopago.com.br/developers/pt/docs/checkout-pro
 *
 * Required env:
 *   MERCADOPAGO_ACCESS_TOKEN   (Application > Credentials > Access token)
 *   MERCADOPAGO_WEBHOOK_SECRET (Your integrations > Webhook > Secret key)
 *   NEXT_PUBLIC_SITE_URL       (public https origin, used for back_urls and notification_url)
 */

const API = "https://api.mercadopago.com";

export function mercadoPagoConfigured(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN);
}

export function webhookSecretConfigured(): boolean {
  return Boolean(process.env.MERCADOPAGO_WEBHOOK_SECRET);
}

export function siteUrl(fallbackOrigin: string): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  return configured || fallbackOrigin.replace(/\/+$/, "");
}

type PreferenceInput = {
  tenantId: string;
  planCode: string;
  planName: string;
  priceCents: number;
  payerEmail?: string | null;
  origin: string;
};

export type PreferenceResult = { initPoint: string; preferenceId: string };

export async function createCheckoutPreference(
  input: PreferenceInput,
): Promise<PreferenceResult> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado.");

  const base = siteUrl(input.origin);
  const body = {
    items: [
      {
        id: input.planCode,
        title: `ServiFlow — plano ${input.planName} (1 mês)`,
        description: `Assinatura mensal do plano ${input.planName} no ServiFlow`,
        quantity: 1,
        currency_id: "BRL",
        unit_price: Math.round(input.priceCents) / 100,
      },
    ],
    payer: input.payerEmail ? { email: input.payerEmail } : undefined,
    external_reference: `${input.tenantId}:${input.planCode}:${Date.now()}`,
    notification_url: `${base}/api/webhooks/mercadopago`,
    back_urls: {
      success: `${base}/app/planos?pagamento=sucesso`,
      pending: `${base}/app/planos?pagamento=pendente`,
      failure: `${base}/app/planos?pagamento=falha`,
    },
    auto_return: "approved",
    statement_descriptor: "SERVIFLOW",
    metadata: { tenant_id: input.tenantId, plan_code: input.planCode },
  };

  const response = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": `${input.tenantId}-${input.planCode}-${Date.now()}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Mercado Pago recusou a criação do checkout (${response.status}): ${text.slice(0, 300)}`);
  }

  const data = JSON.parse(text) as { id?: string; init_point?: string; sandbox_init_point?: string };
  const initPoint = data.init_point ?? data.sandbox_init_point;
  if (!data.id || !initPoint) throw new Error("Mercado Pago não retornou o link de pagamento.");

  return { initPoint, preferenceId: String(data.id) };
}

export type MercadoPagoPayment = {
  id: number;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  external_reference?: string | null;
  metadata?: { tenant_id?: string; plan_code?: string };
};

export async function getPayment(paymentId: string): Promise<MercadoPagoPayment | null> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado.");

  const response = await fetch(`${API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Consulta de pagamento falhou (${response.status}): ${text.slice(0, 300)}`);
  }
  return JSON.parse(text) as MercadoPagoPayment;
}

/**
 * Validates the x-signature header.
 * Manifest: id:{data.id};request-id:{x-request-id};ts:{ts};
 * Missing parts are removed together with their separator.
 */
export function verifyWebhookSignature(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
  toleranceSeconds?: number;
  nowMs?: number;
}): boolean {
  const header = input.xSignature?.trim();
  if (!header) return false;

  const parts = new Map<string, string>();
  for (const chunk of header.split(",")) {
    const index = chunk.indexOf("=");
    if (index < 0) continue;
    parts.set(chunk.slice(0, index).trim(), chunk.slice(index + 1).trim());
  }

  const ts = parts.get("ts");
  const received = parts.get("v1");
  if (!ts || !received || !/^\d+$/.test(ts)) return false;

  if (input.toleranceSeconds && input.toleranceSeconds > 0) {
    const tsNumber = Number(ts);
    const tsMs = tsNumber > 9_999_999_999 ? tsNumber : tsNumber * 1000;
    const now = input.nowMs ?? Date.now();
    if (Number.isNaN(tsMs) || Math.abs(now - tsMs) > input.toleranceSeconds * 1000) return false;
  }

  const segments: string[] = [];
  if (input.dataId) segments.push(`id:${input.dataId.toLowerCase()}`);
  if (input.xRequestId) segments.push(`request-id:${input.xRequestId}`);
  segments.push(`ts:${ts}`);
  const manifest = `${segments.join(";")};`;

  const expected = createHmac("sha256", input.secret).update(manifest).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
