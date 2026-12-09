export type PlanCode = "inicial" | "profissional" | "empresarial";

export type Tenant = {
  id: string;
  name: string;
  slug: string;
  plan_code: PlanCode;
  subscription_status: "trialing" | "active" | "past_due" | "canceled" | "suspended";
  trial_ends_at: string | null;
  current_period_end: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
  business_hours: string | null;
  business_info: string | null;
  suspended_at: string | null;
  created_at: string;
};

export type User = {
  id: string;
  tenant_id: string | null;
  name: string;
  email: string;
  role: "owner" | "admin" | "member";
  is_platform_admin: boolean;
  created_at: string;
  last_login_at: string | null;
};

export type Client = {
  id: string;
  tenant_id: string;
  name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  document: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
};

export type QuoteStatus =
  | "rascunho"
  | "enviado"
  | "aguardando"
  | "aprovado"
  | "recusado"
  | "expirado";

export type Quote = {
  id: string;
  tenant_id: string;
  number: string;
  client_id: string;
  service_name: string;
  description: string | null;
  amount_cents: number;
  discount_cents: number;
  total_cents: number;
  status: QuoteStatus;
  valid_until: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ServiceStatus =
  | "solicitado"
  | "orcamento_enviado"
  | "aprovado"
  | "agendado"
  | "em_andamento"
  | "concluido"
  | "cancelado";

export type Service = {
  id: string;
  tenant_id: string;
  client_id: string;
  quote_id: string | null;
  appointment_id: string | null;
  name: string;
  description: string | null;
  value_cents: number;
  status: ServiceStatus;
  created_at: string;
  completed_at: string | null;
};

export type AppointmentStatus = "agendado" | "confirmado" | "concluido" | "cancelado";

export type Appointment = {
  id: string;
  tenant_id: string;
  client_id: string;
  service_id: string | null;
  title: string;
  address: string | null;
  assigned_to: string | null;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
};

export type FinanceEntry = {
  id: string;
  tenant_id: string;
  type: "receita" | "despesa";
  category: string;
  description: string;
  amount_cents: number;
  due_date: string | null;
  paid_at: string | null;
  status: "pendente" | "pago";
  client_id: string | null;
  service_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type Plan = {
  code: PlanCode;
  name: string;
  price_cents: number;
  features: string[];
  sort: number;
};

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  rascunho: "Rascunho",
  enviado: "Enviado",
  aguardando: "Aguardando aprovação",
  aprovado: "Aprovado",
  recusado: "Recusado",
  expirado: "Expirado",
};

export const SERVICE_STATUS_LABEL: Record<ServiceStatus, string> = {
  solicitado: "Solicitado",
  orcamento_enviado: "Orçamento enviado",
  aprovado: "Aprovado",
  agendado: "Agendado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const SERVICE_FLOW: ServiceStatus[] = [
  "solicitado",
  "orcamento_enviado",
  "aprovado",
  "agendado",
  "em_andamento",
  "concluido",
];

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const FINANCE_CATEGORIES = {
  receita: ["Serviço prestado", "Venda de peças", "Contrato recorrente", "Outros"],
  despesa: ["Material", "Combustível", "Ferramentas", "Salários", "Aluguel", "Impostos", "Outros"],
};
