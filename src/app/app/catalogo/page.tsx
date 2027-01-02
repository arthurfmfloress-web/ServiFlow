import Link from "next/link";
import { Alert, ButtonLink, Card, EmptyState, Icon, PageHeader } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { deleteCatalogServiceAction } from "@/app/app/catalogo/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { brl } from "@/lib/format";
import { calcLaborValueCents } from "@/lib/catalog";
import { isManager } from "@/lib/permissions";

type CatalogRow = {
  id: string;
  name: string;
  description: string | null;
  product_cost_cents?: number;
  labor_percent?: string | number;
  price_cents: number;
};

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ criado?: string; excluido?: string }>;
}) {
  const session = await requireApp("catalogo");
  const params = await searchParams;
  const canManage = isManager(session.role);

  // O funcionário não recebe custos nem percentual: a consulta já exclui essas colunas.
  const items = canManage
    ? await rows<CatalogRow>(
        `select id, name, description, product_cost_cents, labor_percent, price_cents
           from service_catalog where tenant_id = $1 order by name asc`,
        [session.tenant.id],
      )
    : await rows<CatalogRow>(
        `select id, name, description, price_cents
           from service_catalog where tenant_id = $1 order by name asc`,
        [session.tenant.id],
      );

  return (
    <>
      <PageHeader
        title="Catálogo de serviços"
        description="Cadastre seus serviços e defina o preço com a fórmula: valor do produto + (valor do produto × % de mão de obra)."
        actions={
          canManage ? (
            <ButtonLink href="/app/catalogo/novo" size="sm">
              <Icon name="plus" className="h-4 w-4" /> Novo serviço
            </ButtonLink>
          ) : undefined
        }
      />

      {params.criado ? (
        <div className="mb-4">
          <Alert tone="success">Serviço cadastrado no catálogo.</Alert>
        </div>
      ) : null}
      {params.excluido ? (
        <div className="mb-4">
          <Alert tone="success">Serviço removido do catálogo.</Alert>
        </div>
      ) : null}
      {!canManage ? (
        <div className="mb-4">
          <Alert tone="brand">
            Você vê o preço final dos serviços. Os custos e o percentual de mão de obra ficam
            visíveis para o proprietário e o gerente.
          </Alert>
        </div>
      ) : null}

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <EmptyState
            title="Nenhum serviço no catálogo"
            description={
              canManage
                ? "Cadastre um serviço para calcular o preço final automaticamente."
                : "O proprietário ou o gerente ainda não cadastrou serviços."
            }
            action={
              canManage ? (
                <ButtonLink href="/app/catalogo/novo" size="sm">
                  Cadastrar serviço
                </ButtonLink>
              ) : undefined
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Serviço</th>
                  {canManage ? (
                    <>
                      <th className="px-3 py-3 text-right font-medium">Valor do produto</th>
                      <th className="px-3 py-3 text-right font-medium">Mão de obra</th>
                    </>
                  ) : null}
                  <th className="px-3 py-3 text-right font-medium">Preço final</th>
                  {canManage ? <th className="px-5 py-3 text-right font-medium">Ações</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const productCost = Number(item.product_cost_cents ?? 0);
                  const percent = Number(item.labor_percent ?? 0);
                  return (
                    <tr key={item.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{item.name}</p>
                        {item.description ? (
                          <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                        ) : null}
                      </td>
                      {canManage ? (
                        <>
                          <td className="px-3 py-3 text-right text-muted">{brl(productCost)}</td>
                          <td className="px-3 py-3 text-right text-muted">
                            {percent.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%
                            <span className="block text-[0.7rem]">
                              {brl(calcLaborValueCents(productCost, percent))}
                            </span>
                          </td>
                        </>
                      ) : null}
                      <td className="px-3 py-3 text-right font-semibold text-ink">
                        {brl(item.price_cents)}
                      </td>
                      {canManage ? (
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/app/catalogo/${item.id}`}
                              className="inline-flex h-8 items-center rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:bg-canvas"
                            >
                              Editar
                            </Link>
                            <InlineForm
                              action={deleteCatalogServiceAction}
                              fields={{ id: item.id }}
                              label="Remover"
                              variant="danger"
                              confirm={`Remover ${item.name} do catálogo?`}
                            />
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
