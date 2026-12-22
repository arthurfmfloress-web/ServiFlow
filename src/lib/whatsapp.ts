/**
 * WhatsApp deep links.
 *
 * Every action that talks to a customer goes through this module, so a future
 * official WhatsApp Business API integration only has to replace `buildLink`.
 */
export function digitsOnly(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

/** Adds the Brazilian country code when the number has only the area code. */
export function normalizePhone(phone: string | null | undefined): string {
  const digits = digitsOnly(phone);
  if (!digits) return "";
  if (digits.startsWith("55")) return digits;
  if (digits.length >= 10) return `55${digits}`;
  return digits;
}

/** True when the official WhatsApp Business Cloud API is configured on the server. */
export function whatsappApiConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/**
 * Sends a free-form text message through the WhatsApp Business Cloud API (Meta).
 * The customer must have messaged the business number in the last 24 hours, or the
 * business must use an approved template. Without credentials, returns an error.
 */
export async function sendWhatsAppMessage(
  phone: string | null | undefined,
  message: string,
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return { ok: false, error: "not_configured" };
  const to = normalizePhone(phone);
  if (!to) return { ok: false, error: "O cliente não tem telefone ou WhatsApp cadastrado." };

  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: false, body: message },
      }),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => null)) as
      | { error?: { message?: string } }
      | null;
    if (!response.ok) {
      console.error("[whatsapp] envio recusado", body?.error?.message ?? response.status);
      return { ok: false, error: body?.error?.message ?? `A API do WhatsApp recusou o envio (${response.status}).` };
    }
    return { ok: true };
  } catch (error) {
    console.error("[whatsapp] falha de rede", error);
    return { ok: false, error: "Não foi possível falar com a API do WhatsApp." };
  }
}

export function buildLink(phone: string | null | undefined, message: string): string | null {
  const number = normalizePhone(phone);
  const text = encodeURIComponent(message);
  if (!number) return null;
  return `https://wa.me/${number}?text=${text}`;
}

export type WhatsAppTemplate =
  | "quote"
  | "appointment"
  | "payment"
  | "followup"
  | "custom";

export function templateMessage(
  template: WhatsAppTemplate,
  vars: Record<string, string>,
): string {
  switch (template) {
    case "quote":
      return `Olá, ${vars.client}! Segue o orçamento ${vars.number} referente a ${vars.service}, no valor de ${vars.total}. Validade: ${vars.validity}. Qualquer dúvida, estou à disposição.`;
    case "appointment":
      return `Olá, ${vars.client}! Confirmando nosso atendimento de ${vars.service} em ${vars.when}. Endereço: ${vars.address}. Podemos confirmar?`;
    case "payment":
      return `Olá, ${vars.client}! Passando para lembrar do pagamento de ${vars.amount} referente a ${vars.service}. Se já efetuou, por favor desconsidere. Obrigado!`;
    case "followup":
      return `Olá, ${vars.client}! Tudo bem? Gostaria de saber se ficou satisfeito com o serviço de ${vars.service}. Seu retorno é muito importante para nós.`;
    case "custom":
    default:
      return vars.message ?? "";
  }
}
