import { QUOTE_STATUS_LABEL } from "@/lib/types";
import type { PlanCode } from "@/lib/types";

export type Role = "owner" | "admin" | "member";

/** Cargo exibido na interface: proprietário, gerente ou funcionário. */
export const ROLE_LABEL: Record<Role, string> = {
  owner: "Proprietário",
  admin: "Gerente",
  member: "Funcionário",
};

export function roleLabel(role: string): string {
  return ROLE_LABEL[role as Role] ?? role;
}

/** Proprietário e gerente veem custos, percentual de mão de obra e financeiro. */
export function isManager(role: string): boolean {
  return role === "owner" || role === "admin";
}

export type Feature =
  | "clientes"
  | "orcamentos"
  | "agenda"
  | "servicos"
  | "catalogo"
  | "financeiro"
  | "relatorios"
  | "equipe";

/** Todas as áreas internas do app, com ou sem plano. */
export type Area =
  | Feature
  | "dashboard"
  | "materiais"
  | "contratos"
  | "notas"
  | "divulgacao"
  | "configuracoes"
  | "planos";

const PLAN_FEATURES: Record<PlanCode, Feature[]> = {
  inicial: ["clientes", "orcamentos", "agenda", "servicos", "catalogo", "financeiro", "relatorios"],
  profissional: ["clientes", "orcamentos", "agenda", "servicos", "catalogo", "financeiro", "relatorios", "equipe"],
  empresarial: [
    "clientes",
    "orcamentos",
    "agenda",
    "servicos",
    "catalogo",
    "financeiro",
    "relatorios",
    "equipe",
  ],
};

/** Áreas que cada cargo pode acessar. Servidor e menu usam a mesma lista. */
export const ROLE_AREAS: Record<Role, Area[]> = {
  owner: [
    "dashboard",
    "clientes",
    "orcamentos",
    "agenda",
    "servicos",
    "catalogo",
    "financeiro",
    "relatorios",
    "materiais",
    "contratos",
    "notas",
    "divulgacao",
    "equipe",
    "configuracoes",
    "planos",
  ],
  admin: [
    "dashboard",
    "clientes",
    "orcamentos",
    "agenda",
    "servicos",
    "catalogo",
    "financeiro",
    "relatorios",
    "materiais",
    "contratos",
    "notas",
  ],
  member: ["dashboard", "clientes", "orcamentos", "agenda", "servicos", "catalogo"],
};

export function roleCanAccess(role: string, area: Area): boolean {
  return ROLE_AREAS[role as Role]?.includes(area) ?? false;
}

export function planHasFeature(plan: PlanCode, feature: Feature): boolean {
  return PLAN_FEATURES[plan]?.includes(feature) ?? false;
}

export const FEATURE_LABEL: Record<Feature, string> = {
  clientes: "Clientes",
  orcamentos: "Orçamentos",
  agenda: "Agenda",
  servicos: "Serviços",
  catalogo: "Catálogo de serviços",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  equipe: "Equipe",
};

export function isPlanFeature(area: Area): area is Feature {
  return area in FEATURE_LABEL;
}

export const FEATURE_MIN_PLAN: Record<Feature, PlanCode> = {
  clientes: "inicial",
  orcamentos: "inicial",
  agenda: "inicial",
  servicos: "inicial",
  catalogo: "inicial",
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
