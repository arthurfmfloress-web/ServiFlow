"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui";
import { DateInput } from "@/components/date-input";
import { centsToInput } from "@/lib/format";
import { QUOTE_STATUS_LABEL } from "@/lib/types";
import type { FormState } from "@/lib/validation";

export type QuoteCatalogItem = {
  id: string;
  name: string;
  description: string | null;
  price_cents: number;
};

export function QuoteForm({
  action,
  clients,
  catalog = [],
  quote,
  defaults,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  clients: Array<{ id: string; name: string }>;
  catalog?: QuoteCatalogItem[];
  quote?: {
    client_id: string;
    service_name: string;
    description: string | null;
    amount_cents: number;
    discount_cents: number;
    status: string;
    valid_until: string | null;
  };
  defaults?: { clientId?: string };
  submitLabel: string;
}) {
  const [serviceName, setServiceName] = useState(quote?.service_name ?? "");
  const [description, setDescription] = useState(quote?.description ?? "");
  const [amount, setAmount] = useState(quote ? centsToInput(quote.amount_cents) : "");

  function useCatalogService(id: string) {
    const item = catalog.find((service) => service.id === id);
    if (!item) return;
    setServiceName(item.name);
    setDescription(item.description ?? "");
    setAmount(centsToInput(item.price_cents));
  }

  return (
    <ActionForm action={action}>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Cliente *" htmlFor="client_id">
                <Select
                  id="client_id"
                  name="client_id"
                  required
                  defaultValue={quote?.client_id ?? defaults?.clientId ?? ""}
                >
                  <option value="">Selecione o cliente</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {catalog.length > 0 ? (
              <div className="sm:col-span-2">
                <Field
                  label="Usar serviço do catálogo"
                  htmlFor="catalog_service"
                  hint="Escolha um serviço do catálogo para preencher nome, descrição e valor com o preço final. Você pode editar depois."
                >
                  <Select
                    id="catalog_service"
                    onChange={(event) => useCatalogService(event.target.value)}
                    defaultValue=""
                  >
                    <option value="">Preencher manualmente</option>
                    {catalog.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <Field label="Serviço solicitado *" htmlFor="service_name">
                <Input
                  id="service_name"
                  name="service_name"
                  required
                  value={serviceName}
                  onChange={(event) => setServiceName(event.target.value)}
                  placeholder="Ex.: Instalação de ar-condicionado 12.000 BTUs"
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Descrição" htmlFor="description">
                <Textarea
                  id="description"
                  name="description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Escopo, materiais inclusos, prazo de execução"
                />
              </Field>
            </div>
            <Field label="Valor (R$) *" htmlFor="amount">
              <Input
                id="amount"
                name="amount"
                required
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
              />
            </Field>
            <Field label="Desconto (R$)" htmlFor="discount" hint="O valor final é calculado automaticamente.">
              <Input
                id="discount"
                name="discount"
                inputMode="decimal"
                defaultValue={quote ? centsToInput(quote.discount_cents) : "0,00"}
                placeholder="0,00"
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <div className="space-y-4">
            <Field label="Validade" htmlFor="valid_until" hint="Formato dd/mm/aaaa. Orçamentos vencidos passam para o status Expirado.">
              <DateInput id="valid_until" name="valid_until" defaultValue={quote?.valid_until} />
            </Field>
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={quote?.status ?? "rascunho"}>
                {Object.entries(QUOTE_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="rounded-xl bg-canvas p-3 text-xs text-muted">
              Ao aprovar, o ServiFlow cria o serviço e uma conta a receber pendente. A receita só
              entra no faturamento quando o pagamento for registrado.
            </p>
            <SubmitButton className="w-full">{submitLabel}</SubmitButton>
          </div>
        </Card>
      </div>
    </ActionForm>
  );
}
