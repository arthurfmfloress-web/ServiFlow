import { QUOTE_STATUS_LABEL } from "@/lib/types";
import type { PlanCode } from "@/lib/types";

export type Feature =
  | "clientes"
  | "orcamentos"
  | "agenda"
  | "servicos"
  | "financeiro"
  | "relatorios"
  | "equipe";

const PLAN_FEATURES: Record<PlanCode, Feature[]> = {
  inicial: ["clientes", "orcamentos", "agenda", "servicos", "financeiro", "relatorios"],
  profissional: ["clientes", "orcamentos", "agenda", "servicos", "financeiro", "relatorios", "equipe"],
  empresarial: [
    "clientes",
    "orcamentos",
    "agenda",
    "servicos",
    "financeiro",
    "relatorios",
    "equipe",
  ],
};

export function planHasFeature(plan: PlanCode, feature: Feature): boolean {
  return PLAN_FEATURES[plan]?.includes(feature) ?? false;
}

export const FEATURE_LABEL: Record<Feature, string> = {
  clientes: "Clientes",
  orcamentos: "Orçamentos",
  agenda: "Agenda",
  servicos: "Serviços",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  equipe: "Equipe",
};

export const FEATURE_MIN_PLAN: Record<Feature, PlanCode> = {
  clientes: "inicial",
  orcamentos: "inicial",
  agenda: "inicial",
  servicos: "inicial",
  financeiro: "inicial",
  relatorios: "inicial",
  equipe: "profissional",
};

export type PlanLimits = {
  /** Maximum number of users in the company. null = unlimited. */
  users: number | null;
  /** Maximum number of clients. null = unlimited. */
  clients: number | null;
  /** Maximum number of materials in stock. null = unlimited. */
  materials: number | null;
  /** Maximum number of active contracts. null = unlimited. */
  activeContracts: number | null;
  /** NFS-e issued per calendar month. null = unlimited. */
  invoicesPerMonth: number | null;
  /** Official WhatsApp Business API sending. */
  whatsappApi: boolean;
  /** ICS feed for Google Calendar and Outlook. */
  calendarSync: boolean;
};

/** Commercial limits per plan. Enforced on the server in every creation action. */
export const PLAN_LIMITS: Record<PlanCode, PlanLimits> = {
  inicial: {
    users: 1,
    clients: 100,
    materials: 50,
    activeContracts: 10,
    invoicesPerMonth: 20,
    whatsappApi: false,
    calendarSync: false,
  },
  profissional: {
    users: 5,
    clients: 500,
    materials: 300,
    activeContracts: 30,
    invoicesPerMonth: 100,
    whatsappApi: true,
    calendarSync: true,
  },
  empresarial: {
    users: null,
    clients: null,
    materials: null,
    activeContracts: null,
    invoicesPerMonth: null,
    whatsappApi: true,
    calendarSync: true,
  },
};

export function planLimits(plan: PlanCode): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.inicial;
}

/** Friendly limit text used in messages and UI. */
export function limitText(limit: number | null): string {
  return limit === null ? "ilimitado" : `até ${limit}`;
}

export const PLAN_LABEL: Record<PlanCode, string> = {
  inicial: "Inicial",
  profissional: "Profissional",
  empresarial: "Empresarial",
};

export const STATUS_TONE: Record<string, "neutral" | "brand" | "success" | "warning" | "danger"> = {
  rascunho: "neutral",
  enviado: "brand",
  aguardando: "warning",
  aprovado: "success",
  recusado: "danger",
  expirado: "neutral",
  solicitado: "neutral",
  orcamento_enviado: "brand",
  agendado: "brand",
  em_andamento: "warning",
  concluido: "success",
  cancelado: "danger",
  confirmado: "success",
  pendente: "warning",
  pago: "success",
  trialing: "warning",
  active: "success",
  past_due: "danger",
  canceled: "neutral",
  suspended: "danger",
};

export function quoteStatusLabel(status: string): string {
  return QUOTE_STATUS_LABEL[status as keyof typeof QUOTE_STATUS_LABEL] ?? status;
}

export const SUBSCRIPTION_LABEL: Record<string, string> = {
  trialing: "Período de teste",
  active: "Ativa",
  past_due: "Pagamento pendente",
  canceled: "Cancelada",
  suspended: "Suspensa",
};
