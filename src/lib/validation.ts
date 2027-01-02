import { z } from "zod";

export const nameField = z.string().trim().min(2, "Informe um nome com ao menos 2 caracteres.").max(120);
export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, "Informe um e-mail válido.")
  .email("Informe um e-mail válido.");

export const passwordField = z
  .string()
  .min(8, "A senha precisa ter ao menos 8 caracteres.")
  .max(120);

export const registerSchema = z.object({
  company: z.string().trim().min(2, "Informe o nome da empresa.").max(120),
  name: nameField,
  email: emailField,
  password: passwordField,
  accept: z
    .string()
    .refine((value) => value === "on", "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade."),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Informe a senha."),
});

export const clientSchema = z.object({
  name: nameField,
  phone: z.string().trim().max(30).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  email: z.union([z.literal(""), emailField]).optional(),
  document: z.string().trim().max(30).optional(),
  address: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const quoteSchema = z.object({
  client_id: z.string().uuid("Selecione um cliente."),
  service_name: z.string().trim().min(2, "Informe o serviço solicitado.").max(160),
  description: z.string().trim().max(2000).optional(),
  amount_cents: z.number().int().min(0, "Valor inválido."),
  discount_cents: z.number().int().min(0, "Desconto inválido."),
  valid_until: z.string().trim().optional(),
  status: z.enum(["rascunho", "enviado", "aguardando", "aprovado", "recusado", "expirado"]),
});

export const appointmentSchema = z.object({
  client_id: z.string().uuid("Selecione um cliente."),
  service_id: z.string().uuid().or(z.literal("")).optional(),
  title: z.string().trim().min(2, "Informe o título do agendamento.").max(160),
  address: z.string().trim().max(240).optional(),
  assigned_to: z.string().uuid().or(z.literal("")).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, "Informe o horário de início."),
  end_time: z.string().regex(/^\d{2}:\d{2}$/, "Informe o horário de término."),
  status: z.enum(["agendado", "confirmado", "concluido", "cancelado"]),
  notes: z.string().trim().max(2000).optional(),
});

export const financeSchema = z.object({
  type: z.enum(["receita", "despesa"]),
  category: z.string().trim().min(2, "Informe a categoria.").max(60),
  description: z.string().trim().min(2, "Informe a descrição.").max(160),
  amount_cents: z.number().int().positive("Informe um valor maior que zero."),
  due_date: z.string().trim().optional(),
  status: z.enum(["pendente", "pago"]),
  client_id: z.string().uuid().or(z.literal("")).optional(),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa.").max(120),
  phone: z.string().trim().max(30).optional(),
  email: z.union([z.literal(""), emailField]).optional(),
  address: z.string().trim().max(240).optional(),
  business_hours: z.string().trim().max(240).optional(),
  business_info: z.string().trim().max(1000).optional(),
  logo_url: z
    .union([
      z.literal(""),
      z.string().trim().url("Informe uma URL válida."),
      z
        .string()
        .trim()
        .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/, "Envie uma imagem PNG, JPG ou WebP.")
        .max(900000, "A imagem é muito grande. Use uma imagem menor que 600 KB."),
    ])
    .optional(),
});

export const materialSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do material.").max(120),
  unit: z.string().trim().max(12).optional(),
  quantity: z.string().trim().optional(),
  min_quantity: z.string().trim().optional(),
  cost_cents: z.number().int().min(0),
  notes: z.string().trim().max(500).optional(),
});

export const contractSchema = z.object({
  client_id: z.string().uuid("Selecione um cliente."),
  name: z.string().trim().min(2, "Informe o nome do contrato.").max(160),
  description: z.string().trim().max(1000).optional(),
  amount_cents: z.number().int().min(0, "Valor inválido."),
  frequency: z.enum(["semanal", "mensal", "bimestral", "trimestral", "semestral", "anual"]),
  next_run: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a próxima data."),
});

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  company: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10, "Escreva uma mensagem com ao menos 10 caracteres.").max(2000),
});

export const invoiceSchema = z.object({
  client_id: z.string().uuid("Selecione um cliente."),
  description: z.string().trim().min(3, "Descreva o serviço da nota.").max(500),
  amount_cents: z.number().int().positive("Informe um valor maior que zero."),
});

export const teamMemberSchema = z.object({
  name: nameField,
  email: emailField,
  password: passwordField,
  role: z.enum(["admin", "member"]),
});

export const serviceCatalogSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(160),
  description: z.string().trim().max(1000).optional(),
  product_cost_cents: z.number().int().min(0, "Informe um valor do produto válido."),
  labor_percent: z
    .number()
    .min(0, "O percentual de mão de obra não pode ser negativo.")
    .max(1000, "Informe um percentual de mão de obra de até 1000%."),
});

export type FormState = { error?: string; success?: string } | null;

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Dados inválidos.";
}

/** Collects FormData into a plain object for zod. */
export function formObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}
