import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui";
import { DateInput } from "@/components/date-input";
import { createFinanceEntryAction } from "@/app/app/financeiro/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { todayISO } from "@/lib/format";
import { FINANCE_CATEGORIES } from "@/lib/types";

export default async function NovoFinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string; tipo?: string }>;
}) {
  const session = await requireApp("financeiro");
  const params = await searchParams;
  const clients = await rows<{ id: string; name: string }>(
    "select id, name from clients where tenant_id = $1 order by name asc",
    [session.tenant.id],
  );
  const services = await rows<{ id: string; name: string; client_id: string }>(
    "select id, name, client_id from services where tenant_id = $1 order by created_at desc limit 100",
    [session.tenant.id],
  );
  const allCategories = Array.from(
    new Set([...FINANCE_CATEGORIES.receita, ...FINANCE_CATEGORIES.despesa]),
  );

  return (
    <>
      <PageHeader
        title="Novo lançamento"
        description="Registre um pagamento recebido ou uma despesa paga."
        actions={
          <Link href="/app/financeiro" className="text-sm text-muted hover:text-ink">
            Voltar
          </Link>
        }
      />

      <ActionForm action={createFinanceEntryAction}>
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo *" htmlFor="type">
              <Select id="type" name="type" defaultValue={params.tipo === "despesa" ? "despesa" : "receita"}>
                <option value="receita">Receita</option>
                <option value="despesa">Despesa</option>
              </Select>
            </Field>
            <Field label="Status *" htmlFor="status" hint="Escolha Pago quando o valor já entrou ou saiu do caixa.">
              <Select id="status" name="status" defaultValue="pago">
                <option value="pago">Pago</option>
                <option value="pendente">Pendente</option>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Descrição *" htmlFor="description">
                <Textarea id="description" name="description" required placeholder="Ex.: Serviço de manutenção — nota 142" />
              </Field>
            </div>
            <Field label="Categoria *" htmlFor="category">
              <Select id="category" name="category" required defaultValue={allCategories[0]}>
                {allCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Valor (R$) *" htmlFor="amount">
              <Input id="amount" name="amount" required inputMode="decimal" placeholder="0,00" />
            </Field>
            <Field label="Vencimento" htmlFor="due_date" hint="Formato dd/mm/aaaa.">
              <DateInput id="due_date" name="due_date" defaultValue={todayISO()} />
            </Field>
            <Field label="Cliente" htmlFor="client_id">
              <Select id="client_id" name="client_id" defaultValue={params.cliente ?? ""}>
                <option value="">Sem cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Serviço vinculado" htmlFor="service_id" hint="Opcional.">
                <Select id="service_id" name="service_id" defaultValue="">
                  <option value="">Sem vínculo</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <SubmitButton>Registrar lançamento</SubmitButton>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
