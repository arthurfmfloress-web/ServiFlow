"use client";

import { useActionState, useState } from "react";
import { Alert, Card, Field, Input, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { brl, centsToInput, parseMoneyToCents } from "@/lib/format";
import { calcServicePriceCents } from "@/lib/catalog";
import type { FormState } from "@/lib/validation";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

function parsePercentText(text: string): number {
  const raw = text.trim().replace("%", "").replace(",", ".");
  if (!raw) return 0;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function CatalogForm({
  action,
  initial,
  submitLabel,
}: {
  action: Action;
  initial?: {
    name: string;
    description: string;
    product_cost_cents: number;
    labor_percent: number;
  };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [costInput, setCostInput] = useState(initial ? centsToInput(initial.product_cost_cents) : "");
  const [percentInput, setPercentInput] = useState(
    initial ? String(initial.labor_percent).replace(".", ",") : "",
  );

  const costCents = parseMoneyToCents(costInput);
  const percentValue = parsePercentText(percentInput);
  const priceCents = calcServicePriceCents(costCents, percentValue);
  const laborCents = Math.max(0, priceCents - costCents);
  const percentText = percentInput.trim().replace(".", ",") || "0";

  return (
    <form action={formAction} noValidate>
      {state?.error ? (
        <div className="mb-4">
          <Alert tone="danger">{state.error}</Alert>
        </div>
      ) : null}
      {state?.success ? (
        <div className="mb-4">
          <Alert tone="success">{state.success}</Alert>
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nome do serviço *" htmlFor="name">
                <Input
                  id="name"
                  name="name"
                  required
                  defaultValue={initial?.name ?? ""}
                  placeholder="Ex.: Instalação de split"
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Descrição" htmlFor="description">
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={initial?.description ?? ""}
                  placeholder="O que está incluído no serviço"
                />
              </Field>
            </div>
            <Field
              label="Valor do produto (R$) *"
              htmlFor="product_cost"
              hint="Custo dos materiais e peças usados no serviço."
            >
              <Input
                id="product_cost"
                name="product_cost"
                inputMode="decimal"
                required
                value={costInput}
                onChange={(event) => setCostInput(event.target.value)}
                placeholder="0,00"
              />
            </Field>
            <Field
              label="Mão de obra (%) *"
              htmlFor="labor_percent"
              hint="Percentual editável sobre o valor do produto."
            >
              <Input
                id="labor_percent"
                name="labor_percent"
                inputMode="decimal"
                required
                value={percentInput}
                onChange={(event) => setPercentInput(event.target.value)}
                placeholder="Ex.: 40"
              />
            </Field>
          </div>
          <div className="mt-5 flex justify-end">
            <SubmitButton>{submitLabel}</SubmitButton>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold text-ink">Preço final</p>
          <p className="mt-1 text-xs text-muted">
            preço = valor do produto + (valor do produto × % de mão de obra)
          </p>
          <p className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink">
            {brl(priceCents)}
          </p>
          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Valor do produto</dt>
              <dd className="text-ink">{brl(costCents)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Mão de obra ({percentText}%)</dt>
              <dd className="text-ink">{brl(laborCents)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-2 font-medium">
              <dt className="text-ink">Preço do serviço</dt>
              <dd className="text-ink">{brl(priceCents)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </form>
  );
}
