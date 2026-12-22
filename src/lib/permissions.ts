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
  profissional: ["clientes", "orcamentos", "agenda", "servicos", "financeiro", "relatorios"],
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
  equipe: "empresarial",
};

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
