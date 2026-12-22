import { Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Stat, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { InlineForm } from "@/components/inline-form";
import { DateInput } from "@/components/date-input";
import {
  createContractAction,
  deleteContractAction,
  generateContractChargeAction,
  setContractStatusAction,
} from "@/app/app/contratos/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { brl, dateBR, todayISO } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

const FREQUENCY_LABEL: Record<string, string> = {
  semanal: "Semanal",
  mensal: "Mensal",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
};

const MONTHLY_FACTOR: Record<string, number> = {
  semanal: 52 / 12,
  mensal: 1,
  bimestral: 1 / 2,
  trimestral: 1 / 3,
  semestral: 1 / 6,
  anual: 1 / 12,
};

export default async function ContratosPage() {
  const session = await requireApp();
  const tenantId = session.tenant.id;
  const contractLimit = planLimits(session.tenant.plan_code).activeContracts;

  const [contracts, clients] = await Promise.all([
    rows<{
      id: string;
      name: string;
      description: string | null;
      amount_cents: number;
      frequency: string;
      next_run: string;
      status: string;
      last_generated_at: string | null;
      client_id: string;
      client_name: string;
    }>(
      `select ct.*, c.name as client_name
         from contracts ct join clients c on c.id = ct.client_id
        where ct.tenant_id = $1
        order by case ct.status when 'ativo' then 0 when 'pausado' then 1 else 2 end, ct.next_run asc`,
      [tenantId],
    ),
    rows<{ id: string; name: string }>(
      "select id, name from clients where tenant_id = $1 order by name asc",
      [tenantId],
    ),
  ]);

  const active = contracts.filter((contract) => contract.status === "ativo");
  const monthlyRevenue = active.reduce(
    (sum, contract) =>
      sum + Number(contract.amount_cents) * (MONTHLY_FACTOR[contract.frequency] ?? 1),
    0,
  );
  const today = todayISO();
  const dueSoon = active.filter((contract) => {
    const diff = (new Date(`${contract.next_run}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86400000;
    return diff <= 30;
  }).length;

  return (
    <>
      <PageHeader
        title="Contratos e serviços recorrentes"
        description="Contratos com cobrança periódica. Gere a cobrança do período com um clique."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Contratos ativos"
          value={contractLimit === null ? String(active.length) : `${active.length} de ${contractLimit}`}
          hint={
            contractLimit === null
              ? `Ilimitado no plano ${PLAN_LABEL[session.tenant.plan_code]}`
              : `Limite do plano ${PLAN_LABEL[session.tenant.plan_code]}`
          }
          icon="repeat"
        />
        <Stat label="Receita recorrente mensal" value={brl(monthlyRevenue)} hint="Valores normalizados por mês" icon="finance" tone="success" />
        <Stat label="Cobranças nos próximos 30 dias" value={String(dueSoon)} icon="calendar" tone={dueSoon > 0 ? "warning" : "neutral"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Contratos" description={`${contracts.length} contrato(s)`} />
          {contracts.length === 0 ? (
            <EmptyState
              title="Nenhum contrato cadastrado"
              description="Use contratos para manutenções mensais, limpezas periódicas e outros serviços recorrentes."
            />
          ) : (
            <ul className="divide-y divide-line">
              {contracts.map((contract) => (
                <li key={contract.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{contract.name}</p>
                      <p className="text-xs text-muted">
                        {contract.client_name} · {brl(contract.amount_cents)} {FREQUENCY_LABEL[contract.frequency]?.toLowerCase() ?? contract.frequency}
                      </p>
                      {contract.description ? (
                        <p className="mt-1 text-xs text-muted">{contract.description}</p>
                      ) : null}
                    </div>
                    <Badge tone={contract.status === "ativo" ? "success" : contract.status === "pausado" ? "warning" : "neutral"}>
                      {contract.status === "ativo" ? "Ativo" : contract.status === "pausado" ? "Pausado" : "Cancelado"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {contract.status === "ativo"
                      ? `Próxima cobrança em ${dateBR(contract.next_run)}`
                      : contract.status === "pausado"
                        ? `Pausado · próxima seria ${dateBR(contract.next_run)}`
                        : "Contrato cancelado"}
                    {contract.last_generated_at ? ` · última geração em ${dateBR(contract.last_generated_at)}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {contract.status === "ativo" ? (
                      <InlineForm
                        action={generateContractChargeAction}
                        fields={{ id: contract.id }}
                        label="Gerar cobrança"
                        variant="primary"
                        confirm={`Gerar conta a receber de ${brl(contract.amount_cents)} para ${contract.client_name}?`}
                      />
                    ) : null}
                    {contract.status === "ativo" ? (
                      <InlineForm
                        action={setContractStatusAction}
                        fields={{ id: contract.id, status: "pausado" }}
                        label="Pausar"
                        variant="outline"
                      />
                    ) : null}
                    {contract.status === "pausado" ? (
                      <InlineForm
                        action={setContractStatusAction}
                        fields={{ id: contract.id, status: "ativo" }}
                        label="Retomar"
                        variant="outline"
                      />
                    ) : null}
                    {contract.status !== "cancelado" ? (
                      <InlineForm
                        action={setContractStatusAction}
                        fields={{ id: contract.id, status: "cancelado" }}
                        label="Cancelar"
                        variant="danger"
                        confirm="Cancelar este contrato? As cobranças já geradas continuam no financeiro."
                      />
                    ) : null}
                    <InlineForm
                      action={deleteContractAction}
                      fields={{ id: contract.id }}
                      label="Excluir"
                      variant="ghost"
                      confirm={`Excluir o contrato ${contract.name}?`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Novo contrato</h2>
          {clients.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Cadastre um cliente antes de criar um contrato.</p>
          ) : (
            <div className="mt-4">
              <ActionForm action={createContractAction} className="space-y-3">
                <Field label="Cliente *" htmlFor="client_id">
                  <Select id="client_id" name="client_id" required defaultValue="">
                    <option value="">Selecione o cliente</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Nome do contrato *" htmlFor="name">
                  <Input id="name" name="name" required placeholder="Ex.: Manutenção mensal de 3 splits" />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Valor (R$) *" htmlFor="amount">
                    <Input id="amount" name="amount" required inputMode="decimal" placeholder="0,00" />
                  </Field>
                  <Field label="Frequência *" htmlFor="frequency">
                    <Select id="frequency" name="frequency" defaultValue="mensal">
                      {Object.entries(FREQUENCY_LABEL).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="Próxima cobrança *" htmlFor="next_run" hint="Formato dd/mm/aaaa.">
                  <DateInput id="next_run" name="next_run" required defaultValue={today} />
                </Field>
                <Field label="Descrição" htmlFor="description">
                  <Textarea id="description" name="description" placeholder="Escopo, visitas incluídas, condições" />
                </Field>
                <SubmitButton className="w-full">Criar contrato</SubmitButton>
              </ActionForm>
            </div>
          )}
          <p className="mt-4 rounded-xl bg-canvas p-3 text-xs text-muted">
            Cada cobrança gerada cria uma conta a receber pendente no Financeiro. A receita entra no
            faturamento quando você marcar o pagamento como pago.
          </p>
        </Card>
      </div>
    </>
  );
}
