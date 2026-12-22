import { Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Stat, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { InlineForm } from "@/components/inline-form";
import {
  createMaterialAction,
  deleteMaterialAction,
  moveStockAction,
} from "@/app/app/materiais/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { brl, dateTimeBR } from "@/lib/format";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

export default async function MateriaisPage() {
  const session = await requireApp();
  const tenantId = session.tenant.id;
  const materialLimit = planLimits(session.tenant.plan_code).materials;

  const [materials, movements, services] = await Promise.all([
    rows<{
      id: string;
      name: string;
      unit: string;
      quantity: string | number;
      min_quantity: string | number;
      cost_cents: number;
      notes: string | null;
      created_at: string;
    }>("select * from materials where tenant_id = $1 order by name asc", [tenantId]),
    rows<{
      id: string;
      kind: string;
      quantity: string | number;
      reason: string | null;
      created_at: string;
      material_name: string;
      service_name: string | null;
    }>(
      `select m.kind, m.quantity, m.reason, m.created_at, m.id,
              mt.name as material_name, s.name as service_name
         from stock_movements m
         join materials mt on mt.id = m.material_id
         left join services s on s.id = m.service_id
        where m.tenant_id = $1 order by m.created_at desc limit 10`,
      [tenantId],
    ),
    rows<{ id: string; name: string }>(
      `select id, name from services where tenant_id = $1
        and status not in ('cancelado') order by created_at desc limit 80`,
      [tenantId],
    ),
  ]);

  const stockValue = materials.reduce(
    (sum, item) => sum + Number(item.quantity) * Number(item.cost_cents),
    0,
  );
  const lowStock = materials.filter(
    (item) => Number(item.min_quantity) > 0 && Number(item.quantity) <= Number(item.min_quantity),
  ).length;

  return (
    <>
      <PageHeader
        title="Materiais e estoque"
        description="Cadastre peças e materiais, controle entradas e saídas e veja o que está acabando."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Itens cadastrados"
          value={String(materials.length)}
          hint={
            materialLimit === null
              ? `Ilimitado no plano ${PLAN_LABEL[session.tenant.plan_code]}`
              : `Limite do plano ${PLAN_LABEL[session.tenant.plan_code]}: até ${materialLimit}`
          }
          icon="box"
        />
        <Stat label="Valor em estoque" value={brl(stockValue)} hint="Quantidade × custo unitário" icon="finance" tone="success" />
        <Stat
          label="Abaixo do mínimo"
          value={String(lowStock)}
          hint="Reponha estes itens"
          icon="clock"
          tone={lowStock > 0 ? "warning" : "neutral"}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Novo material</h2>
          <div className="mt-4">
            <ActionForm action={createMaterialAction} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Nome *" htmlFor="name">
                    <Input id="name" name="name" required placeholder="Ex.: Gás R410A" />
                  </Field>
                </div>
                <Field label="Unidade" htmlFor="unit" hint="Ex.: un, kg, m, cx">
                  <Input id="unit" name="unit" defaultValue="un" maxLength={12} />
                </Field>
                <Field label="Custo unitário (R$)" htmlFor="cost">
                  <Input id="cost" name="cost" inputMode="decimal" placeholder="0,00" />
                </Field>
                <Field label="Estoque inicial" htmlFor="quantity">
                  <Input id="quantity" name="quantity" inputMode="decimal" placeholder="0" />
                </Field>
                <Field label="Estoque mínimo" htmlFor="min_quantity" hint="Aviso quando o saldo chegar aqui.">
                  <Input id="min_quantity" name="min_quantity" inputMode="decimal" placeholder="0" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Observações" htmlFor="notes">
                    <Textarea id="notes" name="notes" />
                  </Field>
                </div>
              </div>
              <div className="flex justify-end">
                <SubmitButton>Cadastrar material</SubmitButton>
              </div>
            </ActionForm>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Movimentar estoque</h2>
          {materials.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Cadastre um material para lançar entradas e saídas.</p>
          ) : (
            <div className="mt-4">
              <ActionForm action={moveStockAction} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Material *" htmlFor="material_id">
                    <Select id="material_id" name="material_id" required>
                      {materials.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({Number(item.quantity)} {item.unit})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Tipo *" htmlFor="kind">
                    <Select id="kind" name="kind" defaultValue="saida">
                      <option value="saida">Saída (usado no serviço)</option>
                      <option value="entrada">Entrada (compra ou devolução)</option>
                    </Select>
                  </Field>
                  <Field label="Quantidade *" htmlFor="quantity">
                    <Input id="quantity" name="quantity" required inputMode="decimal" placeholder="1" />
                  </Field>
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
                  <div className="sm:col-span-2">
                    <Field label="Motivo" htmlFor="reason">
                      <Input id="reason" name="reason" placeholder="Ex.: Instalação split 12.000" />
                    </Field>
                  </div>
                </div>
                <div className="flex justify-end">
                  <SubmitButton>Registrar movimentação</SubmitButton>
                </div>
              </ActionForm>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Estoque atual" description={`${materials.length} material(is)`} />
        {materials.length === 0 ? (
          <EmptyState
            title="Nenhum material cadastrado"
            description="Cadastre peças, ferramentas e materiais de consumo para controlar o estoque."
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Material</th>
                  <th className="px-3 py-3 text-right font-medium">Estoque</th>
                  <th className="px-3 py-3 text-right font-medium">Mínimo</th>
                  <th className="px-3 py-3 text-right font-medium">Custo</th>
                  <th className="px-3 py-3 text-left font-medium">Situação</th>
                  <th className="px-5 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {materials.map((item) => {
                  const quantity = Number(item.quantity);
                  const min = Number(item.min_quantity);
                  const low = min > 0 && quantity <= min;
                  return (
                    <tr key={item.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{item.name}</p>
                        {item.notes ? <p className="text-xs text-muted">{item.notes}</p> : null}
                      </td>
                      <td className="px-3 py-3 text-right text-ink">
                        {quantity} {item.unit}
                      </td>
                      <td className="px-3 py-3 text-right text-muted">{min > 0 ? `${min} ${item.unit}` : "—"}</td>
                      <td className="px-3 py-3 text-right text-muted">{brl(item.cost_cents)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={quantity === 0 ? "danger" : low ? "warning" : "success"}>
                          {quantity === 0 ? "Sem estoque" : low ? "Repor" : "Ok"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <InlineForm
                          action={deleteMaterialAction}
                          fields={{ id: item.id }}
                          label="Excluir"
                          variant="danger"
                          confirm={`Excluir o material ${item.name}?`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Últimas movimentações" description="Últimas 10 entradas e saídas" />
        {movements.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted">Nenhuma movimentação registrada.</p>
        ) : (
          <ul className="divide-y divide-line">
            {movements.map((move) => (
              <li key={move.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="text-ink">
                    <span className={move.kind === "entrada" ? "text-success" : "text-danger"}>
                      {move.kind === "entrada" ? "+" : "−"}
                      {Number(move.quantity)}
                    </span>{" "}
                    {move.material_name}
                  </p>
                  <p className="text-xs text-muted">
                    {move.reason ?? "—"}
                    {move.service_name ? ` · serviço: ${move.service_name}` : ""}
                  </p>
                </div>
                <span className="text-xs text-muted">{dateTimeBR(move.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
