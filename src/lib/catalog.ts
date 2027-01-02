export type CatalogService = {
  id: string;
  name: string;
  description: string | null;
  product_cost_cents?: number;
  labor_percent?: number | string;
  price_cents: number;
  created_at?: string;
  updated_at?: string;
};

/** preço = valor do produto + (valor do produto × % de mão de obra) */
export function calcServicePriceCents(productCostCents: number, laborPercent: number): number {
  if (!Number.isFinite(productCostCents) || !Number.isFinite(laborPercent)) return 0;
  return Math.round(productCostCents * (1 + laborPercent / 100));
}

/** Valor em reais da mão de obra embutido no preço final. */
export function calcLaborValueCents(productCostCents: number, laborPercent: number): number {
  return Math.max(0, calcServicePriceCents(productCostCents, laborPercent) - productCostCents);
}

/** Lê o percentual digitado ("40", "40,5", "40%"). Retorna null quando inválido. */
export function parseLaborPercentInput(input: unknown): number | null {
  const raw = String(input ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace("%", "")
    .replace(",", ".");
  if (!raw) return 0;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100) / 100;
}
