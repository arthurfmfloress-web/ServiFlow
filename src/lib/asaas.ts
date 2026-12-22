import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Asaas — link de pagamento hospedado (1 pagamento por período).
 * Docs: https://docs.asaas.com/docs/creating-a-payment-link
 *
 * Required env:
 *   ASAAS_API_KEY       (Painel Asaas > Integrações > Chave de API)
 *   ASAAS_WEBHOOK_TOKEN (Painel Asaas > Configurações > Webhooks > Token de autenticação)
 *   NEXT_PUBLIC_SITE_URL (URL pública do app, usada no retorno do checkout)
 * Optional:
 *   ASAAS_API_URL       (https://api-sandbox.asaas.com/v3 para testes)
 */

const DEFAULT_API = "https://api.asaas.com/v3";

function apiBase(): string {
  return (process.env.ASAAS_API_URL ?? DEFAULT_API).trim().replace(/\/+$/, "");
}

function apiHeaders(key: string): Record<string, string> {
  return {
    access_token: key,
    "Content-Type": "application/json",
    // Asaas exige User-Agent em contas criadas a partir de 13/06/2024.
    "User-Agent": "ServiFlow",
  };
}

export function asaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY);
}

export function webhookSecretConfigured(): boolean {
  return Boolean(process.env.ASAAS_WEBHOOK_TOKEN);
}

export function siteUrl(fallbackOrigin: string): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  return configured || fallbackOrigin.replace(/\/+$/, "");
}

type LinkInput = {
  tenantId: string;
  planCode: string;
  planName: string;
  priceCents: number;
  origin: string;
};

export type CheckoutLinkResult = { url: string; linkId: string };

export async function createCheckoutLink(input: LinkInput): Promise<CheckoutLinkResult> {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error("ASAAS_API_KEY não configurado.");

  const base = siteUrl(input.origin);
  const body = {
    name: `ServiFlow — plano ${input.planName} (1 mês)`,
    description: `Assinatura mensal do plano ${input.planName} no ServiFlow`,
    value: Math.round(input.priceCents) / 100,
    // O cliente escolhe Pix, cartão ou boleto na página do Asaas.
    billingType: "UNDEFINED",
    chargeType: "DETACHED",
    dueDateLimitDays: 5,
    externalReference: `${input.tenantId}:${input.planCode}:${Date.now()}`,
    callback: {
      successUrl: `${base}/app/planos?pagamento=sucesso`,
      autoRedirect: true,
    },
  };

  const response = await fetch(`${apiBase()}/paymentLinks`, {
    method: "POST",
    headers: apiHeaders(key),
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Asaas recusou a criação do link (${response.status}): ${text.slice(0, 300)}`);
  }

  const data = JSON.parse(text) as { id?: string; url?: string };
  if (!data.id || !data.url) throw new Error("Asaas não retornou o link de pagamento.");

  return { url: data.url, linkId: String(data.id) };
}

export type AsaasPayment = {
  id: string;
  status: string;
  value?: number;
  billingType?: string;
  externalReference?: string | null;
};

export async function getPayment(paymentId: string): Promise<AsaasPayment | null> {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error("ASAAS_API_KEY não configurado.");

  const response = await fetch(`${apiBase()}/payments/${encodeURIComponent(paymentId)}`, {
    headers: apiHeaders(key),
    cache: "no-store",
  });
  if (response.status === 404) return null;
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Consulta de pagamento falhou (${response.status}): ${text.slice(0, 300)}`);
  }
  return JSON.parse(text) as AsaasPayment;
}

/** Compares the `asaas-access-token` header with the token saved in the Asaas panel. */
export function verifyWebhookToken(received: string | null, secret: string): boolean {
  const value = received?.trim();
  if (!value) return false;
  const a = Buffer.from(secret, "utf8");
  const b = Buffer.from(value, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
