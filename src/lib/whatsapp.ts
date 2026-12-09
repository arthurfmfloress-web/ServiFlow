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
